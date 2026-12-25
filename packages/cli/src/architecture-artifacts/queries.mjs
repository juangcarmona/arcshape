import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  createProposalGraph,
  loadFreshArchitectureGraph,
  readRepositoryEvidence,
  readScopedSource,
  selectArchitectureLifecycle,
  verifyArchitectureGraphSnapshot,
} from "./graph.mjs";
import { runArchitectureGraphQueryTransaction } from "./graph-core.mjs";
import { clearVerifiedSourceCapture } from "./verified-source-capture.mjs";
import { loadHistoricalArchitectureGraph } from "./history.mjs";
import { computeArchitectureDigestV1 } from "./citations/digest-v1.mjs";
import {
  ARC42_SECTIONS,
  ARTIFACT_TYPES,
  CURRENT_STATUSES,
  RELATIONSHIP_ID_PATTERN,
  RELATIONSHIP_FILTERS,
} from "./registry.mjs";
import { digestEvidenceBytes } from "./evidence/digest.mjs";

const DEFAULT_BUDGET = 16 * 1024;
const DISCOVERY_LIMIT = 20;
const IMPACT_EXPANSION_LIMIT = 500;
const IMPACT_EXPANSION_WORK_LIMIT = IMPACT_EXPANSION_LIMIT * 3;
const IMPACT_PATH_LIMIT = 4;
const IMPACT_PRODUCT_REFERENCE_LIMIT = 8;
const QUALIFIED_ARTIFACT_ID_PATTERN = new RegExp(RELATIONSHIP_ID_PATTERN);
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const compare = (a, b) => a.localeCompare(b, "en");
const normalize = (value) => String(value).trim().toLowerCase();

function parseOptions(args, command) {
  const options = new Map();
  const positional = [];
  const allowed = new Set([
    "--format",
    "--search",
    "--type",
    "--section",
    "--tag",
    "--status",
    "--relation",
    "--direction",
    "--depth",
    "--max-bytes",
    "--limit",
    "--cursor",
    "--id",
    "--purpose",
    "--view",
    "--bulk",
    "--acknowledge",
    "--against",
    "--proposal",
    "--remove",
    "--expect-base",
    "--include-product",
  ]);
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (!key.startsWith("--")) {
      positional.push(key);
      continue;
    }
    if (!allowed.has(key))
      throw Object.assign(new Error(`Unknown option '${key}'.`), {
        exitCode: 2,
      });
    if (key === "--bulk" || key === "--include-product") {
      if (options.has(key))
        throw Object.assign(new Error(`Option '${key}' may be used once.`), {
          exitCode: 2,
        });
      options.set(key, [true]);
      continue;
    }
    const value = args[i + 1];
    if (!value || value.startsWith("--"))
      throw Object.assign(new Error(`Option '${key}' requires a value.`), {
        exitCode: 2,
      });
    options.set(key, [...(options.get(key) ?? []), value]);
    i++;
  }
  const singleton = [
    "--format",
    "--search",
    "--direction",
    "--depth",
    "--max-bytes",
    "--limit",
    "--cursor",
    "--id",
    "--purpose",
    "--view",
    "--against",
    "--include-product",
  ];
  for (const key of singleton)
    if ((options.get(key)?.length ?? 0) > 1)
      throw Object.assign(new Error(`Option '${key}' may be used once.`), {
        exitCode: 2,
      });
  const get = (key) => options.get(key)?.[0];
  const format = get("--format") ?? "text";
  if (!["text", "json"].includes(format))
    throw Object.assign(new Error("--format must be text or json."), {
      exitCode: 2,
    });
  const direction =
    get("--direction") ?? (command === "impact" ? "incoming" : "both");
  if (!["incoming", "outgoing", "both"].includes(direction))
    throw Object.assign(
      new Error("--direction must be incoming, outgoing or both."),
      { exitCode: 2 },
    );
  const number = (key, fallback, min, max = Number.MAX_SAFE_INTEGER) => {
    if (get(key) === undefined) return fallback;
    if (!/^\d+$/.test(get(key)))
      throw Object.assign(new Error(`${key} must be a nonnegative integer.`), {
        exitCode: 2,
      });
    const value = Number(get(key));
    if (!Number.isSafeInteger(value) || value < min || value > max)
      throw Object.assign(
        new Error(`${key} must be between ${min} and ${max}.`),
        { exitCode: 2 },
      );
    return value;
  };
  const maxBytes = number("--max-bytes", DEFAULT_BUDGET, 1024);
  const limit = number("--limit", DISCOVERY_LIMIT, 1, 1000);
  const depth = number("--depth", command === "impact" ? 2 : 1, 0, 100);
  if ((get("--cursor")?.length ?? 0) > 4096)
    throw Object.assign(new Error("--cursor exceeds 4096 characters."), {
      exitCode: 2,
    });
  const purpose = get("--purpose");
  if (options.has("--view") && !["graph", "context"].includes(command))
    throw Object.assign(
      new Error("--view is supported only by graph and context."),
      {
        exitCode: 2,
      },
    );
  if (options.has("--view") && purpose)
    throw Object.assign(
      new Error(
        "A view boundary cannot establish decision completeness; use a separate context --purpose decision query.",
      ),
      {
        exitCode: 2,
      },
    );
  if (purpose && purpose !== "decision")
    throw Object.assign(new Error("--purpose must be decision."), {
      exitCode: 2,
    });
  if (command === "graph" && options.has("--bulk") && format !== "json")
    throw Object.assign(new Error("--bulk requires --format json."), {
      exitCode: 2,
    });
  if (command !== "graph" && options.has("--bulk"))
    throw Object.assign(new Error("--bulk is supported only by graph."), {
      exitCode: 2,
    });
  if (command === "context" && !get("--id"))
    throw Object.assign(new Error("context requires --id <identity>."), {
      exitCode: 2,
    });
  if (command === "graph" && !options.has("--bulk") && !get("--id"))
    throw Object.assign(
      new Error(
        "graph requires --id <identity>; use --bulk for the complete scoped graph.",
      ),
      { exitCode: 2 },
    );
  if (command === "impact" && !get("--id"))
    throw Object.assign(new Error("impact requires --id <identity>."), {
      exitCode: 2,
    });
  if (command !== "context" && purpose)
    throw Object.assign(new Error("--purpose is supported only by context."), {
      exitCode: 2,
    });
  if (command === "artifacts") {
    const subcommand = positional[0];
    if (subcommand === "list" && positional.length !== 1)
      throw Object.assign(new Error("artifacts list takes no identity."), {
        exitCode: 2,
      });
    if (subcommand === "show" && (positional.length > 2 || get("--id")))
      throw Object.assign(
        new Error(
          "artifacts show accepts one identity, either positional or --id.",
        ),
        { exitCode: 2 },
      );
    const allowedForArtifacts = new Set([
      "--format",
      "--max-bytes",
      ...(subcommand === "list"
        ? [
            "--search",
            "--type",
            "--section",
            "--tag",
            "--status",
            "--limit",
            "--cursor",
          ]
        : ["--id", "--status"]),
    ]);
    for (const key of options.keys())
      if (!allowedForArtifacts.has(key))
        throw Object.assign(
          new Error(
            `${key} is not supported by artifacts ${subcommand ?? ""}.`,
          ),
          { exitCode: 2 },
        );
  } else if (positional.length) {
    throw Object.assign(
      new Error(`Unexpected positional argument '${positional[0]}'.`),
      { exitCode: 2 },
    );
  }
  if (
    command !== "impact" &&
    ["--against", "--proposal", "--remove", "--expect-base"].some((key) =>
      options.has(key),
    )
  )
    throw Object.assign(
      new Error("Comparison, proposal and product options require impact."),
      { exitCode: 2 },
    );
  if (
    options.has("--include-product") &&
    !["context", "impact"].includes(command)
  )
    throw Object.assign(
      new Error("--include-product is supported only by context and impact."),
      { exitCode: 2 },
    );
  if (command === "graph" && options.has("--bulk")) {
    const allowedForBulk = new Set(["--format", "--bulk"]);
    for (const key of options.keys())
      if (!allowedForBulk.has(key))
        throw Object.assign(
          new Error(`${key} cannot be combined with graph --bulk.`),
          { exitCode: 2 },
        );
  }
  if (command === "context" && options.has("--acknowledge") && !purpose)
    throw Object.assign(
      new Error("--acknowledge requires context --purpose decision."),
      { exitCode: 2 },
    );
  for (const value of options.get("--type") ?? [])
    if (!Object.hasOwn(ARTIFACT_TYPES, value))
      throw Object.assign(new Error(`Unknown artifact type '${value}'.`), {
        exitCode: 2,
      });
  for (const value of options.get("--section") ?? [])
    if (!ARC42_SECTIONS.includes(value))
      throw Object.assign(new Error(`Unknown arc42 section '${value}'.`), {
        exitCode: 2,
      });
  for (const value of options.get("--status") ?? [])
    if (!CURRENT_STATUSES.includes(value))
      throw Object.assign(new Error(`Unknown lifecycle status '${value}'.`), {
        exitCode: 2,
      });
  for (const value of options.get("--relation") ?? [])
    if (!RELATIONSHIP_FILTERS.includes(value))
      throw Object.assign(new Error(`Unknown relationship '${value}'.`), {
        exitCode: 2,
      });
  return {
    format,
    direction,
    maxBytes,
    limit,
    depth,
    purpose,
    view: get("--view"),
    search: get("--search"),
    id: get("--id"),
    cursor: get("--cursor"),
    bulk: options.has("--bulk"),
    against: get("--against"),
    proposalFiles: options.get("--proposal") ?? [],
    removals: options.get("--remove") ?? [],
    expectBase: options.get("--expect-base") ?? [],
    includeProduct: options.has("--include-product"),
    acknowledge: options.get("--acknowledge") ?? [],
    filters: Object.fromEntries(
      ["--type", "--section", "--tag", "--status"].map((key) => [
        key.slice(2),
        options.get(key) ?? [],
      ]),
    ),
    relations: options.get("--relation") ?? [],
    positional,
  };
}

function nodeMetadata(node, relationCounts) {
  return {
    id: node.id,
    type: node.type,
    title: node.title,
    summary: node.summary,
    section: node.section,
    status: node.status,
    source: node.source,
    tags: [...(node.metadata.tags ?? [])],
    relations: relationCounts.get(node.id) ?? {},
  };
}

function buildRelationCounts(edges, selectedIds) {
  const relationCounts = new Map();
  const selected = selectedIds ? new Set(selectedIds) : undefined;
  for (const edge of edges) {
    for (const id of [edge.from, edge.to]) {
      if (selected && !selected.has(id)) continue;
      const byRelation = relationCounts.get(id) ?? {};
      byRelation[edge.relation] = (byRelation[edge.relation] ?? 0) + 1;
      relationCounts.set(id, byRelation);
    }
  }
  return relationCounts;
}

const SNAPSHOT_SCOPE_OPTION_KEYS = new Set([
  "roots",
  "readerDocsDir",
  "supplementaryRoots",
  "supplementaryFiles",
]);

function metadataSnapshotError(code, message, diagnostics = [], extra = {}) {
  const first = diagnostics[0];
  const error = new Error(first?.message ?? message);
  error.code = code;
  error.diagnostics = diagnostics.map((diagnostic) => ({ ...diagnostic }));
  Object.assign(error, extra);
  return error;
}

function isRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function ownDataProperties(value, label, allowedKeys) {
  if (!isRecord(value))
    throw metadataSnapshotError(
      "INVALID_QUERY",
      `${label} must be a plain object.`,
      [
        {
          code: "INVALID_QUERY",
          field: label,
          message: `${label} must be a plain object.`,
        },
      ],
    );
  const properties = Object.getOwnPropertyDescriptors(value);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || !allowedKeys.has(key))
      throw metadataSnapshotError(
        "INVALID_QUERY",
        `${label} contains an unsupported option '${String(key)}'.`,
        [
          {
            code: "INVALID_QUERY",
            field: label,
            message: `${label} contains an unsupported option '${String(key)}'.`,
          },
        ],
      );
    const descriptor = properties[key];
    if (!descriptor || !Object.hasOwn(descriptor, "value"))
      throw metadataSnapshotError(
        "INVALID_QUERY",
        `${label}.${key} must be a data property.`,
        [
          {
            code: "INVALID_QUERY",
            field: `${label}.${key}`,
            message: `${label}.${key} must be a data property.`,
          },
        ],
      );
  }
  return Object.fromEntries(
    Object.entries(properties).map(([key, descriptor]) => [
      key,
      descriptor.value,
    ]),
  );
}

function captureMetadataSnapshotOptions(options) {
  const values = ownDataProperties(
    options,
    "options",
    new Set(["root", "statuses", "scopeOptions"]),
  );
  const root = values.root === undefined ? process.cwd() : values.root;
  if (typeof root !== "string" || !root.trim())
    throw metadataSnapshotError(
      "INVALID_QUERY",
      "root must be a non-empty path string.",
      [
        {
          code: "INVALID_QUERY",
          field: "root",
          message: "root must be a non-empty path string.",
        },
      ],
    );

  const statuses =
    values.statuses === undefined ? ["current"] : values.statuses;
  if (
    !Array.isArray(statuses) ||
    statuses.length === 0 ||
    Array.from(statuses).some(
      (status) =>
        typeof status !== "string" || !CURRENT_STATUSES.includes(status),
    )
  )
    throw metadataSnapshotError(
      "INVALID_QUERY",
      "statuses must be a non-empty list of admitted lifecycle statuses.",
      [
        {
          code: "GRAPH_LIFECYCLE_SELECTION_INVALID",
          field: "statuses",
          message: `Lifecycle selection must be a non-empty list of admitted statuses (${CURRENT_STATUSES.join(", ")}).`,
        },
      ],
    );
  const capturedStatuses = Object.freeze(Array.from(statuses));

  const rawScopeOptions =
    values.scopeOptions === undefined ? {} : values.scopeOptions;
  const scopeValues = ownDataProperties(
    rawScopeOptions,
    "scopeOptions",
    SNAPSHOT_SCOPE_OPTION_KEYS,
  );
  const capturedScopeOptions = {};
  for (const [key, value] of Object.entries(scopeValues)) {
    if (key === "readerDocsDir") {
      if (typeof value !== "string" || !value.trim())
        throw metadataSnapshotError(
          "INVALID_QUERY",
          "scopeOptions.readerDocsDir must be a non-empty path string.",
          [
            {
              code: "INVALID_QUERY",
              field: "scopeOptions.readerDocsDir",
              message:
                "scopeOptions.readerDocsDir must be a non-empty path string.",
            },
          ],
        );
      capturedScopeOptions[key] = resolve(value);
      continue;
    }
    if (value === undefined) continue;
    if (
      !Array.isArray(value) ||
      Array.from(value).some(
        (entry) => typeof entry !== "string" || !entry.trim(),
      )
    )
      throw metadataSnapshotError(
        "INVALID_QUERY",
        `scopeOptions.${key} must be an array of non-empty path strings.`,
        [
          {
            code: "INVALID_QUERY",
            field: `scopeOptions.${key}`,
            message: `scopeOptions.${key} must be an array of non-empty path strings.`,
          },
        ],
      );
    capturedScopeOptions[key] = Object.freeze(Array.from(value));
  }

  return Object.freeze({
    root: resolve(root),
    statuses: capturedStatuses,
    scopeOptions: Object.freeze(capturedScopeOptions),
  });
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value))
    return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}

function canonicalMetadataIdentity(id) {
  if (typeof id !== "string" || !QUALIFIED_ARTIFACT_ID_PATTERN.test(id))
    throw metadataSnapshotError(
      "INVALID_QUERY",
      "id must be a valid local or provider-qualified artifact identity.",
      [
        {
          code: "INVALID_QUERY",
          field: "id",
          message:
            "id must be a valid local or provider-qualified artifact identity.",
        },
      ],
    );
  return id.includes(":") ? id : `arcshape:${id}`;
}

function metadataEnvelopeBytes(value) {
  return Buffer.byteLength(JSON.stringify(value), "utf8");
}

