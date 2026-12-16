import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { readRepositoryEvidence } from "./architecture-artifacts/graph.mjs";

export const PRODUCT_PROVIDER_SCHEMA = "arcshape/product-provider-v1";
export const PRODUCT_PROVIDER_QUALIFIED_VERSION = "0.26.0";
export const PRODUCT_PROVIDER_DEFAULT_TIMEOUT_MS = 5_000;
export const PRODUCT_PROVIDER_DEFAULT_OUTPUT_BYTES = 1_048_576;

const CITATION_SCHEMA = "product-definition-as-code/citations/v1alpha1";
const CONTEXT_SCHEMA = "product-definition-as-code/context/v1alpha1";
const REFERENCE_STATES = new Set([
  "current",
  "stale",
  "tampered",
  "unresolved",
]);
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Match repository-relative paths from ArcShape's canonical graph and a public
 * provider report. The optional path API supports pure platform-specific tests.
 */
export function sameRepositoryRelativePath(left, right, pathApi = path) {
  const leftKey = repositoryRelativePathKey(left, pathApi);
  return (
    leftKey !== undefined &&
    leftKey === repositoryRelativePathKey(right, pathApi)
  );
}

function repositoryRelativePathKey(value, pathApi) {
  if (typeof value !== "string" || !value || value.includes("\0"))
    return undefined;
  try {
    if (pathApi.isAbsolute(value) || pathApi.parse(value).root)
      return undefined;
    const normalized = pathApi.normalize(value);
    if (
      !normalized ||
      normalized === "." ||
      normalized === pathApi.sep ||
      normalized.split(pathApi.sep).includes("..")
    )
      return undefined;
    return normalized;
  } catch {
    return undefined;
  }
}

/**
 * Read the explicit ProductShape permission in ArcShape's project envelope.
 * Missing configuration is disabled. The public CLI still owns ProductShape
 * root discovery through its supported `.product/config.yaml` behavior.
 */
export async function readProductProviderPermission(root) {
  try {
    const canonicalRoot = await realpath(root);
    const source = await readRepositoryEvidence(
      { root: canonicalRoot },
      ".arcshape/config.yaml",
    );
    const yaml = await import("js-yaml");
    const config = yaml.load(source.toString("utf8"), {
      schema: yaml.JSON_SCHEMA,
    });
    return (
      config?.schema === "arcshape/v1" &&
      config?.["product-provider"]?.enabled === true
    );
  } catch (error) {
    if (error.code === "ENOENT") return false;
    return false;
  }
}

/** Resolve one body-free ProductShape artifact through the qualified public CLI. */
export async function resolveProductMetadata(options = {}) {
  const { root, id } = options;
  if (!validRequestRoot(root) || !validId(id))
    return invalidRequest(
      "metadata",
      "A repository root and valid product ID are required.",
    );
  const gate = await requestGate("metadata", options);
  if (gate) return gate;
  const provider = await resolveProvider(root, options.cliPath);
  if (provider.result) return provider.result;
  const result = await invoke(
    provider,
    root,
    ["inspect", id, "--format", "json"],
    "metadata",
    options,
  );
  if (isUnknownId(result, id))
    return missingResult("metadata", provider, id, result.process);
  if (result.cause) return result;
  const item = result.report;
  if (!isMetadata(item) || item.id !== id)
    return operationFailure(
      "metadata",
      provider,
      "invalid-schema",
      "ProductShape inspect returned an unsupported metadata shape.",
    );
  return {
    ...baseOutcome("metadata", provider),
    referenceState: "current",
    reference: {
      id: item.id,
      type: item.type,
      title: item.title,
      lifecycle: item.status,
      source: item.path,
      digest: item.digest,
      outgoing: item.outgoing,
      incoming: item.incoming,
    },
    process: publicProcess(result.process),
    coverage: { checked: 1, empty: false },
  };
}

