import { createHash } from "node:crypto";
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
} from "node:fs";
import {
  lstat,
  mkdir,
  open,
  readdir,
  rename,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import {
  parseArtifactMarkdown,
  validateParsedArtifact,
  validateProjectConfig,
  validateRelationships,
  qualifyIdentity,
  applicabilityFor,
  CONTRACT_VERSION,
  CURRENT_STATUSES,
  RELATIONSHIPS,
} from "./index.mjs";
import { computeArchitectureDigestV1 } from "./citations/digest-v1.mjs";
import {
  createSourceExclusionMatcher,
  DEFAULT_SOURCE_EXCLUSIONS,
} from "./source-exclusions.mjs";
import {
  appendVerifiedSourceBytes,
  clearVerifiedSourceCapture,
  createVerifiedSourceByteCollector,
  createVerifiedSourceCapture,
} from "./verified-source-capture.mjs";

const CACHE_VERSION = 2;
const CITATION_REFERENCES_VERSION = 1;
const CITATION_REFERENCE_PARSER_VERSION =
  "arcshape-native-citation-locations-v1";
const GRAPH_COMPILER_VERSION = "a03-2";
const SOURCE_CHECK_BATCH_SIZE = 32;
const DEFAULT_EXCLUDED_SUBTREES = DEFAULT_SOURCE_EXCLUSIONS.filter((pattern) =>
  /\/\*\*(?:\/\*)?$/.test(pattern),
).map((pattern) => pattern.replace(/\/\*\*(?:\/\*)?$/, ""));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
function architectureDigestFromRawBytes(bytes, rawHash) {
  return bytes.indexOf(0x0d) === -1
    ? `sha256-v1:${rawHash}`
    : computeArchitectureDigestV1(bytes);
}
const slash = (value) => value.split(sep).join("/");
// Cache identity is based on the exact bytes and role assignment. Classification
// is derived during compilation and can be reused only after this identity matches.
function inventoryIdentity(inventory) {
  return inventory.map(({ path, bytes, rawDigest, roles }) => ({
    path,
    bytes,
    rawDigest,
    roles,
  }));
}
function scopeFingerprint(scope) {
  const identity = {
    roots: { architecture: scope.roots, consumer: scope.consumerRoots },
    config: scope.config,
    compiler: GRAPH_COMPILER_VERSION,
    contract: CONTRACT_VERSION,
  };
  if (
    scope.supplementaryRoots?.length ||
    scope.supplementaryFiles?.length ||
    scope.blockedSupplementaryPaths?.length
  )
    identity.supplementary = {
      roots: scope.supplementaryRoots,
      files: scope.supplementaryFiles,
      blocked: scope.blockedSupplementaryPaths,
    };
  return sha256(Buffer.from(JSON.stringify(identity)));
}
function referenceIdentity(value) {
  if (typeof value === "string")
    return value.includes(":") ? value : `arcshape:${value}`;
  if (value && typeof value === "object") {
    if (typeof value.provider === "string" && typeof value.id === "string")
      return qualifyIdentity(value.provider, value.id);
    if (typeof value.id === "string") return referenceIdentity(value.id);
  }
  return undefined;
}
export function isPathWithin(
  root,
  path,
  pathApi = { relative, isAbsolute, sep },
) {
  return isRelativePathWithin(pathApi.relative(root, path), pathApi);
}

function isRelativePathWithin(rel, pathApi = { isAbsolute, sep }) {
  const separator = pathApi.sep ?? sep;
  return (
    !pathApi.isAbsolute(rel) &&
    (rel === "" || (rel !== ".." && !rel.startsWith(`..${separator}`)))
  );
}
const inside = (root, path) => isPathWithin(root, path);

function canonicalPathWithin(root, path) {
  if (sep !== "/") return inside(root, path);
  if (root === sep) return path.startsWith(sep);
  const prefix = root.endsWith(sep) ? root : `${root}${sep}`;
  return path === root || path.startsWith(prefix);
}

function containedPathPlan(root, path) {
  const absolute = resolve(path);
  const relativePath = relative(root, absolute);
  if (!isRelativePathWithin(relativePath)) throw new Error("PATH_ESCAPE");
  const components = relativePath.split(sep).filter(Boolean);
  const componentPaths = [];
  let current = root;
  for (const component of components) {
    current = current.endsWith(sep)
      ? `${current}${component}`
      : `${current}${sep}${component}`;
    componentPaths.push(current);
  }
  return { absolute, componentPaths };
}

const usePortableSyncRealpath =
  process.platform === "linux" &&
  !process.report?.getReport?.()?.header?.glibcVersionRuntime;

function realpathSyncForResolver(path) {
  // Node's native realpath requires /proc on musl Linux; keep the portable
  // implementation there instead of retrying and potentially hiding an I/O error.
  return usePortableSyncRealpath
    ? realpathSync(path)
    : realpathSync.native(path);
}

// Windows file IDs can exceed Number's exact integer range; identity checks
// must compare the exact descriptor and path values on that platform.
const useBigIntFileIdentity = process.platform === "win32";

function lstatForIdentity(path) {
  return useBigIntFileIdentity ? lstat(path, { bigint: true }) : lstat(path);
}

function lstatSyncForIdentity(path) {
  return useBigIntFileIdentity
    ? lstatSync(path, { bigint: true })
    : lstatSync(path);
}

function fstatSyncForIdentity(descriptor) {
  return useBigIntFileIdentity
    ? fstatSync(descriptor, { bigint: true })
    : fstatSync(descriptor);
}

async function resolveContainedPath(
  root,
  path,
  { rejectSymlinks = false, observeComponent } = {},
) {
  const plan = containedPathPlan(root, path);
  let realPath = root;
  let info = await lstatForIdentity(root);
  let targetInfo = info;
  observeComponent?.(root, root, info, info);
  for (const [index, current] of plan.componentPaths.entries()) {
    try {
      info = await lstatForIdentity(current);
    } catch (error) {
      if (error.code === "ENOENT")
        return { absolute: plan.absolute, realPath: null, info: null };
      throw error;
    }
    if (info.isSymbolicLink()) {
      if (rejectSymlinks) throw new Error("PATH_SYMLINK");
    }
    realPath = await realpath(current);
    if (!canonicalPathWithin(root, realPath)) throw new Error("PATH_ESCAPE");
    targetInfo = await lstatForIdentity(realPath);
    observeComponent?.(current, realPath, info, targetInfo);
    if (index < plan.componentPaths.length - 1) {
      if (!targetInfo.isDirectory()) throw new Error("PATH_NOT_DIRECTORY");
    }
  }
  return { absolute: plan.absolute, realPath, info, targetInfo };
}

// Resolving and checking every ancestor before and after the read detects
// ordinary path replacement. It does not claim an atomic filesystem snapshot.
async function readContainedBytes(root, path, options = {}) {
  const before = await resolveContainedPath(root, path, options);
  if (!before.info || !before.targetInfo?.isFile() || !before.realPath)
    throw new Error("PATH_MISSING_OR_NOT_FILE");
  // Open the canonical target without following a replacement symlink. On
  // POSIX, nonblocking open also lets fstat reject a raced-in FIFO instead of
  // waiting forever for a writer. Windows keeps Node's portable string mode;
  // the descriptor type and before/after identity checks still apply there.
  const flags =
    process.platform === "win32"
      ? "r"
      : fsConstants.O_RDONLY |
        (fsConstants.O_NONBLOCK ?? 0) |
        (fsConstants.O_NOFOLLOW ?? 0);
  const handle = await open(before.realPath, flags);
  let bytes;
  let opened;
  try {
    opened = useBigIntFileIdentity
      ? await handle.stat({ bigint: true })
      : await handle.stat();
    if (!opened.isFile()) throw new Error("PATH_NOT_FILE");
    if (
      opened.dev !== before.targetInfo.dev ||
      opened.ino !== before.targetInfo.ino
    )
      throw new Error("PATH_CHANGED_DURING_READ");
    bytes = await handle.readFile();
  } finally {
    await handle.close();
  }
  const after = await resolveContainedPath(root, path, options);
  if (
    after.realPath !== before.realPath ||
    !after.targetInfo ||
    after.targetInfo.dev !== opened.dev ||
    after.targetInfo.ino !== opened.ino
  )
    throw new Error("PATH_CHANGED_DURING_READ");
  return bytes;
}

function resolveContainedPathSync(
  root,
  path,
  { rejectSymlinks = false, observeComponent } = {},
) {
  const plan = containedPathPlan(root, path);
  let realPath = root;
  let info = lstatSyncForIdentity(root);
  let targetInfo = info;
  observeComponent?.(root, root, info, info);
  for (const [index, current] of plan.componentPaths.entries()) {
    try {
      info = lstatSyncForIdentity(current);
    } catch (error) {
      if (error.code === "ENOENT")
        return { absolute: plan.absolute, realPath: null, info: null };
      throw error;
    }
    if (info.isSymbolicLink() && rejectSymlinks)
      throw new Error("PATH_SYMLINK");
    realPath = realpathSyncForResolver(current);
    if (!canonicalPathWithin(root, realPath)) throw new Error("PATH_ESCAPE");
    targetInfo = lstatSyncForIdentity(realPath);
    observeComponent?.(current, realPath, info, targetInfo);
    if (index < plan.componentPaths.length - 1 && !targetInfo.isDirectory())
      throw new Error("PATH_NOT_DIRECTORY");
  }
  return { absolute: plan.absolute, realPath, info, targetInfo };
}

// The standalone CLI can opt into this blocking reader for inventory loads.
// Public library callers keep the asynchronous reader by default.
function readContainedBytesSync(root, path, options = {}) {
  const before = resolveContainedPathSync(root, path, options);
  if (!before.info || !before.targetInfo?.isFile() || !before.realPath)
    throw new Error("PATH_MISSING_OR_NOT_FILE");
  const flags =
    process.platform === "win32"
      ? "r"
      : fsConstants.O_RDONLY |
        (fsConstants.O_NONBLOCK ?? 0) |
        (fsConstants.O_NOFOLLOW ?? 0);
  const descriptor = openSync(before.realPath, flags);
  let bytes;
  let opened;
  try {
    opened = fstatSyncForIdentity(descriptor);
    if (!opened.isFile()) throw new Error("PATH_NOT_FILE");
    if (
      opened.dev !== before.targetInfo.dev ||
      opened.ino !== before.targetInfo.ino
    )
      throw new Error("PATH_CHANGED_DURING_READ");
    bytes = readFileSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
  const after = resolveContainedPathSync(root, path, options);
  if (
    after.realPath !== before.realPath ||
    !after.targetInfo ||
    after.targetInfo.dev !== opened.dev ||
    after.targetInfo.ino !== opened.ino
  )
    throw new Error("PATH_CHANGED_DURING_READ");
  return bytes;
}

// Only the private synchronous query transaction uses this attempt-local
// observation. An unsupported topology is retried using the complete reader.
function createInventoryLineage() {
  const directories = new Map();
  const maxDirectories = 20_000;
  let unsupported = process.platform === "win32";
  let changed = false;
  function observeComponent(path, canonical, info, target) {
    if (info.isSymbolicLink() || path !== canonical) {
      unsupported = true;
      return;
    }
    if (!target.isDirectory()) return;
    const previous = directories.get(path);
    if (previous) {
      if (previous.dev !== target.dev || previous.ino !== target.ino)
        changed = true;
    } else if (directories.size >= maxDirectories) {
      unsupported = true;
    } else {
      directories.set(path, { dev: target.dev, ino: target.ino });
    }
  }
  function resolvePath(root, path, options = {}) {
    try {
      return resolveContainedPathSync(root, path, {
        ...options,
        observeComponent,
      });
    } catch (error) {
      unsupported = true;
      throw error;
    }
  }
  function readBytes(root, path) {
    const before = resolvePath(root, path);
    if (!before.info || !before.targetInfo?.isFile() || !before.realPath) {
      changed = true;
      throw new Error("PATH_MISSING_OR_NOT_FILE");
    }
    const flags =
      fsConstants.O_RDONLY |
      (fsConstants.O_NONBLOCK ?? 0) |
      (fsConstants.O_NOFOLLOW ?? 0);
    let descriptor;
    try {
      descriptor = openSync(before.realPath, flags);
    } catch (error) {
      if (["ENOENT", "ENOTDIR", "ELOOP"].includes(error.code)) changed = true;
      throw error;
    }
    let opened;
    let bytes;
    try {
      opened = fstatSyncForIdentity(descriptor);
      if (!opened.isFile()) {
        changed = true;
        throw new Error("PATH_NOT_FILE");
      }
      if (
        opened.dev !== before.targetInfo.dev ||
        opened.ino !== before.targetInfo.ino
      ) {
        changed = true;
        throw new Error("PATH_CHANGED_DURING_READ");
      }
      bytes = readFileSync(descriptor);
    } finally {
      closeSync(descriptor);
    }
    try {
      const canonical = realpathSyncForResolver(path);
      const leaf = lstatSyncForIdentity(path);
      const target = lstatSyncForIdentity(canonical);
      if (leaf.isSymbolicLink()) unsupported = true;
      if (
        !canonicalPathWithin(root, canonical) ||
        canonical !== before.realPath ||
        !target.isFile() ||
        (!leaf.isSymbolicLink() &&
          (leaf.dev !== opened.dev || leaf.ino !== opened.ino)) ||
        target.dev !== opened.dev ||
        target.ino !== opened.ino
      )
        throw new Error("PATH_CHANGED_DURING_READ");
    } catch (error) {
      changed = true;
      throw error;
    }
    return bytes;
  }
  function confirm() {
    for (const [path, expected] of directories) {
      try {
        const info = lstatSyncForIdentity(path);
        if (
          info.isSymbolicLink() ||
          !info.isDirectory() ||
          info.dev !== expected.dev ||
          info.ino !== expected.ino ||
          realpathSyncForResolver(path) !== path
        )
          changed = true;
      } catch {
        changed = true;
      }
    }
    return { changed, unsupported };
  }
  return { resolvePath, readBytes, confirm };
}

// Private comparison path for the bounded async lineage experiment. The CLI
// continues to select createInventoryLineage; this mode is test-only.
function createAsyncInventoryLineage() {
  const directories = new Map();
  const maxDirectories = 20_000;
  const supported =
    process.platform === "linux" &&
    Boolean(process.report?.getReport()?.header?.glibcVersionRuntime);
  let unsupported = !supported;
  let changed = false;
  function observeComponent(path, canonical, info, target) {
    if (info.isSymbolicLink() || path !== canonical) {
      unsupported = true;
      return;
    }
    if (!target.isDirectory()) return;
    const previous = directories.get(path);
    if (previous) {
      if (previous.dev !== target.dev || previous.ino !== target.ino)
        changed = true;
    } else if (directories.size >= maxDirectories) {
      unsupported = true;
    } else {
      directories.set(path, { dev: target.dev, ino: target.ino });
    }
  }
  async function resolvePath(root, path, options = {}) {
    try {
      return await resolveContainedPath(root, path, {
        ...options,
        observeComponent,
      });
    } catch (error) {
      unsupported = true;
      throw error;
    }
  }
  async function readBytes(root, path) {
    const before = await resolvePath(root, path);
    if (!before.info || !before.targetInfo?.isFile() || !before.realPath) {
      changed = true;
      throw new Error("PATH_MISSING_OR_NOT_FILE");
    }
    const flags =
      fsConstants.O_RDONLY |
      (fsConstants.O_NONBLOCK ?? 0) |
      (fsConstants.O_NOFOLLOW ?? 0);
    let handle;
    try {
      handle = await open(before.realPath, flags);
    } catch (error) {
      if (["ENOENT", "ENOTDIR", "ELOOP"].includes(error.code)) changed = true;
      throw error;
    }
    let opened;
    let bytes;
    try {
      opened = useBigIntFileIdentity
        ? await handle.stat({ bigint: true })
        : await handle.stat();
      if (!opened.isFile()) {
        changed = true;
        throw new Error("PATH_NOT_FILE");
      }
      if (
        opened.dev !== before.targetInfo.dev ||
        opened.ino !== before.targetInfo.ino
      ) {
        changed = true;
        throw new Error("PATH_CHANGED_DURING_READ");
      }
      bytes = await handle.readFile();
    } finally {
      await handle.close();
    }
    try {
      const canonical = await realpath(path);
      const leaf = await lstatForIdentity(path);
      const target = await lstatForIdentity(canonical);
      if (leaf.isSymbolicLink()) unsupported = true;
      if (
        !canonicalPathWithin(root, canonical) ||
        canonical !== before.realPath ||
        !target.isFile() ||
        (!leaf.isSymbolicLink() &&
          (leaf.dev !== opened.dev || leaf.ino !== opened.ino)) ||
        target.dev !== opened.dev ||
        target.ino !== opened.ino
      )
        throw new Error("PATH_CHANGED_DURING_READ");
    } catch (error) {
      changed = true;
      throw error;
    }
    return bytes;
  }
  async function confirm() {
    for (const [path, expected] of directories) {
      try {
        const info = await lstatForIdentity(path);
        if (
          info.isSymbolicLink() ||
          !info.isDirectory() ||
          info.dev !== expected.dev ||
          info.ino !== expected.ino ||
          (await realpath(path)) !== path
        )
          changed = true;
      } catch {
        changed = true;
      }
    }
    return { changed, unsupported };
  }
  return { resolvePath, readBytes, confirm, supported };
}

function parseArgs(args) {
  const values = new Map();
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (!key.startsWith("--")) throw new Error(`Unexpected argument '${key}'.`);
    if (key === "--check") {
      values.set(key, [true]);
      continue;
    }
    const value = args[i + 1];
    if (!value || value.startsWith("--"))
      throw new Error(`Option '${key}' requires a value.`);
    values.set(key, [...(values.get(key) ?? []), value]);
    i++;
  }
  return values;
}

async function loadProjectScopeWithInventoryReader(
  root,
  options,
  readInventoryBytes,
  resolveTraversalPath = resolveContainedPath,
  sourceByteCollector,
  orderedInventoryReads = false,
) {
  root = await realpath(root);
  const configPath = resolve(root, ".arcshape/config.yaml");
  let config = { schema: "arcshape/v1" };
  let configRawDigest = null;
  const configDiagnostics = [];
  const traversalDiagnostics = [];
  try {
    const configFile = await resolveContainedPath(root, configPath, {
      rejectSymlinks: true,
    });
    if (configFile.info) {
      const configSource = await readContainedBytes(root, configPath, {
        rejectSymlinks: true,
      });
      configRawDigest = `sha256:${sha256(configSource)}`;
      const yaml = await import("js-yaml");
      config = yaml.load(configSource.toString("utf8"), {
        schema: yaml.JSON_SCHEMA,
      });
    }
  } catch (error) {
    configDiagnostics.push({
      code: "PROJECT_CONFIG_PATH_UNSAFE",
      file: ".arcshape/config.yaml",
      field: "path",
      message: `Project configuration could not be read safely (${error.message}).`,
    });
  }
  configDiagnostics.push(
    ...validateProjectConfig(config, { file: configPath }),
  );
  if (configDiagnostics.length)
    return {
      root,
      config,
      configPath,
      configRawDigest,
      configDiagnostics,
      traversalDiagnostics,
      files: [],
      inventory: [],
    };
  const normalizeRoots = (values) => {
    const normalized = new Set();
    for (const value of values) {
      const path = typeof value === "string" ? slash(value) : "";
      if (
        typeof value !== "string" ||
        !value.trim() ||
        isAbsolute(value) ||
        isAbsolute(path)
      ) {
        traversalDiagnostics.push({
          code: "SOURCE_ROOT_ESCAPE",
          file: typeof value === "string" ? value : ".arcshape/config.yaml",
          field: "path",
          message:
            "Configured source roots must be non-empty repository-relative paths.",
        });
        continue;
      }
      let end = path.length;
      while (end > 0 && path[end - 1] === "/") end -= 1;
      const rootPath = path.slice(0, end).replace(/^\.\//, "");
      if (!rootPath) {
        traversalDiagnostics.push({
          code: "SOURCE_ROOT_ESCAPE",
          file: value,
          field: "path",
          message:
            "Configured source roots must be non-empty repository-relative paths.",
        });
        continue;
      }
      normalized.add(rootPath);
    }
    return [...normalized].sort((a, b) => a.localeCompare(b, "en"));
  };
  const roots = normalizeRoots(
    options.roots?.length
      ? options.roots
      : (config["architecture-roots"] ?? [
          await implicitReaderRoot(root, options.readerDocsDir),
        ]),
  );
  const configuredConsumerRoots = normalizeRoots(
    config["consumer-roots"] ?? ["docs", "openspec"],
  );
  const supplementaryRoots = normalizeRoots(options.supplementaryRoots ?? []);
  const supplementaryFiles = normalizeSourceFiles(
    options.supplementaryFiles ?? [],
    traversalDiagnostics,
  );
  const consumerWalkRoots = normalizeRoots([
    ...configuredConsumerRoots,
    ...supplementaryRoots,
  ]);
  const matcher = createSourceExclusionMatcher(config);
  const excludedSubtrees = [
    ...(Array.isArray(config.exclusions) ? config.exclusions : [])
      .filter(
        (pattern) => typeof pattern === "string" && !pattern.startsWith("!"),
      )
      .filter((pattern) => /\/\*\*(?:\/\*)?$/.test(pattern))
      .map((pattern) => pattern.replace(/\/\*\*(?:\/\*)?$/, "")),
  ];
  const isNormalizedPosixPath = (path) =>
    typeof path === "string" &&
    path.length > 0 &&
    !path.startsWith("/") &&
    !path.includes("\\") &&
    path.split("/").every((part) => part && part !== "." && part !== "..");
  const useDefaultExclusionPrefixChecks =
    sep === "/" &&
    [
      ...roots,
      ...configuredConsumerRoots,
      ...supplementaryRoots,
      ...supplementaryFiles,
    ].every(isNormalizedPosixPath);
  const isExcluded = (path) => {
    if (matcher.ignores(path)) return true;
    const usePrefixChecksForPath =
      useDefaultExclusionPrefixChecks && isNormalizedPosixPath(path);
    return (
      DEFAULT_EXCLUDED_SUBTREES.some((excludedRoot) =>
        usePrefixChecksForPath
          ? path === excludedRoot || path.startsWith(`${excludedRoot}/`)
          : inside(excludedRoot, path),
      ) ||
      excludedSubtrees.some(
        (excludedRoot) => path === excludedRoot || inside(excludedRoot, path),
      )
    );
  };
  const blockedSupplementaryPaths = new Set();
  const isSupplementarySelection = (path) =>
    supplementaryFiles.includes(path) ||
    supplementaryRoots.some((selection) => inside(selection, path));
  const consumerRoots = consumerWalkRoots;
  const files = new Map();
  const visited = new Set();
  const directoryAliases = new Map();
  const resolvedRoots = { architecture: [], consumer: [] };
  const roleContains = (role, path) =>
    resolvedRoots[role].some((sourceRoot) => inside(sourceRoot, path));
  function traversalFailure(code, path, message) {
    traversalDiagnostics.push({
      code,
      file: slash(relative(root, path)),
      field: "path",
      message,
    });
  }
  async function visit(current, role, ancestry = []) {
    let resolvedCurrent;
    try {
      resolvedCurrent = await resolveTraversalPath(root, current);
    } catch (error) {
      traversalFailure(
        error.message === "PATH_ESCAPE"
          ? "SOURCE_SYMLINK_ESCAPE"
          : "SOURCE_PATH_UNSAFE",
        current,
        `Source path could not be traversed safely (${error.message}).`,
      );
      return;
    }
    if (!resolvedCurrent.info) return;
    if (!resolvedCurrent.targetInfo.isDirectory()) {
      traversalFailure(
        "SOURCE_PATH_NOT_DIRECTORY",
        current,
        "Source root is not a directory.",
      );
      return;
    }
    const canonical = resolvedCurrent.realPath;
    if (!roleContains(role, canonical)) {
      traversalFailure(
        "SOURCE_SCOPE_ESCAPE",
        current,
        "A discovered path resolves outside every configured root for this source role.",
      );
      return;
    }
    if (ancestry.includes(canonical)) {
      traversalFailure(
        "SOURCE_SYMLINK_CYCLE",
        current,
        "Source directory symlink creates a traversal cycle.",
      );
      return;
    }
    const logical = slash(relative(root, resolve(current)));
    const alias = directoryAliases.get(canonical);
    if (alias && alias !== logical) {
      traversalFailure(
        "SOURCE_SYMLINK_ALIAS",
        current,
        `Source directory aliases '${alias}'; alias traversal is rejected.`,
      );
      return;
    }
    directoryAliases.set(canonical, logical);
    const visitKey = `${canonical}\0${role}`;
    if (visited.has(visitKey)) return;
    visited.add(visitKey);
    let entries;
    try {
      entries = await readdir(canonical, { withFileTypes: true });
    } catch (error) {
      traversalFailure(
        "SOURCE_DIRECTORY_READ_FAILED",
        current,
        `Source directory could not be read (${error.message}).`,
      );
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
    const candidates = entries.flatMap((entry) => {
      const path = resolve(current, entry.name);
      const rel = slash(relative(root, path));
      if (!isExcluded(rel)) return [{ entry, path }];
      if (isSupplementarySelection(rel))
        blockedSupplementaryPaths.add(entry.isDirectory() ? rel : rel);
      return [];
    });
    for (
      let start = 0;
      start < candidates.length;
      start += SOURCE_CHECK_BATCH_SIZE
    ) {
      const batch = candidates.slice(start, start + SOURCE_CHECK_BATCH_SIZE);
      const checked = await Promise.all(
        batch.map(async ({ path }) => {
          try {
            return { path, candidate: await resolveTraversalPath(root, path) };
          } catch (error) {
            return { path, error };
          }
        }),
      );
      // Promise.all preserves batch order. Keep all mutable traversal state and
      // recursive descent on this sequential owner so DFS diagnostics and
      // alias/cycle decisions stay stable.
      for (const { path, candidate, error } of checked) {
        if (error) {
          traversalFailure(
            error.message === "PATH_ESCAPE"
              ? "SOURCE_SYMLINK_ESCAPE"
              : "SOURCE_PATH_UNSAFE",
            path,
            `Source path could not be traversed safely (${error.message}).`,
          );
          continue;
        }
        if (!candidate.info) {
          traversalFailure(
            "SOURCE_CHANGED",
            path,
            "Source path disappeared during discovery.",
          );
          continue;
        }
        if (!roleContains(role, candidate.realPath)) {
          traversalFailure(
            candidate.info.isSymbolicLink()
              ? "SOURCE_SCOPE_ESCAPE"
              : "SOURCE_PATH_UNSAFE",
            path,
            "A discovered path resolves outside every configured root for this source role.",
          );
        } else if (candidate.targetInfo.isDirectory()) {
          await visit(path, role, [...ancestry, canonical]);
        } else if (candidate.targetInfo.isFile() && /\.md$/i.test(path))
          files.set(path, new Set([...(files.get(path) ?? []), role]));
      }
    }
  }
  const selectedRoots = [];
  for (const [role, values] of [
    ["architecture", roots],
    ["consumer", consumerWalkRoots],
  ])
    for (const value of values) {
      const path = resolve(root, value);
      if (!inside(root, path)) {
        traversalDiagnostics.push({
          code: "SOURCE_ROOT_ESCAPE",
          file: value,
          field: "path",
          message: "Source root escapes the repository.",
        });
        continue;
      }
      if (
        role === "consumer" &&
        supplementaryRoots.includes(value) &&
        isExcluded(value)
      ) {
        blockedSupplementaryPaths.add(value);
        continue;
      }
      let candidate;
      try {
        candidate = await resolveTraversalPath(root, path);
      } catch (error) {
        traversalFailure(
          error.message === "PATH_ESCAPE"
            ? "SOURCE_SYMLINK_ESCAPE"
            : "SOURCE_PATH_UNSAFE",
          path,
          `Configured source root could not be resolved safely (${error.message}).`,
        );
        continue;
      }
      if (!candidate.info) continue;
      if (!candidate.targetInfo.isDirectory()) {
        traversalFailure(
          "SOURCE_PATH_NOT_DIRECTORY",
          path,
          "Configured source root is not a directory.",
        );
        continue;
      }
      resolvedRoots[role].push(candidate.realPath);
      selectedRoots.push({ role, path });
    }
  for (const role of Object.keys(resolvedRoots))
    resolvedRoots[role] = [...new Set(resolvedRoots[role])];
  for (const { role, path } of selectedRoots) await visit(path, role);
  for (const sourcePath of supplementaryFiles) {
    const path = resolve(root, sourcePath);
    if (matcher.ignores(sourcePath)) {
      blockedSupplementaryPaths.add(sourcePath);
      continue;
    }
    try {
      const candidate = await resolveTraversalPath(root, path, {
        rejectSymlinks: true,
      });
      if (!candidate.info || !candidate.targetInfo?.isFile()) {
        traversalFailure(
          "SOURCE_PATH_NOT_FILE",
          path,
          "An explicit supplementary source is not a regular file.",
        );
        continue;
      }
      if (!candidate.realPath || !inside(root, candidate.realPath)) {
        traversalFailure(
          "SOURCE_SCOPE_ESCAPE",
          path,
          "An explicit supplementary source resolves outside the repository.",
        );
        continue;
      }
      files.set(path, new Set([...(files.get(path) ?? []), "consumer"]));
    } catch (error) {
      traversalFailure(
        error.message === "PATH_ESCAPE"
          ? "SOURCE_SYMLINK_ESCAPE"
          : "SOURCE_PATH_UNSAFE",
        path,
        `An explicit supplementary source could not be resolved safely (${error.message}).`,
      );
    }
  }
  resolvedRoots.consumer = [...new Set(resolvedRoots.consumer)];
  const ordered = [...files.keys()]
    .map((absolutePath) => ({
      absolutePath,
      path: slash(relative(root, absolutePath)),
    }))
    .sort((left, right) => left.path.localeCompare(right.path, "en"));
  const inventory = [];
  for (let start = 0; start < ordered.length; start += 32) {
    if (orderedInventoryReads) {
      const batch = await Promise.all(
        ordered.slice(start, start + 32).map(async ({ absolutePath, path }) => {
          try {
            return {
              absolutePath,
              path,
              bytes: await readInventoryBytes(root, absolutePath),
            };
          } catch (error) {
            return { absolutePath, path, error };
          }
        }),
      );
      for (const { absolutePath, path, bytes, error } of batch) {
        if (error) {
          traversalFailure(
            error.message === "PATH_ESCAPE"
              ? "SOURCE_SYMLINK_ESCAPE"
              : "SOURCE_CHANGED",
            absolutePath,
            `Source file could not be read safely (${error.message}).`,
          );
          continue;
        }
        const rawHash = sha256(bytes);
        const item = {
          path,
          bytes: bytes.length,
          digest: architectureDigestFromRawBytes(bytes, rawHash),
          rawDigest: `sha256:${rawHash}`,
          roles: [...files.get(absolutePath)].sort(),
          classification: files.get(absolutePath).has("architecture")
            ? "architecture-source"
            : "consumer-source",
        };
        if (sourceByteCollector && item.roles.length) {
          appendVerifiedSourceBytes(sourceByteCollector, item, bytes);
        }
        inventory.push(item);
      }
      continue;
    }
    const batch = await Promise.all(
      ordered.slice(start, start + 32).map(async ({ absolutePath, path }) => {
        let bytes;
        try {
          bytes = await readInventoryBytes(root, absolutePath);
        } catch (error) {
          traversalFailure(
            error.message === "PATH_ESCAPE"
              ? "SOURCE_SYMLINK_ESCAPE"
              : "SOURCE_CHANGED",
            absolutePath,
            `Source file could not be read safely (${error.message}).`,
          );
          return null;
        }
        const rawHash = sha256(bytes);
        const item = {
          path,
          bytes: bytes.length,
          digest: architectureDigestFromRawBytes(bytes, rawHash),
          rawDigest: `sha256:${rawHash}`,
          roles: [...files.get(absolutePath)].sort(),
          classification: files.get(absolutePath).has("architecture")
            ? "architecture-source"
            : "consumer-source",
        };
        if (sourceByteCollector && item.roles.length) {
          appendVerifiedSourceBytes(sourceByteCollector, item, bytes);
        }
        return item;
      }),
    );
    inventory.push(...batch.filter(Boolean));
  }
  return {
    root,
    config,
    configPath,
    configRawDigest,
    configDiagnostics,
    traversalDiagnostics,
    files: ordered
      .filter(({ absolutePath }) => files.get(absolutePath).has("architecture"))
      .map(({ absolutePath }) => absolutePath),
    inventory,
    roots,
    consumerRoots,
    supplementaryRoots,
    supplementaryFiles,
    blockedSupplementaryPaths: [...blockedSupplementaryPaths].sort((a, b) =>
      a.localeCompare(b, "en"),
    ),
  };
}

export async function loadProjectScope(root = process.cwd(), options = {}) {
  return loadProjectScopeWithInventoryReader(root, options, readContainedBytes);
}

async function loadProjectScopeForIndexBuild(root, options, collector) {
  return loadProjectScopeWithInventoryReader(
    root,
    options,
    readContainedBytes,
    resolveContainedPath,
    collector,
  );
}

async function loadProjectScopeForCLI(root, options, sourceByteCollector) {
  return loadProjectScopeWithInventoryReader(
    root,
    options,
    readContainedBytesSync,
    resolveContainedPathSync,
    sourceByteCollector,
  );
}

function normalizeSourceFiles(values, diagnostics) {
  if (!Array.isArray(values)) {
    diagnostics.push({
      code: "SOURCE_ROOT_INVALID",
      file: ".arcshape/config.yaml",
      field: "supplementaryFiles",
      message:
        "Explicit supplementary files must be a list of repository-relative paths.",
    });
    return [];
  }
  const selected = new Set();
  for (const value of values) {
    const path = typeof value === "string" ? slash(value) : "";
    if (
      typeof value !== "string" ||
      !path.trim() ||
      isAbsolute(value) ||
      isAbsolute(path) ||
      path.split("/").some((part) => !part || part === "." || part === "..") ||
      !/\.md$/i.test(path)
    ) {
      diagnostics.push({
        code: "SOURCE_ROOT_ESCAPE",
        file: typeof value === "string" ? value : ".arcshape/config.yaml",
        field: "supplementaryFiles",
        message:
          "Explicit supplementary files must be normalized repository-relative Markdown paths.",
      });
      continue;
    }
    selected.add(path);
  }
  return [...selected].sort((a, b) => a.localeCompare(b, "en"));
}

async function implicitReaderRoot(root, readerDocsDir) {
  if (!readerDocsDir) return "docs/architecture";
  try {
    const docsPath = await realpath(readerDocsDir);
    const docsRelative = relative(root, docsPath).split(sep).join("/");
    return docsRelative &&
      docsRelative !== ".." &&
      !docsRelative.startsWith("../")
      ? docsRelative
      : "docs/architecture";
  } catch {
    return "docs/architecture";
  }
}

export async function readScopedSource(scope, item, internalOptions = {}) {
  if (!scope?.root || !item?.path || !Array.isArray(item.roles))
    throw new Error("SOURCE_SCOPE_INVALID");
  const resolvePath =
    internalOptions.inventoryReadMode === "sync"
      ? resolveContainedPathSync
      : resolveContainedPath;
  const readBytes =
    internalOptions.inventoryReadMode === "sync"
      ? readContainedBytesSync
      : readContainedBytes;
  const sourcePath = slash(item.path);
  if (
    createSourceExclusionMatcher(scope.config).ignores(sourcePath) ||
    DEFAULT_EXCLUDED_SUBTREES.some((excludedRoot) =>
      inside(excludedRoot, sourcePath),
    )
  )
    throw new Error("SOURCE_SCOPE_EXCLUDED");
  const path = resolve(scope.root, item.path);
  const source = await resolvePath(scope.root, path);
  if (!source.info || !source.targetInfo?.isFile() || !source.realPath)
    throw new Error("SOURCE_MISSING_OR_NOT_FILE");
  const roleRoots = [
    ...(item.roles.includes("architecture") ? (scope.roots ?? []) : []),
    ...(item.roles.includes("consumer") ? (scope.consumerRoots ?? []) : []),
  ];
  let allowed =
    item.roles.includes("consumer") &&
    (scope.supplementaryFiles ?? []).includes(item.path);
  for (const rootPath of roleRoots) {
    const rootTarget = await resolvePath(
      scope.root,
      resolve(scope.root, rootPath),
    );
    if (
      rootTarget.realPath &&
      rootTarget.targetInfo?.isDirectory() &&
      inside(rootTarget.realPath, source.realPath)
    ) {
      allowed = true;
      break;
    }
  }
  if (!allowed) throw new Error("SOURCE_SCOPE_ESCAPE");
  const bytes = await readBytes(scope.root, path);
  if (item.rawDigest && `sha256:${sha256(bytes)}` !== item.rawDigest)
    throw new Error("SOURCE_CHANGED");
  return bytes;
}

// Repository evidence may live outside architecture and consumer roots. It is
// still read through the graph owner's canonical-root, descriptor-safe reader.
export async function readRepositoryEvidence(scope, relativePath) {
  if (
    !scope?.root ||
    typeof relativePath !== "string" ||
    !relativePath.trim() ||
    isAbsolute(relativePath) ||
    relativePath
      .split(/[\\/]/)
      .some((part) => part === ".." || part === "." || part === "")
  )
    throw new Error("EVIDENCE_PATH_INVALID");
  const path = resolve(scope.root, relativePath);
  if (!inside(scope.root, path)) throw new Error("EVIDENCE_PATH_ESCAPE");
  return readContainedBytes(scope.root, path, { rejectSymlinks: true });
}

function buildGraphSnapshot(
  scope,
  artifacts,
  inventory,
  bodyRanges,
  initialDiagnostics = [],
  sourceDigests = new Map(),
) {
  const diagnostics = [...initialDiagnostics];
  const inventoryByPath = new Map(inventory.map((item) => [item.path, item]));
  const byId = new Map();
  for (const artifact of artifacts) {
    if (byId.has(artifact.id))
      diagnostics.push({
        code: "ARTIFACT_ID_DUPLICATE",
        file: artifact.file,
        field: "id",
        message: `Duplicate local artifact ID '${artifact.id}'.`,
      });
    else byId.set(artifact.id, artifact);
  }
  diagnostics.push(...validateRelationships(artifacts));
  if (diagnostics.length) return { graph: null, diagnostics, scope };
  const nodes = artifacts
    .map((artifact) => ({
      id: qualifyIdentity("arcshape", artifact.id),
      localId: artifact.id,
      type: artifact.type,
      title: artifact.title,
      summary: artifact.summary,
      status: artifact.status,
      section: artifact["arc42-section"],
      source: artifact.file,
      sourceDigest:
        sourceDigests.get(artifact.file) ??
        inventoryByPath.get(artifact.file)?.digest,
      fieldLines: artifact.fieldLines,
      bodyByteRange: bodyRanges.get(artifact.file),
      applicability: {
        appliesTo: applicabilityFor(artifact, "applies-to"),
        decidesFor: applicabilityFor(artifact, "decides-for"),
      },
      metadata: artifact,
    }))
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
  const edges = [];
  const add = (
    from,
    to,
    relation,
    source,
    field,
    authored = true,
    details = {},
  ) => edges.push({ from, to, relation, source, field, authored, ...details });
  for (const artifact of artifacts) {
    const from = qualifyIdentity("arcshape", artifact.id);
    const addRefs = (
      field,
      values,
      inverse = RELATIONSHIPS[field]?.inverse,
      details = {},
    ) => {
      if (values === undefined) return;
      for (const value of Array.isArray(values) ? values : [values]) {
        if (value === "*") continue;
        const target = referenceIdentity(value);
        const fieldLine =
          artifact.fieldLines?.[field] ??
          artifact.fieldLines?.[field.split(".")[0]];
        add(from, target, field, artifact.file, field, true, {
          ...(fieldLine ? { line: fieldLine } : {}),
          ...details,
        });
        if (inverse)
          add(target, from, inverse, artifact.file, field, false, {
            ...(fieldLine ? { line: fieldLine } : {}),
            ...details,
          });
      }
    };
    for (const field of Object.keys(RELATIONSHIPS)) {
      if (["source", "destination", "relationship"].includes(field)) continue;
      if (artifact[field] !== undefined) addRefs(field, artifact[field]);
    }
    for (const field of ["source", "destination"])
      if (artifact[field])
        addRefs(field, artifact[field].element, RELATIONSHIPS[field].inverse, {
          endpoint: field,
          endpointPart: "element",
        });
    for (const field of ["source", "destination"]) {
      const endpoint = artifact[field];
      if (endpoint?.interface)
        addRefs(`${field}.interface`, endpoint.interface, "connections", {
          endpoint: field,
          endpointPart: "interface",
        });
    }
    for (const [index, step] of (artifact.steps ?? []).entries())
      addRefs(
        "relationship",
        step.relationship,
        RELATIONSHIPS.relationship.inverse,
        {
          field: "steps[].relationship",
          line: artifact.fieldLines?.steps,
          order: step.order,
          direction: step.direction ?? "source-to-destination",
          index,
        },
      );
  }
  edges.sort((a, b) =>
    `${a.from}\0${a.relation}\0${a.to}\0${a.source}\0${a.field}\0${a.authored}`.localeCompare(
      `${b.from}\0${b.relation}\0${b.to}\0${b.source}\0${b.field}\0${b.authored}`,
      "en",
    ),
  );
  const globalRules = nodes.flatMap((node) =>
    ["applies-to", "decides-for"].flatMap((field) => {
      const applicability =
        node.applicability[field === "applies-to" ? "appliesTo" : "decidesFor"];
      return applicability.state === "explicit-global"
        ? [{ id: node.id, field, source: node.source }]
        : [];
    }),
  );
  const graph = {
    schema: "arcshape/graph-v1",
    compilerVersion: GRAPH_COMPILER_VERSION,
    contractVersion: CONTRACT_VERSION,
    scopeFingerprint: scopeFingerprint(scope),
    inventoryFingerprint: sha256(
      Buffer.from(JSON.stringify(inventoryIdentity(inventory))),
    ),
    roots: { architecture: scope.roots, consumer: scope.consumerRoots },
    inventory,
    nodes,
    edges,
    globalRules,
  };
  return { graph: diagnostics.length ? null : graph, diagnostics, scope };
}

export function compileArchitectureGraphFromSources(scope, sourceEntries) {
  const diagnostics = [
    ...scope.configDiagnostics,
    ...(scope.traversalDiagnostics ?? []),
  ];
  if (diagnostics.length) return { graph: null, diagnostics, scope };
  const artifacts = [];
  const bodyRanges = new Map();
  const inventory = scope.inventory.map((item) => ({ ...item }));
  const inventoryByPath = new Map(inventory.map((item) => [item.path, item]));
  for (const item of inventory.filter((source) =>
    source.roles.includes("architecture"),
  )) {
    const path = item.path;
    const bytes = sourceEntries.get(path);
    if (
      !Buffer.isBuffer(bytes) ||
      bytes.length !== item.bytes ||
      `sha256:${sha256(bytes)}` !== item.rawDigest
    ) {
      diagnostics.push({
        code: "SOURCE_CHANGED",
        file: path,
        field: "source",
        message:
          "Architecture source bytes do not match the selected inventory snapshot.",
      });
      continue;
    }
    const source = bytes.toString("utf8");
    const parsed = parseArtifactMarkdown(source, path);
    if (!parsed.typed || !Object.hasOwn(parsed.metadata ?? {}, "type")) {
      const sourceInventory = inventoryByPath.get(parsed.file);
      if (sourceInventory) sourceInventory.classification = "untyped-source";
      diagnostics.push(
        ...parsed.diagnostics.filter(
          (item) => item.code !== "ARTIFACT_FRONTMATTER_MISSING",
        ),
      );
      continue;
    }
    const sourceInventory = inventoryByPath.get(parsed.file);
    if (sourceInventory) sourceInventory.classification = "typed-artifact";
    const relativeParts = path.split("/");
    const sectionPart = relativeParts
      .slice(0, -1)
      .find((part) => /^(0[1-9]|1[0-2])(?:-|$)/.test(part));
    const directorySection = sectionPart
      ? /^(0[1-9]|1[0-2])(?:-|$)/.exec(sectionPart)?.[1]
      : undefined;
    diagnostics.push(
      ...validateParsedArtifact(parsed, {
        file: parsed.file,
        ...(directorySection ? { containingSection: directorySection } : {}),
      }),
    );
    artifacts.push({
      ...parsed.metadata,
      file: parsed.file,
      fieldLines: parsed.fieldLines,
    });
    bodyRanges.set(parsed.file, {
      offset: bytes.length - Buffer.byteLength(parsed.body),
      length: Buffer.byteLength(parsed.body),
    });
  }
  return buildGraphSnapshot(
    scope,
    artifacts,
    inventory,
    bodyRanges,
    diagnostics,
  );
}

async function compileOnce(root, options) {
  const scope = await loadProjectScope(root, options);
  const sourceEntries = new Map();
  for (const item of scope.inventory.filter((entry) =>
    entry.roles.includes("architecture"),
  )) {
    const path = item.path;
    let bytes;
    try {
      bytes = await readScopedSource(scope, item);
    } catch (error) {
      return {
        graph: null,
        diagnostics: [
          {
            code: "SOURCE_CHANGED",
            file: path,
            field: "source",
            message: `Architecture source could not be read safely (${error.message}).`,
          },
        ],
        scope,
      };
    }
    sourceEntries.set(path, bytes);
  }
  return compileArchitectureGraphFromSources(scope, sourceEntries);
}

export async function compileArchitectureGraph(
  root = process.cwd(),
  options = {},
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await compileOnce(root, options);
    if (!result.graph) return result;
    const after = await loadProjectScope(root, options);
    const afterDiagnostics = [
      ...after.configDiagnostics,
      ...(after.traversalDiagnostics ?? []),
    ];
    if (afterDiagnostics.length) {
      return { graph: null, diagnostics: afterDiagnostics, scope: after };
    }
    const sameInputs =
      JSON.stringify(inventoryIdentity(result.scope.inventory)) ===
        JSON.stringify(inventoryIdentity(after.inventory)) &&
      JSON.stringify(result.scope.config) === JSON.stringify(after.config) &&
      JSON.stringify(result.scope.roots) === JSON.stringify(after.roots);
    if (sameInputs) return result;
  }
  return {
    graph: null,
    diagnostics: [
      {
        code: "SOURCE_CHANGED",
        file: String(root),
        field: "source",
        message:
          "Architecture sources changed during graph construction; retry after edits settle.",
      },
    ],
    scope: await loadProjectScope(root, options),
  };
}

function scopeDiagnostics(scope) {
  return [
    ...(scope.configDiagnostics ?? []),
    ...(scope.traversalDiagnostics ?? []),
  ];
}

function scopesMatch(left, right) {
  return (
    scopeDiagnostics(right).length === 0 &&
    JSON.stringify(inventoryIdentity(left.inventory)) ===
      JSON.stringify(inventoryIdentity(right.inventory)) &&
    JSON.stringify(left.config) === JSON.stringify(right.config) &&
    left.configRawDigest === right.configRawDigest &&
    JSON.stringify(left.roots) === JSON.stringify(right.roots) &&
    JSON.stringify(left.consumerRoots) ===
      JSON.stringify(right.consumerRoots) &&
    JSON.stringify(left.supplementaryRoots) ===
      JSON.stringify(right.supplementaryRoots) &&
    JSON.stringify(left.supplementaryFiles) ===
      JSON.stringify(right.supplementaryFiles) &&
    JSON.stringify(left.blockedSupplementaryPaths) ===
      JSON.stringify(right.blockedSupplementaryPaths)
  );
}

function cachePath(scope) {
  return resolve(scope.root, ".arcshape/cache/index-v2.json");
}

function hasExactKeys(value, keys) {
  return (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).sort().join("\0") === [...keys].sort().join("\0")
  );
}

function isCitationReferences(value, graph) {
  const expectedSources = graph.inventory.filter(
    (item) =>
      item.roles.includes("architecture") || item.roles.includes("consumer"),
  );
  if (
    !hasExactKeys(value, [
      "version",
      "parserVersion",
      "inventoryFingerprint",
      "sourceCount",
      "referenceCount",
      "unavailableSourceCount",
      "sources",
    ]) ||
    value.version !== CITATION_REFERENCES_VERSION ||
    value.parserVersion !== CITATION_REFERENCE_PARSER_VERSION ||
    value.inventoryFingerprint !== graph.inventoryFingerprint ||
    !Number.isSafeInteger(value.sourceCount) ||
    value.sourceCount !== expectedSources.length ||
    !Number.isSafeInteger(value.unavailableSourceCount) ||
    value.unavailableSourceCount < 0 ||
    !Number.isSafeInteger(value.referenceCount) ||
    value.referenceCount < 0 ||
    !Array.isArray(value.sources) ||
    value.sources.length !== expectedSources.length
  )
    return false;
  let referenceCount = 0;
  let unavailableSourceCount = 0;
  for (const [index, source] of value.sources.entries()) {
    const item = expectedSources[index];
    if (
      !item ||
      !source ||
      !hasExactKeys(
        source,
        source.state === "checked"
          ? ["source", "sourceDigest", "state", "references"]
          : ["source", "sourceDigest", "state", "diagnostics"],
      ) ||
      source.source !== item.path ||
      source.sourceDigest !== item.rawDigest ||
      !["checked", "unavailable"].includes(source.state)
    )
      return false;
    if (source.state === "unavailable") {
      unavailableSourceCount += 1;
      if (
        !Array.isArray(source.diagnostics) ||
        source.diagnostics.length === 0 ||
        source.diagnostics.some(
          (diagnostic) =>
            !hasExactKeys(diagnostic, ["code", "line", "column"]) ||
            !/^[A-Z0-9_]{1,80}$/.test(diagnostic.code) ||
            diagnostic.line !== 1 ||
            diagnostic.column !== 1,
        )
      )
        return false;
      continue;
    }
    if (!Array.isArray(source.references)) return false;
    let previousOffset = -1;
    for (const reference of source.references) {
      if (!reference || typeof reference !== "object") return false;
      referenceCount += 1;
      const requiredKeys = [
        "source",
        "sourceDigest",
        "startOffset",
        "endOffset",
        "line",
        "column",
        "syntaxState",
        "diagnostics",
        "diagnosticsOmitted",
      ];
      const allowedKeys = [
        ...requiredKeys,
        ...(Object.hasOwn(reference, "targetId") ? ["targetId"] : []),
        ...(Object.hasOwn(reference, "hash") ? ["hash"] : []),
      ];
      if (
        !hasExactKeys(reference, allowedKeys) ||
        requiredKeys.some((key) => !Object.hasOwn(reference, key)) ||
        reference.source !== item.path ||
        reference.sourceDigest !== item.rawDigest ||
        !Number.isSafeInteger(reference.startOffset) ||
        !Number.isSafeInteger(reference.endOffset) ||
        reference.startOffset < 0 ||
        reference.endOffset <= reference.startOffset ||
        reference.endOffset > item.bytes ||
        reference.startOffset <= previousOffset ||
        !Number.isSafeInteger(reference.line) ||
        reference.line < 1 ||
        !Number.isSafeInteger(reference.column) ||
        reference.column < 1 ||
        !["valid", "malformed", "unsupported"].includes(
          reference.syntaxState,
        ) ||
        (reference.targetId !== undefined &&
          !/^arcshape:[A-Za-z0-9][A-Za-z0-9._-]*$/.test(reference.targetId)) ||
        (reference.hash !== undefined &&
          !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*-v[0-9]+:[0-9a-f]{64}$/.test(
            reference.hash,
          )) ||
        !Array.isArray(reference.diagnostics) ||
        reference.diagnostics.length > 20 ||
        !Number.isSafeInteger(reference.diagnosticsOmitted) ||
        reference.diagnosticsOmitted < 0 ||
        reference.diagnostics.some(
          (diagnostic) =>
            !hasExactKeys(diagnostic, ["code", "line", "column"]) ||
            !/^[A-Z0-9_]{1,80}$/.test(diagnostic.code) ||
            diagnostic.line !== reference.line ||
            diagnostic.column !== reference.column,
        ) ||
        (reference.syntaxState === "valid" &&
          (!reference.targetId ||
            !/^sha256-v1:[0-9a-f]{64}$/.test(reference.hash ?? "") ||
            reference.diagnostics.length !== 0 ||
            reference.diagnosticsOmitted !== 0)) ||
        (reference.syntaxState === "unsupported" &&
          (!reference.targetId ||
            !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*-v[0-9]+:[0-9a-f]{64}$/.test(
              reference.hash ?? "",
            ) ||
            reference.hash.startsWith("sha256-v1:") ||
            !reference.diagnostics.some(
              ({ code }) => code === "UNSUPPORTED_HASH_VERSION",
            ))) ||
        (reference.syntaxState === "malformed" &&
          reference.diagnostics.length === 0 &&
          reference.diagnosticsOmitted === 0)
      )
        return false;
      previousOffset = reference.startOffset;
    }
  }
  return (
    referenceCount === value.referenceCount &&
    unavailableSourceCount === value.unavailableSourceCount
  );
}

async function buildCitationReferences(scope, graph, sourceCapture) {
  const { parseArchitectureCitations } = await import("./citations/parser.mjs");
  if (
    sourceCapture &&
    (sourceCapture.scopeFingerprint !== graph.scopeFingerprint ||
      sourceCapture.inventoryFingerprint !== graph.inventoryFingerprint)
  )
    throw new Error("SOURCE_CAPTURE_INVALID");
  const sources = [];
  for (const item of graph.inventory.filter(
    (entry) =>
      entry.roles.includes("architecture") || entry.roles.includes("consumer"),
  )) {
    const captured = sourceCapture?.entries.get(item.path);
    if (
      sourceCapture &&
      (!captured ||
        captured.rawDigest !== item.rawDigest ||
        captured.byteLength !== item.bytes ||
        JSON.stringify(captured.roles) !== JSON.stringify(item.roles) ||
        !Buffer.isBuffer(captured.bytes) ||
        captured.bytes.length !== item.bytes)
    )
      throw new Error("SOURCE_CAPTURE_INVALID");
    const bytes = sourceCapture
      ? captured.bytes
      : await readScopedSource(scope, item);
    let markdown;
    try {
      markdown = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(bytes);
    } catch {
      sources.push({
        source: item.path,
        sourceDigest: item.rawDigest,
        state: "unavailable",
        diagnostics: [{ code: "INVALID_UTF8", line: 1, column: 1 }],
      });
      continue;
    }
    const references = parseArchitectureCitations(markdown, {
      path: item.path,
    }).map((reference) => ({
      source: item.path,
      sourceDigest: item.rawDigest,
      startOffset: reference.startOffset,
      endOffset: reference.endOffset,
      line: reference.line,
      column: reference.column,
      syntaxState: reference.status,
      ...(reference.targetId ? { targetId: reference.targetId } : {}),
      ...(reference.hash ? { hash: reference.hash } : {}),
      diagnostics: reference.diagnostics.slice(0, 20).map(({ code }) => ({
        code: String(code).slice(0, 80),
        line: reference.line,
        column: reference.column,
      })),
      diagnosticsOmitted: Math.max(0, reference.diagnostics.length - 20),
    }));
    sources.push({
      source: item.path,
      sourceDigest: item.rawDigest,
      state: "checked",
      references,
    });
  }
  const referenceCount = sources.reduce(
    (count, source) => count + (source.references?.length ?? 0),
    0,
  );
  const unavailableSourceCount = sources.filter(
    (source) => source.state === "unavailable",
  ).length;
  return {
    version: CITATION_REFERENCES_VERSION,
    parserVersion: CITATION_REFERENCE_PARSER_VERSION,
    inventoryFingerprint: graph.inventoryFingerprint,
    sourceCount: sources.length,
    referenceCount,
    unavailableSourceCount,
    sources,
  };
}

async function writeCache(scope, graph, isCurrentScope, sourceCapture) {
  const path = cachePath(scope);
  let current = scope.root;
  for (const part of [".arcshape", "cache"]) {
    current = resolve(current, part);
    try {
      const checked = await resolveContainedPath(scope.root, current, {
        rejectSymlinks: true,
      });
      if (checked.info && !checked.targetInfo.isDirectory())
        throw new Error(`Unsafe architecture cache ancestor '${current}'.`);
    } catch (error) {
      if (error.message !== "PATH_MISSING_OR_NOT_FILE") throw error;
      break;
    }
  }
  await mkdir(dirname(path), { recursive: true });
  const cacheDirectory = await resolveContainedPath(scope.root, dirname(path), {
    rejectSymlinks: true,
  });
  if (!cacheDirectory.info || !cacheDirectory.targetInfo.isDirectory())
    throw new Error("Architecture cache path is unsafe.");
  await resolveContainedPath(scope.root, path, { rejectSymlinks: true });
  const ignorePath = resolve(dirname(path), ".gitignore");
  try {
    await writeFile(ignorePath, "*\n!.gitignore\n", { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  let citationReferences;
  try {
    citationReferences = await buildCitationReferences(
      scope,
      graph,
      sourceCapture,
    );
  } catch (error) {
    if (error.message === "SOURCE_CHANGED") return { sourceChanged: true };
    throw error;
  }
  if (!isCitationReferences(citationReferences, graph))
    throw new Error("CITATION_REFERENCE_INDEX_INVALID");
  const graphDigest = `sha256:${sha256(Buffer.from(JSON.stringify(graph)))}`;
  const citationReferencesDigest = `sha256:${sha256(
    Buffer.from(JSON.stringify(citationReferences)),
  )}`;
  const document =
    JSON.stringify({
      cacheVersion: CACHE_VERSION,
      graphDigest,
      citationReferencesDigest,
      graph,
      citationReferences,
    }) + "\n";
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  let temporaryCreated = false;
  try {
    await writeFile(temporary, document, { flag: "wx" });
    temporaryCreated = true;
    await resolveContainedPath(scope.root, temporary, { rejectSymlinks: true });
    await resolveContainedPath(scope.root, dirname(path), {
      rejectSymlinks: true,
    });
    const currentScope = await isCurrentScope();
    if (!currentScope.current) {
      await rm(temporary, { force: true });
      return {
        sourceChanged: true,
        diagnostics: currentScope.diagnostics,
      };
    }
    await rename(temporary, path);
  } catch (error) {
    if (temporaryCreated) await rm(temporary, { force: true });
    throw error;
  }
  return { path };
}

function sameScopeInputs(left, right) {
  return (
    JSON.stringify(inventoryIdentity(left.inventory)) ===
      JSON.stringify(inventoryIdentity(right.inventory)) &&
    JSON.stringify(left.config) === JSON.stringify(right.config) &&
    left.configRawDigest === right.configRawDigest &&
    JSON.stringify(left.roots) === JSON.stringify(right.roots) &&
    JSON.stringify(left.consumerRoots) === JSON.stringify(right.consumerRoots)
  );
}

function sourceChangedDiagnostic(root) {
  return {
    code: "SOURCE_CHANGED",
    file: String(root),
    field: "source",
    message:
      "Architecture sources changed while writing the index; retry after edits settle.",
  };
}

async function runLegacyArchitectureIndexBuild(root, scopeOptions, loadScope) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await compileArchitectureGraph(root, scopeOptions);
    if (!result.graph) {
      const sourceChanged = result.diagnostics.some(
        ({ code }) => code === "SOURCE_CHANGED",
      );
      if (sourceChanged && attempt === 0) continue;
      return { exitCode: 1, diagnostics: result.diagnostics };
    }
    const written = await writeCache(result.scope, result.graph, async () => {
      const after = await loadScope(root, scopeOptions);
      const diagnostics = [
        ...(after.configDiagnostics ?? []),
        ...(after.traversalDiagnostics ?? []),
      ];
      return {
        current:
          diagnostics.length === 0 && sameScopeInputs(result.scope, after),
        diagnostics,
      };
    });
    if (written.sourceChanged) {
      if (attempt === 0) continue;
      return {
        exitCode: 1,
        diagnostics: [
          ...(written.diagnostics ?? []),
          sourceChangedDiagnostic(root),
        ],
      };
    }
    return { exitCode: 0, path: written.path, graph: result.graph };
  }
  return {
    exitCode: 1,
    diagnostics: [sourceChangedDiagnostic(root)],
  };
}

async function runCapturedArchitectureIndexBuild(
  root,
  scopeOptions,
  loadScope = loadProjectScopeForIndexBuild,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const collector = createVerifiedSourceByteCollector();
    let sourceCapture;
    try {
      const scope = await loadScope(root, scopeOptions, collector);
      const initialDiagnostics = scopeDiagnostics(scope);
      if (
        initialDiagnostics.some(({ code }) => code === "SOURCE_CHANGED") &&
        attempt === 0
      )
        continue;
      if (initialDiagnostics.length)
        return { exitCode: 1, diagnostics: initialDiagnostics };

      if (collector.failed) {
        collector.entries.clear();
        return await runLegacyArchitectureIndexBuild(
          root,
          scopeOptions,
          loadScope,
        );
      }

      const result = compileArchitectureGraphFromSources(
        scope,
        collector.entries,
      );
      const after = await loadScope(root, scopeOptions);
      const afterDiagnostics = scopeDiagnostics(after);
      if (afterDiagnostics.length) {
        if (attempt === 0) continue;
        return { exitCode: 1, diagnostics: afterDiagnostics };
      }
      if (!scopesMatch(scope, after)) {
        if (attempt === 0) continue;
        return {
          exitCode: 1,
          diagnostics: [sourceChangedDiagnostic(root)],
        };
      }
      if (!result.graph)
        return { exitCode: 1, diagnostics: result.diagnostics };

      sourceCapture = createVerifiedSourceCapture(
        result.graph,
        scope,
        collector.entries,
      );
      if (!sourceCapture) {
        collector.entries.clear();
        return await runLegacyArchitectureIndexBuild(
          root,
          scopeOptions,
          loadScope,
        );
      }

      const written = await writeCache(
        scope,
        result.graph,
        async () => {
          const currentScope = await loadScope(root, scopeOptions);
          const diagnostics = scopeDiagnostics(currentScope);
          return {
            current:
              diagnostics.length === 0 && sameScopeInputs(scope, currentScope),
            diagnostics,
          };
        },
        sourceCapture,
      );
      if (written.sourceChanged) {
        if (attempt === 0) continue;
        return {
          exitCode: 1,
          diagnostics: [
            ...(written.diagnostics ?? []),
            sourceChangedDiagnostic(root),
          ],
        };
      }
      return { exitCode: 0, path: written.path, graph: result.graph };
    } finally {
      collector.entries.clear();
      clearVerifiedSourceCapture(sourceCapture);
    }
  }
  return {
    exitCode: 1,
    diagnostics: [sourceChangedDiagnostic(root)],
  };
}

async function readCache(scope) {
  try {
    const cache = JSON.parse(
      (
        await readContainedBytes(scope.root, cachePath(scope), {
          rejectSymlinks: true,
        })
      ).toString("utf8"),
    );
    if (
      !isGraph(cache.graph) ||
      cache.cacheVersion !== CACHE_VERSION ||
      cache.graphDigest !==
        `sha256:${sha256(Buffer.from(JSON.stringify(cache.graph)))}` ||
      cache.citationReferencesDigest !==
        `sha256:${sha256(Buffer.from(JSON.stringify(cache.citationReferences)))}` ||
      !isCitationReferences(cache.citationReferences, cache.graph)
    )
      return null;
    const scopeFingerprint = sha256(
      Buffer.from(
        JSON.stringify({
          roots: { architecture: scope.roots, consumer: scope.consumerRoots },
          config: scope.config,
          compiler: GRAPH_COMPILER_VERSION,
          contract: CONTRACT_VERSION,
        }),
      ),
    );
    if (
      cache.graph.scopeFingerprint !== scopeFingerprint ||
      cache.graph.inventoryFingerprint !==
        sha256(Buffer.from(JSON.stringify(inventoryIdentity(scope.inventory))))
    )
      return null;
    return cache.graph;
  } catch {
    return null;
  }
}

function queryScopeObservation(scope) {
  return JSON.stringify({
    root: scope?.root,
    configPath: scope?.configPath,
    diagnostics: scopeDiagnostics(scope),
    inventory: scope?.inventory
      ? inventoryIdentity(scope.inventory)
      : undefined,
    config: scope?.config,
    configRawDigest: scope?.configRawDigest,
    roots: scope?.roots,
    consumerRoots: scope?.consumerRoots,
    supplementaryRoots: scope?.supplementaryRoots,
    supplementaryFiles: scope?.supplementaryFiles,
    blockedSupplementaryPaths: scope?.blockedSupplementaryPaths,
  });
}

function sourceChangedError(root) {
  return Object.assign(
    new Error("Architecture sources changed during the query."),
    { code: "SOURCE_CHANGED", file: String(root) },
  );
}

async function loadQueryScope(root, scopeOptions, internalOptions, collector) {
  if (internalOptions.inventoryReadMode === "async-lineage-probe") {
    const lineage = createAsyncInventoryLineage();
    if (!lineage.supported)
      return loadProjectScopeWithInventoryReader(
        root,
        scopeOptions,
        readContainedBytesSync,
        resolveContainedPathSync,
        collector,
      );
    const scope = await loadProjectScopeWithInventoryReader(
      root,
      scopeOptions,
      lineage.readBytes,
      lineage.resolvePath,
      collector,
      true,
    );
    const result = await lineage.confirm();
    if (result.changed || result.unsupported) {
      if (collector) {
        collector.entries.clear();
        collector.totalBytes = 0;
        collector.failed = false;
      }
      if (result.changed) throw sourceChangedError(root);
      return loadProjectScopeWithInventoryReader(
        root,
        scopeOptions,
        readContainedBytesSync,
        resolveContainedPathSync,
        collector,
      );
    }
    return scope;
  }
  if (internalOptions.inventoryReadMode !== "sync")
    return loadProjectScopeWithInventoryReader(
      root,
      scopeOptions,
      readContainedBytes,
      resolveContainedPath,
      collector,
    );
  if (process.platform === "win32")
    return loadProjectScopeWithInventoryReader(
      root,
      scopeOptions,
      readContainedBytesSync,
      resolveContainedPathSync,
      collector,
    );
  const lineage = createInventoryLineage();
  const scope = await loadProjectScopeWithInventoryReader(
    root,
    scopeOptions,
    lineage.readBytes,
    lineage.resolvePath,
    collector,
  );
  const result = lineage.confirm();
  if (result.changed || result.unsupported) {
    if (collector) {
      collector.entries.clear();
      collector.totalBytes = 0;
      collector.failed = false;
    }
    if (result.changed) throw sourceChangedError(root);
    return loadProjectScopeWithInventoryReader(
      root,
      scopeOptions,
      readContainedBytesSync,
      resolveContainedPathSync,
      collector,
    );
  }
  return scope;
}

async function runVerifiedQueryFallback(
  root,
  selection,
  internalOptions,
  run,
  confirmExternal,
) {
  const fallbackOptions =
    internalOptions.inventoryReadMode === "async-lineage-probe"
      ? { ...internalOptions, inventoryReadMode: "sync" }
      : internalOptions;
  const loaded = await loadFreshArchitectureGraph(root, selection, {
    ...fallbackOptions,
    captureArchitectureSourceBytes: false,
  });
  if (!loaded.scope) throw sourceChangedError(root);
  const queryTransaction = {
    deferred: true,
    sourceByteCapture: undefined,
    selectedItems: [],
  };
  let result;
  let operationError;
  try {
    result = await run(loaded, queryTransaction);
  } catch (error) {
    operationError = error;
  }
  try {
    if (loaded.graph) {
      const current = await loadQueryScope(
        root,
        selection.scopeOptions ?? {},
        fallbackOptions,
      );
      if (
        scopeDiagnostics(current).length ||
        queryScopeObservation(loaded.scope) !==
          queryScopeObservation(current) ||
        !graphMatchesScope(loaded.graph, current)
      )
        throw sourceChangedError(root);
      await confirmExternal?.(loaded, queryTransaction.selectedItems);
    } else {
      const current = await loadQueryScope(
        root,
        selection.scopeOptions ?? {},
        fallbackOptions,
      );
      if (
        queryScopeObservation(loaded.scope) !== queryScopeObservation(current)
      )
        throw sourceChangedError(root);
    }
    if (operationError) throw operationError;
    return result;
  } finally {
    clearVerifiedSourceCapture(loaded.sourceByteCapture);
  }
}

// Private CLI boundary: callbacks may compute tentative results, but only the
// result that survives a full second inventory and the external-evidence
// confirmation is returned to the stdout-owning caller.
export async function runArchitectureGraphQueryTransaction(
  root,
  selection,
  internalOptions,
  run,
  confirmExternal,
) {
  const scopeOptions = selection.scopeOptions ?? {};
  const collector = createVerifiedSourceByteCollector();
  try {
    const scope = await loadQueryScope(
      root,
      scopeOptions,
      internalOptions,
      collector,
    );
    if (scopeDiagnostics(scope).length) {
      const loaded = {
        graph: null,
        source: "memory",
        diagnostics: scopeDiagnostics(scope),
        scope,
      };
      let result;
      let operationError;
      try {
        result = await run(loaded, { deferred: true, selectedItems: [] });
      } catch (error) {
        operationError = error;
      }
      const after = await loadQueryScope(root, scopeOptions, internalOptions);
      if (queryScopeObservation(scope) !== queryScopeObservation(after))
        throw sourceChangedError(root);
      if (operationError) throw operationError;
      return result;
    }

    if (!collector.failed) {
      const cached = await readCache(scope);
      let graph;
      let source;
      let diagnostics = [];
      if (cached) {
        graph = cached;
        source = "cache";
      } else {
        const compiled = compileArchitectureGraphFromSources(
          scope,
          collector.entries,
        );
        graph = compiled.graph;
        diagnostics = compiled.diagnostics;
        source = "memory";
      }
      let selected;
      if (graph) {
        selected = selectArchitectureLifecycle(graph, selection);
        graph = selected.graph;
        diagnostics = selected.diagnostics;
      }
      if (!graph) {
        collector.entries.clear();
        const loaded = { graph: null, diagnostics, scope, source };
        let result;
        let operationError;
        try {
          result = await run(loaded, { deferred: true, selectedItems: [] });
        } catch (error) {
          operationError = error;
        }
        const after = await loadQueryScope(root, scopeOptions, internalOptions);
        if (queryScopeObservation(scope) !== queryScopeObservation(after))
          throw sourceChangedError(root);
        if (operationError) throw operationError;
        return result;
      }
      let sourceByteCapture;
      sourceByteCapture = createVerifiedSourceCapture(
        graph,
        scope,
        collector.entries,
      );
      if (!sourceByteCapture) {
        collector.entries.clear();
        return await runVerifiedQueryFallback(
          root,
          selection,
          internalOptions,
          run,
          confirmExternal,
        );
      }
      const loaded = { graph, diagnostics, scope, source, sourceByteCapture };
      const queryTransaction = {
        deferred: true,
        sourceByteCapture,
        selectedItems: [],
      };
      let result;
      let operationError;
      try {
        result = await run(loaded, queryTransaction);
      } catch (error) {
        operationError = error;
      }
      try {
        const after = await loadQueryScope(root, scopeOptions, internalOptions);
        if (
          scopeDiagnostics(after).length ||
          queryScopeObservation(scope) !== queryScopeObservation(after) ||
          !graphMatchesScope(graph, after)
        )
          throw sourceChangedError(root);
        await confirmExternal?.(loaded, queryTransaction.selectedItems);
        if (operationError) throw operationError;
        return result;
      } finally {
        clearVerifiedSourceCapture(sourceByteCapture);
      }
    }

    collector.entries.clear();
    return await runVerifiedQueryFallback(
      root,
      selection,
      internalOptions,
      run,
      confirmExternal,
    );
  } finally {
    collector.entries.clear();
  }
}

function isGraph(graph) {
  return Boolean(
    graph &&
    graph.schema === "arcshape/graph-v1" &&
    graph.compilerVersion === GRAPH_COMPILER_VERSION &&
    graph.contractVersion === CONTRACT_VERSION &&
    typeof graph.scopeFingerprint === "string" &&
    typeof graph.inventoryFingerprint === "string" &&
    Array.isArray(graph.inventory) &&
    Array.isArray(graph.nodes) &&
    Array.isArray(graph.edges) &&
    Array.isArray(graph.globalRules) &&
    graph.nodes.every(
      (node) =>
        typeof node.id === "string" &&
        typeof node.source === "string" &&
        node.metadata &&
        !Object.hasOwn(node, "body"),
    ) &&
    graph.edges.every(
      (edge) =>
        typeof edge.from === "string" &&
        typeof edge.to === "string" &&
        typeof edge.relation === "string",
    ),
  );
}

function graphMatchesScope(graph, scope) {
  if (!isGraph(graph) || !scope?.root) return false;
  const identity = JSON.stringify(inventoryIdentity(scope.inventory));
  return (
    graph.scopeFingerprint === scopeFingerprint(scope) &&
    graph.inventoryFingerprint === sha256(Buffer.from(identity)) &&
    JSON.stringify(inventoryIdentity(graph.inventory)) === identity &&
    JSON.stringify(graph.roots) ===
      JSON.stringify({
        architecture: scope.roots,
        consumer: scope.consumerRoots,
      })
  );
}

/** Purely check that one compiled graph belongs to the supplied source inventory. */
export function architectureGraphMatchesScope(graph, scope) {
  return graphMatchesScope(graph, scope);
}

async function runArchitectureIndexInternal(
  args = [],
  { root = process.cwd(), loadScope = loadProjectScope } = {},
  useSynchronousCliInventory = false,
) {
  const opts = parseArgs(args);
  if (opts.has("--root")) root = resolve(opts.get("--root").at(-1));
  const scopeOptions = opts.has("--architecture-root")
    ? { roots: opts.get("--architecture-root") }
    : {};
  if (opts.has("--check")) {
    const inventoryLoader =
      useSynchronousCliInventory && loadScope === loadProjectScope
        ? loadProjectScopeForCLI
        : loadScope;
    const scope = await inventoryLoader(root, scopeOptions);
    let existing = null;
    let cachePathDiagnostic;
    try {
      const cacheBytes = await readContainedBytes(
        scope.root,
        cachePath(scope),
        { rejectSymlinks: true },
      );
      existing = cacheBytes.toString("utf8");
    } catch (error) {
      if (error.message !== "PATH_MISSING_OR_NOT_FILE")
        cachePathDiagnostic = {
          code: "CACHE_PATH_UNSAFE",
          file: ".arcshape/cache/index-v2.json",
          field: "path",
          message: `Architecture cache could not be read safely (${error.message}).`,
        };
    }
    const parsed = existing
      ? (() => {
          try {
            return JSON.parse(existing);
          } catch {
            return null;
          }
        })()
      : null;
    const scopeFingerprint = sha256(
      Buffer.from(
        JSON.stringify({
          roots: { architecture: scope.roots, consumer: scope.consumerRoots },
          config: scope.config,
          compiler: GRAPH_COMPILER_VERSION,
          contract: CONTRACT_VERSION,
        }),
      ),
    );
    let current =
      !scope.configDiagnostics.length &&
      !scope.traversalDiagnostics?.length &&
      !cachePathDiagnostic &&
      parsed?.cacheVersion === CACHE_VERSION &&
      isGraph(parsed.graph) &&
      isCitationReferences(parsed.citationReferences, parsed.graph) &&
      parsed.graphDigest ===
        `sha256:${sha256(Buffer.from(JSON.stringify(parsed.graph)))}` &&
      parsed.citationReferencesDigest ===
        `sha256:${sha256(Buffer.from(JSON.stringify(parsed.citationReferences)))}` &&
      parsed.graph.scopeFingerprint === scopeFingerprint &&
      parsed.graph.inventoryFingerprint ===
        sha256(Buffer.from(JSON.stringify(inventoryIdentity(scope.inventory))));
    let rescanDiagnostics = [];
    if (current) {
      const after = await inventoryLoader(root, scopeOptions);
      rescanDiagnostics = [
        ...(after.configDiagnostics ?? []),
        ...(after.traversalDiagnostics ?? []),
      ];
      current =
        rescanDiagnostics.length === 0 &&
        JSON.stringify(scope.inventory) === JSON.stringify(after.inventory) &&
        JSON.stringify(scope.config) === JSON.stringify(after.config);
    }
    return {
      exitCode: current ? 0 : 1,
      status: current ? "current" : existing ? "stale-or-corrupt" : "missing",
      diagnostics: [
        ...scope.configDiagnostics,
        ...(scope.traversalDiagnostics ?? []),
        ...rescanDiagnostics,
        ...(cachePathDiagnostic ? [cachePathDiagnostic] : []),
      ],
    };
  }
  if (loadScope === loadProjectScope)
    return runCapturedArchitectureIndexBuild(
      root,
      scopeOptions,
      useSynchronousCliInventory
        ? loadProjectScopeForCLI
        : loadProjectScopeForIndexBuild,
    );
  return runLegacyArchitectureIndexBuild(root, scopeOptions, loadScope);
}

export async function runArchitectureIndex(args = [], options = {}) {
  return runArchitectureIndexInternal(args, options);
}

// Used only by the standalone CLI. Public index callers retain async readers.
export async function runArchitectureIndexForCLI(args = [], options = {}) {
  return runArchitectureIndexInternal(args, options, true);
}

export function selectArchitectureLifecycle(
  graph,
  { statuses = ["current"] } = {},
) {
  const diagnostics = [];
  if (
    !Array.isArray(statuses) ||
    statuses.length === 0 ||
    statuses.some(
      (status) =>
        typeof status !== "string" || !CURRENT_STATUSES.includes(status),
    )
  )
    diagnostics.push({
      code: "GRAPH_LIFECYCLE_SELECTION_INVALID",
      file: "<graph>",
      field: "statuses",
      message: `Lifecycle selection must be a non-empty list of admitted statuses (${CURRENT_STATUSES.join(", ")}).`,
    });
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges))
    diagnostics.push({
      code: "GRAPH_LIFECYCLE_SOURCE_INVALID",
      file: "<graph>",
      field: "graph",
      message: "Lifecycle selection requires a compiled graph snapshot.",
    });
  if (diagnostics.length) return { graph: null, diagnostics };
  const selectedStatuses = CURRENT_STATUSES.filter((status) =>
    statuses.includes(status),
  );
  const nodes = graph.nodes.filter((node) =>
    selectedStatuses.includes(node.status),
  );
  const selectedIds = new Set(nodes.map((node) => node.id));
  const selectedRelations = new Set(
    graph.edges
      .filter((edge) => edge.authored && selectedIds.has(edge.from))
      .map((edge) => `${edge.source}\0${edge.field}\0${edge.line ?? ""}`),
  );
  const edges = graph.edges.filter((edge) =>
    selectedRelations.has(`${edge.source}\0${edge.field}\0${edge.line ?? ""}`),
  );
  const globalRules = graph.globalRules.filter((rule) =>
    selectedIds.has(rule.id),
  );
  const fingerprint = sha256(
    Buffer.from(
      JSON.stringify({
        scope: graph.scopeFingerprint,
        inventory: graph.inventoryFingerprint,
        statuses: selectedStatuses,
      }),
    ),
  );
  return {
    graph: {
      ...graph,
      nodes,
      edges,
      globalRules,
      lifecycleSelection: {
        statuses: selectedStatuses,
        fingerprint,
      },
    },
    diagnostics: [],
  };
}

