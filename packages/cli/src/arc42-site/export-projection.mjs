import { createHash } from "node:crypto";
import { lstat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import {
  compileArchitectureGraph,
  readScopedSource,
  selectArchitectureLifecycle,
  verifyArchitectureGraphSnapshot,
} from "../architecture-artifacts/graph.mjs";
import { projectAllowedArchitectureUnits } from "./publication.mjs";
import { verifyArchitectureCitations } from "../architecture-artifacts/citations/verify.mjs";
import { verifyProductProviderCitations } from "../product-provider-v1.mjs";

/**
 * Read the exact architecture and explicitly included Markdown source set for
 * an external adapter. Selection, reads and the final freshness check share
 * the graph owner's validated source scope; this function never writes.
 */
export async function createCanonicalExportProjection(options = {}) {
  const root = resolve(options.root ?? process.cwd());
  const docsDir = resolve(root, options.docsDir ?? "docs/architecture");
  const includeSelections = await normalizeIncludes(
    root,
    options.includes ?? [],
  );
  const scopeOptions = {
    readerDocsDir: docsDir,
    supplementaryRoots: includeSelections
      .filter((selection) => selection.kind === "directory")
      .map((selection) => selection.path),
    supplementaryFiles: includeSelections
      .filter((selection) => selection.kind === "file")
      .map((selection) => selection.path),
  };
  const statuses = options.statuses ?? ["current"];

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const compiled = await compileArchitectureGraph(root, scopeOptions);
    if (!compiled.graph) {
      const sourceChanged = compiled.diagnostics?.some(
        ({ code }) => code === "SOURCE_CHANGED",
      );
      if (sourceChanged && attempt === 0) continue;
      throw projectionError(
        sourceChanged ? "SOURCE_CHANGED" : "SOURCE_SCOPE_INVALID",
        compiled.diagnostics ?? [],
      );
    }
    const selected = selectArchitectureLifecycle(compiled.graph, { statuses });
    if (!selected.graph)
      throw projectionError("INVOCATION_INVALID", selected.diagnostics);

    const inventory = new Map(
      compiled.graph.inventory.map((item) => [item.path, item]),
    );
    const unitProjection = projectAllowedArchitectureUnits({
      inventory: compiled.graph.inventory,
      graph: selected.graph,
      units: compiled.graph.inventory.map((item) => ({
        source: item.path,
        digest: item.digest,
        byteLength: item.bytes,
        roles: item.roles,
      })),
      includeSelections,
      blockedSelections: compiled.scope.blockedSupplementaryPaths,
    });
    const units = [];
    let readFailure;
    for (const projected of unitProjection.units) {
      const item = inventory.get(projected.source);
      try {
        const bytes = await readScopedSource(compiled.scope, item);
        if (
          bytes.length !== item.bytes ||
          `sha256:${createHash("sha256").update(bytes).digest("hex")}` !==
            item.rawDigest
        )
          throw new Error("SOURCE_CHANGED");
        units.push({ ...projected, bytes });
        await options.afterSourceRead?.(projected.source, bytes);
      } catch (error) {
        error.source = projected.source;
        readFailure = error;
        break;
      }
    }
    if (readFailure) {
      if (attempt === 0 && readFailure.message === "SOURCE_CHANGED") continue;
      throw projectionError("SOURCE_CHANGED", [
        {
          code: "SOURCE_CHANGED",
          file: readFailure.source ?? "<source>",
          message: `Selected source could not be read consistently (${readFailure.message}).`,
        },
      ]);
    }

    const observations = await observeCitations({
      root: compiled.scope.root,
      units,
      scopeOptions,
      includeProduct: options.includeProduct === true,
    });
    if (observations.sourceChanged && attempt === 0) continue;

    const snapshot = { graph: compiled.graph, scope: compiled.scope };
    const verifyFresh = () =>
      verifyArchitectureGraphSnapshot(snapshot, root, scopeOptions);
    const finalCheck = await verifyFresh();
    if (!finalCheck.fresh) {
      if (
        attempt === 0 &&
        finalCheck.diagnostics?.some(({ code }) => code === "SOURCE_CHANGED")
      )
        continue;
      throw projectionError(
        finalCheck.diagnostics?.some(({ code }) => code === "SOURCE_CHANGED")
          ? "SOURCE_CHANGED"
          : "SOURCE_SCOPE_INVALID",
        finalCheck.diagnostics ?? [],
      );
    }

    const blockedIncludes = unitProjection.includeSelections.filter(
      ({ state }) => state !== "selected",
    );
    return {
      root: compiled.scope.root,
      docsDir,
      scope: compiled.scope,
      graph: selected.graph,
      sourceGraph: compiled.graph,
      units: units.map((unit) => {
        const node = selected.graph.nodes.find(
          (candidate) => candidate.source === unit.source,
        );
        return {
          ...unit,
          identity: node?.id ?? unit.source,
          lifecycle: node?.status ?? "supplementary",
          pin: node?.sourceDigest ?? unit.digest,
        };
      }),
      unsupported: unitProjection.unsupported,
      includeSelections: unitProjection.includeSelections,
      blockedIncludes,
      observations: observations.bySource,
      citationCoverage: observations.coverage,
      statuses: selected.graph.lifecycleSelection.statuses,
      sourceFingerprint: `${compiled.graph.scopeFingerprint}:${compiled.graph.inventoryFingerprint}`,
      scopeOptions,
      verifyFresh,
    };
  }

  throw projectionError("SOURCE_CHANGED", [
    {
      code: "SOURCE_CHANGED",
      file: String(root),
      message: "Source changed during both export projection attempts.",
    },
  ]);
}