function makeMetadataLookup(snapshot, metadataById, id, options = {}) {
  const values = ownDataProperties(
    options,
    "lookup options",
    new Set(["maxBytes"]),
  );
  const maxBytes =
    values.maxBytes === undefined ? DEFAULT_BUDGET : values.maxBytes;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1024)
    throw metadataSnapshotError(
      "INVALID_QUERY",
      "maxBytes must be a safe integer of at least 1024.",
      [
        {
          code: "INVALID_QUERY",
          field: "maxBytes",
          message: "maxBytes must be a safe integer of at least 1024.",
        },
      ],
    );
  const identity = canonicalMetadataIdentity(id);
  const item = metadataById.get(identity);
  if (!item)
    throw metadataSnapshotError(
      "UNKNOWN_ARTIFACT_ID",
      `Unknown architecture artifact '${identity}'.`,
      [
        {
          code: "UNKNOWN_ARTIFACT_ID",
          field: "id",
          identity,
          message: `Unknown architecture artifact '${identity}'.`,
        },
      ],
    );

  const complete = deepFreeze({
    kind: "artifact-metadata",
    freshness: "snapshot-as-of",
    snapshot,
    item,
    omissions: { count: 0, items: [] },
  });
  if (metadataEnvelopeBytes(complete) <= maxBytes) return complete;

  const omitted = deepFreeze({
    kind: "artifact-metadata",
    freshness: "snapshot-as-of",
    snapshot,
    item: null,
    omissions: {
      count: 1,
      items: [{ id: identity, reason: "UNIT_EXCEEDS_BUDGET" }],
    },
  });
  const requiredMinimumBytes = metadataEnvelopeBytes(omitted);
  if (requiredMinimumBytes > maxBytes)
    throw metadataSnapshotError(
      "BUDGET_TOO_SMALL",
      "The metadata snapshot envelope cannot fit within the requested byte budget.",
      [
        {
          code: "BUDGET_TOO_SMALL",
          field: "maxBytes",
          message:
            "The metadata snapshot envelope cannot fit within the requested byte budget.",
        },
      ],
      { requiredMinimumBytes },
    );
  return omitted;
}

export async function openArchitectureMetadataSnapshot(options = {}) {
  const captured = captureMetadataSnapshotOptions(options);
  for (let attempt = 0; attempt < 2; attempt++) {
    const loaded = await loadFreshArchitectureGraph(captured.root, {
      statuses: captured.statuses,
      scopeOptions: captured.scopeOptions,
    });
    if (!loaded.graph)
      throw metadataSnapshotError(
        loaded.diagnostics?.[0]?.code ?? "GRAPH_UNAVAILABLE",
        "Architecture metadata snapshot could not be loaded.",
        loaded.diagnostics ?? [],
      );
    if (!loaded.scope?.root)
      throw metadataSnapshotError(
        "GRAPH_SNAPSHOT_INVALID",
        "Architecture metadata snapshot has no canonical root.",
        [
          {
            code: "GRAPH_SNAPSHOT_INVALID",
            field: "scope.root",
            message: "Architecture metadata snapshot has no canonical root.",
          },
        ],
      );

    const graph = loaded.graph;
    const snapshot = deepFreeze({
      root: loaded.scope.root,
      scopeFingerprint: graph.scopeFingerprint,
      inventoryFingerprint: graph.inventoryFingerprint,
      statuses: Array.from(graph.lifecycleSelection.statuses),
      lifecycleFingerprint: graph.lifecycleSelection.fingerprint,
      compilerVersion: graph.compilerVersion,
      contractVersion: graph.contractVersion,
      freshness: "verified-at-open",
    });
    const relationCounts = buildRelationCounts(graph.edges);
    const metadataById = new Map(
      graph.nodes.map((node) => [
        node.id,
        deepFreeze(structuredClone(nodeMetadata(node, relationCounts))),
      ]),
    );

    let verified;
    try {
      verified = await verifyArchitectureGraphSnapshot(
        loaded,
        loaded.scope.root,
        captured.scopeOptions,
      );
    } catch (error) {
      if (error.code === "SOURCE_CHANGED" && attempt === 0) continue;
      throw error;
    }
    if (!verified.fresh) {
      const diagnostics = verified.diagnostics ?? [];
      const code = diagnostics[0]?.code ?? "GRAPH_SNAPSHOT_INVALID";
      if (code === "SOURCE_CHANGED" && attempt === 0) continue;
      throw metadataSnapshotError(
        code,
        "Architecture metadata snapshot failed final verification.",
        diagnostics,
      );
    }

    return Object.freeze({
      snapshot,
      lookupArtifactMetadata(id, lookupOptions) {
        return makeMetadataLookup(snapshot, metadataById, id, lookupOptions);
      },
    });
  }
  throw metadataSnapshotError(
    "SOURCE_CHANGED",
    "Architecture sources changed during metadata snapshot preparation; retry after edits settle.",
    [
      {
        code: "SOURCE_CHANGED",
        field: "source",
        message:
          "Architecture sources changed during metadata snapshot preparation; retry after edits settle.",
      },
    ],
  );
}

function buildAdjacency(graph) {
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const outgoing = new Map();
  const incoming = new Map();
  for (const edge of graph.edges) {
    (
      outgoing.get(edge.from) ?? outgoing.set(edge.from, []).get(edge.from)
    ).push(edge);
    (incoming.get(edge.to) ?? incoming.set(edge.to, []).get(edge.to)).push(
      edge,
    );
  }
  return { nodes, outgoing, incoming };
}

function matches(node, query) {
  const filters = query.filters;
  for (const [field, values] of Object.entries(filters)) {
    if (!values.length) continue;
    const candidates =
      field === "tag"
        ? (node.metadata.tags ?? [])
        : [field === "section" ? node.section : node[field]];
    if (
      !values.some((value) =>
        candidates.some(
          (candidate) => normalize(candidate) === normalize(value),
        ),
      )
    )
      return false;
  }
  if (query.search) {
    const haystack = [node.title, node.summary, ...(node.metadata.tags ?? [])]
      .join("\n")
      .toLowerCase();
    if (!haystack.includes(query.search.toLowerCase())) return false;
  }
  return true;
}

function normalizedFilterSignature(filters) {
  return Object.fromEntries(
    Object.entries(filters)
      .sort(([left], [right]) => compare(left, right))
      .map(([field, values]) => [
        field,
        [...new Set(values.map(normalize))].sort(compare),
      ]),
  );
}

function normalizedValues(values) {
  return [...new Set(values.map(normalize))].sort(compare);
}

function requestedDiagnosticBudget(args) {
  for (let index = 0; index < args.length - 1; index++) {
    if (args[index] !== "--max-bytes") continue;
    const raw = args[index + 1];
    if (!/^\d+$/.test(raw)) return DEFAULT_BUDGET;
    const value = Number(raw);
    return Number.isSafeInteger(value) && value >= 1024
      ? value
      : DEFAULT_BUDGET;
  }
  return DEFAULT_BUDGET;
}

function filterEdges(edges, query) {
  return edges.filter(
    (edge) =>
      !query.relations.length ||
      query.relations.some(
        (relation) => normalize(relation) === normalize(edge.relation),
      ),
  );
}

function boundedCoverage(values, limit = 20) {
  return {
    values: values.slice(0, limit),
    count: values.length,
    omitted: Math.max(0, values.length - limit),
  };
}

function summarizeCitationState(result, relevantTargets = new Set()) {
  if (result?.schema !== "arcshape/citations-v1")
    return {
      state: "unavailable",
      diagnostics: (result?.diagnostics ?? []).slice(0, 8),
      diagnosticsOmitted: Math.max(0, (result?.diagnostics?.length ?? 0) - 8),
    };
  const observationLimit = 12;
  const ordered = [...result.citations].sort((left, right) => {
    const leftRelevant = relevantTargets.has(left.targetId) ? 0 : 1;
    const rightRelevant = relevantTargets.has(right.targetId) ? 0 : 1;
    return (
      leftRelevant - rightRelevant ||
      compare(left.consumer, right.consumer) ||
      left.line - right.line ||
      compare(left.targetId, right.targetId)
    );
  });
  return {
    state: "available",
    source: result.source,
    coverage: {
      consumerCount: result.coverage.consumerCount,
      consumers: result.coverage.consumers.slice(0, observationLimit),
      consumersOmitted: Math.max(
        0,
        result.coverage.consumers.length - observationLimit,
      ),
      citationCount: result.coverage.citationCount,
      empty: result.coverage.empty,
    },
    counts: result.counts,
    observations: ordered.slice(0, observationLimit).map((citation) => ({
      consumer: citation.consumer,
      line: citation.line,
      targetId: citation.targetId,
      status: citation.status,
      targetPath: citation.targetPath,
      targetLifecycle: citation.targetLifecycle,
      navigationStatus: citation.navigationStatus,
      navigationPath: citation.navigationPath,
      diagnostics: citation.diagnostics.map(({ code }) => code),
    })),
    observationsOmitted: Math.max(0, ordered.length - observationLimit),
    exitCode: result.exitCode,
  };
}

async function resolveImpactProductReferences(
  root,
  graph,
  identity,
  page,
  { historyRequested, proposalRequested },
) {
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const selectedIds = new Set([
    identity,
    ...page
      .filter((item) => item.paths.some((path) => path.state === "current"))
      .map((item) => item.id),
  ]);
  const references = new Map();
  for (const id of selectedIds) {
    const node = nodes.get(id);
    if (!node) continue;
    for (const field of ["product-ref", "external-ref"]) {
      const reference = node.metadata?.[field];
      if (
        typeof reference?.provider !== "string" ||
        typeof reference?.id !== "string"
      )
        continue;
      const key = `${normalize(reference.provider)}\0${reference.id}`;
      const item = references.get(key) ?? {
        provider: reference.provider,
        id: reference.id,
        architectureSources: [],
      };
      item.architectureSources.push({ id, source: node.source, field });
      references.set(key, item);
    }
  }
  const ordered = [...references.values()].sort((left, right) =>
    compare(
      `${normalize(left.provider)}\0${left.id}`,
      `${normalize(right.provider)}\0${right.id}`,
    ),
  );
  for (const reference of ordered) {
    reference.architectureSources.sort((left, right) =>
      compare(
        `${left.id}\0${left.source}\0${left.field}`,
        `${right.id}\0${right.source}\0${right.field}`,
      ),
    );
    reference.architectureSourceCount = reference.architectureSources.length;
    reference.architectureSources = reference.architectureSources.slice(0, 12);
    reference.architectureSourcesOmitted =
      reference.architectureSourceCount - reference.architectureSources.length;
  }
  const selected = ordered.slice(0, IMPACT_PRODUCT_REFERENCE_LIMIT);
  const unsupported = selected.filter(
    (reference) => normalize(reference.provider) !== "productshape",
  );
  const supported = selected.filter(
    (reference) => normalize(reference.provider) === "productshape",
  );
  let outcomes = [];
  if (supported.length) {
    const { resolveProductMetadata } =
      await import("../product-provider-v1.mjs");
    outcomes = await Promise.all(
      supported.map(async (reference) => ({
        reference,
        outcome: await resolveProductMetadata({ root, id: reference.id }),
      })),
    );
  }
  const observations = [
    ...unsupported.map((reference) => ({
      ...reference,
      availability: "unsupported",
      cause: "provider-unsupported",
      message: `No public metadata adapter is available for provider '${reference.provider}'.`,
    })),
    ...outcomes.map(({ reference, outcome }) => ({
      provider: reference.provider,
      id: reference.id,
      architectureSources: reference.architectureSources,
      schema: outcome.schema,
      availability: outcome.availability,
      ...(outcome.packageVersion
        ? { packageVersion: outcome.packageVersion }
        : {}),
      ...(outcome.referenceState
        ? { referenceState: outcome.referenceState }
        : {}),
      ...(outcome.reference
        ? {
            reference: {
              id: outcome.reference.id,
              type: outcome.reference.type,
              title: outcome.reference.title,
              lifecycle: outcome.reference.lifecycle,
              source: outcome.reference.source,
              digest: outcome.reference.digest,
            },
          }
        : {}),
      ...(outcome.cause ? { cause: outcome.cause } : {}),
      ...(outcome.message ? { message: outcome.message } : {}),
      ...(outcome.coverage ? { coverage: outcome.coverage } : {}),
    })),
  ].sort((left, right) =>
    compare(
      `${normalize(left.provider)}\0${left.id}`,
      `${normalize(right.provider)}\0${right.id}`,
    ),
  );
  const allResolved =
    ordered.length === 0 ||
    (ordered.length <= IMPACT_PRODUCT_REFERENCE_LIMIT &&
      observations.length === ordered.length &&
      observations.every(
        (item) =>
          item.availability === "available" &&
          item.referenceState === "current",
      ));
  return {
    state:
      ordered.length === 0
        ? "empty"
        : allResolved
          ? "available"
          : "unavailable",
    source: "current-product-provider",
    asOf: "current-working-tree",
    referenceLimit: IMPACT_PRODUCT_REFERENCE_LIMIT,
    referenceCount: ordered.length,
    checked: observations.length,
    observations,
    omitted: Math.max(0, ordered.length - observations.length),
    historical: historyRequested
      ? {
          state: "unavailable",
          reason:
            "The public ProductShape adapter resolves current metadata only.",
        }
      : { state: "not-requested" },
    proposed: proposalRequested
      ? {
          state: "not-evaluated",
          reason:
            "Proposal files are not incorporated into the current product model.",
        }
      : { state: "not-requested" },
  };
}