/** Expand one selected artifact through ProductShape's bounded public context operation. */
export async function expandProductContext(options = {}) {
  const {
    root,
    id,
    maxRelated = 32,
    maxEnvelopeBytes = PRODUCT_PROVIDER_DEFAULT_OUTPUT_BYTES,
  } = options;
  if (
    !validRequestRoot(root) ||
    !validId(id) ||
    !Number.isInteger(maxRelated) ||
    maxRelated < 0 ||
    !positiveFinite(maxEnvelopeBytes)
  )
    return invalidRequest(
      "context",
      "A repository root, valid product ID, non-negative maxRelated and finite positive envelope are required.",
    );
  const gate = await requestGate("context", options);
  if (gate) return gate;
  const provider = await resolveProvider(root, options.cliPath);
  if (provider.result) return provider.result;
  const result = await invoke(
    provider,
    root,
    ["context", id, "--depth", "1", "--format", "json", "--root", root],
    "context",
    options,
  );
  if (isUnknownId(result, id))
    return missingResult("context", provider, id, result.process);
  if (result.cause) return result;
  const report = result.report;
  if (
    report?.schema !== CONTEXT_SCHEMA ||
    !Array.isArray(report.requested) ||
    !Array.isArray(report.related)
  )
    return unsupportedSchemaFailure(
      "context",
      provider,
      `ProductShape context returned an unsupported schema (${String(report?.schema ?? "missing")}); expected ${CONTEXT_SCHEMA}. Requalify the public CLI before use.`,
    );
  const selected = report.requested.find((item) => item?.id === id);
  if (!selected) return missingResult("context", provider, id, result.process);
  if (!isContextRecord(selected) || typeof selected.body !== "string")
    return operationFailure(
      "context",
      provider,
      "invalid-schema",
      "ProductShape context omitted the selected artifact body or metadata.",
    );
  const related = report.related.slice(0, maxRelated).filter(isRelatedMetadata);
  const projected = {
    id: selected.id,
    type: selected.type,
    title: selected.title,
    lifecycle: selected.status,
    source: selected.file,
    digest: selected.digest,
    body: selected.body,
    related,
  };
  const outcome = {
    ...baseOutcome("context", provider),
    referenceState: "current",
    content: projected,
    process: publicProcess(result.process),
    coverage: {
      checked: 1 + related.length,
      relatedAvailable: report.related.length,
      relatedReturned: related.length,
      empty: false,
      bytes: 0,
    },
  };
  const serializedBytes = setSerializedEnvelopeBytes(outcome);
  if (serializedBytes > maxEnvelopeBytes) {
    const overflow = operationFailure(
      "context",
      provider,
      "envelope-overflow",
      `The complete selected context response requires at least ${serializedBytes} serialized bytes; the caller limit is ${maxEnvelopeBytes} bytes.`,
      result.process,
    );
    overflow.coverage = {
      checked: 0,
      empty: true,
      minimumEnvelopeBytes: serializedBytes,
      maxEnvelopeBytes,
    };
    return overflow;
  }
  return outcome;
}

/** Verify PDaC citations in one explicit consumer scope and retain its full report. */
export async function verifyProductProviderCitations(options = {}) {
  const { root, consumer = "docs" } = options;
  if (!validRequestRoot(root) || !validConsumer(consumer))
    return invalidRequest(
      "citations",
      "A repository root and a normalized repository-relative consumer path are required.",
    );
  const gate = await requestGate("citations", options);
  if (gate) return gate;
  const provider = await resolveProvider(root, options.cliPath);
  if (provider.result) return provider.result;
  const target = safeTarget(root, consumer);
  const result = await invoke(
    provider,
    root,
    ["citations", "verify", target, "--root", root, "--format", "json"],
    "citations",
    { ...options, acceptNonzeroJson: true },
  );
  if (result.cause) return result;
  const report = result.report;
  if (
    report?.schema !== CITATION_SCHEMA ||
    !Array.isArray(report.citations) ||
    !Array.isArray(report.diagnostics)
  )
    return unsupportedSchemaFailure(
      "citations",
      provider,
      `ProductShape citations returned an unsupported schema (${String(report?.schema ?? "missing")}); expected ${CITATION_SCHEMA}. Requalify the public CLI before use.`,
    );
  if (report.citations.some((item) => !isCitation(item)))
    return operationFailure(
      "citations",
      provider,
      "invalid-schema",
      "ProductShape citations returned an invalid citation entry.",
    );
  const counts = Object.fromEntries(
    [...REFERENCE_STATES].map((state) => [state, 0]),
  );
  for (const citation of report.citations) counts[citation.status] += 1;
  const status = counts.tampered
    ? "tampered"
    : counts.unresolved
      ? "unresolved"
      : counts.stale
        ? "stale"
        : "current";
  return {
    ...baseOutcome("citations", provider),
    referenceState: status,
    report,
    ...(result.process?.cause
      ? { cause: result.process.cause, message: result.process.message }
      : {}),
    process: publicProcess(result.process),
    coverage: {
      checked: report.citations.length,
      empty: report.citations.length === 0,
      counts,
    },
  };
}