export async function loadFreshArchitectureGraph(
  root = process.cwd(),
  selection = {},
  internalOptions = {},
) {
  const scopeOptions = selection.scopeOptions ?? {};
  const readInventoryBytes =
    internalOptions.inventoryReadMode === "sync"
      ? readContainedBytesSync
      : readContainedBytes;
  const resolveTraversalPath =
    internalOptions.inventoryReadMode === "sync"
      ? resolveContainedPathSync
      : resolveContainedPath;
  const loadScope = (scopeRoot, options, sourceByteCollector) =>
    loadProjectScopeWithInventoryReader(
      scopeRoot,
      options,
      readInventoryBytes,
      resolveTraversalPath,
      sourceByteCollector,
    );
  const captureFromInventory = (graph, scope, collector) => {
    if (!collector) return undefined;
    const capture = collector.failed
      ? undefined
      : createVerifiedSourceCapture(graph, scope, collector.entries);
    collector.entries.clear();
    return capture;
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    const sourceByteCollector =
      internalOptions.captureArchitectureSourceBytes === true
        ? createVerifiedSourceByteCollector()
        : undefined;
    try {
      const scope = await loadScope(root, scopeOptions, sourceByteCollector);
      if (scopeDiagnostics(scope).length)
        return {
          graph: null,
          source: "memory",
          diagnostics: scopeDiagnostics(scope),
          scope,
        };
      const cached = await readCache(scope);
      if (cached) {
        const after = await loadScope(root, scopeOptions);
        if (scopeDiagnostics(after).length)
          return {
            graph: null,
            source: "cache",
            diagnostics: scopeDiagnostics(after),
          };
        if (scopesMatch(scope, after)) {
          const selected = selectArchitectureLifecycle(cached, selection);
          const sourceByteCapture = captureFromInventory(
            cached,
            after,
            sourceByteCollector,
          );
          return { ...selected, source: "cache", scope, sourceByteCapture };
        }
        continue;
      }
      const capturedSources =
        !sourceByteCollector || sourceByteCollector.failed
          ? undefined
          : sourceByteCollector.entries;
      const result = capturedSources
        ? compileArchitectureGraphFromSources(scope, capturedSources)
        : await compileArchitectureGraph(root, scopeOptions);
      if (!result.graph) return { ...result, source: "memory" };
      const after = await loadScope(root, scopeOptions);
      if (scopeDiagnostics(after).length)
        return {
          graph: null,
          source: "memory",
          diagnostics: scopeDiagnostics(after),
        };
      if (scopesMatch(result.scope, after)) {
        const selected = selectArchitectureLifecycle(result.graph, selection);
        const sourceByteCapture = captureFromInventory(
          result.graph,
          after,
          sourceByteCollector,
        );
        return { ...result, ...selected, source: "memory", sourceByteCapture };
      }
    } finally {
      sourceByteCollector?.entries.clear();
    }
  }
  return {
    graph: null,
    source: "memory",
    diagnostics: [
      {
        code: "SOURCE_CHANGED",
        file: String(root),
        field: "source",
        message:
          "Architecture sources changed before the graph could be returned.",
      },
    ],
  };
}

