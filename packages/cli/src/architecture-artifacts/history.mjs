import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { TextDecoder } from "node:util";
import * as yaml from "js-yaml";
import { posix } from "node:path";
import {
  compileArchitectureGraphFromSources,
  selectArchitectureLifecycle,
} from "./graph.mjs";
import { computeArchitectureDigestV1 } from "./citations/digest-v1.mjs";
import { CONTRACT_VERSION, validateProjectConfig } from "./index.mjs";
import { createSourceExclusionMatcher } from "./source-exclusions.mjs";

const MAX_TREE_ENTRIES = 100_000;
const MAX_TREE_BYTES = 128 * 1024 * 1024;
const MAX_BLOB_BYTES = 16 * 1024 * 1024;
const MAX_TOTAL_BYTES = 128 * 1024 * 1024;
const MAX_HISTORY_MS = 30_000;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const compare = (left, right) => left.localeCompare(right, "en");

function unavailable(code, message, revision) {
  return {
    state: "unavailable",
    revision,
    diagnostics: [{ code, message }],
  };
}

function historyError(code, message) {
  return Object.assign(new Error(message), { code });
}

async function runGit(args, { cwd, input, maxOutput, deadline }) {
  const remaining = deadline - Date.now();
  if (remaining <= 0)
    throw historyError(
      "HISTORY_LIMIT_TIME",
      "Historical read exceeded 30 seconds.",
    );
  return await new Promise((resolve, reject) => {
    const child = spawn(
      "git",
      ["--no-replace-objects", "--no-lazy-fetch", ...args],
      {
        cwd,
        env: {
          ...process.env,
          GIT_NO_REPLACE_OBJECTS: "1",
          GIT_OPTIONAL_LOCKS: "0",
          GIT_TERMINAL_PROMPT: "0",
          GIT_PAGER: "cat",
        },
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    const stdout = [];
    const stderr = [];
    let outputBytes = 0;
    let errorBytes = 0;
    let settled = false;
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
      finish(
        historyError(
          "HISTORY_LIMIT_TIME",
          "Historical read exceeded 30 seconds.",
        ),
      );
    }, remaining);
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve(value);
    };
    child.stdout.on("data", (part) => {
      outputBytes += part.length;
      if (outputBytes > maxOutput) {
        child.kill("SIGKILL");
        finish(
          historyError(
            "HISTORY_LIMIT_BYTES",
            "Historical command output exceeded its byte limit.",
          ),
        );
      } else stdout.push(part);
    });
    child.stderr.on("data", (part) => {
      errorBytes += part.length;
      if (errorBytes > 1024 * 1024) {
        child.kill("SIGKILL");
        finish(
          historyError(
            "HISTORY_LIMIT_BYTES",
            "Historical command diagnostics exceeded the 1 MiB byte limit.",
          ),
        );
      } else stderr.push(part);
    });
    child.once("error", (error) =>
      finish(
        historyError(
          "HISTORY_GIT_UNAVAILABLE",
          `Git could not be started (${error.message}).`,
        ),
      ),
    );
    child.once("close", (code) => {
      if (settled) return;
      if (code !== 0) {
        const detail = Buffer.concat(stderr).toString("utf8").trim();
        finish(
          historyError(
            "HISTORY_OBJECT_UNAVAILABLE",
            detail || `Git object command exited with status ${code}.`,
          ),
        );
      } else finish(undefined, Buffer.concat(stdout));
    });
    child.stdin.end(input);
  });
}