/** Return the external provider outcome to the compatibility validation wrapper. */
export function legacyProductCitationResult(outcome) {
  const report = outcome.report;
  const citations = report?.citations ?? [];
  const diagnostics = report?.diagnostics ?? [];
  const summary = report?.summary ?? { total: citations.length };
  let status;
  if (outcome.cause === "provider-disabled") status = "skipped";
  else if (outcome.availability === "unsupported") status = "unsupported";
  else if (outcome.availability !== "available") status = "unavailable";
  else if (
    outcome.referenceState === "tampered" ||
    outcome.referenceState === "unresolved"
  )
    status = "invalid";
  else if (outcome.cause)
    status = ["invalid-json", "invalid-schema", "unsupported-schema"].includes(
      outcome.cause,
    )
      ? "invalid"
      : "unavailable";
  else if (outcome.referenceState === "stale") status = "stale";
  else if (!citations.length) status = "empty";
  else if (outcome.referenceState === "current") status = "verified";
  else status = "invalid";
  return {
    status,
    ...(outcome.message ? { reason: outcome.message } : {}),
    citations,
    diagnostics,
    summary,
    provider: outcome,
  };
}

async function requestGate(operation, options) {
  const permitted = await readProductProviderPermission(options.root);
  if (permitted) return null;
  return {
    ...baseOutcome(operation, null),
    availability: "disabled",
    cause: "provider-disabled",
    message:
      "ProductShape access is disabled. Set product-provider.enabled: true in .arcshape/config.yaml and make an explicit provider request.",
    coverage: { checked: 0, empty: true },
  };
}

