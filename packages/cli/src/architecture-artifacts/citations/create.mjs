import { realpath, stat } from "node:fs/promises";
import { dirname, posix, resolve } from "node:path";
import {
  compileArchitectureGraph,
  isPathWithin,
  loadProjectScope,
  readScopedSource,
  verifyArchitectureGraphSnapshot,
} from "../graph.mjs";
import { computeArchitectureDigestV1 } from "./digest-v1.mjs";

const LOCAL_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const RETRY_SNAPSHOT = Symbol("retry citation creation snapshot");

/**
 * Create a read-only, whole-file citation for a validated architecture artifact.
 * @param {{root?: string, id: string, consumer?: string}} options
 */
export async function createArchitectureCitation({
  root = process.cwd(),
  id,
  consumer,
}) {
  const localId =
    typeof id === "string" && id.startsWith("arcshape:") ? id.slice(9) : id;
  if (typeof localId !== "string" || !LOCAL_ID.test(localId)) {
    return {
      ...failure(
        "INVALID_ID",
        "A valid local ArcShape artifact ID is required.",
      ),
      invocationError: true,
    };
  }

  let projectRoot;
  try {
    projectRoot = await realpath(root);
  } catch (error) {
    return failure("PROJECT_ROOT_UNAVAILABLE", error.message);
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await createAttempt(projectRoot, localId, consumer);
    if (result !== RETRY_SNAPSHOT) return result;
  }
  return failure(
    "SOURCE_CHANGED",
    "Architecture sources changed during both citation creation attempts.",
  );
}