async function resolveContextProductBindings(root, bindings) {
  const grouped = new Map();
  for (const binding of bindings) {
    const item = grouped.get(binding.qualifiedId) ?? {
      provider: binding.provider,
      id: binding.id,
      qualifiedId: binding.qualifiedId,
      bindings: [],
    };
    item.bindings.push(binding);
    grouped.set(binding.qualifiedId, item);
  }
  const selected = [...grouped.values()].sort((left, right) =>
    compare(left.qualifiedId, right.qualifiedId),
  );
  const bounded = selected.slice(0, IMPACT_PRODUCT_REFERENCE_LIMIT);
  const supported = bounded.filter(
    (reference) => normalize(reference.provider) === "productshape",
  );
  const citationConsumerLimit = IMPACT_PRODUCT_REFERENCE_LIMIT;
  const api = supported.length
    ? await import("../product-provider-v1.mjs")
    : undefined;
  const expanded = await Promise.all(
    supported.map(async (reference) => ({
      reference,
      outcome: await api.expandProductContext({
        root,
        id: reference.id,
        maxRelated: 0,
      }),
    })),
  );
  const consumerPaths = [
    ...new Set(
      selected
        .filter((reference) => normalize(reference.provider) === "productshape")
        .flatMap((reference) =>
          reference.bindings.map((binding) => binding.source),
        ),
    ),
  ].sort(compare);
  const requestedConsumers = consumerPaths.slice(0, citationConsumerLimit);
  const citations = requestedConsumers.length
    ? await Promise.all(
        requestedConsumers.map(async (consumer) => ({
          consumer,
          outcome: await api.verifyProductProviderCitations({
            root,
            consumer,
          }),
        })),
      )
    : [];
  const citationByConsumer = new Map(
    citations.map(({ consumer, outcome }) => [consumer, outcome]),
  );
  const expandedById = new Map(
    expanded.map(({ reference, outcome }) => [reference.qualifiedId, outcome]),
  );
  const firstContentBinding = new Set();
  const resolvedBindings = [];
  const observations = [];
  const contextOperations = expanded.map(({ reference, outcome }) => ({
    operation: "context",
    qualifiedId: reference.qualifiedId,
    packageVersion: outcome.packageVersion ?? null,
    availability: outcome.availability,
    status: contextOperationSucceeded(outcome) ? "succeeded" : "failed",
    ...(!contextOperationSucceeded(outcome) && outcome.cause
      ? { cause: outcome.cause }
      : {}),
    ...(!contextOperationSucceeded(outcome) && outcome.message
      ? { message: outcome.message }
      : {}),
    ...(outcome.process
      ? { process: summarizeProviderProcess(outcome.process) }
      : {}),
  }));
  const citationOperations = citations.map(({ consumer, outcome }) => ({
    operation: "citations",
    consumer,
    packageVersion: outcome.packageVersion ?? null,
    availability: outcome.availability,
    status: citationOperationSucceeded(outcome) ? "succeeded" : "failed",
    ...(outcome.referenceState
      ? { referenceState: outcome.referenceState }
      : {}),
    ...(outcome.cause ? { cause: outcome.cause } : {}),
    ...(outcome.message ? { message: outcome.message } : {}),
    ...(outcome.report?.diagnostics?.length
      ? { diagnostics: outcome.report.diagnostics }
      : {}),
    ...(outcome.process
      ? { process: summarizeProviderProcess(outcome.process) }
      : {}),
  }));
  for (const reference of bounded) {
    if (normalize(reference.provider) !== "productshape") {
      for (const binding of reference.bindings) {
        const observation = {
          ...binding,
          availability: "unsupported",
          cause: "provider-unsupported",
          pinState: "unchecked",
        };
        observations.push(observation);
        resolvedBindings.push(observation);
      }
      continue;
    }
    const outcome = expandedById.get(reference.qualifiedId);
    const contextSucceeded = contextOperationSucceeded(outcome);
    const citationBySource = new Map(
      reference.bindings.map((binding) => {
        const citationOutcome = citationByConsumer.get(binding.source);
        const citation = citationOutcome?.report?.citations?.find(
          (entry) =>
            entry.id === reference.id &&
            api.sameRepositoryRelativePath(entry.source, binding.source),
        );
        return [binding.source, { outcome: citationOutcome, citation }];
      }),
    );
    for (const binding of reference.bindings) {
      const { outcome: citationOutcome, citation } =
        citationBySource.get(binding.source) ?? {};
      const citationSucceeded = citationOperationSucceeded(citationOutcome);
      const pinState = !contextSucceeded
        ? outcome?.referenceState === "missing" ||
          outcome?.cause === "unknown-id"
          ? "missing"
          : "unavailable"
        : !citationOutcome &&
            consumerPaths.indexOf(binding.source) >= citationConsumerLimit
          ? "omitted"
          : !citationSucceeded
            ? "unavailable"
            : !citation
              ? "missing"
              : citation.digest !== outcome.content.digest
                ? "stale"
                : citation.status === "current"
                  ? "current-by-pin"
                  : citation.status;
      const record = {
        ...binding,
        availability: outcome?.availability ?? "unavailable",
        referenceState: outcome?.referenceState ?? "unavailable",
        pinState,
        ...(citationOutcome?.referenceState
          ? { citationState: citationOutcome.referenceState }
          : {}),
        ...(citationOutcome?.cause
          ? { citationCause: citationOutcome.cause }
          : {}),
        ...(citationOutcome?.message
          ? { citationMessage: citationOutcome.message }
          : {}),
        ...(citationOutcome?.report?.diagnostics?.length
          ? { citationDiagnostics: citationOutcome.report.diagnostics }
          : {}),
        ...(citation
          ? {
              citation: {
                id: citation.id,
                status: citation.status,
                digest: citation.digest,
                ...(citation.line ? { line: citation.line } : {}),
              },
            }
          : {}),
        ...(outcome?.cause ? { cause: outcome.cause } : {}),
        ...(outcome?.message ? { message: outcome.message } : {}),
        ...(outcome?.coverage?.minimumEnvelopeBytes
          ? {
              requiredMinimum: outcome.coverage.minimumEnvelopeBytes,
            }
          : {}),
      };
      if (outcome?.content && !firstContentBinding.has(reference.qualifiedId)) {
        firstContentBinding.add(reference.qualifiedId);
        record.productContent = outcome.content;
      }
      observations.push({
        qualifiedId: binding.qualifiedId,
        sourceId: binding.sourceId,
        source: binding.source,
        field: binding.field,
        line: binding.line,
        availability: record.availability,
        referenceState: record.referenceState,
        pinState: record.pinState,
        ...(record.citationState
          ? { citationState: record.citationState }
          : {}),
        ...(record.cause ? { cause: record.cause } : {}),
        ...(record.citationCause
          ? { citationCause: record.citationCause }
          : {}),
        ...(record.citationMessage
          ? { citationMessage: record.citationMessage }
          : {}),
        ...(record.citationDiagnostics
          ? { citationDiagnostics: record.citationDiagnostics }
          : {}),
      });
      resolvedBindings.push(record);
    }
  }
  for (const reference of selected.slice(IMPACT_PRODUCT_REFERENCE_LIMIT)) {
    for (const binding of reference.bindings)
      resolvedBindings.push({ ...binding, pinState: "omitted" });
  }
  const providerOperations = [...contextOperations, ...citationOperations];
  const contextRequested = selected.filter(
    (reference) => normalize(reference.provider) === "productshape",
  ).length;
  const citationRequested = consumerPaths.length;
  const contextOmitted = contextRequested - contextOperations.length;
  const citationOmitted = citationRequested - citationOperations.length;
  const failedOperationCount = providerOperations.filter(
    (operation) => operation.status !== "succeeded",
  ).length;
  const allOperationsSucceeded =
    selected.length <= IMPACT_PRODUCT_REFERENCE_LIMIT &&
    contextOmitted === 0 &&
    citationOmitted === 0 &&
    failedOperationCount === 0 &&
    bounded.every(
      (reference) => normalize(reference.provider) === "productshape",
    );
  const packageVersions = [
    ...new Set(
      providerOperations
        .map((operation) => operation.packageVersion)
        .filter(Boolean),
    ),
  ];
  return {
    bindings: resolvedBindings,
    provider: {
      state:
        selected.length === 0
          ? "empty"
          : allOperationsSucceeded
            ? "available"
            : "unavailable",
      source: "current-product-provider",
      asOf: "current-working-tree",
      ...(packageVersions.length === 1
        ? { packageVersion: packageVersions[0] }
        : {}),
      ...(packageVersions.length > 1
        ? { packageVersions: packageVersions.sort(compare) }
        : {}),
      referenceLimit: IMPACT_PRODUCT_REFERENCE_LIMIT,
      referenceCount: selected.length,
      checked: observations.length,
      operations: providerOperations,
      operationCounts: {
        context: {
          requested: contextRequested,
          reported: contextOperations.length,
          omitted: contextOmitted,
        },
        citations: {
          requested: citationRequested,
          reported: citationOperations.length,
          omitted: citationOmitted,
        },
      },
      operationsTotal: contextRequested + citationRequested,
      operationsReported: providerOperations.length,
      operationsOmitted: contextOmitted + citationOmitted,
      observations: observations.slice(0, 20),
      observationsOmitted: Math.max(0, observations.length - 20),
      omitted: Math.max(0, selected.length - IMPACT_PRODUCT_REFERENCE_LIMIT),
    },
  };
}

function contextOperationSucceeded(outcome) {
  return (
    outcome?.availability === "available" &&
    outcome.referenceState === "current" &&
    typeof outcome.content?.body === "string" &&
    !outcome.cause &&
    outcome.process?.exitCode === 0
  );
}

function citationOperationSucceeded(outcome) {
  return (
    outcome?.availability === "available" &&
    !outcome.cause &&
    outcome.process?.exitCode === 0 &&
    !outcome.report?.diagnostics?.some(
      (diagnostic) => normalize(diagnostic.severity) === "error",
    )
  );
}

function summarizeProviderProcess(process) {
  return {
    exitCode: process.exitCode ?? null,
    signal: process.signal ?? null,
    stdoutBytes: process.stdoutBytes ?? 0,
    stderrBytes: process.stderrBytes ?? 0,
    capturedBytes: process.capturedBytes ?? 0,
    timeoutMs: process.timeoutMs ?? null,
    maxOutputBytes: process.maxOutputBytes ?? null,
    ...(process.cause ? { cause: process.cause } : {}),
  };
}

function reusableCitationSourceBytes(graph, scope, capture) {
  if (!capture) return undefined;
  const expectedSources = scope.inventory.filter((item) =>
    item.roles.some((role) => ["architecture", "consumer"].includes(role)),
  );
  if (
    capture.scopeFingerprint !== graph.scopeFingerprint ||
    capture.inventoryFingerprint !== graph.inventoryFingerprint ||
    capture.entries.size !== expectedSources.length
  ) {
    clearVerifiedSourceCapture(capture);
    return undefined;
  }
  for (const item of expectedSources) {
    if (!capture.entries.has(item.path)) {
      clearVerifiedSourceCapture(capture);
      return undefined;
    }
  }

  const inventory = new Map(scope.inventory.map((item) => [item.path, item]));
  for (const [path, entry] of capture.entries) {
    const item = inventory.get(path);
    if (
      !item ||
      !item.roles.some((role) => ["architecture", "consumer"].includes(role)) ||
      item.rawDigest !== entry.rawDigest ||
      item.bytes !== entry.byteLength ||
      item.roles.length !== entry.roles.length ||
      item.roles.some((role, index) => role !== entry.roles[index]) ||
      !Buffer.isBuffer(entry.bytes) ||
      entry.bytes.length !== entry.byteLength
    ) {
      clearVerifiedSourceCapture(capture);
      return undefined;
    }
  }
  const sourceBytes = new Map(
    [...capture.entries].map(([path, entry]) => [path, entry.bytes]),
  );
  return sourceBytes;
}

async function evaluateCurrentCitations(graph, scope, source, internalOptions) {
  const inventory = new Map(scope.inventory.map((item) => [item.path, item]));
  const paths = new Set([
    ...graph.nodes.map((node) => node.source),
    ...scope.inventory
      .filter((item) => item.roles.includes("consumer"))
      .map((item) => item.path),
  ]);
  const sourceBytes =
    // Reused compiler bytes were observed before the former citation-read
    // interval. Final whole-snapshot verification remains in place, but this
    // does not preserve identical timing for transient edits or imply atomicity.
    reusableCitationSourceBytes(
      graph,
      scope,
      internalOptions.impactSourceCapture,
    ) ?? new Map();
  for (const path of paths) {
    if (sourceBytes.has(path)) continue;
    const item = inventory.get(path);
    if (!item)
      throw Object.assign(
        new Error("Selected citation source is unavailable."),
        {
          code: "SOURCE_CHANGED",
        },
      );
    try {
      sourceBytes.set(
        path,
        await readScopedSource(scope, item, internalOptions),
      );
    } catch (error) {
      throw Object.assign(new Error(error.message), { code: "SOURCE_CHANGED" });
    }
  }
  return {
    result: await evaluateArchitectureCitationSources({
      graph,
      scope,
      sourceBytes,
      source,
    }),
    sourceBytes,
  };
}

async function evaluateProposalCitations(
  proposalGraph,
  proposal,
  currentBytes,
) {
  const graph = proposalGraph;
  const scope = proposal.scope;
  if (!scope?.inventory || !proposal.sourceBytes)
    throw Object.assign(new Error("Proposal source snapshot is unavailable."), {
      code: "SOURCE_CHANGED",
    });
  const sourceBytes = new Map(currentBytes);
  for (const [path, bytes] of proposal.sourceBytes)
    sourceBytes.set(path, bytes);
  for (const node of graph.nodes) {
    const bytes = sourceBytes.get(node.source);
    if (!Buffer.isBuffer(bytes))
      throw Object.assign(new Error("Proposal source bytes are unavailable."), {
        code: "SOURCE_CHANGED",
      });
    if (computeArchitectureDigestV1(bytes) !== node.sourceDigest)
      throw Object.assign(
        new Error("Proposal source changed during citation evaluation."),
        {
          code: "SOURCE_CHANGED",
        },
      );
  }
  for (const consumer of scope.inventory.filter((item) =>
    item.roles.includes("consumer"),
  )) {
    if (!sourceBytes.has(consumer.path))
      throw Object.assign(
        new Error("Proposal consumer bytes are unavailable."),
        {
          code: "SOURCE_CHANGED",
        },
      );
  }
  return evaluateArchitectureCitationSources({
    graph,
    scope,
    sourceBytes,
    source: "proposal-overlay",
  });
}

async function evaluateArchitectureCitationSources(options) {
  const { evaluateArchitectureCitationSources: evaluate } =
    await import("./citations/verify.mjs");
  return evaluate(options);
}

async function confirmProposalSourceBytes(scope, proposal) {
  for (const guard of proposal?.sourceGuards ?? []) {
    let bytes;
    try {
      bytes = await readRepositoryEvidence(scope, guard.path);
    } catch (error) {
      throw Object.assign(new Error("Proposal source changed during impact."), {
        code: "SOURCE_CHANGED",
        cause: error,
      });
    }
    if (`sha256:${sha256(bytes)}` !== guard.rawDigest)
      throw Object.assign(new Error("Proposal source changed during impact."), {
        code: "SOURCE_CHANGED",
      });
  }
}

function providerStubs(edges, nodes) {
  const known = new Set(nodes.map((node) => node.id));
  const ids = [
    ...new Set(
      edges
        .flatMap((edge) => [edge.from, edge.to])
        .filter((id) => !known.has(id)),
    ),
  ].sort(compare);
  return {
    available: false,
    unresolvedCount: ids.length,
    unresolved: ids.slice(0, 20).map((id) => ({
      id,
      state: id.startsWith("arcshape:")
        ? "lifecycle-unselected"
        : "provider-unavailable",
    })),
    omitted: Math.max(0, ids.length - 20),
  };
}

function edgeIdentity(edge) {
  return JSON.stringify([
    edge.from,
    edge.relation,
    edge.to,
    edge.source,
    edge.field,
    edge.line,
    edge.endpoint,
    edge.endpointPart,
    edge.authored,
    edge.index,
  ]);
}

function graphItems(graph, query) {
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const relationCounts = buildRelationCounts(graph.edges);
  const all = [...nodes.values()]
    .filter((node) => matches(node, query))
    .sort((a, b) => compare(a.id, b.id));
  return all.map((node) => nodeMetadata(node, relationCounts));
}

function traversalCoverage(visited) {
  let maximumDiscoveredDepth = 0;
  for (const depth of visited.values())
    maximumDiscoveredDepth = Math.max(maximumDiscoveredDepth, depth);
  return {
    distinctVisitedIdentities: visited.size,
    maximumDiscoveredDepth,
  };
}

function selectAuthoredView(graph, query, focus) {
  if (!query.view) return undefined;
  const identity = query.view.includes(":")
    ? query.view
    : `arcshape:${query.view}`;
  const view = graph.nodes.find((node) => node.id === identity);
  const fail = (code, message) => {
    throw Object.assign(new Error(message), { code });
  };
  if (!view)
    fail(
      "VIEW_NOT_FOUND",
      `View '${query.view}' is not available in the selected lifecycle scope.`,
    );
  if (view.type !== "architecture-view")
    fail("VIEW_EXPECTED", `'${query.view}' is not an architecture view.`);
  const memberships = new Map(
    graph.edges
      .filter(
        (edge) =>
          edge.authored &&
          edge.from === identity &&
          edge.relation === "includes",
      )
      .map((edge) => [edge.to, edge]),
  );
  if (!memberships.has(focus.id))
    fail(
      "ARTIFACT_OUTSIDE_VIEW",
      `Artifact '${focus.id}' is not an explicit member of view '${identity}'.`,
    );
  return { view, memberships };
}