async function resolveProvider(root, cliPath) {
  const require = createRequire(resolve(root, "package.json"));
  let packagePath;
  try {
    packagePath = require.resolve("@prodshape/cli/package.json");
  } catch {
    packagePath = cliPath ? await findQualifiedPackageMetadata(cliPath) : null;
  }
  if (!packagePath) {
    return {
      result: unavailable(
        "absent",
        "provider-absent",
        "@prodshape/cli is not installed in the target repository. Install the qualified package only through the adopter's normal dependency workflow.",
      ),
    };
  }
  let metadata;
  try {
    metadata = JSON.parse(await readFile(packagePath, "utf8"));
  } catch {
    return {
      result: unavailable(
        "unavailable",
        "package-metadata-invalid",
        "Could not read the public ProductShape package metadata.",
      ),
    };
  }
  if (metadata.version !== PRODUCT_PROVIDER_QUALIFIED_VERSION)
    return {
      result: unavailable(
        "unsupported",
        "unsupported-version",
        `ProductShape ${metadata.version ?? "unknown"} is unsupported; this adapter qualifies exactly ${PRODUCT_PROVIDER_QUALIFIED_VERSION}.`,
        { packageVersion: metadata.version ?? null },
      ),
    };
  if (
    metadata.engines?.node !== ">=22.0.0" ||
    Number.parseInt(process.versions.node.split(".")[0], 10) < 22
  )
    return {
      result: unavailable(
        "unsupported",
        "unsupported-runtime",
        "The qualified ProductShape CLI requires its declared Node >=22.0.0 runtime contract.",
        { packageVersion: metadata.version },
      ),
    };
  const declaredBin =
    metadata.bin?.prodshape ?? metadata.bin?.["product-definition"];
  if (
    typeof declaredBin !== "string" ||
    !declaredBin ||
    isAbsolute(declaredBin) ||
    declaredBin.split(/[\\/]/).includes("..")
  )
    return {
      result: unavailable(
        "unsupported",
        "public-bin-missing",
        "The qualified package does not declare a safe public JavaScript bin.",
        { packageVersion: metadata.version },
      ),
    };
  const resolvedBin = resolve(packagePath, "..", declaredBin);
  let canonicalBin;
  try {
    canonicalBin = await realpath(resolvedBin);
  } catch {
    return {
      result: unavailable(
        "unavailable",
        "public-bin-unreadable",
        "The qualified package's declared public JavaScript bin is missing or unreadable.",
        { packageVersion: metadata.version },
      ),
    };
  }
  if (cliPath) {
    let canonicalCliPath;
    try {
      canonicalCliPath = await realpath(cliPath);
    } catch {
      canonicalCliPath = null;
    }
    if (canonicalCliPath !== canonicalBin)
      return {
        result: unavailable(
          "unsupported",
          "custom-bin-mismatch",
          "An explicitly supplied CLI path must resolve to the public bin declared by the qualified package.",
          { packageVersion: metadata.version },
        ),
      };
  }
  return { packageVersion: metadata.version, bin: canonicalBin };
}

async function invoke(provider, root, args, operation, options) {
  const timeoutMs = options.timeoutMs ?? PRODUCT_PROVIDER_DEFAULT_TIMEOUT_MS;
  const maxOutputBytes =
    options.maxOutputBytes ?? PRODUCT_PROVIDER_DEFAULT_OUTPUT_BYTES;
  if (!positiveFinite(timeoutMs) || !positiveFinite(maxOutputBytes))
    return operationFailure(
      operation,
      provider,
      "invalid-limits",
      "Timeout and captured-output limits must be finite positive numbers.",
    );
  const processResult = await runBounded(
    process.execPath,
    [provider.bin, ...args],
    {
      cwd: root,
      timeoutMs,
      maxOutputBytes,
    },
  );
  if (
    processResult.cause &&
    !(options.acceptNonzeroJson && processResult.cause === "process-failure")
  )
    return operationFailure(
      operation,
      provider,
      processResult.cause,
      processResult.message,
      processResult,
    );
  let report;
  try {
    report = JSON.parse(processResult.stdout);
  } catch {
    if (
      options.acceptNonzeroJson &&
      processResult.cause === "process-failure" &&
      processResult.stdout.trim() === ""
    )
      return operationFailure(
        operation,
        provider,
        processResult.cause,
        processResult.message,
        processResult,
      );
    return operationFailure(
      operation,
      provider,
      "invalid-json",
      "ProductShape returned invalid JSON.",
      processResult,
    );
  }
  return { report, process: processResult };
}

