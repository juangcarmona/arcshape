import { lstat, open, realpath } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import ignore from "ignore";
import * as yaml from "js-yaml";

export const DEFAULT_SOURCE_EXCLUSIONS = Object.freeze([
  "docs/architecture/proposals/**",
  ".arcshape/cache/**",
  ".arcshape/proposals/**",
  "node_modules/**",
  ".git/**",
]);

// Match Windows file IDs exactly when checking the configured file's identity.
const useBigIntFileIdentity = process.platform === "win32";

function lstatForIdentity(path) {
  return useBigIntFileIdentity ? lstat(path, { bigint: true }) : lstat(path);
}

export function createSourceExclusionMatcher(config = {}) {
  return ignore().add([
    ...(Array.isArray(config.exclusions) ? config.exclusions : []),
    ...DEFAULT_SOURCE_EXCLUSIONS,
  ]);
}

const contained = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`));
};

async function readProjectConfig(root, configPath) {
  let current = root;
  for (const part of [".arcshape", "config.yaml"]) {
    current = resolve(current, part);
    const info = await lstatForIdentity(current);
    if (info.isSymbolicLink())
      throw new Error("Project configuration path must not use symlinks.");
    const actual = await realpath(current);
    if (!contained(root, actual))
      throw new Error("Project configuration path escapes the repository.");
  }
  const actual = await realpath(configPath);
  const handle = await open(actual, "r");
  let bytes;
  let opened;
  try {
    opened = useBigIntFileIdentity
      ? await handle.stat({ bigint: true })
      : await handle.stat();
    if (!opened.isFile())
      throw new Error("Project configuration is not a file.");
    bytes = await handle.readFile();
  } finally {
    await handle.close();
  }
  const after = await realpath(configPath);
  const afterInfo = await lstatForIdentity(after);
  if (
    !contained(root, after) ||
    after !== actual ||
    afterInfo.dev !== opened.dev ||
    afterInfo.ino !== opened.ino
  )
    throw new Error("Project configuration changed while it was read.");
  return bytes;
}

export async function loadProjectExclusionMatcher(root) {
  root = await realpath(root);
  const configPath = resolve(root, ".arcshape/config.yaml");
  let bytes;
  try {
    bytes = await readProjectConfig(root, configPath);
  } catch (error) {
    if (error.code === "ENOENT") return createSourceExclusionMatcher();
    throw error;
  }
  const config = yaml.load(bytes.toString("utf8"), {
    schema: yaml.JSON_SCHEMA,
  });
  if (
    config?.exclusions !== undefined &&
    (!Array.isArray(config.exclusions) ||
      config.exclusions.some((pattern) => typeof pattern !== "string"))
  )
    throw new Error("Project exclusions must be a list of path patterns.");
  return createSourceExclusionMatcher(config ?? {});
}