function traverse(graph, roots, query, viewSelection) {
  const { nodes, outgoing, incoming } = buildAdjacency(graph);
  const visited = new Map();
  const edges = new Map();
  const outsideViewEdges = new Set();
  const outsideViewRelationships = new Set();
  const queue = roots.map((node) => [node.id, 0]);
  for (const [id] of queue) visited.set(id, 0);
  while (queue.length) {
    const [id, level] = queue.shift();
    if (level >= query.depth) continue;
    const candidates = [
      ...(query.direction !== "incoming" ? (outgoing.get(id) ?? []) : []),
      ...(query.direction !== "outgoing" ? (incoming.get(id) ?? []) : []),
    ];
    for (const edge of filterEdges(candidates, query)) {
      const other = edge.from === id ? edge.to : edge.from;
      if (viewSelection && !viewSelection.memberships.has(other)) {
        outsideViewEdges.add(edgeIdentity(edge));
        // Forward and inverse arcs carry the same authored source location.
        const origin = edge.authored ? edge.from : edge.to;
        if (nodes.get(origin)?.type !== "architecture-view")
          outsideViewRelationships.add(
            JSON.stringify([
              origin,
              edge.authored ? edge.to : edge.from,
              edge.source,
              edge.field,
              edge.line,
              edge.endpoint,
              edge.endpointPart,
              edge.index,
              edge.order,
            ]),
          );
        continue;
      }
      edges.set(edgeIdentity(edge), edge);
      if (!nodes.has(other) || visited.has(other)) continue;
      visited.set(other, level + 1);
      queue.push([other, level + 1]);
    }
  }
  const selected = [...visited.keys()]
    .map((id) => nodes.get(id))
    .filter((node) => node && matches(node, query))
    .sort((a, b) => compare(a.id, b.id));
  const relationCounts = buildRelationCounts(
    graph.edges,
    selected.map((node) => node.id),
  );
  return {
    items: selected.map((node) => {
      const membership = viewSelection?.memberships.get(node.id);
      return {
        ...nodeMetadata(node, relationCounts),
        ...(membership
          ? {
              inclusion: {
                view: membership.from,
                source: membership.source,
                field: membership.field,
                line: membership.line,
              },
            }
          : {}),
      };
    }),
    visitedIds: [...visited.keys()],
    coverage: {
      traversal: traversalCoverage(visited),
      ...(viewSelection
        ? {
            reviewComplete: false,
            view: {
              id: viewSelection.view.id,
              title: viewSelection.view.title,
              source: viewSelection.view.source,
              ...(viewSelection.view.metadata["view-profile"]
                ? { profile: viewSelection.view.metadata["view-profile"] }
                : {}),
              declaredMemberCount: viewSelection.memberships.size,
              unavailableMemberCount: [
                ...viewSelection.memberships.keys(),
              ].filter((id) => !nodes.has(id)).length,
              outsideViewEdgeCount: outsideViewEdges.size,
              outsideViewRelationshipCount: outsideViewRelationships.size,
              boundary: "explicit-members-only",
              relationCountsScope: "whole-snapshot",
              warning:
                "View membership is a reading boundary, not complete decision or impact coverage.",
            },
          }
        : {}),
    },
    edges: [...edges.values()].sort((a, b) =>
      compare(
        `${a.from}\0${a.relation}\0${a.to}`,
        `${b.from}\0${b.relation}\0${b.to}`,
      ),
    ),
  };
}

function impactPathKey(path) {
  return path
    .map(
      (step) =>
        `${step.state}\0${step.from}\0${step.relation}\0${step.to}\0${step.source}\0${step.field}\0${step.line ?? ""}\0${step.traversal}`,
    )
    .join("\u0001");
}

function artifactBody(sourceBytes, node) {
  const bytes = sourceBytes?.get(node.source);
  const range = node.bodyByteRange;
  if (
    !Buffer.isBuffer(bytes) ||
    !Number.isSafeInteger(range?.offset) ||
    !Number.isSafeInteger(range?.length) ||
    range.offset < 0 ||
    range.length < 0 ||
    range.offset + range.length > bytes.length
  )
    return undefined;
  return bytes.subarray(range.offset, range.offset + range.length);
}

function compareImpactGraphs(
  before,
  after,
  beforeSourceBytes,
  afterSourceBytes,
) {
  const beforeNodes = new Map(
    (before?.nodes ?? []).map((node) => [node.id, node]),
  );
  const afterNodes = new Map(
    (after?.nodes ?? []).map((node) => [node.id, node]),
  );
  const changes = {};
  for (const [id, current] of afterNodes) {
    const previous = beforeNodes.get(id);
    if (!previous) changes[id] = { kind: "addition" };
    else {
      const change = {};
      if (previous.source !== current.source)
        change.path = {
          kind: "move",
          before: previous.source,
          after: current.source,
        };
      const sourceChanged = previous.sourceDigest !== current.sourceDigest;
      const previousBody = artifactBody(beforeSourceBytes, previous);
      const currentBody = artifactBody(afterSourceBytes, current);
      const bodyChanged =
        previousBody && currentBody
          ? !previousBody.equals(currentBody)
          : undefined;
      if (sourceChanged || bodyChanged) {
        const beforeFields = { ...previous.metadata };
        const afterFields = { ...current.metadata };
        for (const value of [beforeFields, afterFields]) {
          delete value.file;
          delete value.bodyByteRange;
          delete value.fieldLines;
        }
        const fields = [
          ...new Set([
            ...Object.keys(beforeFields),
            ...Object.keys(afterFields),
          ]),
        ]
          .filter(
            (field) =>
              JSON.stringify(beforeFields[field]) !==
              JSON.stringify(afterFields[field]),
          )
          .sort(compare);
        change.content =
          fields.length && bodyChanged
            ? { kind: "field-and-body-change", fields, bodyChanged: true }
            : fields.length
              ? { kind: "field-change", fields }
              : bodyChanged
                ? { kind: "body-change" }
                : { kind: "source-change" };
      }
      if (Object.keys(change).length) changes[id] = change;
    }
  }
  for (const id of beforeNodes.keys())
    if (!afterNodes.has(id)) changes[id] = { kind: "deletion" };
  const edgeKey = (edge) => `${edge.from}\0${edge.relation}\0${edge.to}`;
  const beforeEdges = new Map(
    (before?.edges ?? []).map((edge) => [edgeKey(edge), edge]),
  );
  const afterEdges = new Map(
    (after?.edges ?? []).map((edge) => [edgeKey(edge), edge]),
  );
  changes.edges = {
    added: [...afterEdges]
      .filter(([key]) => !beforeEdges.has(key))
      .map(([, edge]) => edge)
      .sort((left, right) => compare(edgeKey(left), edgeKey(right))),
    removed: [...beforeEdges]
      .filter(([key]) => !afterEdges.has(key))
      .map(([, edge]) => edge)
      .sort((left, right) => compare(edgeKey(left), edgeKey(right))),
  };
  return changes;
}

function boundImpactChanges(changes, artifactLimit = 20, edgeLimit = 20) {
  const artifactEntries = Object.entries(changes)
    .filter(([id]) => id !== "edges")
    .sort(([left], [right]) => compare(left, right));
  const addedEdges = changes.edges?.added ?? [];
  const removedEdges = changes.edges?.removed ?? [];
  return {
    artifacts: Object.fromEntries(artifactEntries.slice(0, artifactLimit)),
    artifactCount: artifactEntries.length,
    edges: {
      added: addedEdges.slice(0, edgeLimit),
      removed: removedEdges.slice(0, edgeLimit),
      addedCount: addedEdges.length,
      removedCount: removedEdges.length,
    },
    omitted: {
      artifacts: Math.max(0, artifactEntries.length - artifactLimit),
      addedEdges: Math.max(0, addedEdges.length - edgeLimit),
      removedEdges: Math.max(0, removedEdges.length - edgeLimit),
    },
  };
}

function compareImpactEdges(left, right) {
  return compare(
    `${left.from}\0${left.relation}\0${left.to}\0${left.source}\0${left.field}\0${left.line ?? ""}`,
    `${right.from}\0${right.relation}\0${right.to}\0${right.source}\0${right.field}\0${right.line ?? ""}`,
  );
}

function* impactNeighbors(
  adjacency,
  currentId,
  query,
  orderedNodes,
  globalRules,
) {
  const fixed = [
    ...(query.direction !== "incoming"
      ? (adjacency.outgoing.get(currentId) ?? [])
      : []),
    ...(query.direction !== "outgoing"
      ? (adjacency.incoming.get(currentId) ?? [])
      : []),
  ];
  if (query.direction !== "outgoing") {
    for (const rule of globalRules) {
      if (rule.id === currentId) continue;
      const ruleNode = adjacency.nodes.get(rule.id);
      fixed.push({
        from: rule.id,
        to: currentId,
        relation: rule.field,
        source: rule.source,
        field: rule.field,
        authored: true,
        global: true,
        ...(ruleNode?.metadata?.fieldLines?.[rule.field]
          ? { line: ruleNode.metadata.fieldLines[rule.field] }
          : {}),
      });
    }
  }
  fixed.sort(compareImpactEdges);
  const outgoingRules =
    query.direction === "incoming"
      ? []
      : globalRules.filter(
          (rule) =>
            rule.id === currentId &&
            (!query.relations.length ||
              query.relations.some(
                (relation) => normalize(relation) === normalize(rule.field),
              )),
        );
  let fixedIndex = 0;
  let ruleIndex = 0;
  let nodeIndex = 0;
  const nextGlobal = () => {
    while (ruleIndex < outgoingRules.length) {
      const rule = outgoingRules[ruleIndex];
      while (nodeIndex < orderedNodes.length) {
        const node = orderedNodes[nodeIndex++];
        if (node.id === currentId) continue;
        const ruleNode = adjacency.nodes.get(rule.id);
        return {
          from: rule.id,
          to: node.id,
          relation: rule.field,
          source: rule.source,
          field: rule.field,
          authored: true,
          global: true,
          ...(ruleNode?.metadata?.fieldLines?.[rule.field]
            ? { line: ruleNode.metadata.fieldLines[rule.field] }
            : {}),
        };
      }
      ruleIndex += 1;
      nodeIndex = 0;
    }
    return undefined;
  };
  let global = nextGlobal();
  while (fixedIndex < fixed.length || global) {
    if (
      !global ||
      (fixedIndex < fixed.length &&
        compareImpactEdges(fixed[fixedIndex], global) <= 0)
    ) {
      yield fixed[fixedIndex++];
    } else {
      yield global;
      global = nextGlobal();
    }
  }
}

function impactReach(
  graph,
  root,
  query,
  state = "current",
  expansionBudget = {
    qualifiedIds: new Set(),
    expandedIds: new Set(),
    expandedByState: new Set(),
    workCount: 0,
    candidateLimitReached: false,
  },
) {
  const adjacency = buildAdjacency(graph);
  const { nodes } = adjacency;
  const orderedNodes = [...nodes.values()].sort((left, right) =>
    compare(left.id, right.id),
  );
  const globalRules = [...(graph.globalRules ?? [])].sort((left, right) =>
    compare(
      `${left.id}\0${left.field}\0${left.source}`,
      `${right.id}\0${right.field}\0${right.source}`,
    ),
  );
  const nodePaths = new Map();
  const pathOmissions = new Map();
  const shortestDepth = new Map([[root.id, 0]]);
  const expanded = new Set();
  const processedPaths = new Set();
  const queue = [{ id: root.id, ids: [root.id], steps: [] }];
  const unresolvedPaths = new Map();
  let alternativesOmitted = 0;
  let cycleEdgesSkipped = 0;
  let limitReached = false;
  let candidateLimitReached = false;
  let filteredEdges = 0;

  expansionBudget.qualifiedIds.add(root.id);

  while (queue.length) {
    const current = queue.shift();
    if (current.steps.length >= query.depth) continue;
    const currentPathKey = impactPathKey(current.steps);
    if (processedPaths.has(`${current.id}\0${currentPathKey}`)) continue;
    processedPaths.add(`${current.id}\0${currentPathKey}`);
    const expansionIdentity = `${state}\0${current.id}`;
    if (!expansionBudget.expandedByState.has(expansionIdentity)) {
      if (
        !expansionBudget.qualifiedIds.has(current.id) &&
        expansionBudget.qualifiedIds.size >= IMPACT_EXPANSION_LIMIT
      ) {
        limitReached = true;
        continue;
      }
      expansionBudget.expandedByState.add(expansionIdentity);
      expansionBudget.expandedIds.add(current.id);
      expanded.add(current.id);
    }
    if (expansionBudget.workCount >= IMPACT_EXPANSION_WORK_LIMIT) {
      limitReached = true;
      continue;
    }
    expansionBudget.workCount += 1;

    for (const edge of impactNeighbors(
      adjacency,
      current.id,
      query,
      orderedNodes,
      globalRules,
    )) {
      if (
        query.relations.length &&
        !query.relations.some(
          (relation) => normalize(relation) === normalize(edge.relation),
        )
      ) {
        filteredEdges += 1;
        continue;
      }
      const traversal = edge.to === current.id ? "incoming" : "outgoing";
      const nextId = traversal === "incoming" ? edge.from : edge.to;
      if (current.ids.includes(nextId)) {
        cycleEdgesSkipped += 1;
        continue;
      }
      if (
        !expansionBudget.qualifiedIds.has(nextId) &&
        expansionBudget.qualifiedIds.size >= IMPACT_EXPANSION_LIMIT
      ) {
        candidateLimitReached = true;
        expansionBudget.candidateLimitReached = true;
        break;
      }
      expansionBudget.qualifiedIds.add(nextId);
      const step = {
        state,
        from: edge.from,
        to: edge.to,
        relation: edge.relation,
        source: edge.source,
        field: edge.field,
        authored: edge.authored,
        traversal,
        ...(edge.line ? { line: edge.line } : {}),
        ...(edge.global ? { global: true } : {}),
      };
      const nextSteps = [...current.steps, step];
      const nextNode = nodes.get(nextId);
      if (!nextNode) {
        const paths = unresolvedPaths.get(nextId) ?? [];
        const key = impactPathKey(nextSteps);
        if (!paths.some((path) => impactPathKey(path) === key)) {
          if (paths.length < IMPACT_PATH_LIMIT) paths.push(nextSteps);
          else alternativesOmitted += 1;
        }
        unresolvedPaths.set(nextId, paths);
        continue;
      }
      const nextDepth = nextSteps.length;
      const knownDepth = shortestDepth.get(nextId);
      if (knownDepth !== undefined && knownDepth < nextDepth) continue;
      if (knownDepth === undefined) shortestDepth.set(nextId, nextDepth);
      let paths = nodePaths.get(nextId);
      if (!paths) {
        paths = [];
        nodePaths.set(nextId, paths);
      }
      const pathKey = impactPathKey(nextSteps);
      if (!paths.some((path) => impactPathKey(path) === pathKey)) {
        if (paths.length >= IMPACT_PATH_LIMIT) {
          alternativesOmitted += 1;
          pathOmissions.set(nextId, (pathOmissions.get(nextId) ?? 0) + 1);
          continue;
        }
        paths.push(nextSteps);
      }
      if (nextDepth < query.depth)
        queue.push({
          id: nextId,
          ids: [...current.ids, nextId],
          steps: nextSteps,
        });
    }
  }

  const candidateIds = [...nodePaths.keys()]
    .filter((id) => id !== root.id)
    .sort(compare);
  const selectedIds = candidateIds.filter((id) =>
    matches(nodes.get(id), query),
  );
  const relationCounts = buildRelationCounts(graph.edges, selectedIds);
  const items = selectedIds.map((id) => ({
    ...nodeMetadata(nodes.get(id), relationCounts),
    disposition: "review-candidate",
    paths: nodePaths.get(id).map((steps) => ({
      state,
      depth: steps.length,
      steps,
    })),
    alternativesOmitted: pathOmissions.get(id) ?? 0,
  }));
  const unresolved = [...unresolvedPaths]
    .sort(([left], [right]) => compare(left, right))
    .map(([id, paths]) => ({
      id,
      paths: paths.map((steps) => ({
        state,
        depth: steps.length,
        steps,
      })),
    }));
  const untypedArchitecture = graph.inventory.filter(
    (item) =>
      item.roles.includes("architecture") &&
      item.classification === "untyped-source",
  ).length;
  const consumerSources = graph.inventory.filter((item) =>
    item.roles.includes("consumer"),
  );
  const relationFilteredCount = query.relations.length
    ? graph.edges.length -
      graph.edges.filter((edge) =>
        query.relations.some(
          (relation) => normalize(relation) === normalize(edge.relation),
        ),
      ).length
    : 0;
  return {
    items,
    unresolved,
    coverage: {
      typedArtifacts: graph.nodes.length,
      untypedArchitectureSources: untypedArchitecture,
      consumerRoots: graph.roots.consumer,
      selectedConsumerSources: consumerSources.length,
      unresolvedRelationCount: unresolved.length,
      filteredRelationCount: relationFilteredCount,
      traversal: {
        expandedIdentities: expanded.size,
        expansionLimit: IMPACT_EXPANSION_LIMIT,
        limitReached: limitReached || candidateLimitReached,
        candidateLimitReached,
        candidateOmissions: candidateLimitReached
          ? { exact: false, countLowerBound: 1 }
          : { exact: true, count: 0 },
        cycleEdgesSkipped,
        pathsPerCandidate: IMPACT_PATH_LIMIT,
        alternativePathsOmitted: alternativesOmitted,
        filteredEdgesConsidered: filteredEdges,
        filteredCandidateCount: candidateIds.length - items.length,
      },
    },
  };
}