// Query consumers use this boundary to recheck the complete observed source
// snapshot after selected reads. The inventory identity remains owned here.
export async function verifyArchitectureGraphSnapshot(
  snapshot,
  root = snapshot?.scope?.root,
  scopeOptions = {},
  internalOptions = {},
) {
  const graph = snapshot?.graph;
  const observedScope = snapshot?.scope;
  if (!graph || !observedScope?.root || !root)
    return {
      fresh: false,
      diagnostics: [
        {
          code: "GRAPH_SNAPSHOT_INVALID",
          file: "<graph>",
          field: "graph",
          message:
            "Snapshot verification requires a graph returned by the fresh loader.",
        },
      ],
    };
  if (!graphMatchesScope(graph, observedScope))
    return {
      fresh: false,
      scope: observedScope,
      diagnostics: [
        {
          code: "GRAPH_SNAPSHOT_INVALID",
          file: "<graph>",
          field: "graph",
          message:
            "Graph content and source scope do not describe the same validated snapshot.",
        },
      ],
    };
  const readInventoryBytes =
    internalOptions.inventoryReadMode === "sync"
      ? readContainedBytesSync
      : readContainedBytes;
  const resolveTraversalPath =
    internalOptions.inventoryReadMode === "sync"
      ? resolveContainedPathSync
      : resolveContainedPath;
  const current = await loadProjectScopeWithInventoryReader(
    root,
    scopeOptions,
    readInventoryBytes,
    resolveTraversalPath,
  );
  const diagnostics = scopeDiagnostics(current);
  if (diagnostics.length) return { fresh: false, scope: current, diagnostics };
  if (
    !scopesMatch(observedScope, current) ||
    !graphMatchesScope(graph, current)
  )
    return {
      fresh: false,
      scope: current,
      diagnostics: [
        {
          code: "SOURCE_CHANGED",
          file: String(root),
          field: "source",
          message:
            "Architecture sources changed after the graph snapshot was loaded.",
        },
      ],
    };
  return { fresh: true, scope: current, diagnostics: [] };
}