function parseTree(bytes) {
  if (bytes.length > MAX_TREE_BYTES)
    throw historyError(
      "HISTORY_LIMIT_BYTES",
      "Historical tree listing exceeded 128 MiB.",
    );
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const entries = [];
  let start = 0;
  while (start < bytes.length) {
    const end = bytes.indexOf(0, start);
    if (end < 0)
      throw historyError(
        "HISTORY_TREE_INVALID",
        "Historical tree listing was not NUL terminated.",
      );
    const row = bytes.subarray(start, end);
    const tab = row.indexOf(0x09);
    if (tab < 0)
      throw historyError(
        "HISTORY_TREE_INVALID",
        "Historical tree entry had no path separator.",
      );
    const header = row.subarray(0, tab).toString("ascii");
    const match = /^(\d{6}) (blob|commit) ([0-9a-f]{40}|[0-9a-f]{64})$/.exec(
      header,
    );
    if (!match)
      throw historyError(
        "HISTORY_TREE_INVALID",
        "Historical tree entry had an invalid object header.",
      );
    const path = decoder.decode(row.subarray(tab + 1));
    if (
      !path ||
      path.startsWith("/") ||
      path.split("/").some((part) => !part || part === "." || part === "..")
    )
      throw historyError(
        "HISTORY_TREE_INVALID",
        "Historical tree contained a non-normalized path.",
      );
    entries.push({ mode: match[1], type: match[2], oid: match[3], path });
    if (entries.length > MAX_TREE_ENTRIES)
      throw historyError(
        "HISTORY_LIMIT_ENTRIES",
        "Historical tree exceeded 100,000 entries.",
      );
    start = end + 1;
  }
  return entries;
}