function decisionContext(graph, root, query) {
  const { nodes, incoming, outgoing } = buildAdjacency(graph);
  const selected = new Map([[root.id, root]]);
  const edges = new Map();
  const typedInputTypes = new Set([
    "architecture-decision",
    "constraint",
    "crosscutting-concept",
    "quality-scenario",
    "risk",
    "technical-debt",
  ]);
  const selectedTypes = new Set([
    ...typedInputTypes,
    "context-definition",
    "building-block",
    "participant",
    "interface",
    "infrastructure-node",
    "deployment-environment",
    "deployment",
  ]);
  const queue = [[root.id, 0]];
  const visited = new Map([[root.id, 0]]);
  while (queue.length) {
    const [id, depth] = queue.shift();
    const candidates = [
      ...(incoming.get(id) ?? []).filter((edge) =>
        ["applies-to", "decides-for", "affects", "concerns"].includes(
          edge.relation,
        ),
      ),
      ...(outgoing.get(id) ?? []).filter(
        (edge) =>
          edge.relation === "part-of" ||
          (edge.relation === "owner" && nodes.get(id)?.type === "interface") ||
          ((edge.relation === "supersedes" ||
            edge.relation === "applies-to" ||
            edge.relation === "decides-for") &&
            [
              "architecture-decision",
              "constraint",
              "crosscutting-concept",
            ].includes(nodes.get(id)?.type)),
      ),
    ];
    for (const edge of candidates) {
      const other = edge.from === id ? edge.to : edge.from;
      edges.set(edgeIdentity(edge), edge);
      const node = nodes.get(other);
      if (!node || visited.has(other)) continue;
      visited.set(other, depth + 1);
      // Decision roots may include only decision-bearing inputs and their
      // ancestry. Compact global applicability is applied within this set.
      if (selectedTypes.has(node.type)) {
        selected.set(other, node);
        queue.push([other, depth + 1]);
      }
    }
  }
  const globalIds = new Set(
    graph.globalRules
      .filter(
        (rule) => rule.field === "decides-for" || rule.field === "applies-to",
      )
      .map((rule) => rule.id),
  );
  const compactGlobalSelectedIds = new Set();
  for (const node of graph.nodes) {
    if (
      node.status !== "current" ||
      !globalIds.has(node.id) ||
      !["architecture-decision", "constraint", "crosscutting-concept"].includes(
        node.type,
      )
    )
      continue;
    selected.set(node.id, node);
    compactGlobalSelectedIds.add(node.id);
  }
  const allSelected = [...selected.values()].sort((a, b) =>
    compare(a.id, b.id),
  );
  const items = allSelected.filter(
    (node) =>
      (query.filters.status.length || node.status === "current") &&
      matches(node, query),
  );
  const unknownFor = (node) => {
    if (
      ["architecture-decision", "constraint", "crosscutting-concept"].includes(
        node.type,
      )
    )
      return (
        node.applicability.appliesTo.state === "unknown" &&
        node.applicability.decidesFor.state === "unknown"
      );
    if (node.type === "quality-scenario")
      return (
        !Array.isArray(node.metadata.concerns) ||
        node.metadata.concerns.length === 0
      );
    if (["risk", "technical-debt"].includes(node.type))
      return (
        !Array.isArray(node.metadata.affects) ||
        node.metadata.affects.length === 0
      );
    return false;
  };
  const unknownApplicability = graph.nodes
    .filter(
      (node) =>
        node.status === "current" &&
        typedInputTypes.has(node.type) &&
        unknownFor(node),
    )
    .map(({ id, type, source }) => ({ id, type, source }));
  const unknownSections = new Set(["02", "04", "08", "09", "10", "11"]);
  const sectionFor = (path) =>
    path
      .split("/")
      .map((part) => /^(\d{2})(?:-|$)/.exec(part)?.[1])
      .find(Boolean);
  const unclassified = graph.inventory
    .filter(
      (item) =>
        item.roles.includes("architecture") &&
        item.classification === "untyped-source" &&
        unknownSections.has(sectionFor(item.path)),
    )
    .map((item) => ({ path: item.path, section: sectionFor(item.path) }));
  const acknowledgements = [...new Set(query.acknowledge)].sort(compare);
  const requiredByFilter = allSelected
    .filter((node) => !matches(node, query))
    .map(({ id, source }) => ({ id, source }));
  const reviewComplete =
    unknownApplicability.length === 0 &&
    unclassified.length === 0 &&
    requiredByFilter.length === 0 &&
    items.every((node) => node.status === "current");
  const relationCounts = buildRelationCounts(
    graph.edges,
    items.map((node) => node.id),
  );
  return {
    items: items.map((node) => nodeMetadata(node, relationCounts)),
    requiredBindingSourceIds: allSelected.map((node) => node.id),
    edges: [...edges.values()]
      .filter((edge) =>
        items.some((node) => node.id === edge.from || node.id === edge.to),
      )
      .sort((a, b) =>
        compare(
          `${a.from}\0${a.relation}\0${a.to}`,
          `${b.from}\0${b.relation}\0${b.to}`,
        ),
      ),
    coverage: {
      reviewComplete,
      unknownApplicability: boundedCoverage(unknownApplicability).values,
      unknownApplicabilityCount: unknownApplicability.length,
      unknownApplicabilityOmitted: Math.max(
        0,
        unknownApplicability.length - 20,
      ),
      unclassifiedSources: boundedCoverage(unclassified).values,
      unclassifiedSourcesCount: unclassified.length,
      unclassifiedSourcesOmitted: Math.max(0, unclassified.length - 20),
      filteredRequired: boundedCoverage(requiredByFilter).values,
      filteredRequiredCount: requiredByFilter.length,
      filteredRequiredOmitted: Math.max(0, requiredByFilter.length - 20),
      acknowledgements,
      traversal: traversalCoverage(visited),
      compactGlobalSelectedCount: compactGlobalSelectedIds.size,
      excludedNonCurrent: allSelected.filter((node) => !items.includes(node))
        .length,
    },
  };
}

function cursorFor(position, graph, queryHash) {
  return Buffer.from(
    JSON.stringify({
      v: 1,
      snapshot: `${graph.scopeFingerprint}:${graph.inventoryFingerprint}`,
      position,
      query: queryHash,
    }),
  ).toString("base64url");
}

function decodeCursor(cursor, graph, queryHash) {
  if (!cursor) return 0;
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (
      value.v !== 1 ||
      value.snapshot !==
        `${graph.scopeFingerprint}:${graph.inventoryFingerprint}`
    )
      throw Object.assign(new Error("CURSOR_STALE"), { code: "CURSOR_STALE" });
    if (
      value.query !== queryHash ||
      !Number.isSafeInteger(value.position) ||
      value.position < 0
    )
      throw Object.assign(new Error("CURSOR_INVALID"), {
        code: "CURSOR_INVALID",
      });
    return value.position;
  } catch (error) {
    if (error.code) throw error;
    throw Object.assign(new Error("CURSOR_INVALID"), {
      code: "CURSOR_INVALID",
    });
  }
}

function serialize(result, format) {
  if (format === "json") return `${JSON.stringify(result)}\n`;
  if (result.schema === "arcshape/impact-v1") {
    const candidates = result.candidates ?? result.items ?? [];
    const lines = [
      `Architecture impact: ${candidates.length} review candidate(s)`,
      `Snapshot: ${result.snapshot}`,
      `Request: ${result.request.id} (${result.request.direction}, depth ${result.request.depth})`,
    ];
    for (const [name, state] of Object.entries(result.states ?? {})) {
      const revision = state.provenance?.revision;
      lines.push(
        `${name} state: ${state.state}${revision ? `; Git object ${revision}` : ""}`,
      );
    }
    for (const [comparison, delta] of Object.entries(result.changes ?? {})) {
      for (const [id, change] of Object.entries(delta.artifacts ?? {})) {
        const details = [
          change.kind,
          change.path?.kind,
          change.content?.kind,
          ...(change.content?.fields ?? []),
        ]
          .filter(Boolean)
          .join(", ");
        lines.push(`${comparison} change: ${id} (${details})`);
        if (change.path?.kind === "move")
          lines.push(`  moved: ${change.path.before} -> ${change.path.after}`);
      }
      for (const kind of ["added", "removed"])
        for (const edge of delta.edges?.[kind] ?? [])
          lines.push(
            `${comparison} edge ${kind}: ${edge.from} --${edge.relation}--> ${edge.to} (${edge.source}${edge.line ? `:${edge.line}` : ""})`,
          );
      const omitted = delta.omitted;
      if (omitted) {
        const count = Object.values(omitted).reduce(
          (total, value) => total + value,
          0,
        );
        if (count) lines.push(`${comparison} changes omitted: ${count}`);
      }
    }
    for (const [state, citations] of Object.entries(result.citations ?? {})) {
      const counts = citations.counts
        ? Object.entries(citations.counts)
            .map(([status, count]) => `${status}=${count}`)
            .join(", ")
        : citations.state;
      lines.push(
        `Citations ${state}: ${citations.state}${counts ? ` (${counts})` : ""}; ${citations.observations?.length ?? 0} observation(s)`,
      );
      for (const observation of citations.observations ?? [])
        lines.push(
          `  citation ${observation.consumer}:${observation.line} -> ${observation.targetId} ${observation.status}`,
        );
    }
    for (const candidate of candidates) {
      lines.push(
        `\n${candidate.id}  ${candidate.type}  [${candidate.status}]`,
        `  ${candidate.title}`,
        `  ${candidate.source}`,
      );
      for (const path of candidate.paths ?? []) {
        const explanation = path.steps
          .map(
            (step) =>
              `${step.relation} at ${step.source}${step.line ? `:${step.line}` : ""}`,
          )
          .join(" -> ");
        lines.push(`  ${path.state} path: ${explanation}`);
      }
    }
    lines.push(
      `Candidates omitted: ${result.omissions?.count ?? 0}${result.omissions?.reason ? ` (${result.omissions.reason})` : ""}`,
    );
    const coverage = result.coverage ?? {};
    const reportCoverage = coverage.report ?? {};
    lines.push(
      `Coverage: reviewComplete=${reportCoverage.reviewComplete ?? false}; identities=${reportCoverage.expandedIdentityCount ?? 0}/${reportCoverage.expansionLimit ?? IMPACT_EXPANSION_LIMIT}; expansionWork=${reportCoverage.expansionWorkCount ?? 0}/${reportCoverage.expansionWorkLimit ?? IMPACT_EXPANSION_WORK_LIMIT}; semanticCompleteness=${coverage.semanticCompleteness ?? false}`,
    );
    if (reportCoverage.traversalLimitReached)
      lines.push("Traversal limit reached; candidate coverage is incomplete.");
    if (reportCoverage.candidateAdmission?.truncated)
      lines.push(
        `Candidate admission truncated; at least ${reportCoverage.candidateAdmission.omittedCountLowerBound} identity(ies) omitted.`,
      );
    if (reportCoverage.omittedChanges)
      lines.push(`Changes omitted: ${reportCoverage.omittedChanges}`);
    const provider = coverage.provider;
    if (provider)
      lines.push(
        `Product provider: ${provider.state}${provider.observations?.length ? `; ${provider.observations.length} observation(s)` : ""}`,
      );
    for (const observation of provider?.observations ?? [])
      lines.push(
        `  product ${observation.id}: ${observation.availability}${observation.referenceState ? `/${observation.referenceState}` : ""}`,
      );
    if (result.hasMore)
      lines.push(
        `Continuation cursor: ${result.cursor} (reuse the original impact options)`,
      );
    for (const diagnostic of result.diagnostics ?? [])
      lines.push(`${diagnostic.code}: ${diagnostic.message}`);
    if (result.requiredMinimum !== undefined)
      lines.push(`Required minimum: ${result.requiredMinimum} bytes`);
    return `${lines.join("\n")}\n`;
  }
  const lines = [
    `Architecture ${result.kind}: ${result.items.length} item(s)`,
    `Snapshot: ${result.snapshot}`,
  ];
  if (result.coverage?.view) {
    const view = result.coverage.view;
    lines.push(`View: ${view.id} — ${view.title}`, `  ${view.source}`);
    lines.push(
      `Members: ${view.declaredMemberCount} declared; ${view.unavailableMemberCount} unavailable in the selected lifecycle scope.`,
    );
    if (view.profile)
      lines.push(
        `Purpose: ${view.profile.purpose}`,
        `Perspective: ${view.profile.perspective}; scope: ${view.profile.scope}${view.profile["c4-level"] ? `; C4 ${view.profile["c4-level"]}` : ""}`,
      );
    lines.push(
      `Outside-view authored relationships not traversed: ${view.outsideViewRelationshipCount}`,
      `Boundary graph arcs (including inverse arcs and view metadata): ${view.outsideViewEdgeCount}`,
      view.warning,
    );
  }
  for (const item of result.items) {
    lines.push(
      `\n${item.id}  ${item.type}  [${item.status}]`,
      `  ${item.title}`,
      `  ${item.source}`,
    );
    if (item.body !== undefined) lines.push(item.body);
    if (item.inclusion)
      lines.push(
        `Included by ${item.inclusion.view}: ${item.inclusion.source}:${item.inclusion.line ?? "?"} (${item.inclusion.field})`,
      );
    for (const binding of item.productBindings ?? []) {
      lines.push(
        `Product binding ${binding.qualifiedId} at ${binding.source}:${binding.line ?? "?"}: ${binding.pinState}`,
      );
      if (binding.productContent) {
        lines.push(
          `Product content ${binding.productContent.id} (${binding.productContent.lifecycle})`,
          binding.productContent.body,
        );
      }
    }
  }
  for (const edge of result.edges ?? [])
    lines.push(`${edge.from} --${edge.relation}--> ${edge.to}`);
  if (result.edgeOmissions?.count)
    lines.push(`Omitted edges: ${result.edgeOmissions.count}`);
  if (result.omissions?.count)
    lines.push(
      `Omitted: ${result.omissions.count} (${result.omissions.reason})`,
    );
  if (result.coverage?.reviewComplete !== undefined)
    lines.push(`reviewComplete: ${result.coverage.reviewComplete}`);
  if (result.coverage?.traversal) {
    lines.push(
      `Traversal: distinctVisitedIdentities=${result.coverage.traversal.distinctVisitedIdentities}; maximumDiscoveredDepth=${result.coverage.traversal.maximumDiscoveredDepth}`,
    );
    if (result.coverage.compactGlobalSelectedCount !== undefined)
      lines.push(
        `Compact global rules selected: ${result.coverage.compactGlobalSelectedCount}`,
      );
  }
  if (result.productProvider)
    lines.push(
      `Product provider: ${result.productProvider.state}${result.productProvider.observations?.length ? `; ${result.productProvider.observations.length} observation(s)` : ""}`,
    );
  if (result.hasMore) lines.push(`More results: --cursor ${result.cursor}`);
  if (result.diagnostics?.length)
    for (const diagnostic of result.diagnostics)
      lines.push(`${diagnostic.code}: ${diagnostic.message}`);
  return `${lines.join("\n")}\n`;
}