async function observeCitations({ root, units, scopeOptions, includeProduct }) {
  const consumerUnits = units.filter((unit) =>
    unit.roles?.includes("consumer"),
  );
  const consumers = consumerUnits.map((unit) => unit.source);
  const report = await verifyArchitectureCitations({
    root,
    consumers,
    scopeOptions,
  });
  const bySource = new Map();
  for (const source of consumers) {
    const citations = (report.citations ?? []).filter(
      (citation) => citation.consumer === source,
    );
    const diagnostics = (report.diagnostics ?? []).filter(
      (diagnostic) => diagnostic.file === source,
    );
    bySource.set(source, {
      native: {
        state: citations.length
          ? aggregateObservationState(citations.map((item) => item.status))
          : "unchecked",
        asOf: report.source ?? "current-working-tree",
        checked: citations.length,
        citations: citations.map((item) => ({
          id: item.targetId ?? item.id,
          status: item.status,
          navigationStatus: item.navigationStatus ?? "unavailable",
          targetPath: item.targetPath ?? null,
          href: item.href ?? null,
          digest: item.digest ?? null,
        })),
        diagnostics,
      },
      product: {
        state: "not-requested",
        asOf: null,
        checked: 0,
        citations: [],
      },
    });
  }

  if (includeProduct) {
    for (const unit of consumerUnits) {
      const result = await verifyProductProviderCitations({
        root,
        consumer: unit.source,
      });
      const citations = result.report?.citations ?? [];
      const observation = {
        state:
          result.availability === "available"
            ? citations.length
              ? aggregateObservationState(citations.map((item) => item.status))
              : "unchecked"
            : (result.availability ?? "unavailable"),
        asOf:
          result.availability === "available" ? "current-working-tree" : null,
        checked: citations.length,
        availability: result.availability ?? "unavailable",
        ...(result.cause ? { cause: result.cause } : {}),
        ...(result.message ? { message: result.message } : {}),
        citations: citations.map((item) => ({
          id: item.id,
          status: item.status,
          digest: item.digest,
        })),
      };
      const current = bySource.get(unit.source) ?? {
        native: {
          state: "unchecked",
          asOf: report.source ?? "current-working-tree",
          checked: 0,
          citations: [],
          diagnostics: [],
        },
      };
      bySource.set(unit.source, { ...current, product: observation });
    }
  }

  const nativeChecked = [...bySource.values()].reduce(
    (sum, item) => sum + item.native.checked,
    0,
  );
  const productChecked = [...bySource.values()].reduce(
    (sum, item) => sum + item.product.checked,
    0,
  );
  const sourceChanged = (report.diagnostics ?? []).some(
    ({ code }) => code === "SOURCE_CHANGED",
  );
  return {
    bySource,
    sourceChanged,
    coverage: {
      native: {
        state: nativeChecked ? "observed" : "unchecked",
        source: report.source ?? null,
        checked: nativeChecked,
        diagnostics: (report.diagnostics ?? []).length,
      },
      product: includeProduct
        ? {
            state: productChecked ? "observed" : "unchecked-or-unavailable",
            checked: productChecked,
          }
        : { state: "not-requested", checked: 0 },
    },
  };
}

function aggregateObservationState(states) {
  if (states.every((state) => state === "current")) return "current";
  if (states.some((state) => state === "tampered")) return "tampered";
  if (states.some((state) => state === "unresolved")) return "unresolved";
  if (states.some((state) => state === "stale")) return "stale";
  return states[0] ?? "unchecked";
}

async function normalizeIncludes(root, includes) {
  if (!Array.isArray(includes))
    throw projectionError("INVOCATION_INVALID", [
      {
        code: "INCLUDE_INVALID",
        message: "--include must be repeatable paths.",
      },
    ]);
  const selections = new Map();
  for (const input of includes) {
    if (typeof input !== "string" || !input.trim())
      throw projectionError("INVOCATION_INVALID", [
        {
          code: "INCLUDE_INVALID",
          message: "--include requires a non-empty path.",
        },
      ]);
    const path = resolve(root, input);
    const rel = relative(root, path);
    if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`) || !rel)
      throw projectionError("SCOPE_INVALID", [
        {
          code: "SOURCE_SCOPE_ESCAPE",
          file: input,
          message: "--include must select a path below the repository root.",
        },
      ]);
    const sourcePath = rel.split(sep).join("/");
    let info;
    try {
      info = await lstat(path);
    } catch (error) {
      throw projectionError("SCOPE_INVALID", [
        {
          code: "SOURCE_MISSING",
          file: sourcePath,
          message: `--include path could not be read (${error.message}).`,
        },
      ]);
    }
    if (info.isSymbolicLink())
      throw projectionError("SCOPE_INVALID", [
        {
          code: "SOURCE_PATH_UNSAFE",
          file: sourcePath,
          message: "--include path cannot be a symbolic link.",
        },
      ]);
    if (info.isDirectory()) {
      selections.set(sourcePath, { path: sourcePath, kind: "directory" });
    } else if (info.isFile() && /\.md$/i.test(sourcePath)) {
      selections.set(sourcePath, { path: sourcePath, kind: "file" });
    } else {
      throw projectionError("INVOCATION_INVALID", [
        {
          code: "INCLUDE_INVALID",
          file: sourcePath,
          message: "--include must select a Markdown file or a directory.",
        },
      ]);
    }
  }
  return [...selections.values()].sort((left, right) =>
    left.path.localeCompare(right.path, "en"),
  );
}

function projectionError(code, diagnostics) {
  const error = new Error(
    diagnostics
      .map((item) => `${item.file ?? "<source>"}: ${item.message}`)
      .join("\n") || code,
  );
  error.code = code;
  error.diagnostics = diagnostics;
  return error;
}