function rootsFor(config) {
  const normalize = (values) => {
    const normalized = new Set();
    for (const value of values) {
      if (typeof value !== "string" || !value.trim() || posix.isAbsolute(value))
        throw historyError(
          "HISTORY_CONFIG_UNSUPPORTED",
          "Historical roots must be non-empty repository-relative paths.",
        );
      let end = value.length;
      while (end > 0 && value[end - 1] === "/") end -= 1;
      const path = value.slice(0, end).replace(/^\.\//, "");
      if (!path || path.split("/").some((part) => part === ".."))
        throw historyError(
          "HISTORY_CONFIG_UNSUPPORTED",
          "Historical root is not normalized and repository relative.",
        );
      normalized.add(path);
    }
    return [...normalized].sort(compare);
  };
  return {
    architecture: normalize(
      config["architecture-roots"] ?? ["docs/architecture"],
    ),
    consumer: normalize(config["consumer-roots"] ?? ["docs", "openspec"]),
  };
}

function isWithinRoot(path, root) {
  return path === root || path.startsWith(`${root}/`);
}

function selectedByRoots(path, roots) {
  return roots.some((root) => isWithinRoot(path, root));
}

async function readBatch(cwd, oids, deadline) {
  if (oids.length === 0) return new Map();
  const input = Buffer.from(`${oids.join("\n")}\n`);
  const output = await runGit(["cat-file", "--batch"], {
    cwd,
    input,
    maxOutput: MAX_TOTAL_BYTES + oids.length * 128,
    deadline,
  });
  const records = new Map();
  let offset = 0;
  let total = 0;
  for (const expectedOid of oids) {
    const headerEnd = output.indexOf(0x0a, offset);
    if (headerEnd < 0)
      throw historyError(
        "HISTORY_OBJECT_INVALID",
        "Git returned a truncated batch header.",
      );
    const header = output.subarray(offset, headerEnd).toString("ascii");
    const headerMatch = /^([0-9a-f]{40}|[0-9a-f]{64}) blob (\d+)$/.exec(header);
    if (!headerMatch || headerMatch[1] !== expectedOid)
      throw historyError(
        "HISTORY_OBJECT_UNAVAILABLE",
        "A selected historical blob is missing or unavailable.",
      );
    const size = Number(headerMatch[2]);
    if (!Number.isSafeInteger(size) || size > MAX_BLOB_BYTES)
      throw historyError(
        "HISTORY_LIMIT_BLOB",
        "Historical blob exceeded 16 MiB.",
      );
    total += size;
    if (total > MAX_TOTAL_BYTES)
      throw historyError(
        "HISTORY_LIMIT_BYTES",
        "Selected historical blobs exceeded 128 MiB total.",
      );
    offset = headerEnd + 1;
    const end = offset + size;
    if (end >= output.length || output[end] !== 0x0a)
      throw historyError(
        "HISTORY_OBJECT_INVALID",
        "Git returned a truncated historical blob.",
      );
    records.set(expectedOid, output.subarray(offset, end));
    offset = end + 1;
  }
  if (offset !== output.length)
    throw historyError(
      "HISTORY_OBJECT_INVALID",
      "Git returned unexpected trailing batch data.",
    );
  return records;
}

/** Load an immutable historical source graph without checking out or writing files. */
export async function loadHistoricalArchitectureGraph(root, revision) {
  const started = Date.now();
  const deadline = started + MAX_HISTORY_MS;
  if (typeof revision !== "string" || !revision || revision.length > 4096)
    return unavailable(
      "HISTORY_REVISION_INVALID",
      "Historical revision is invalid.",
      revision,
    );
  try {
    const probe = await runGit(["--version"], {
      cwd: root,
      maxOutput: 4096,
      deadline,
    });
    if (!/^git version \d+\.\d+/.test(probe.toString("utf8").trim()))
      throw historyError(
        "HISTORY_GIT_CAPABILITY_UNAVAILABLE",
        "Git version probe returned an unsupported response.",
      );
    const resolved = (
      await runGit(
        ["rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`],
        { cwd: root, maxOutput: 4096, deadline },
      )
    )
      .toString("ascii")
      .trim();
    if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(resolved))
      throw historyError(
        "HISTORY_REVISION_INVALID",
        "Historical revision did not resolve to a commit object.",
      );
    const tree = parseTree(
      await runGit(["ls-tree", "-r", "-z", "--full-tree", resolved], {
        cwd: root,
        maxOutput: MAX_TREE_BYTES,
        deadline,
      }),
    );
    let config = { schema: CONTRACT_VERSION };
    const configEntry = tree.find(
      (entry) => entry.path === ".arcshape/config.yaml",
    );
    if (configEntry) {
      if (configEntry.mode !== "100644" && configEntry.mode !== "100755")
        throw historyError(
          "HISTORY_CONFIG_UNSUPPORTED",
          "Historical project configuration uses an unsupported Git mode.",
        );
      const source = (await readBatch(root, [configEntry.oid], deadline)).get(
        configEntry.oid,
      );
      if (source.length > MAX_BLOB_BYTES)
        throw historyError(
          "HISTORY_LIMIT_BLOB",
          "Historical configuration exceeded 16 MiB.",
        );
      try {
        config = yaml.load(source.toString("utf8"), {
          schema: yaml.JSON_SCHEMA,
        });
      } catch (error) {
        throw historyError(
          "HISTORY_CONFIG_UNSUPPORTED",
          `Historical project configuration could not be parsed (${error.message}).`,
        );
      }
    }
    const configDiagnostics = validateProjectConfig(config);
    if (configDiagnostics.length)
      throw historyError(
        "HISTORY_CONFIG_UNSUPPORTED",
        "Historical project configuration is unsupported by this reader.",
      );
    const roots = rootsFor(config);
    const matcher = createSourceExclusionMatcher(config);
    const selected = [];
    const configuredRoots = [
      ...new Set([...roots.architecture, ...roots.consumer]),
    ];
    const configPath = ".arcshape/config.yaml";
    for (const entry of tree) {
      const roles = [];
      if (selectedByRoots(entry.path, roots.architecture))
        roles.push("architecture");
      if (selectedByRoots(entry.path, roots.consumer)) roles.push("consumer");
      const blockingRoots = configuredRoots.filter((root) =>
        root.startsWith(`${entry.path}/`),
      );
      const blocksConfig = configPath.startsWith(`${entry.path}/`);
      const isConfig = entry.path === configPath;
      const isConfiguredRoot = configuredRoots.includes(entry.path);
      const requiredPath =
        blockingRoots.length || blocksConfig || isConfig || isConfiguredRoot;
      if (!roles.length && !requiredPath) continue;
      if (roles.length && !requiredPath && matcher.ignores(entry.path))
        continue;
      if (entry.type === "commit" || entry.mode === "160000")
        throw historyError(
          "HISTORY_GITLINK_UNSUPPORTED",
          `${blocksConfig || isConfig ? "Historical project configuration" : "Selected historical root or source"} contains Git link '${entry.path}', which is unsupported.`,
        );
      if (entry.mode === "120000")
        throw historyError(
          blocksConfig || isConfig
            ? "HISTORY_CONFIG_UNSUPPORTED"
            : "HISTORY_SYMLINK_UNSUPPORTED",
          `${blocksConfig || isConfig ? "Historical project configuration path" : "Selected historical root or source"} '${entry.path}' uses an unsupported symlink mode.`,
        );
      if (blockingRoots.length || blocksConfig)
        throw historyError(
          blocksConfig
            ? "HISTORY_CONFIG_UNSUPPORTED"
            : "HISTORY_ROOT_UNAVAILABLE",
          `Historical path '${entry.path}' prevents traversal of a configured root or configuration file.`,
        );
      if (isConfiguredRoot)
        throw historyError(
          "HISTORY_ROOT_UNAVAILABLE",
          `Configured historical root '${entry.path}' is a file, not a traversable directory.`,
        );
      if (!roles.length) continue;
      if (entry.path.toLowerCase().endsWith(".md")) {
        if (entry.mode !== "100644" && entry.mode !== "100755")
          throw historyError(
            "HISTORY_SYMLINK_UNSUPPORTED",
            `Selected source '${entry.path}' uses an unsupported Git mode.`,
          );
        selected.push({ ...entry, roles: roles.sort() });
      }
    }
    if (selected.length > MAX_TREE_ENTRIES)
      throw historyError(
        "HISTORY_LIMIT_ENTRIES",
        "Selected historical source entries exceeded 100,000.",
      );
    const byOid = new Map();
    for (const item of selected) byOid.set(item.oid, item.oid);
    const blobs = await readBatch(root, [...byOid.keys()], deadline);
    const inventory = selected.map((item) => {
      const bytes = blobs.get(item.oid);
      const rawDigest = sha256(bytes);
      return {
        path: item.path,
        bytes: bytes.length,
        digest:
          bytes.indexOf(0x0d) === -1
            ? `sha256-v1:${rawDigest}`
            : computeArchitectureDigestV1(bytes),
        rawDigest: `sha256:${rawDigest}`,
        roles: item.roles,
        classification: item.roles.includes("architecture")
          ? "architecture-source"
          : "consumer-source",
      };
    });
    const scope = {
      root,
      config,
      configDiagnostics: [],
      traversalDiagnostics: [],
      files: inventory
        .filter((item) => item.roles.includes("architecture"))
        .map((item) => item.path),
      inventory,
      roots: roots.architecture,
      consumerRoots: roots.consumer,
    };
    const objectByPath = new Map(selected.map((item) => [item.path, item.oid]));
    const sources = new Map(
      inventory.map((item) => [
        item.path,
        blobs.get(objectByPath.get(item.path)),
      ]),
    );
    const compiled = compileArchitectureGraphFromSources(scope, sources);
    if (!compiled.graph)
      throw historyError(
        "HISTORY_CONTRACT_UNSUPPORTED",
        "Historical architecture sources do not compile under the admitted contract.",
      );
    if (Date.now() > deadline)
      throw historyError(
        "HISTORY_LIMIT_TIME",
        "Historical read exceeded 30 seconds.",
      );
    const lifecycle = selectArchitectureLifecycle(compiled.graph, {
      statuses: ["current"],
    });
    if (!lifecycle.graph)
      throw historyError(
        "HISTORY_CONTRACT_UNSUPPORTED",
        "Historical lifecycle selection could not be compiled.",
      );
    return {
      state: "available",
      revision: resolved,
      graph: lifecycle.graph,
      citationGraph: compiled.graph,
      scope,
      sourceBytes: sources,
      source: "git-objects",
    };
  } catch (error) {
    return unavailable(
      error.code ?? "HISTORY_UNAVAILABLE",
      `Historical architecture state is unavailable (${error.message}).`,
      revision,
    );
  }
}