function serializeImpactWithinBudget(result, format, maxBytes) {
  const output = serialize(result, format);
  const requiredMinimum = Buffer.byteLength(output, "utf8");
  if (requiredMinimum <= maxBytes) return { output, tooSmall: false };

  const originalDiagnostic = result.diagnostics?.[0];
  const id = result.request?.id;
  const compact = {
    schema: "arcshape/impact-v1",
    assessment: "structural-review-candidates",
    snapshot: result.snapshot,
    request: {
      ...(typeof id === "string" && Buffer.byteLength(id, "utf8") <= 128
        ? { id }
        : { id: "[omitted]" }),
      direction: result.request?.direction ?? "incoming",
      depth: result.request?.depth ?? 2,
    },
    states: {},
    changes: {},
    citations: {},
    diagnostics: [
      {
        code: originalDiagnostic?.code ?? "BUDGET_TOO_SMALL",
        message:
          "The complete impact report exceeds --max-bytes; details were omitted.",
      },
    ],
    coverage: {
      semanticCompleteness: false,
      responseTruncated: true,
      provider: { state: "not-reported" },
    },
    candidates: [],
    omissions: { count: null, reason: "response-budget" },
    hasMore: false,
    requiredMinimum,
  };
  let compactOutput = serialize(compact, format);
  if (Buffer.byteLength(compactOutput, "utf8") > maxBytes) {
    compact.request.id = "[omitted]";
    compact.snapshot = undefined;
    compactOutput = serialize(compact, format);
  }
  if (Buffer.byteLength(compactOutput, "utf8") > maxBytes) {
    const minimal = {
      schema: "arcshape/impact-v1",
      request: { id: "[omitted]", direction: "incoming", depth: 2 },
      diagnostics: [
        {
          code: "BUDGET_TOO_SMALL",
          message: "Impact response exceeds the requested byte budget.",
        },
      ],
      requiredMinimum,
    };
    compactOutput = serialize(minimal, format);
  }
  return { output: compactOutput, tooSmall: true };
}

function writeBoundedDiagnostics(
  stderr,
  diagnostics,
  maxBytes = DEFAULT_BUDGET,
) {
  const rows = diagnostics.slice(0, 20).map((diagnostic) => ({
    code: String(diagnostic.code ?? "QUERY_FAILED").slice(0, 80),
    ...(diagnostic.file ? { file: String(diagnostic.file).slice(0, 256) } : {}),
    message: String(diagnostic.message ?? "Query failed.").slice(0, 512),
  }));
  let envelope = {
    diagnostics: rows,
    omittedDiagnostics: Math.max(0, diagnostics.length - rows.length),
  };
  let output = `${JSON.stringify(envelope)}\n`;
  if (Buffer.byteLength(output, "utf8") > maxBytes) {
    envelope = {
      diagnostics: [
        {
          code: "BUDGET_TOO_SMALL",
          message: "Increase --max-bytes to include required diagnostics.",
        },
      ],
      requiredMinimum: Buffer.byteLength(
        `${JSON.stringify({ diagnostics: rows.slice(0, 1) })}\n`,
        "utf8",
      ),
    };
    output = `${JSON.stringify(envelope)}\n`;
  }
  stderr.write(output);
}

function withinBudget(
  base,
  candidates,
  format,
  maxBytes,
  maxItems,
  omitReason = "byte-budget",
  finalize,
) {
  const accepted = [];
  let index = 0;
  let skipped = 0;
  let minimumUnitBytes;
  const makeResult = (processed, items, skippedCount) => {
    const remaining = skippedCount + candidates.length - processed;
    const result = {
      ...base,
      ...(base.coverage ? { coverage: structuredClone(base.coverage) } : {}),
      ...(base.edgeOmissions
        ? { edgeOmissions: structuredClone(base.edgeOmissions) }
        : {}),
      items,
      omissions: remaining
        ? {
            count: remaining,
            reason: skippedCount
              ? "whole-unit-too-large-or-budget"
              : omitReason,
          }
        : { count: 0 },
      hasMore: candidates.length > processed,
      ...(candidates.length > processed
        ? { cursor: base.nextCursor(processed) }
        : {}),
    };
    finalize?.(result);
    delete result.nextCursor;
    return result;
  };
  for (; index < candidates.length && accepted.length < maxItems;) {
    const candidate = candidates[index];
    const next = makeResult(index + 1, [...accepted, candidate], skipped);
    const nextOutput = serialize(next, format);
    const nextBytes = Buffer.byteLength(nextOutput, "utf8");
    if (nextBytes > maxBytes) {
      if (accepted.length > 0) break;
      minimumUnitBytes = Math.min(minimumUnitBytes ?? Infinity, nextBytes);
      skipped++;
      index++;
      continue;
    }
    accepted.push(candidate);
    index++;
  }
  const result = makeResult(index, accepted, skipped);
  let output = serialize(result, format);
  if (accepted.length === 0 && minimumUnitBytes > maxBytes) {
    const minimum = minimumUnitBytes;
    const small = {
      kind: base.kind,
      snapshot: base.snapshot,
      items: [],
      diagnostics: [
        {
          code: "BUDGET_TOO_SMALL",
          message: `Required minimum is ${minimum} bytes.`,
        },
      ],
      requiredMinimum: minimum,
    };
    output = serialize(small, format);
    return { result: small, output, tooSmall: true };
  }
  if (Buffer.byteLength(output, "utf8") > maxBytes) {
    const minimum =
      minimumUnitBytes ??
      Buffer.byteLength(
        serialize(makeResult(index, accepted, skipped), format),
        "utf8",
      );
    const small = {
      kind: base.kind,
      snapshot: base.snapshot,
      items: [],
      diagnostics: [
        {
          code: "BUDGET_TOO_SMALL",
          message: `Required minimum is ${minimum} bytes.`,
        },
      ],
      requiredMinimum: minimum,
    };
    output = serialize(small, format);
    return { result: small, output, tooSmall: true };
  }
  return { result, output, tooSmall: false };
}

function boundedShow(base, item, format, maxBytes) {
  const complete = { ...base, items: [item], omissions: { count: 0 } };
  const completeOutput = serialize(complete, format);
  if (Buffer.byteLength(completeOutput, "utf8") <= maxBytes)
    return { result: complete, output: completeOutput };
  const metadata = { ...item };
  delete metadata.body;
  const omitted = {
    ...base,
    items: [metadata],
    omissions: { count: 1, reason: "selected-body-too-large" },
  };
  const omittedOutput = serialize(omitted, format);
  if (Buffer.byteLength(omittedOutput, "utf8") <= maxBytes)
    return { result: omitted, output: omittedOutput };
  const minimumResult = {
    kind: base.kind,
    snapshot: base.snapshot,
    items: [],
    diagnostics: [
      {
        code: "BUDGET_TOO_SMALL",
        message: `Required minimum is ${Buffer.byteLength(omittedOutput, "utf8")} bytes.`,
      },
    ],
    requiredMinimum: Buffer.byteLength(omittedOutput, "utf8"),
  };
  return {
    result: minimumResult,
    output: serialize(minimumResult, format),
    tooSmall: true,
  };
}

async function selectedBody(scope, graph, item, sourceByteCapture) {
  const node = graph.nodes.find((candidate) => candidate.id === item.id);
  const inventory = graph.inventory.find(
    (candidate) => candidate.path === node.source,
  );
  if (!node || !inventory || !node.bodyByteRange)
    throw new Error("SOURCE_CHANGED");
  const captured = sourceByteCapture?.entries?.get(node.source);
  const bytes =
    captured &&
    captured.rawDigest === inventory.rawDigest &&
    captured.byteLength === inventory.bytes &&
    captured.bytes.length === inventory.bytes
      ? captured.bytes
      : await readScopedSource(scope, inventory);
  const { offset, length } = node.bodyByteRange;
  return {
    body: bytes.subarray(offset, offset + length).toString("utf8"),
    bytes,
    node,
    inventory,
  };
}

async function readEvidenceReference(scope, ref) {
  const path = ref.path.replaceAll("\\", "/");
  try {
    const bytes = await readRepositoryEvidence(scope, path);
    const actual = digestEvidenceBytes(bytes);
    return {
      path,
      state: !ref.digest
        ? "unverified"
        : actual === ref.digest
          ? "current-by-pin"
          : "changed",
      ...(ref.digest ? { expected: ref.digest } : {}),
      actual,
    };
  } catch (error) {
    return {
      path,
      state:
        error.message.includes("MISSING") || error.code === "ENOENT"
          ? "missing"
          : error.message === "SOURCE_CHANGED"
            ? "changed"
            : "unavailable",
      ...(ref.digest ? { expected: ref.digest } : {}),
    };
  }
}

async function addEvidence(scope, node) {
  const results = [];
  const refs = node.metadata.evidence ?? [];
  for (const ref of refs.slice(0, 20))
    results.push(await readEvidenceReference(scope, ref));
  return {
    evidence: results,
    evidenceCount: refs.length,
    evidenceOmitted: Math.max(0, refs.length - results.length),
  };
}

async function confirmSelectedBytes(
  scope,
  graph,
  items,
  { architectureSourcesIncluded = false } = {},
) {
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  for (const item of items) {
    const node = byId.get(item.id);
    if (!architectureSourcesIncluded) {
      const selected = await selectedBody(scope, graph, item);
      if (`sha256:${sha256(selected.bytes)}` !== selected.inventory.rawDigest)
        throw Object.assign(new Error("SOURCE_CHANGED"), {
          code: "SOURCE_CHANGED",
        });
    }
    for (const [index, ref] of (node.metadata.evidence ?? [])
      .slice(0, 20)
      .entries()) {
      const current = await readEvidenceReference(scope, ref);
      const first = item.evidence?.[index];
      if (current.state !== first?.state || current.actual !== first?.actual)
        throw Object.assign(new Error("SOURCE_CHANGED"), {
          code: "SOURCE_CHANGED",
        });
    }
  }
}

async function confirmSnapshot(
  snapshot,
  scope,
  graph,
  items = [],
  internalOptions = {},
) {
  if (internalOptions.queryTransaction?.deferred) {
    internalOptions.queryTransaction.selectedItems.push(...items);
    return;
  }
  const confirmed = await verifyArchitectureGraphSnapshot(
    snapshot,
    undefined,
    {},
    internalOptions,
  );
  if (!confirmed.fresh)
    throw Object.assign(
      new Error(confirmed.diagnostics?.[0]?.code ?? "SOURCE_CHANGED"),
      { code: confirmed.diagnostics?.[0]?.code ?? "SOURCE_CHANGED" },
    );
  await confirmSelectedBytes(scope, graph, items);
}

function graphStatusesForQuery(command, query) {
  if (command === "impact") return CURRENT_STATUSES;
  if (
    command === "artifacts" &&
    query.positional[0] === "show" &&
    !query.filters.status.length
  )
    return ["draft", "proposed", "current", "superseded", "retired"];
  if (command === "context" && query.purpose === "decision")
    return ["draft", "proposed", "current", "superseded", "retired"];
  return query.filters.status.length ? query.filters.status : ["current"];
}