function runBounded(command, args, { cwd, timeoutMs, maxOutputBytes }) {
  return new Promise((resolvePromise) => {
    let child;
    let settled = false;
    let terminationCause = null;
    let spawnFailure;
    let forceTimer;
    let settleTimer;
    let stdoutBytes = 0;
    let stderrBytes = 0;
    const stdout = [];
    const stderr = [];
    const finish = (result) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        clearTimeout(forceTimer);
        clearTimeout(settleTimer);
        resolvePromise(result);
      }
    };
    const processResult = (extra = {}) => ({
      stdout: Buffer.concat(stdout).toString("utf8"),
      stderr: Buffer.concat(stderr).toString("utf8"),
      exitCode: null,
      signal: null,
      stdoutBytes,
      stderrBytes,
      capturedBytes: Math.min(stdoutBytes + stderrBytes, maxOutputBytes),
      timeoutMs,
      maxOutputBytes,
      ...extra,
    });
    const signalTree = (signal) => {
      if (!child?.pid) return;
      try {
        if (process.platform !== "win32") process.kill(-child.pid, signal);
        else child.kill(signal);
      } catch (error) {
        if (error.code !== "ESRCH") child.kill(signal);
      }
    };
    const terminate = () => {
      if (!child || forceTimer || settleTimer) return;
      signalTree("SIGTERM");
      forceTimer = setTimeout(() => signalTree("SIGKILL"), 250);
      settleTimer = setTimeout(() => {
        signalTree("SIGKILL");
        child.stdout?.destroy();
        child.stderr?.destroy();
        const cause = terminationCause;
        finish({
          ...processResult({ signal: "SIGKILL" }),
          cause,
          message:
            cause === "timeout"
              ? `ProductShape operation exceeded ${timeoutMs} ms.`
              : `ProductShape output exceeded ${maxOutputBytes} combined bytes.`,
        });
      }, 750);
    };
    const timer = setTimeout(() => {
      terminationCause ??= "timeout";
      terminate();
    }, timeoutMs);
    try {
      child = spawn(command, args, {
        cwd,
        shell: false,
        detached: process.platform !== "win32",
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      finish({
        cause: "spawn-failure",
        message: error.message,
        stdout: "",
        stderr: "",
        exitCode: null,
      });
      return;
    }
    const capture = (stream, chunks, kind) =>
      stream.on("data", (chunk) => {
        const bytes = chunk.length;
        if (kind === "stdout") stdoutBytes += bytes;
        else stderrBytes += bytes;
        if (
          terminationCause !== "output-overflow" &&
          stdoutBytes + stderrBytes <= maxOutputBytes
        )
          chunks.push(chunk);
        else if (!terminationCause) {
          terminationCause = "output-overflow";
          terminate();
        }
      });
    capture(child.stdout, stdout, "stdout");
    capture(child.stderr, stderr, "stderr");
    child.on("error", (error) => {
      spawnFailure = error;
    });
    child.on("close", (exitCode, signal) => {
      const captured = {
        ...processResult(),
        exitCode,
        signal: signal ?? null,
      };
      if (terminationCause === "timeout")
        finish({
          ...captured,
          cause: "timeout",
          message: `ProductShape operation exceeded ${timeoutMs} ms.`,
        });
      else if (terminationCause === "output-overflow")
        finish({
          ...captured,
          cause: "output-overflow",
          message: `ProductShape output exceeded ${maxOutputBytes} combined bytes.`,
        });
      else if (spawnFailure)
        finish({
          ...captured,
          cause: "spawn-failure",
          message: spawnFailure.message,
        });
      else if (exitCode !== 0)
        finish({
          ...captured,
          cause: "process-failure",
          message:
            captured.stderr.trim() ||
            `ProductShape exited ${exitCode ?? signal}.`,
        });
      else finish(captured);
    });
  });
}