async function createAttempt(projectRoot, localId, consumer) {
  const initialScope = await loadProjectScope(projectRoot);
  if (
    initialScope.configDiagnostics?.length ||
    initialScope.traversalDiagnostics?.length
  ) {
    return {
      ok: false,
      diagnostics: [
        ...(initialScope.configDiagnostics ?? []),
        ...(initialScope.traversalDiagnostics ?? []),
      ],
    };
  }
  for (const item of initialScope.inventory.filter((entry) =>
    entry.roles.includes("architecture"),
  )) {
    try {
      const bytes = await readScopedSource(initialScope, item);
      new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (error) {
      if (error.message === "SOURCE_CHANGED") return RETRY_SNAPSHOT;
      if (error instanceof TypeError) {
        return failure(
          "TARGET_ENCODING_INVALID",
          "Architecture source is not valid UTF-8.",
          { targetPath: item.path },
        );
      }
      return failure("TARGET_UNAVAILABLE", error.message, {
        targetPath: item.path,
      });
    }
  }

  // Compile from current bytes rather than trusting a possibly absent or stale
  // disposable cache. The admitted compiler rechecks its complete inventory.
  const compiled = await compileArchitectureGraph(projectRoot);
  if (!compiled.graph) {
    if (compiled.diagnostics?.some(({ code }) => code === "SOURCE_CHANGED"))
      return RETRY_SNAPSHOT;
    return {
      ok: false,
      diagnostics: compiled.diagnostics,
    };
  }
  const targetId = `arcshape:${localId}`;
  const target = compiled.graph.nodes.find((node) => node.id === targetId);
  if (!target) {
    return failure(
      "TARGET_MISSING",
      `No valid architecture artifact has ID '${targetId}'.`,
      { targetId },
    );
  }
  const inventoryItem = compiled.scope.inventory.find(
    (item) =>
      item.path === target.source && item.roles.includes("architecture"),
  );
  if (!inventoryItem) {
    return failure(
      "TARGET_UNAVAILABLE",
      `The architecture source for '${targetId}' is absent from the admitted scope.`,
      { targetId, targetPath: target.source },
    );
  }

  let bytes;
  try {
    bytes = await readScopedSource(compiled.scope, inventoryItem);
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    if (error.message === "SOURCE_CHANGED") return RETRY_SNAPSHOT;
    return failure(
      error instanceof TypeError
        ? "TARGET_ENCODING_INVALID"
        : "TARGET_UNAVAILABLE",
      error.message,
      { targetId, targetPath: target.source },
    );
  }

  let linkPath = target.source;
  if (consumer !== undefined) {
    const checkedConsumer = await validateFutureConsumer(
      compiled.scope,
      consumer,
    );
    if (!checkedConsumer.ok) return checkedConsumer;
    linkPath = posix.relative(posix.dirname(consumer), target.source);
  }

  // Re-read the selected target after optional consumer checks, then ask the
  // graph owner to validate the complete observed source snapshot.
  let finalBytes;
  try {
    finalBytes = await readScopedSource(compiled.scope, inventoryItem);
    new TextDecoder("utf-8", { fatal: true }).decode(finalBytes);
  } catch (error) {
    if (error.message === "SOURCE_CHANGED") return RETRY_SNAPSHOT;
    return failure(
      error instanceof TypeError
        ? "TARGET_ENCODING_INVALID"
        : "TARGET_UNAVAILABLE",
      error.message,
      { targetId, targetPath: target.source },
    );
  }
  if (!bytes.equals(finalBytes)) return RETRY_SNAPSHOT;
  const finalCheck = await verifyArchitectureGraphSnapshot(compiled);
  if (!finalCheck.fresh) {
    if (finalCheck.diagnostics?.some(({ code }) => code === "SOURCE_CHANGED"))
      return RETRY_SNAPSHOT;
    return { ok: false, diagnostics: finalCheck.diagnostics ?? [] };
  }

  const digest = computeArchitectureDigestV1(finalBytes);
  const title = escapeMarkdownText(target.title);
  const navigation = `[${title}](<${escapeLinkDestination(linkPath)}>)`;
  const marker = `<!-- arcshape:cite id="${localId}" hash="${digest}" -->`;
  return {
    ok: true,
    targetId,
    targetPath: target.source,
    targetStatus: target.status,
    digest,
    navigation,
    marker,
    text: `${navigation}\n${marker}`,
    diagnostics: [],
  };
}

async function validateFutureConsumer(scope, input) {
  if (
    typeof input !== "string" ||
    input.length === 0 ||
    input.includes("\\") ||
    input.includes("\0") ||
    input.startsWith("/") ||
    /^[A-Za-z]:/.test(input)
  ) {
    return failure(
      "CONSUMER_PATH_INVALID",
      "Consumer path must be repository-relative POSIX path.",
    );
  }
  const segments = input.split("/");
  if (
    segments.some(
      (segment) => !segment || segment === "." || segment === "..",
    ) ||
    !/\.md$/i.test(input)
  ) {
    return failure(
      "CONSUMER_PATH_INVALID",
      "Consumer path must be a normalized Markdown path inside a configured consumer root.",
    );
  }
  const absolute = resolve(scope.root, ...segments);
  if (!isPathWithin(scope.root, absolute)) {
    return failure(
      "CONSUMER_PATH_ESCAPE",
      "Consumer path escapes the repository.",
    );
  }
  const matchingRoot = scope.consumerRoots?.find((rootPath) =>
    isPathWithin(resolve(scope.root, rootPath), absolute),
  );
  if (!matchingRoot) {
    return failure(
      "CONSUMER_PATH_OUT_OF_SCOPE",
      "Consumer path is outside configured consumer roots.",
    );
  }
  let existing = absolute;
  let info;
  while (true) {
    try {
      info = await stat(existing);
      break;
    } catch (error) {
      if (error.code !== "ENOENT") {
        return failure("CONSUMER_PATH_UNSAFE", error.message, {
          consumer: input,
        });
      }
      const parent = dirname(existing);
      if (parent === existing) {
        return failure(
          "CONSUMER_PATH_UNSAFE",
          "No existing parent was found for the consumer path.",
          { consumer: input },
        );
      }
      existing = parent;
    }
  }
  if (existing === absolute && info && !info.isFile()) {
    return failure(
      "CONSUMER_PATH_UNSAFE",
      "Existing consumer path is not a file.",
      { consumer: input },
    );
  }
  if (existing !== absolute && info && !info.isDirectory()) {
    return failure(
      "CONSUMER_PATH_UNSAFE",
      "Consumer path parent is not a directory.",
      { consumer: input },
    );
  }
  try {
    const actualParent = await realpath(existing);
    const actualRoot = await realpath(resolve(scope.root, matchingRoot));
    if (!isPathWithin(actualRoot, actualParent)) {
      return failure(
        "CONSUMER_PATH_ESCAPE",
        "An existing consumer path ancestor resolves outside its configured root.",
        { consumer: input },
      );
    }
  } catch (error) {
    return failure("CONSUMER_PATH_UNSAFE", error.message, { consumer: input });
  }
  return { ok: true, path: absolute };
}

function escapeMarkdownText(value) {
  return String(value)
    .replace(/[\r\n]+/g, " ")
    .replace(/[\\`*_{}\[\]<>!]/g, "\\$&");
}

function escapeLinkDestination(value) {
  return String(value)
    .split("/")
    .map((segment) => encodeURIComponent(segment).replace(/'/g, "%27"))
    .join("/");
}

function failure(code, message, details = {}) {
  return {
    ok: false,
    diagnostics: [{ code, message, ...details }],
  };
}