async function executeAttempt(root, command, query, internalOptions = {}) {
  const statuses = query.filters.status.length
    ? query.filters.status
    : ["current"];
  const graphStatuses = graphStatusesForQuery(command, query);
  const loadOptions =
    command === "impact" && internalOptions.reuseImpactSourceBytes
      ? { ...internalOptions, captureArchitectureSourceBytes: true }
      : internalOptions;
  const loaded =
    internalOptions.preloadedSnapshot ??
    (await loadFreshArchitectureGraph(
      root,
      { statuses: graphStatuses },
      loadOptions,
    ));
  if (loadOptions !== internalOptions || internalOptions.preloadedSnapshot)
    internalOptions.impactSourceCapture =
      internalOptions.queryTransaction?.sourceByteCapture ??
      loaded.sourceByteCapture;
  if (!loaded.graph)
    return {
      error: loaded.diagnostics ?? [
        {
          code: "GRAPH_UNAVAILABLE",
          message: "Architecture graph is unavailable.",
        },
      ],
      exitCode: 1,
    };
  const allStatusesGraph = loaded.graph;
  const graph =
    command === "impact"
      ? selectArchitectureLifecycle(allStatusesGraph, {
          statuses,
        }).graph
      : allStatusesGraph;
  if (!graph)
    return {
      error: [
        {
          code: "GRAPH_LIFECYCLE_SELECTION_INVALID",
          message: "Requested impact lifecycle selection is unavailable.",
        },
      ],
      exitCode: 1,
    };
  const scope = loaded.scope;
  if (!scope)
    throw Object.assign(new Error("GRAPH_SNAPSHOT_INVALID"), {
      code: "GRAPH_SNAPSHOT_INVALID",
    });
  const base = {
    kind: command,
    snapshot: `${graph.scopeFingerprint}:${graph.inventoryFingerprint}`,
    sourceSnapshotFreshness: "verified-before-emission",
    scope: graph.roots,
  };
  if (command === "impact") {
    const identity = query.id.includes(":") ? query.id : `arcshape:${query.id}`;
    const historical = query.against
      ? await loadHistoricalArchitectureGraph(root, query.against)
      : undefined;
    const beforeGraph =
      historical?.state === "available" ? historical.graph : undefined;
    const rootNode = graph.nodes.find((node) => node.id === identity);
    const beforeRoot = beforeGraph?.nodes.find((node) => node.id === identity);
    let proposal;
    if (
      query.proposalFiles.length ||
      query.removals.length ||
      query.expectBase.length
    )
      proposal = await createProposalGraph(graph, query.proposalFiles, {
        root,
        removals: query.removals,
        expectBase: query.expectBase,
      });
    const proposalGraph = proposal?.graph;
    const proposalRoot = proposalGraph?.nodes.find(
      (node) => node.id === identity,
    );
    const currentCitations = await evaluateCurrentCitations(
      allStatusesGraph,
      scope,
      loaded.source,
      internalOptions,
    );
    const beforeCitations =
      historical?.state === "available"
        ? await evaluateArchitectureCitationSources({
            graph: historical.citationGraph ?? beforeGraph,
            scope: historical.scope,
            sourceBytes: historical.sourceBytes,
            source: historical.source,
          })
        : undefined;
    const proposedCitations = proposalGraph
      ? await evaluateProposalCitations(
          proposalGraph,
          proposal,
          currentCitations.sourceBytes,
        )
      : undefined;
    const diagnostics = [
      ...(historical?.diagnostics ?? []),
      ...(proposal?.diagnostics ?? []),
    ];
    const currentState = {
      state: "current",
      provenance: {
        source: loaded.source,
        snapshot: base.snapshot,
        roots: graph.roots,
      },
    };
    const reportBase = {
      ...base,
      schema: "arcshape/impact-v1",
      assessment: "structural-review-candidates",
      request: {
        id: identity,
        direction: query.direction,
        relations: normalizedValues(query.relations),
        filters: normalizedFilterSignature(query.filters),
        ...(query.search ? { search: query.search } : {}),
        depth: query.depth,
      },
      states: {
        current: currentState,
        ...(historical
          ? {
              before:
                historical.state === "available"
                  ? {
                      state: "available",
                      provenance: {
                        source: historical.source,
                        revision: historical.revision,
                        roots: historical.graph.roots,
                      },
                    }
                  : historical,
            }
          : {}),
        ...(proposal
          ? {
              proposed: {
                state: proposalGraph ? "available" : "invalid",
                ...(proposalGraph
                  ? {
                      provenance: {
                        snapshot: `${proposalGraph.scopeFingerprint}:${proposalGraph.inventoryFingerprint}`,
                        overlay: proposalGraph.overlayFingerprint ?? null,
                      },
                    }
                  : {}),
              },
            }
          : {}),
      },
      citations: {
        current: summarizeCitationState(
          currentCitations.result,
          new Set([identity]),
        ),
        ...(historical
          ? {
              before:
                historical.state === "available"
                  ? summarizeCitationState(beforeCitations, new Set([identity]))
                  : {
                      state: "unavailable",
                      diagnostics: historical.diagnostics ?? [],
                    },
            }
          : {}),
        ...(proposal
          ? {
              proposed: proposalGraph
                ? summarizeCitationState(proposedCitations, new Set([identity]))
                : {
                    state: "unavailable",
                    diagnostics: proposal.diagnostics ?? [],
                  },
            }
          : {}),
      },
      changes: {},
      diagnostics: diagnostics.slice(0, 20),
      diagnosticsCount: diagnostics.length,
      diagnosticsOmitted: Math.max(0, diagnostics.length - 20),
      coverage: {
        semanticCompleteness: false,
        provider: query.includeProduct
          ? { state: "not-run", reason: "identity-unavailable" }
          : { state: "not-requested" },
      },
    };
    if (!rootNode && !beforeRoot && !proposalRoot) {
      const report = {
        ...reportBase,
        candidates: [],
        coverage: {
          ...reportBase.coverage,
          identityAvailable: false,
        },
        diagnostics: [
          {
            code: "ARTIFACT_NOT_FOUND",
            message: `Unknown artifact '${query.id}' in all available states.`,
          },
        ],
        omissions: { count: 0 },
        hasMore: false,
      };
      await confirmProposalSourceBytes(scope, proposal);
      await confirmSnapshot(loaded, scope, graph, [], internalOptions);
      const bounded = serializeImpactWithinBudget(
        report,
        query.format,
        query.maxBytes,
      );
      return {
        result: report,
        exitCode: 1,
        output: bounded.output,
      };
    }
    const expansionBudget = {
      qualifiedIds: new Set(),
      expandedIds: new Set(),
      expandedByState: new Set(),
      workCount: 0,
      candidateLimitReached: false,
    };
    const reach = rootNode
      ? impactReach(graph, rootNode, query, "current", expansionBudget)
      : { items: [], unresolved: [], coverage: {} };
    const beforeReach = beforeRoot
      ? impactReach(beforeGraph, beforeRoot, query, "before", expansionBudget)
      : undefined;
    const proposedReach =
      proposalRoot && proposalGraph
        ? impactReach(
            proposalGraph,
            proposalRoot,
            query,
            "proposed",
            expansionBudget,
          )
        : undefined;
    const proposedSourceBytes = new Map(currentCitations.sourceBytes);
    for (const [path, bytes] of proposal?.sourceBytes ?? [])
      proposedSourceBytes.set(path, bytes);
    const rawChanges = {
      ...(historical?.state === "available"
        ? {
            history: compareImpactGraphs(
              beforeGraph,
              graph,
              historical.sourceBytes,
              currentCitations.sourceBytes,
            ),
          }
        : {}),
      ...(proposalGraph
        ? {
            proposal: compareImpactGraphs(
              graph,
              proposalGraph,
              currentCitations.sourceBytes,
              proposedSourceBytes,
            ),
          }
        : {}),
    };
    const changes = Object.fromEntries(
      Object.entries(rawChanges).map(([state, stateChanges]) => [
        state,
        boundImpactChanges(stateChanges),
      ]),
    );
    const traversalLimitReached = [reach, beforeReach, proposedReach].some(
      (stateReach) => stateReach?.coverage?.traversal?.limitReached,
    );
    const queryHash = sha256(
      JSON.stringify({
        command,
        id: identity,
        direction: query.direction,
        depth: query.depth,
        relations: normalizedValues(query.relations),
        filters: normalizedFilterSignature(query.filters),
        search: query.search?.toLowerCase() ?? null,
        against: query.against ?? null,
        proposals: query.proposalFiles,
        removals: query.removals,
        expectBase: query.expectBase,
        overlay: proposalGraph?.overlayFingerprint ?? null,
        historicalRevision: historical?.revision ?? null,
        limit: query.limit,
        format: query.format,
        order: "id-and-located-shortest-path",
      }),
    );
    const start = decodeCursor(query.cursor, graph, queryHash);
    const candidateMap = new Map(
      reach.items.map((item) => [item.id, { ...item, paths: [...item.paths] }]),
    );
    for (const item of proposedReach?.items ?? []) {
      const previous = candidateMap.get(item.id);
      if (previous) previous.paths.push(...item.paths);
      else candidateMap.set(item.id, item);
    }
    for (const item of beforeReach?.items ?? []) {
      const previous = candidateMap.get(item.id);
      if (previous) previous.paths.push(...item.paths);
      else candidateMap.set(item.id, item);
    }
    const relevantCitationTargets = new Set([
      identity,
      ...candidateMap.keys(),
      ...Object.keys(changes.proposal?.artifacts ?? {}),
      ...Object.keys(changes.history?.artifacts ?? {}),
    ]);
    reportBase.citations.current = summarizeCitationState(
      currentCitations.result,
      relevantCitationTargets,
    );
    if (historical?.state === "available")
      reportBase.citations.before = summarizeCitationState(
        beforeCitations,
        relevantCitationTargets,
      );
    if (proposalGraph)
      reportBase.citations.proposed = summarizeCitationState(
        proposedCitations,
        relevantCitationTargets,
      );
    for (const item of candidateMap.values()) {
      const unique = new Map(
        item.paths.map((path) => [impactPathKey(path.steps), path]),
      );
      const orderedPaths = [...unique.values()].sort(
        (left, right) =>
          left.depth - right.depth ||
          compare(left.state, right.state) ||
          compare(impactPathKey(left.steps), impactPathKey(right.steps)),
      );
      const omitted = Math.max(0, orderedPaths.length - IMPACT_PATH_LIMIT);
      item.paths = orderedPaths.slice(0, IMPACT_PATH_LIMIT);
      item.alternativesOmitted = (item.alternativesOmitted ?? 0) + omitted;
    }
    const candidates = [...candidateMap.values()].sort((a, b) =>
      compare(a.id, b.id),
    );
    if (start > candidates.length)
      throw Object.assign(new Error("CURSOR_INVALID"), {
        code: "CURSOR_INVALID",
      });
    let pageSize = query.limit;
    let page = candidates.slice(start, start + pageSize);
    let end = start + page.length;
    let productProvider;
    if (query.includeProduct) {
      productProvider = await resolveImpactProductReferences(
        root,
        graph,
        identity,
        page,
        {
          historyRequested: Boolean(query.against),
          proposalRequested: Boolean(proposal),
        },
      );
      reportBase.coverage.provider = productProvider;
    }
    let wrapped;
    do {
      wrapped = withinBudget(
        {
          ...reportBase,
          unresolved: reach.unresolved.slice(0, 20),
          unresolvedOmitted: Math.max(0, reach.unresolved.length - 20),
          changes,
          coverage: {
            ...reportBase.coverage,
            ...reach.coverage,
            states: {
              current: reach.coverage,
              ...(beforeReach ? { before: beforeReach.coverage } : {}),
              ...(proposedReach ? { proposed: proposedReach.coverage } : {}),
            },
            unresolvedPathsOmitted: Math.max(0, reach.unresolved.length - 20),
            report: {
              omittedCandidates: 0,
              expandedIdentityCount: expansionBudget.expandedIds.size,
              expansionWorkCount: expansionBudget.workCount,
              expansionLimit: IMPACT_EXPANSION_LIMIT,
              expansionWorkLimit: IMPACT_EXPANSION_WORK_LIMIT,
              candidateAdmission: {
                distinctQualifiedIds: expansionBudget.qualifiedIds.size,
                limit: IMPACT_EXPANSION_LIMIT,
                truncated: expansionBudget.candidateLimitReached,
                omittedCount: expansionBudget.candidateLimitReached ? null : 0,
                omittedCountLowerBound: expansionBudget.candidateLimitReached
                  ? 1
                  : 0,
              },
              traversalLimitReached,
              reviewComplete:
                (!historical || historical.state === "available") &&
                (!proposal || Boolean(proposalGraph)) &&
                (!query.includeProduct ||
                  ((productProvider.state === "available" ||
                    productProvider.state === "empty") &&
                    !query.against)) &&
                !traversalLimitReached,
            },
          },
          nextCursor: (position) =>
            cursorFor(start + position, graph, queryHash),
        },
        page,
        query.format,
        query.maxBytes,
        pageSize,
        "byte-budget",
        (result) => {
          const beyondPage = Math.max(0, candidates.length - end);
          if (beyondPage) {
            const previousReason = result.omissions.reason;
            result.omissions.count += beyondPage;
            result.omissions.reason = previousReason
              ? previousReason === "byte-budget"
                ? "byte-budget-and-discovery-limit"
                : previousReason
              : "discovery-limit";
            if (!result.hasMore) {
              result.hasMore = true;
              result.cursor = cursorFor(end, graph, queryHash);
            }
          }
          result.coverage.report.omittedCandidates = result.omissions.count;
          result.coverage.report.omittedChanges = Object.values(changes).reduce(
            (total, stateChanges) =>
              total +
              Object.values(stateChanges.omitted).reduce(
                (sum, count) => sum + count,
                0,
              ),
            0,
          );
          result.coverage.report.reviewComplete =
            result.omissions.count === 0 &&
            result.coverage.report.omittedChanges === 0 &&
            (!historical || historical.state === "available") &&
            (!proposal || Boolean(proposalGraph)) &&
            (!query.includeProduct ||
              ((productProvider.state === "available" ||
                productProvider.state === "empty") &&
                !query.against)) &&
            !traversalLimitReached &&
            result.coverage.unresolvedRelationCount === 0 &&
            result.unresolvedOmitted === 0;
          result.candidates = result.items;
          delete result.items;
        },
      );
      if (!wrapped.tooSmall || pageSize === 0) break;
      pageSize -= 1;
      page = candidates.slice(start, start + pageSize);
      end = start + page.length;
    } while (true);
    await confirmProposalSourceBytes(scope, proposal);
    await confirmSnapshot(loaded, scope, graph, [], internalOptions);
    const bounded = serializeImpactWithinBudget(
      wrapped.result,
      query.format,
      query.maxBytes,
    );
    return {
      result: wrapped.result,
      exitCode:
        wrapped.tooSmall ||
        bounded.tooSmall ||
        (historical && historical.state !== "available") ||
        (query.includeProduct &&
          (productProvider.state === "unavailable" ||
            Boolean(query.against))) ||
        (proposal && !proposalGraph)
          ? 1
          : 0,
      output: bounded.output,
    };
  }
  if (command === "artifacts") {
    if (!["list", "show"].includes(query.positional[0]))
      throw Object.assign(
        new Error("Use artifacts list or artifacts show <id>."),
        { exitCode: 2 },
      );
    if (query.positional[0] === "show") {
      const id = query.positional[1] ?? query.id;
      if (!id)
        throw Object.assign(new Error("artifacts show requires an identity."), {
          exitCode: 2,
        });
      const identity = id.includes(":") ? id : `arcshape:${id}`;
      const node = graph.nodes.find((item) => item.id === identity);
      if (!node)
        return {
          error: [
            {
              code: "ARTIFACT_NOT_FOUND",
              message: `Unknown artifact '${id}'.`,
            },
          ],
          exitCode: 1,
        };
      const selected = await selectedBody(
        scope,
        graph,
        { id: node.id },
        internalOptions.queryTransaction?.sourceByteCapture,
      );
      const body = node.bodyByteRange
        ? selected.bytes
            .subarray(
              node.bodyByteRange.offset,
              node.bodyByteRange.offset + node.bodyByteRange.length,
            )
            .toString("utf8")
        : "";
      const evidence = await addEvidence(scope, node);
      const item = {
        ...nodeMetadata(node, buildRelationCounts(graph.edges)),
        body,
        ...evidence,
      };
      const bounded = boundedShow(base, item, query.format, query.maxBytes);
      await confirmSnapshot(loaded, scope, graph, [item], internalOptions);
      return {
        result: bounded.result,
        exitCode: bounded.tooSmall ? 1 : 0,
        output: bounded.output,
      };
    }
    const items = graphItems(graph, query);
    const queryHash = sha256(
      JSON.stringify({
        command,
        filters: normalizedFilterSignature(query.filters),
        search: query.search ? query.search.toLowerCase() : undefined,
        limit: query.limit,
        order: "id",
        format: query.format,
      }),
    );
    const start = decodeCursor(query.cursor, graph, queryHash);
    if (start > items.length)
      throw Object.assign(new Error("CURSOR_INVALID"), {
        code: "CURSOR_INVALID",
      });
    const candidates = items.slice(start);
    const limited = candidates.slice(0, query.limit);
    const end = start + limited.length;
    const result = {
      ...base,
      items: limited,
      omissions: {
        count: Math.max(0, items.length - end),
        reason: "discovery-limit",
      },
      hasMore: end < items.length,
    };
    if (result.hasMore) result.cursor = cursorFor(end, graph, queryHash);
    const wrapped = withinBudget(
      {
        ...base,
        nextCursor: (position) => cursorFor(start + position, graph, queryHash),
      },
      limited,
      query.format,
      query.maxBytes,
      query.limit,
      "byte-budget",
      (result) => {
        result.omissions.count += Math.max(0, items.length - end);
        result.omissions.reason = result.omissions.count
          ? result.omissions.reason === "byte-budget"
            ? "byte-budget-and-discovery-limit"
            : "discovery-limit"
          : undefined;
        if (end < items.length && !result.hasMore) {
          result.hasMore = true;
          result.cursor = cursorFor(end, graph, queryHash);
        }
      },
    );
    const budgetResult = wrapped.result;
    await confirmSnapshot(loaded, scope, graph, [], internalOptions);
    return {
      result: budgetResult,
      exitCode: wrapped.tooSmall ? 1 : 0,
      output: serialize(budgetResult, query.format),
    };
  }
  if (command === "graph") {
    const rootNode = query.id
      ? graph.nodes.find(
          (node) =>
            node.id ===
            (query.id.includes(":") ? query.id : `arcshape:${query.id}`),
        )
      : undefined;
    if (query.id && !rootNode)
      return {
        error: [
          {
            code: "ARTIFACT_NOT_FOUND",
            message: `Unknown artifact '${query.id}'.`,
          },
        ],
        exitCode: 1,
      };
    const viewSelection = selectAuthoredView(graph, query, rootNode);
    const relationCounts = query.bulk
      ? buildRelationCounts(graph.edges)
      : undefined;
    const selected = query.bulk
      ? {
          items: graph.nodes.map((node) => nodeMetadata(node, relationCounts)),
          edges: graph.edges,
        }
      : traverse(graph, [rootNode], query, viewSelection);
    const { items, edges } = selected;
    const edgeOmissions = {
      count: query.bulk ? 0 : Math.max(0, edges.length - DISCOVERY_LIMIT),
    };
    const result = {
      ...base,
      items,
      edges: query.bulk ? edges : edges.slice(0, DISCOVERY_LIMIT),
      edgeOmissions,
      ...(selected.coverage ? { coverage: selected.coverage } : {}),
      globals: graph.globalRules,
      sourceCount: graph.inventory.length,
      provider: providerStubs(edges, graph.nodes),
      diagnostics: [],
    };
    if (query.bulk) {
      await confirmSnapshot(loaded, scope, graph, [], internalOptions);
      return { result, exitCode: 0, output: `${JSON.stringify(result)}\n` };
    }
    const queryHash = sha256(
      JSON.stringify({
        command,
        id: rootNode?.id,
        view: viewSelection?.view.id,
        direction: query.direction,
        depth: query.depth,
        relations: normalizedValues(query.relations),
        filters: normalizedFilterSignature(query.filters),
        search: query.search ? query.search.toLowerCase() : undefined,
        limit: query.limit,
        format: query.format,
        order: "id",
      }),
    );
    const start = decodeCursor(query.cursor, graph, queryHash);
    if (start > items.length)
      throw Object.assign(new Error("CURSOR_INVALID"), {
        code: "CURSOR_INVALID",
      });
    const wrapped = withinBudget(
      {
        ...base,
        edges: edges.slice(0, DISCOVERY_LIMIT),
        edgeOmissions,
        ...(selected.coverage ? { coverage: selected.coverage } : {}),
        nextCursor: (position) => cursorFor(start + position, graph, queryHash),
      },
      items.slice(start),
      query.format,
      query.maxBytes,
      query.limit,
    );
    await confirmSnapshot(loaded, scope, graph, [], internalOptions);
    return {
      result: wrapped.result,
      exitCode: wrapped.tooSmall ? 1 : 0,
      output: wrapped.output,
    };
  }
  if (command === "context") {
    const id = query.id;
    const identity = id.includes(":") ? id : `arcshape:${id}`;
    const rootNode = graph.nodes.find((node) => node.id === identity);
    if (!rootNode)
      return {
        error: [
          { code: "ARTIFACT_NOT_FOUND", message: `Unknown artifact '${id}'.` },
        ],
        exitCode: 1,
      };
    if (
      query.purpose === "decision" &&
      !query.filters.status.length &&
      rootNode.status !== "current"
    )
      return {
        error: [
          {
            code: "ARTIFACT_NOT_IN_SELECTION",
            message: `Artifact '${id}' is ${rootNode.status}; request that status explicitly.`,
          },
        ],
        exitCode: 1,
      };
    const viewSelection = selectAuthoredView(graph, query, rootNode);
    const selected =
      query.purpose === "decision"
        ? decisionContext(graph, rootNode, query)
        : traverse(graph, [rootNode], query, viewSelection);
    const bindingSourceIds = new Set(
      selected.requiredBindingSourceIds ?? selected.visitedIds ?? [identity],
    );
    const requiredProductBindings = graph.edges
      .filter(
        (edge) =>
          edge.relation === "product-ref" && bindingSourceIds.has(edge.from),
      )
      .map((edge) => ({
        provider: edge.to.split(":", 1)[0],
        id: edge.to.slice(edge.to.indexOf(":") + 1),
        qualifiedId: edge.to,
        sourceId: edge.from,
        source: edge.source,
        field: edge.field,
        line: edge.line,
        required: true,
      }))
      .sort((left, right) =>
        compare(
          `${left.qualifiedId}\0${left.source}\0${left.line ?? 0}`,
          `${right.qualifiedId}\0${right.source}\0${right.line ?? 0}`,
        ),
      );
    const queryHash = sha256(
      JSON.stringify({
        command,
        id: identity,
        purpose: query.purpose,
        view: viewSelection?.view.id,
        direction: query.direction,
        depth: query.depth,
        relations: normalizedValues(query.relations),
        filters: normalizedFilterSignature(query.filters),
        search: query.search ? query.search.toLowerCase() : undefined,
        limit: query.limit,
        acknowledge: [...new Set(query.acknowledge)].sort(compare),
        includeProduct: query.includeProduct,
        format: query.format,
        order: "id",
      }),
    );
    const start = decodeCursor(query.cursor, graph, queryHash);
    if (start > selected.items.length)
      throw Object.assign(new Error("CURSOR_INVALID"), {
        code: "CURSOR_INVALID",
      });
    const sourceById = new Map(graph.nodes.map((node) => [node.id, node]));
    const candidates = selected.items.slice(start, start + query.limit);
    const withBodies = [];
    let readFailure;
    for (const item of candidates) {
      try {
        const node = sourceById.get(item.id);
        const selectedSource = await selectedBody(
          scope,
          graph,
          item,
          internalOptions.queryTransaction?.sourceByteCapture,
        );
        const body = node.bodyByteRange
          ? selectedSource.bytes
              .subarray(
                node.bodyByteRange.offset,
                node.bodyByteRange.offset + node.bodyByteRange.length,
              )
              .toString("utf8")
          : "";
        const evidence = await addEvidence(scope, node);
        withBodies.push({ ...item, body, ...evidence });
      } catch (error) {
        readFailure = error;
        break;
      }
    }
    if (readFailure)
      throw Object.assign(
        new Error(
          readFailure.message === "SOURCE_CHANGED"
            ? "SOURCE_CHANGED"
            : "SOURCE_UNAVAILABLE",
        ),
        {
          code:
            readFailure.message === "SOURCE_CHANGED"
              ? "SOURCE_CHANGED"
              : "SOURCE_UNAVAILABLE",
        },
      );
    let productProvider = {
      state: query.includeProduct
        ? requiredProductBindings.length
          ? "not-run"
          : "empty"
        : "not-requested",
      source: "current-product-provider",
      observations: [],
    };
    const productContentBySource = new Map();
    const productBindingByKey = new Map();
    if (query.includeProduct && requiredProductBindings.length) {
      const selectedSources = new Set(candidates.map((item) => item.source));
      const selectedBindings = requiredProductBindings.filter((binding) =>
        selectedSources.has(binding.source),
      );
      const resolved = await resolveContextProductBindings(
        root,
        selectedBindings,
      );
      productProvider = resolved.provider;
      for (const binding of resolved.bindings) {
        productBindingByKey.set(
          `${binding.sourceId}\0${binding.source}\0${binding.qualifiedId}`,
          binding,
        );
        const bindings = productContentBySource.get(binding.source) ?? [];
        bindings.push(binding);
        productContentBySource.set(binding.source, bindings);
      }
      for (const item of withBodies) {
        const bindings = productContentBySource.get(item.source) ?? [];
        if (bindings.length) item.productBindings = bindings;
      }
    }
    const boundedEdges = selected.edges.slice(0, DISCOVERY_LIMIT);
    const edgeOmissions = {
      count: Math.max(0, selected.edges.length - DISCOVERY_LIMIT),
    };
    const resultBase = {
      ...base,
      edges: boundedEdges,
      edgeOmissions,
      coverage: {
        ...(selected.coverage ?? {}),
        ...(requiredProductBindings.length
          ? {
              requiredProductBindings: requiredProductBindings
                .slice(0, 20)
                .map((binding) => {
                  const resolved = productBindingByKey.get(
                    `${binding.sourceId}\0${binding.source}\0${binding.qualifiedId}`,
                  );
                  return {
                    ...binding,
                    state: query.includeProduct
                      ? (resolved?.pinState ?? "unchecked")
                      : "not-requested",
                    ...(resolved?.citationState
                      ? { citationState: resolved.citationState }
                      : {}),
                    ...(resolved?.citationCause
                      ? { citationCause: resolved.citationCause }
                      : {}),
                    ...(resolved?.citationMessage
                      ? { citationMessage: resolved.citationMessage }
                      : {}),
                    ...(resolved?.citationDiagnostics
                      ? { citationDiagnostics: resolved.citationDiagnostics }
                      : {}),
                  };
                }),
            }
          : {}),
        omittedEdges: edgeOmissions.count,
        ...(requiredProductBindings.length
          ? {
              requiredProductBindingsCount: requiredProductBindings.length,
              requiredProductBindingsOmitted: Math.max(
                0,
                requiredProductBindings.length - 20,
              ),
            }
          : {}),
        reviewComplete:
          (selected.coverage?.reviewComplete ?? true) &&
          edgeOmissions.count === 0 &&
          requiredProductBindings.length === 0,
      },
      ...(requiredProductBindings.length
        ? {
            requiredProductBindings: requiredProductBindings
              .slice(0, 20)
              .map((binding) => {
                const resolved = productBindingByKey.get(
                  `${binding.sourceId}\0${binding.source}\0${binding.qualifiedId}`,
                );
                return {
                  ...binding,
                  state: query.includeProduct
                    ? (resolved?.pinState ?? "unchecked")
                    : "not-requested",
                  ...(resolved?.citationState
                    ? { citationState: resolved.citationState }
                    : {}),
                  ...(resolved?.citationCause
                    ? { citationCause: resolved.citationCause }
                    : {}),
                  ...(resolved?.citationMessage
                    ? { citationMessage: resolved.citationMessage }
                    : {}),
                  ...(resolved?.citationDiagnostics
                    ? { citationDiagnostics: resolved.citationDiagnostics }
                    : {}),
                };
              }),
            requiredProductBindingsCount: requiredProductBindings.length,
            requiredProductBindingsOmitted: Math.max(
              0,
              requiredProductBindings.length - 20,
            ),
          }
        : {}),
      provider: productProvider,
      productProvider,
      provider: providerStubs(selected.edges, graph.nodes),
    };
    const wrapped = withinBudget(
      {
        ...resultBase,
        nextCursor: (position) => cursorFor(start + position, graph, queryHash),
      },
      withBodies,
      query.format,
      query.maxBytes,
      query.limit,
      "byte-budget",
      (result) => {
        const beyondPage = Math.max(
          0,
          selected.items.length - start - withBodies.length,
        );
        if (beyondPage) {
          const previousReason = result.omissions.reason;
          result.omissions.count += beyondPage;
          result.omissions.reason = previousReason
            ? previousReason === "byte-budget"
              ? "byte-budget-and-discovery-limit"
              : previousReason
            : "discovery-limit";
          if (!result.hasMore) {
            result.hasMore = true;
            result.cursor = cursorFor(
              start + withBodies.length,
              graph,
              queryHash,
            );
          }
        }
        const incompleteEvidence = result.items.some(
          (item) =>
            item.evidenceOmitted > 0 ||
            item.evidence.some(
              (evidence) => evidence.state !== "current-by-pin",
            ),
        );
        const checkedBindings = result.items.flatMap(
          (item) => item.productBindings ?? [],
        );
        const checkedByKey = new Map(
          checkedBindings.map((binding) => [
            `${binding.qualifiedId}\0${binding.source}\0${binding.line ?? 0}`,
            binding,
          ]),
        );
        if (requiredProductBindings.length) {
          result.coverage.requiredProductBindings = requiredProductBindings
            .slice(0, 20)
            .map((binding) => {
              const checked = checkedByKey.get(
                `${binding.qualifiedId}\0${binding.source}\0${binding.line ?? 0}`,
              );
              return {
                ...binding,
                state:
                  checked?.pinState ??
                  (query.includeProduct ? "omitted" : "not-requested"),
                ...(checked?.citationState
                  ? { citationState: checked.citationState }
                  : {}),
                ...(checked?.citationCause
                  ? { citationCause: checked.citationCause }
                  : {}),
                ...(checked?.citationMessage
                  ? { citationMessage: checked.citationMessage }
                  : {}),
                ...(checked?.citationDiagnostics
                  ? { citationDiagnostics: checked.citationDiagnostics }
                  : {}),
              };
            });
          const requiredCurrent =
            start === 0 &&
            result.omissions.count === 0 &&
            requiredProductBindings.length === checkedByKey.size &&
            result.coverage.requiredProductBindings.every(
              (binding) => binding.state === "current-by-pin",
            );
          result.coverage.reviewComplete =
            (selected.coverage?.reviewComplete ?? true) &&
            edgeOmissions.count === 0 &&
            !incompleteEvidence &&
            requiredCurrent;
        } else {
          result.coverage.reviewComplete =
            (selected.coverage?.reviewComplete ?? true) &&
            edgeOmissions.count === 0 &&
            start === 0 &&
            result.omissions.count === 0 &&
            !incompleteEvidence;
        }
      },
    );
    await confirmSnapshot(
      loaded,
      scope,
      graph,
      wrapped.result.items,
      internalOptions,
    );
    return {
      result: wrapped.result,
      exitCode:
        wrapped.tooSmall ||
        (query.includeProduct &&
          productProvider.state !== "available" &&
          productProvider.state !== "empty")
          ? 1
          : 0,
      output: serialize(wrapped.result, query.format),
      retryable: false,
    };
  }
  throw Object.assign(new Error(`Unknown query '${command}'.`), {
    exitCode: 2,
  });
}

