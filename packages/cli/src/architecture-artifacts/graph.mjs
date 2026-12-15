import { createHash } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  rename,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import ignore from "ignore";
import {
  parseArtifactMarkdown,
  validateParsedArtifact,
  validateProjectConfig,
  validateRelationships,
  qualifyIdentity,
  applicabilityFor,
  CONTRACT_VERSION,
  RELATIONSHIPS,
} from "./index.mjs";
import { computeArchitectureDigestV1 } from "./citations/digest-v1.mjs";

const CACHE_VERSION = 1;
const GRAPH_COMPILER_VERSION = "a03-1";
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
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
const inside = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`));
};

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

export async function loadProjectScope(root = process.cwd(), options = {}) {
  root = await realpath(root);
  const configPath = resolve(root, ".arcshape/config.yaml");
  let config = { schema: "arcshape/v1" };
  try {
    const configSource = await readFile(configPath, "utf8");
    const yaml = await import("js-yaml");
    config = yaml.load(configSource, { schema: yaml.JSON_SCHEMA });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const configDiagnostics = validateProjectConfig(config, { file: configPath });
  if (configDiagnostics.length)
    return {
      root,
      config,
      configPath,
      configDiagnostics,
      files: [],
      inventory: [],
    };
  const normalizeRoots = (values) =>
    [
      ...new Set(
        values.map((value) =>
          slash(value).replace(/^\.\//, "").replace(/\/+$/, ""),
        ),
      ),
    ].sort((a, b) => a.localeCompare(b, "en"));
  const roots = normalizeRoots(
    options.roots?.length
      ? options.roots
      : (config["architecture-roots"] ?? ["docs/architecture"]),
  );
  const consumerRoots = normalizeRoots(
    config["consumer-roots"] ?? ["docs", "openspec"],
  );
  const patterns = [
    ...(config.exclusions ?? []),
    ".arcshape/cache/**",
    ".arcshape/proposals/**",
    "node_modules/**",
    ".git/**",
  ];
  const matcher = ignore().add(patterns);
  const files = new Map();
  const traversalDiagnostics = [];
  async function visit(current, role) {
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
    for (const entry of entries) {
      const path = resolve(current, entry.name);
      const rel = slash(relative(root, path));
      if (matcher.ignores(rel)) continue;
      const info = await lstat(path);
      if (info.isSymbolicLink()) {
        const target = await realpath(path).catch(() => null);
        if (!target || !inside(root, target))
          traversalDiagnostics.push({
            code: "SOURCE_SYMLINK_ESCAPE",
            file: rel,
            field: "path",
            message: "Source symlink escapes the repository.",
          });
        else if ((await lstat(target)).isDirectory()) await visit(target, role);
        else if (/\.md$/i.test(target))
          files.set(path, new Set([...(files.get(path) ?? []), role]));
      } else if (info.isDirectory()) await visit(path, role);
      else if (info.isFile() && /\.md$/i.test(path))
        files.set(path, new Set([...(files.get(path) ?? []), role]));
    }
  }
  for (const [role, values] of [
    ["architecture", roots],
    ["consumer", consumerRoots],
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
      const info = await lstat(path).catch((error) =>
        error.code === "ENOENT" ? null : Promise.reject(error),
      );
      if (!info) continue;
      const target = info.isSymbolicLink()
        ? await realpath(path).catch(() => null)
        : path;
      if (!target || !inside(root, target)) {
        traversalDiagnostics.push({
          code: "SOURCE_SYMLINK_ESCAPE",
          file: value,
          field: "path",
          message: "Configured source root resolves outside the repository.",
        });
        continue;
      }
      await visit(target, role);
    }
  const ordered = [...files.keys()].sort((a, b) =>
    slash(relative(root, a)).localeCompare(slash(relative(root, b)), "en"),
  );
  const inventory = [];
  for (let start = 0; start < ordered.length; start += 32) {
    const batch = await Promise.all(
      ordered.slice(start, start + 32).map(async (path) => {
        const bytes = await readFile(path);
        return {
          path: slash(relative(root, path)),
          bytes: bytes.length,
          digest: computeArchitectureDigestV1(bytes),
          rawDigest: `sha256:${sha256(bytes)}`,
          roles: [...files.get(path)].sort(),
          classification: files.get(path).has("architecture")
            ? "architecture-source"
            : "consumer-source",
        };
      }),
    );
    inventory.push(...batch);
  }
  return {
    root,
    config,
    configPath,
    configDiagnostics,
    traversalDiagnostics,
    files: ordered.filter((path) => files.get(path).has("architecture")),
    inventory,
    roots,
    consumerRoots,
  };
}

async function compileOnce(root, options) {
  const scope = await loadProjectScope(root, options);
  const diagnostics = [
    ...scope.configDiagnostics,
    ...(scope.traversalDiagnostics ?? []),
  ];
  if (diagnostics.length) return { graph: null, diagnostics, scope };
  const artifacts = [];
  const bodyRanges = new Map();
  const inventory = scope.inventory.map((item) => ({ ...item }));
  const inventoryByPath = new Map(inventory.map((item) => [item.path, item]));
  for (const path of scope.files) {
    const bytes = await readFile(path);
    const source = bytes.toString("utf8");
    const parsed = parseArtifactMarkdown(
      source,
      slash(relative(scope.root, path)),
    );
    if (!parsed.typed) {
      diagnostics.push(
        ...parsed.diagnostics.filter(
          (item) => item.code !== "ARTIFACT_FRONTMATTER_MISSING",
        ),
      );
      continue;
    }
    const sourceInventory = inventoryByPath.get(parsed.file);
    if (sourceInventory) sourceInventory.classification = "typed-artifact";
    const relativeParts = relative(scope.root, path).split(sep);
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
      sourceDigest: inventoryByPath.get(artifact.file)?.digest,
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
        const raw = typeof value === "string" ? value : value?.id;
        const target = raw?.includes(":") ? raw : `arcshape:${raw}`;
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
        addRefs(field, artifact[field].element, undefined, { endpoint: field });
    for (const field of ["source", "destination"]) {
      const endpoint = artifact[field];
      if (endpoint?.interface)
        addRefs(`${field}.interface`, endpoint.interface, undefined, {
          endpoint: field,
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
    scopeFingerprint: sha256(
      Buffer.from(
        JSON.stringify({
          roots: { architecture: scope.roots, consumer: scope.consumerRoots },
          config: scope.config,
          compiler: GRAPH_COMPILER_VERSION,
          contract: CONTRACT_VERSION,
        }),
      ),
    ),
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

export async function compileArchitectureGraph(
  root = process.cwd(),
  options = {},
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await compileOnce(root, options);
    if (!result.graph) return result;
    const after = await loadProjectScope(root, options);
    const sameInputs =
      JSON.stringify(result.scope.inventory) ===
        JSON.stringify(after.inventory) &&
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

function cachePath(scope) {
  return resolve(scope.root, ".arcshape/cache/index-v1.json");
}
async function writeCache(scope, graph) {
  const path = cachePath(scope);
  let current = scope.root;
  for (const part of [".arcshape", "cache"]) {
    current = resolve(current, part);
    try {
      const info = await lstat(current);
      if (info.isSymbolicLink() || !info.isDirectory())
        throw new Error(`Unsafe architecture cache ancestor '${current}'.`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      break;
    }
  }
  await mkdir(dirname(path), { recursive: true });
  if (!inside(scope.root, await realpath(dirname(path))))
    throw new Error("Architecture cache path escapes the repository.");
  const ignorePath = resolve(dirname(path), ".gitignore");
  try {
    await writeFile(ignorePath, "*\n!.gitignore\n", { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const graphDigest = `sha256:${sha256(Buffer.from(JSON.stringify(graph)))}`;
  const document =
    JSON.stringify(
      { cacheVersion: CACHE_VERSION, graphDigest, graph },
      null,
      2,
    ) + "\n";
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  try {
    await writeFile(temporary, document, { flag: "wx" });
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
  return path;
}
async function readCache(scope) {
  try {
    const cache = JSON.parse(await readFile(cachePath(scope), "utf8"));
    if (
      !isGraph(cache.graph) ||
      cache.cacheVersion !== CACHE_VERSION ||
      cache.graphDigest !==
        `sha256:${sha256(Buffer.from(JSON.stringify(cache.graph)))}`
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

export async function runArchitectureIndex(
  args = [],
  { root = process.cwd() } = {},
) {
  const opts = parseArgs(args);
  if (opts.has("--root")) root = resolve(opts.get("--root").at(-1));
  const scopeOptions = opts.has("--architecture-root")
    ? { roots: opts.get("--architecture-root") }
    : {};
  if (opts.has("--check")) {
    const scope = await loadProjectScope(root, scopeOptions);
    const existing = await readFile(cachePath(scope), "utf8").catch(() => null);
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
      parsed?.cacheVersion === CACHE_VERSION &&
      isGraph(parsed.graph) &&
      parsed.graphDigest ===
        `sha256:${sha256(Buffer.from(JSON.stringify(parsed.graph)))}` &&
      parsed.graph.scopeFingerprint === scopeFingerprint &&
      parsed.graph.inventoryFingerprint ===
        sha256(Buffer.from(JSON.stringify(inventoryIdentity(scope.inventory))));
    if (current) {
      const after = await loadProjectScope(root, scopeOptions);
      current =
        JSON.stringify(scope.inventory) === JSON.stringify(after.inventory) &&
        JSON.stringify(scope.config) === JSON.stringify(after.config);
    }
    return {
      exitCode: current ? 0 : 1,
      status: current ? "current" : existing ? "stale-or-corrupt" : "missing",
      diagnostics: [
        ...scope.configDiagnostics,
        ...(scope.traversalDiagnostics ?? []),
      ],
    };
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await compileArchitectureGraph(root, scopeOptions);
    if (!result.graph) return { exitCode: 1, diagnostics: result.diagnostics };
    const path = await writeCache(result.scope, result.graph);
    const after = await loadProjectScope(root, scopeOptions);
    if (
      JSON.stringify(result.scope.inventory) ===
        JSON.stringify(after.inventory) &&
      JSON.stringify(result.scope.config) === JSON.stringify(after.config)
    )
      return { exitCode: 0, path, graph: result.graph };
  }
  return {
    exitCode: 1,
    diagnostics: [
      {
        code: "SOURCE_CHANGED",
        file: String(root),
        field: "source",
        message: "Architecture sources changed while writing the index.",
      },
    ],
  };
}

export async function loadFreshArchitectureGraph(root = process.cwd()) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const scope = await loadProjectScope(root);
    const cached = await readCache(scope);
    if (cached) {
      const after = await loadProjectScope(root);
      if (
        JSON.stringify(scope.inventory) === JSON.stringify(after.inventory) &&
        JSON.stringify(scope.config) === JSON.stringify(after.config)
      )
        return { graph: cached, source: "cache", diagnostics: [] };
      continue;
    }
    const result = await compileArchitectureGraph(root);
    return { ...result, source: "memory" };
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
  const root = await realpath(options.root);
  const expectedBases = new Map();
  const removalValues = options.removals ?? [];
  const removals = new Set(removalValues);
  const proposalDigests = new Map();
  const proposalSourceDigests = new Map();
  if (removals.size !== removalValues.length)
    diagnostics.push({
      code: "PROPOSAL_GUARD_DUPLICATE",
      file: "<proposal>",
      field: "remove",
      message: "Removal identities must not be repeated.",
    });
  for (const value of options.expectBase ?? []) {
    const match = /^([^=]+)=(.+)$/.exec(value);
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
  const baseById = new Map(baseGraph.nodes.map((node) => [node.id, node]));
  const overlay = new Map();
  for (const path of proposalFiles) {
    const candidatePath = resolve(root, path);
    const absolutePath = await realpath(candidatePath).catch((error) =>
      error.code === "ENOENT" ? null : Promise.reject(error),
    );
    if (!absolutePath || !inside(root, absolutePath)) {
      diagnostics.push({
        code: "PROPOSAL_PATH_ESCAPE",
        file: path,
        field: "path",
        message: "Proposal files must remain inside the repository.",
      });
      continue;
    }
    const bytes = await readFile(absolutePath);
    proposalDigests.set(absolutePath, sha256(bytes));
    const sourcePath = slash(relative(root, absolutePath));
    proposalSourceDigests.set(sourcePath, computeArchitectureDigestV1(bytes));
    const parsed = parseArtifactMarkdown(bytes.toString("utf8"), sourcePath);
    if (!parsed.typed) {
      diagnostics.push(...parsed.diagnostics);
      continue;
    }
    const metadata = { ...parsed.metadata };
    const replace = metadata.replaces;
    delete metadata.replaces;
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
      const expected = expectedBases.get(id);
      if (!replace)
        diagnostics.push({
          code: "PROPOSAL_ID_COLLISION",
          file: sourcePath,
          field: "id",
          message: `Addition collides with existing '${id}'.`,
        });
      else if (!expected || replace.id !== id || replace.hash !== expected)
        diagnostics.push({
          code: "PROPOSAL_REPLACEMENT_GUARD_REQUIRED",
          file: sourcePath,
          field: "replaces",
          message: `Replacement of '${id}' requires matching replaces guard and --expect-base.`,
        });
      else if (expected !== existing.sourceDigest)
        diagnostics.push({
          code: "PROPOSAL_BASE_STALE",
          file: sourcePath,
          field: "replaces",
          message: `Base '${id}' has changed.`,
        });
      else expectedBases.delete(id);
    } else if (replace || expectedBases.has(id))
      diagnostics.push({
        code: "PROPOSAL_BASE_MISSING",
        file: sourcePath,
        field: "replaces",
        message: `Replacement base '${id}' is absent.`,
      });
    diagnostics.push(
      ...validateParsedArtifact({ ...parsed, metadata }, { file: sourcePath }),
    );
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
    else expectedBases.delete(id);
  }
  for (const id of expectedBases.keys())
    diagnostics.push({
      code: "PROPOSAL_GUARD_UNUSED",
      file: id,
      field: "expect-base",
      message: `Base guard '${id}' was unused.`,
    });
  const nodes = baseGraph.nodes.filter(
    (node) => !removals.has(node.id) && !overlay.has(node.id),
  );
  for (const [id, artifact] of overlay)
    nodes.push({
      id,
      localId: artifact.id,
      type: artifact.type,
      title: artifact.title,
      summary: artifact.summary,
      status: artifact.status,
      section: artifact["arc42-section"],
      source: artifact.file,
      sourceDigest: proposalSourceDigests.get(artifact.file),
      fieldLines: artifact.fieldLines,
      bodyByteRange: artifact.bodyByteRange,
      metadata: artifact,
    });
  if (!diagnostics.length)
    diagnostics.push(
      ...validateRelationships([...nodes.map((node) => node.metadata ?? node)]),
    );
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
  for (const node of nodes) {
    const artifact = node.metadata ?? node;
    const from = node.id;
    for (const field of Object.keys(RELATIONSHIPS)) {
      if (["source", "destination", "relationship"].includes(field)) continue;
      const values =
        artifact[field] === undefined
          ? []
          : Array.isArray(artifact[field])
            ? artifact[field]
            : [artifact[field]];
      for (const raw of values) {
        if (raw === "*") continue;
        const id = typeof raw === "string" ? raw : raw?.id;
        const target = id?.includes(":") ? id : `arcshape:${id}`;
        const inverse = RELATIONSHIPS[field]?.inverse;
        add(
          from,
          target,
          field,
          node.source ?? artifact.file ?? "<proposal>",
          field,
          true,
          { line: artifact.fieldLines?.[field] },
        );
        if (inverse)
          add(
            target,
            from,
            inverse,
            node.source ?? artifact.file ?? "<proposal>",
            field,
            false,
            { line: artifact.fieldLines?.[field] },
          );
      }
    }
    for (const field of ["source", "destination"]) {
      const value = artifact[field]?.element;
      if (value) {
        const target = value.includes(":") ? value : `arcshape:${value}`;
        add(
          from,
          target,
          field,
          node.source ?? artifact.file ?? "<proposal>",
          `${field}.element`,
        );
      }
      if (artifact[field]?.interface) {
        const interfaceId = artifact[field].interface;
        add(
          from,
          interfaceId.includes(":") ? interfaceId : `arcshape:${interfaceId}`,
          `${field}.interface`,
          node.source ?? artifact.file ?? "<proposal>",
          `${field}.interface`,
          true,
          { endpoint: field },
        );
      }
    }
    for (const [index, step] of (artifact.steps ?? []).entries()) {
      const target = step.relationship.includes(":")
        ? step.relationship
        : `arcshape:${step.relationship}`;
      const stepDetails = {
        line: artifact.fieldLines?.steps,
        order: step.order,
        direction: step.direction ?? "source-to-destination",
        index,
      };
      add(
        from,
        target,
        "relationship",
        node.source ?? artifact.file ?? "<proposal>",
        "steps.relationship",
        true,
        stepDetails,
      );
      add(
        target,
        from,
        RELATIONSHIPS.relationship.inverse,
        node.source ?? artifact.file ?? "<proposal>",
        "steps.relationship",
        false,
        stepDetails,
      );
    }
  }
  edges.sort((a, b) =>
    `${a.from}\0${a.relation}\0${a.to}\0${a.source}\0${a.field}\0${a.authored}`.localeCompare(
      `${b.from}\0${b.relation}\0${b.to}\0${b.source}\0${b.field}\0${b.authored}`,
      "en",
    ),
  );
  const globalRules = nodes.flatMap((node) =>
    ["applies-to", "decides-for"].flatMap((field) => {
      const application = applicabilityFor(node.metadata ?? node, field);
      return application.state === "explicit-global"
        ? [{ id: node.id, field, source: node.source }]
        : [];
    }),
  );
  const current = await loadProjectScope(root, {
    roots: baseGraph.roots.architecture,
  });
  if (
    JSON.stringify(inventoryIdentity(current.inventory)) !==
    JSON.stringify(inventoryIdentity(baseGraph.inventory))
  )
    diagnostics.push({
      code: "SOURCE_CHANGED",
      file: String(root),
      field: "source",
      message:
        "The current source inventory changed while evaluating proposals.",
    });
  for (const [path, digest] of proposalDigests)
    if (sha256(await readFile(path)) !== digest)
      diagnostics.push({
        code: "SOURCE_CHANGED",
        file: slash(relative(root, path)),
        field: "source",
        message:
          "A proposal file changed while the overlay was being evaluated.",
      });
  const graph = diagnostics.length
    ? null
    : {
        ...baseGraph,
        nodes: nodes.sort((a, b) => a.id.localeCompare(b.id, "en")),
        edges,
        globalRules,
      };
  return { graph, diagnostics };
}