function safeTarget(root, consumer) {
  const relativePath = relative(root, resolve(root, consumer));
  if (relativePath === "" || relativePath === ".") return ".";
  return relativePath.split(sep).join("/");
}
function validRequestRoot(root) {
  return typeof root === "string" && root.length > 0 && isAbsolute(root);
}
function validId(id) {
  return typeof id === "string" && ID_PATTERN.test(id);
}
function validConsumer(consumer) {
  return (
    typeof consumer === "string" &&
    consumer.length > 0 &&
    (consumer === "." ||
      (!isAbsolute(consumer) &&
        !consumer.includes("\\") &&
        !consumer
          .split("/")
          .some((part) => !part || part === "." || part === "..")))
  );
}
function positiveFinite(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
function isMetadata(item) {
  return (
    item &&
    typeof item === "object" &&
    !Array.isArray(item) &&
    typeof item.id === "string" &&
    typeof item.type === "string" &&
    typeof item.title === "string" &&
    typeof item.status === "string" &&
    typeof item.digest === "string" &&
    typeof item.path === "string" &&
    Array.isArray(item.outgoing) &&
    Array.isArray(item.incoming)
  );
}
function isContextRecord(item) {
  return (
    item &&
    typeof item === "object" &&
    !Array.isArray(item) &&
    typeof item.id === "string" &&
    typeof item.type === "string" &&
    typeof item.title === "string" &&
    typeof item.digest === "string" &&
    typeof item.file === "string"
  );
}
function isRelatedMetadata(item) {
  return (
    item &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    typeof item.type === "string" &&
    typeof item.title === "string" &&
    typeof item.digest === "string" &&
    typeof item.file === "string" &&
    !Object.hasOwn(item, "body")
  );
}
function isCitation(item) {
  return (
    item &&
    typeof item === "object" &&
    REFERENCE_STATES.has(item.status) &&
    typeof item.id === "string" &&
    typeof item.digest === "string"
  );
}
function isUnknownId(result, id) {
  const message = result?.message ?? result?.process?.stderr ?? "";
  return (
    result?.cause === "process-failure" &&
    /unknown artifact id/i.test(message) &&
    message.includes(id)
  );
}
function invalidRequest(operation, message) {
  return {
    ...baseOutcome(operation, null),
    availability: "unavailable",
    cause: "invalid-request",
    message,
    coverage: { checked: 0, empty: true },
  };
}
function unavailable(availability, cause, message, extra = {}) {
  return {
    ...baseOutcome("provider", null),
    availability,
    cause,
    message,
    ...extra,
    coverage: { checked: 0, empty: true },
  };
}
function operationFailure(operation, provider, cause, message, processResult) {
  return {
    ...baseOutcome(operation, provider),
    cause,
    message: boundedDiagnostic(message),
    ...(processResult ? { process: publicProcess(processResult) } : {}),
    coverage: { checked: 0, empty: true },
  };
}
function unsupportedSchemaFailure(operation, provider, message) {
  return {
    ...operationFailure(operation, provider, "unsupported-schema", message),
    availability: "unsupported",
  };
}
function missingResult(operation, provider, id, process) {
  return {
    ...baseOutcome(operation, provider),
    referenceState: "missing",
    cause: "unknown-id",
    message: `ProductShape baseline does not contain '${id}'.`,
    process: publicProcess(process),
    coverage: { checked: 1, empty: false },
  };
}
function baseOutcome(operation, provider) {
  return {
    schema: PRODUCT_PROVIDER_SCHEMA,
    operation,
    availability: provider?.packageVersion ? "available" : "unavailable",
    packageVersion: provider?.packageVersion ?? null,
  };
}

function publicProcess(processResult) {
  if (!processResult) return undefined;
  const metadata = { ...processResult };
  delete metadata.stdout;
  delete metadata.stderr;
  const diagnostic = boundedDiagnostic(processResult.stderr);
  const message = boundedDiagnostic(processResult.message);
  return {
    ...metadata,
    ...(diagnostic ? { stderr: diagnostic } : {}),
    ...(message ? { message } : {}),
  };
}

function boundedDiagnostic(value) {
  if (typeof value !== "string") return value;
  const limit = 2_048;
  if (Buffer.byteLength(value) <= limit) return value;
  const truncated = Buffer.from(value, "utf8")
    .subarray(0, limit - Buffer.byteLength("…"))
    .toString("utf8")
    .replace(/\uFFFD$/u, "");
  return `${truncated}…`;
}

function setSerializedEnvelopeBytes(outcome) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const bytes = Buffer.byteLength(JSON.stringify(outcome));
    if (outcome.coverage.bytes === bytes) return bytes;
    outcome.coverage.bytes = bytes;
  }
  return Buffer.byteLength(JSON.stringify(outcome));
}

async function findQualifiedPackageMetadata(cliPath) {
  let directory = resolve(cliPath, "..");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = resolve(directory, "package.json");
    try {
      const metadata = JSON.parse(await readFile(candidate, "utf8"));
      if (metadata.name === "@prodshape/cli") return candidate;
    } catch {
      /* Continue toward the package root. */
    }
    const parent = resolve(directory, "..");
    if (parent === directory) break;
    directory = parent;
  }
  return null;
}