async function runArchitectureQueryInternal(
  args,
  {
    root = process.cwd(),
    stdout = process.stdout,
    stderr = process.stderr,
  } = {},
  internalOptions = {},
) {
  const [command, ...tail] = args;
  let query;
  try {
    if (!["artifacts", "graph", "context", "impact"].includes(command))
      throw Object.assign(new Error(`Unknown query command '${command}'.`), {
        exitCode: 2,
      });
    query = parseOptions(tail, command);
    const useGraphTransaction =
      internalOptions.useGraphTransaction &&
      !query.against &&
      query.proposalFiles.length === 0 &&
      query.removals.length === 0 &&
      query.expectBase.length === 0 &&
      !query.includeProduct;
    for (let attempt = 0; attempt < 2; attempt++) {
      const attemptOptions = { ...internalOptions };
      try {
        const execute = (snapshot, queryTransaction) =>
          executeAttempt(root, command, query, {
            ...attemptOptions,
            preloadedSnapshot: snapshot,
            queryTransaction,
          });
        const result = useGraphTransaction
          ? await runArchitectureGraphQueryTransaction(
              root,
              { statuses: graphStatusesForQuery(command, query) },
              attemptOptions,
              execute,
              (loaded, selectedItems) =>
                loaded.graph
                  ? confirmSelectedBytes(
                      loaded.scope,
                      loaded.graph,
                      selectedItems,
                      {
                        architectureSourcesIncluded: Boolean(
                          loaded.sourceByteCapture,
                        ),
                      },
                    )
                  : undefined,
            )
          : await executeAttempt(root, command, query, attemptOptions);
        if (result.output) stdout.write(result.output);
        else if (result.error)
          writeBoundedDiagnostics(stderr, result.error, query.maxBytes);
        return { exitCode: result.exitCode };
      } catch (error) {
        if (error.code === "SOURCE_CHANGED" && attempt === 0) continue;
        if (error.code === "CURSOR_STALE" || error.code === "CURSOR_INVALID") {
          writeBoundedDiagnostics(
            stderr,
            [
              {
                code: error.code,
                message:
                  error.code === "CURSOR_STALE"
                    ? "Cursor snapshot no longer matches the source inventory."
                    : "Cursor is invalid for this query.",
              },
            ],
            query.maxBytes,
          );
          return { exitCode: 1 };
        }
        if (error.code === "SOURCE_CHANGED") {
          writeBoundedDiagnostics(
            stderr,
            [
              {
                code: "SOURCE_CHANGED",
                message:
                  "Selected architecture sources changed during the query; retry after edits settle.",
              },
            ],
            query.maxBytes,
          );
          return { exitCode: 1 };
        }
        if (error.exitCode) throw error;
        writeBoundedDiagnostics(
          stderr,
          [{ code: error.code ?? "QUERY_FAILED", message: error.message }],
          query.maxBytes,
        );
        return { exitCode: 1 };
      } finally {
        clearVerifiedSourceCapture(attemptOptions.impactSourceCapture);
      }
    }
  } catch (error) {
    writeBoundedDiagnostics(
      stderr,
      [{ code: error.code ?? "QUERY_FAILED", message: error.message }],
      requestedDiagnosticBudget(args),
    );
    return { exitCode: error.exitCode ?? 2 };
  }
  return { exitCode: 1 };
}

export async function runArchitectureQuery(args, options = {}) {
  return runArchitectureQueryInternal(args, options);
}

// Used only by the CLI entry point. The public async library function above
// retains nonblocking inventory reads unless a future API review says otherwise.
export async function runArchitectureQueryForCLI(args, options = {}) {
  return runArchitectureQueryInternal(args, options, {
    inventoryReadMode: "sync",
    reuseImpactSourceBytes: true,
    useGraphTransaction: true,
  });
}

export function architectureQueryHelp() {
  return `Architecture queries\n\n  artifacts list [filters]     Discover artifact metadata\n  artifacts show <id>          Read one selected artifact\n  graph [--bulk --format json] Show scoped graph metadata\n  context --id <id> [options]  Read a bounded architecture context\n  impact --id <id> [options]   Explain bounded architecture change reach\n\nOptions: --format text|json --search <text> --type <type> --section <01..12>\n        --tag <tag> --status <status> --relation <name> --direction incoming|outgoing|both\n        --depth <n> --max-bytes <n> --limit <n> --cursor <token>\n        graph/context: --view <view-id> (explicit members only)\n        context: --purpose decision --acknowledge <warning-code> --include-product\n        impact: --against <revision> --proposal <path> --remove <id> --expect-base <id=digest> --include-product\n`;
}