export async function createProposalGraph(
  baseGraph,
  proposalFiles,
  options = {},
) {
  const diagnostics = [];
  if (!options.root)
    return {
      graph: null,
      diagnostics: [
        {
          code: "PROPOSAL_ROOT_REQUIRED",
          file: "<proposal>",
          field: "root",
          message: "The repository root is required to recheck proposal bases.",
        },
      ],
    };
  const logicalRoot = resolve(options.root);
  const root = await realpath(logicalRoot);
  if (
    !baseGraph ||
    !Array.isArray(baseGraph.roots?.architecture) ||
    typeof baseGraph.scopeFingerprint !== "string" ||
    typeof baseGraph.inventoryFingerprint !== "string"
  )
    return {
      graph: null,
      diagnostics: [
        {
          code: "PROPOSAL_SNAPSHOT_INSUFFICIENT",
          file: "<graph>",
          field: "graph",
          message:
            "Proposal evaluation requires a scoped graph snapshot with source inventory fingerprints.",
        },
      ],
    };
  const validationSnapshot = await loadFreshArchitectureGraph(root, {
    scopeOptions: { roots: baseGraph.roots.architecture },
    statuses: CURRENT_STATUSES,
  });
  if (!validationSnapshot.graph)
    return {
      graph: null,
      diagnostics: validationSnapshot.diagnostics,
    };
  if (validationSnapshot.graph.scopeFingerprint !== baseGraph.scopeFingerprint)
    return {
      graph: null,
      diagnostics: [
        {
          code: "PROPOSAL_SCOPE_STALE",
          file: String(root),
          field: "scope",
          message:
            "The supplied graph does not describe the current complete source snapshot.",
        },
      ],
    };
  const fullGraph = validationSnapshot.graph;
  if (fullGraph.inventoryFingerprint !== baseGraph.inventoryFingerprint) {
    const oldInventory = new Map(
      (baseGraph.inventory ?? []).map((item) => [item.path, item]),
    );
    const newInventory = new Map(
      fullGraph.inventory.map((item) => [item.path, item]),
    );
    const changedPath = [
      ...new Set([...oldInventory.keys(), ...newInventory.keys()]),
    ]
      .sort((left, right) => left.localeCompare(right, "en"))
      .find((path) => {
        const before = oldInventory.get(path);
        const after = newInventory.get(path);
        return (
          !before ||
          !after ||
          before.bytes !== after.bytes ||
          before.rawDigest !== after.rawDigest ||
          JSON.stringify(before.roles) !== JSON.stringify(after.roles)
        );
      });
    const previousNode = baseGraph.nodes.find(
      (node) => node.source === changedPath,
    );
    const currentNode = fullGraph.nodes.find(
      (node) => node.source === changedPath && node.id === previousNode?.id,
    );
    const staleArtifact = previousNode && currentNode;
    return {
      graph: null,
      diagnostics: [
        {
          code: staleArtifact ? "PROPOSAL_BASE_STALE" : "SOURCE_CHANGED",
          file: changedPath ?? String(root),
          field: staleArtifact ? "replaces" : "source",
          message: staleArtifact
            ? `Base '${previousNode.id}' has changed; expected ${previousNode.sourceDigest}, found ${currentNode.sourceDigest}.`
            : "The supplied graph does not describe the current complete source snapshot.",
        },
      ],
    };
  }
  const currentSelection = selectArchitectureLifecycle(fullGraph, {
    statuses: ["current"],
  });
  if (!currentSelection.graph)
    return { graph: null, diagnostics: currentSelection.diagnostics };
  const currentGraph = currentSelection.graph;
  const expectedBases = new Map();
  const guardedBaseIds = new Set();
  const removalValues = options.removals ?? [];
  const removals = new Set(removalValues);
  const proposalDigests = new Map();
  const proposalSourceDigests = new Map();
  const proposalSourceBytes = new Map();
  if (removals.size !== removalValues.length)
    diagnostics.push({
      code: "PROPOSAL_GUARD_DUPLICATE",
      file: "<proposal>",
      field: "remove",
      message: "Removal identities must not be repeated.",
    });
  for (const value of options.expectBase ?? []) {
    const match = typeof value === "string" && /^([^=]+)=(.+)$/.exec(value);
    if (!match || expectedBases.has(match[1]))
      diagnostics.push({
        code: "PROPOSAL_GUARD_INVALID",
        file: value,
        field: "expect-base",
        message: "Base guard must be unique id=digest.",
      });
    else if (!/^sha256-v1:[0-9a-f]{64}$/.test(match[2]))
      diagnostics.push({
        code: "PROPOSAL_GUARD_INVALID",
        file: value,
        field: "expect-base",
        message:
          "Base digest must use the admitted sha256-v1 lowercase hexadecimal form.",
      });
    else expectedBases.set(match[1], match[2]);
  }
  const baseById = new Map(fullGraph.nodes.map((node) => [node.id, node]));
  const overlay = new Map();
  for (const path of proposalFiles) {
    const requestedPath = isAbsolute(path)
      ? resolve(path)
      : resolve(root, path);
    const pathRoot = isAbsolute(path)
      ? inside(logicalRoot, requestedPath)
        ? logicalRoot
        : root
      : root;
    const requestedRelativePath = relative(pathRoot, requestedPath);
    const candidatePath = resolve(root, requestedRelativePath);
    if (!inside(pathRoot, requestedPath) || !inside(root, candidatePath)) {
      diagnostics.push({
        code: "PROPOSAL_PATH_ESCAPE",
        file: path,
        field: "path",
        message: "Proposal files must remain inside the repository.",
      });
      continue;
    }
    let bytes;
    try {
      bytes = await readContainedBytes(root, candidatePath);
    } catch (error) {
      diagnostics.push({
        code:
          error.message === "PATH_ESCAPE"
            ? "PROPOSAL_PATH_ESCAPE"
            : "PROPOSAL_PATH_UNSAFE",
        file: slash(relative(root, candidatePath)),
        field: "path",
        message: `Proposal file could not be read safely (${error.message}).`,
      });
      continue;
    }
    proposalDigests.set(candidatePath, sha256(bytes));
    const sourcePath = slash(relative(root, candidatePath));
    proposalSourceDigests.set(sourcePath, computeArchitectureDigestV1(bytes));
    proposalSourceBytes.set(sourcePath, Buffer.from(bytes));
    const parsed = parseArtifactMarkdown(bytes.toString("utf8"), sourcePath);
    if (!parsed.typed || !Object.hasOwn(parsed.metadata ?? {}, "type")) {
      diagnostics.push(...parsed.diagnostics);
      if (!parsed.diagnostics.length)
        diagnostics.push({
          code: "PROPOSAL_ARTIFACT_UNTYPED",
          file: sourcePath,
          field: "type",
          message: "Proposal files must declare a typed ArcShape artifact.",
        });
      continue;
    }
    const metadata = { ...parsed.metadata };
    const replace = metadata.replaces;
    delete metadata.replaces;
    const artifactDiagnostics = validateParsedArtifact(
      { ...parsed, metadata },
      { file: sourcePath },
    );
    if (artifactDiagnostics.length) {
      diagnostics.push(...artifactDiagnostics);
      continue;
    }
    const id = qualifyIdentity("arcshape", metadata.id);
    const existing = baseById.get(id);
    if (overlay.has(id))
      diagnostics.push({
        code: "PROPOSAL_DUPLICATE_ID",
        file: sourcePath,
        field: "id",
        message: `Proposal repeats '${id}'.`,
      });
    if (existing) {
      guardedBaseIds.add(id);
      const expected = expectedBases.get(id);
      if (!replace)
        diagnostics.push({
          code: "PROPOSAL_ID_COLLISION",
          file: sourcePath,
          field: "id",
          message: `Addition collides with existing '${id}'.`,
        });
      else if (
        !replace ||
        typeof replace !== "object" ||
        Array.isArray(replace) ||
        Object.keys(replace).sort().join(",") !== "hash,id" ||
        typeof replace.id !== "string" ||
        replace.id !== id ||
        typeof replace.hash !== "string" ||
        !/^sha256-v1:[0-9a-f]{64}$/.test(replace.hash)
      )
        diagnostics.push({
          code: "PROPOSAL_REPLACEMENT_GUARD_REQUIRED",
          file: sourcePath,
          field: "replaces",
          message: `Replacement of '${id}' requires a matching replaces identity and digest guard.`,
        });
      else if (
        replace.hash !== existing.sourceDigest ||
        (expected && expected !== replace.hash)
      )
        diagnostics.push({
          code: "PROPOSAL_BASE_STALE",
          file: sourcePath,
          field: "replaces",
          message: `Base '${id}' has changed or its guard is stale.`,
        });
      else expectedBases.delete(id);
    } else if (replace || expectedBases.has(id))
      diagnostics.push({
        code: "PROPOSAL_BASE_MISSING",
        file: sourcePath,
        field: "replaces",
        message: `Replacement base '${id}' is absent.`,
      });
    overlay.set(id, {
      ...metadata,
      file: sourcePath,
      fieldLines: parsed.fieldLines,
      bodyByteRange: {
        offset: bytes.length - Buffer.byteLength(parsed.body),
        length: Buffer.byteLength(parsed.body),
      },
    });
  }
  for (const id of removals) {
    if (typeof id !== "string" || !id.includes(":"))
      diagnostics.push({
        code: "PROPOSAL_REMOVAL_INVALID",
        file: String(id),
        field: "remove",
        message: "Removal identities must be qualified artifact IDs.",
      });
  }
  if (diagnostics.length) return { graph: null, diagnostics };
  for (const id of removals) {
    if (overlay.has(id))
      diagnostics.push({
        code: "PROPOSAL_GUARD_CONFLICT",
        file: id,
        field: "remove",
        message: `Identity '${id}' cannot be replaced and removed in the same overlay.`,
      });
    const existing = baseById.get(id);
    const digest = expectedBases.get(id);
    if (!existing)
      diagnostics.push({
        code: "PROPOSAL_BASE_MISSING",
        file: id,
        field: "remove",
        message: `Removal base '${id}' is absent.`,
      });
    else if (!digest)
      diagnostics.push({
        code: "PROPOSAL_REMOVAL_GUARD_REQUIRED",
        file: existing.source,
        field: "remove",
        message: `Removal of '${id}' requires --expect-base.`,
      });
    else if (existing.sourceDigest !== digest)
      diagnostics.push({
        code: "PROPOSAL_BASE_STALE",
        file: existing.source,
        field: "remove",
        message: `Base '${id}' has changed.`,
      });
    else {
      guardedBaseIds.add(id);
      expectedBases.delete(id);
    }
  }
  for (const id of expectedBases.keys())
    diagnostics.push({
      code: "PROPOSAL_GUARD_UNUSED",
      file: id,
      field: "expect-base",
      message: `Base guard '${id}' was unused.`,
    });
  const current = await loadProjectScope(root, {
    roots: fullGraph.roots.architecture,
  });
  if (current.configDiagnostics.length || current.traversalDiagnostics.length) {
    diagnostics.push(
      ...current.configDiagnostics,
      ...current.traversalDiagnostics,
    );
  } else {
    if (scopeFingerprint(current) !== fullGraph.scopeFingerprint)
      diagnostics.push({
        code: "PROPOSAL_SCOPE_STALE",
        file: ".arcshape/config.yaml",
        field: "scope",
        message:
          "The effective project configuration or source scope changed while evaluating proposals.",
      });
    if (
      JSON.stringify(inventoryIdentity(current.inventory)) !==
      JSON.stringify(inventoryIdentity(fullGraph.inventory))
    )
      diagnostics.push({
        code: "SOURCE_CHANGED",
        file: String(root),
        field: "source",
        message:
          "The current source inventory changed while evaluating proposals.",
      });
  }
  for (const id of guardedBaseIds) {
    const base = baseById.get(id);
    if (!base) continue;
    try {
      const bytes = await readContainedBytes(root, resolve(root, base.source));
      const actual = computeArchitectureDigestV1(bytes);
      if (actual !== base.sourceDigest)
        diagnostics.push({
          code: "PROPOSAL_BASE_STALE",
          file: base.source,
          field: "replaces",
          message: `Base '${id}' changed while evaluating proposals; expected ${base.sourceDigest}, found ${actual}.`,
        });
    } catch (error) {
      diagnostics.push({
        code: "PROPOSAL_BASE_STALE",
        file: base.source,
        field: "replaces",
        message: `Base '${id}' could not be rechecked safely (${error.message}); expected ${base.sourceDigest}.`,
      });
    }
  }
  for (const [path, digest] of proposalDigests) {
    try {
      if (sha256(await readContainedBytes(root, path)) !== digest)
        diagnostics.push({
          code: "SOURCE_CHANGED",
          file: slash(relative(root, path)),
          field: "source",
          message:
            "A proposal file changed while the overlay was being evaluated.",
        });
    } catch (error) {
      diagnostics.push({
        code: "SOURCE_CHANGED",
        file: slash(relative(root, path)),
        field: "source",
        message: `A proposal file could not be rechecked safely (${error.message}).`,
      });
    }
  }
  if (diagnostics.length) return { graph: null, diagnostics };
  const sourceGuards = [...proposalDigests].map(([path, digest]) => ({
    path: slash(relative(root, path)),
    rawDigest: `sha256:${digest}`,
  }));
  if (overlay.size === 0 && removals.size === 0)
    return {
      graph: currentGraph,
      scope: { ...current, inventory: fullGraph.inventory },
      baseScope: current,
      sourceBytes: proposalSourceBytes,
      sourceGuards,
      diagnostics: [],
    };

  const artifacts = fullGraph.nodes
    .filter((node) => !removals.has(node.id) && !overlay.has(node.id))
    .map((node) => node.metadata);
  artifacts.push(...overlay.values());
  const supersededSources = new Set(
    [...new Set([...removals, ...overlay.keys()])]
      .map((id) => baseById.get(id)?.source)
      .filter(Boolean),
  );
  const inventoryByPath = new Map(
    fullGraph.inventory
      .filter((item) => !supersededSources.has(item.path))
      .map((item) => [item.path, { ...item }]),
  );
  for (const artifact of overlay.values()) {
    const bytes = proposalSourceBytes.get(artifact.file);
    const existing = inventoryByPath.get(artifact.file);
    inventoryByPath.set(artifact.file, {
      ...(existing ?? {}),
      path: artifact.file,
      bytes: bytes.length,
      digest: proposalSourceDigests.get(artifact.file),
      rawDigest: `sha256:${sha256(bytes)}`,
      roles: ["architecture", "consumer"],
      classification: "typed-artifact",
    });
  }
  const inventory = [...inventoryByPath.values()].sort((left, right) =>
    left.path.localeCompare(right.path, "en"),
  );
  const proposalScope = { ...current, inventory };
  const bodyRanges = new Map(
    fullGraph.nodes.map((node) => [node.source, node.bodyByteRange]),
  );
  for (const artifact of overlay.values())
    bodyRanges.set(artifact.file, artifact.bodyByteRange);
  const sourceDigests = new Map(proposalSourceDigests);
  const compiled = buildGraphSnapshot(
    proposalScope,
    artifacts,
    inventory,
    bodyRanges,
    [],
    sourceDigests,
  );
  if (compiled.diagnostics.length) return compiled;
  const presentation = selectArchitectureLifecycle(compiled.graph, {
    statuses: ["current", "proposed"],
  });
  if (!presentation.graph)
    return { graph: null, diagnostics: presentation.diagnostics };
  const overlayFingerprint = sha256(
    Buffer.from(
      JSON.stringify({
        proposals: [...proposalDigests]
          .map(([path, digest]) => [slash(relative(root, path)), digest])
          .sort(([a], [b]) => a.localeCompare(b, "en")),
        removals: [...removals].sort((a, b) => a.localeCompare(b, "en")),
      }),
    ),
  );
  return {
    graph: { ...presentation.graph, overlayFingerprint },
    scope: proposalScope,
    baseScope: current,
    sourceBytes: proposalSourceBytes,
    sourceGuards,
    diagnostics: [],
  };
}
