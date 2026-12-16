import { createHash } from "node:crypto";
import {
  loadFreshArchitectureGraph,
  readRepositoryEvidence,
  readScopedSource,
  verifyArchitectureGraphSnapshot,
} from "./graph.mjs";
import {
  ARC42_SECTIONS,
  ARTIFACT_TYPES,
  CURRENT_STATUSES,
  RELATIONSHIP_FILTERS,
} from "./registry.mjs";
import { digestEvidenceBytes } from "./evidence/digest.mjs";

const DEFAULT_BUDGET = 16 * 1024;
const DISCOVERY_LIMIT = 20;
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
    "--bulk",
    "--acknowledge",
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
    if (key === "--bulk") {
      if (options.has(key))
        throw Object.assign(new Error("Option '--bulk' may be used once."), {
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
  const direction = get("--direction") ?? "both";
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
  const depth = number("--depth", 1, 0, 100);
  if ((get("--cursor")?.length ?? 0) > 4096)
    throw Object.assign(new Error("--cursor exceeds 4096 characters."), {
      exitCode: 2,
    });
  const purpose = get("--purpose");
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
    search: get("--search"),
    id: get("--id"),
    cursor: get("--cursor"),
    bulk: options.has("--bulk"),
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
  const relationCounts = new Map();
  for (const edge of graph.edges) {
    for (const id of [edge.from, edge.to]) {
      const byRelation = relationCounts.get(id) ?? {};
      byRelation[edge.relation] = (byRelation[edge.relation] ?? 0) + 1;
      relationCounts.set(id, byRelation);
    }
  }
  return { nodes, outgoing, incoming, relationCounts };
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

function graphItems(graph, query) {
  const { nodes, outgoing, incoming, relationCounts } = buildAdjacency(graph);
  const all = [...nodes.values()]
    .filter((node) => matches(node, query))
    .sort((a, b) => compare(a.id, b.id));
  const selectedIds = new Set(all.map(({ id }) => id));
  const edges = filterEdges(graph.edges, query).filter(
    (edge) => selectedIds.has(edge.from) || selectedIds.has(edge.to),
  );
  return {
    items: all.map((node) => nodeMetadata(node, relationCounts)),
    edges,
    adjacency: { nodes, outgoing, incoming, relationCounts },
  };
}

function traverse(graph, roots, query) {
  const { nodes, outgoing, incoming, relationCounts } = buildAdjacency(graph);
  const visited = new Map();
  const edges = new Map();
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
      edges.set(
        `${edge.from}\0${edge.relation}\0${edge.to}\0${edge.source}`,
        edge,
      );
      if (!nodes.has(other) || visited.has(other)) continue;
      visited.set(other, level + 1);
      queue.push([other, level + 1]);
    }
  }
  const selected = [...visited.keys()]
    .map((id) => nodes.get(id))
    .filter((node) => node && matches(node, query))
    .sort((a, b) => compare(a.id, b.id));
  return {
    items: selected.map((node) => nodeMetadata(node, relationCounts)),
    edges: [...edges.values()].sort((a, b) =>
      compare(
        `${a.from}\0${a.relation}\0${a.to}`,
        `${b.from}\0${b.relation}\0${b.to}`,
      ),
    ),
    adjacency: { nodes, outgoing, incoming, relationCounts },
  };
}

function decisionContext(graph, root, query) {
  const { nodes, incoming, outgoing, relationCounts } = buildAdjacency(graph);
  const selected = new Map([[root.id, root]]);
  const edges = new Map();
  const queue = [root.id];
  const visited = new Set(queue);
  while (queue.length) {
    const id = queue.shift();
    const candidates = [
      ...(incoming.get(id) ?? []).filter((edge) =>
        ["applies-to", "decides-for"].includes(edge.relation),
      ),
      ...(outgoing.get(id) ?? []).filter(
        (edge) =>
          edge.relation === "part-of" ||
          ((edge.relation === "supersedes" ||
            edge.relation === "applies-to" ||
            edge.relation === "decides-for") &&
            [
              "architecture-decision",
              "constraint",
              "concept",
              "crosscutting-concept",
            ].includes(nodes.get(id)?.type)),
      ),
    ];
    for (const edge of candidates) {
      const other = edge.from === id ? edge.to : edge.from;
      edges.set(
        `${edge.from}\0${edge.relation}\0${edge.to}\0${edge.source}`,
        edge,
      );
      const node = nodes.get(other);
      if (!node || visited.has(other)) continue;
      visited.add(other);
      // Decision roots may include only decision-bearing inputs and their
      // ancestry. Compact global applicability is applied within this set.
      if (
        [
          "architecture-decision",
          "constraint",
          "concept",
          "quality-scenario",
          "risk",
          "context-definition",
          "building-block",
          "interface",
          "environment",
          "deployment",
        ].includes(node.type)
      )
        selected.set(other, node);
      queue.push(other);
    }
  }
  const globalIds = new Set(
    graph.globalRules
      .filter(
        (rule) => rule.field === "decides-for" || rule.field === "applies-to",
      )
      .map((rule) => rule.id),
  );
  for (const node of graph.nodes) {
    if (
      node.status !== "current" ||
      !globalIds.has(node.id) ||
      !["architecture-decision", "constraint", "concept"].includes(node.type)
    )
      continue;
    selected.set(node.id, node);
  }
  const allSelected = [...selected.values()].sort((a, b) =>
    compare(a.id, b.id),
  );
  const items = allSelected.filter(
    (node) =>
      (query.filters.status.length || node.status === "current") &&
      matches(node, query),
  );
  const unknownApplicability = items
    .filter(
      (node) =>
        [
          "architecture-decision",
          "constraint",
          "concept",
          "quality-scenario",
          "risk",
        ].includes(node.type) &&
        node.applicability.appliesTo.state === "unknown" &&
        node.applicability.decidesFor.state === "unknown",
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
  return {
    items: items.map((node) => nodeMetadata(node, relationCounts)),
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
  const lines = [
    `Architecture ${result.kind}: ${result.items.length} item(s)`,
    `Snapshot: ${result.snapshot}`,
  ];
  for (const item of result.items) {
    lines.push(
      `\n${item.id}  ${item.type}  [${item.status}]`,
      `  ${item.title}`,
      `  ${item.source}`,
    );
    if (item.body !== undefined) lines.push(item.body);
  }
  for (const edge of result.edges ?? [])
    lines.push(`${edge.from} --${edge.relation}--> ${edge.to}`);
  if (result.edgeOmissions?.count)
    lines.push(`Omitted edges: ${result.edgeOmissions.count}`);
  if (result.omissions?.count)
    lines.push(
      `Omitted: ${result.omissions.count} (${result.omissions.reason})`,
    );
  if (result.coverage)
    lines.push(`reviewComplete: ${result.coverage.reviewComplete}`);
  if (result.hasMore) lines.push(`More results: --cursor ${result.cursor}`);
  if (result.diagnostics?.length)
    for (const diagnostic of result.diagnostics)
      lines.push(`${diagnostic.code}: ${diagnostic.message}`);
  return `${lines.join("\n")}\n`;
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

async function selectedBody(scope, graph, item) {
  const node = graph.nodes.find((candidate) => candidate.id === item.id);
  const inventory = graph.inventory.find(
    (candidate) => candidate.path === node.source,
  );
  if (!node || !inventory || !node.bodyByteRange)
    throw new Error("SOURCE_CHANGED");
  const bytes = await readScopedSource(scope, inventory);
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

async function confirmSelectedBytes(scope, graph, items) {
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  for (const item of items) {
    const selected = await selectedBody(scope, graph, item);
    if (`sha256:${sha256(selected.bytes)}` !== selected.inventory.rawDigest)
      throw Object.assign(new Error("SOURCE_CHANGED"), {
        code: "SOURCE_CHANGED",
      });
    const node = byId.get(item.id);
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

async function confirmSnapshot(snapshot, scope, graph, items = []) {
  const confirmed = await verifyArchitectureGraphSnapshot(snapshot);
  if (!confirmed.fresh)
    throw Object.assign(
      new Error(confirmed.diagnostics?.[0]?.code ?? "SOURCE_CHANGED"),
      { code: confirmed.diagnostics?.[0]?.code ?? "SOURCE_CHANGED" },
    );
  await confirmSelectedBytes(scope, graph, items);
}

async function executeAttempt(root, command, query) {
  const statuses = query.filters.status.length
    ? query.filters.status
    : ["current"];
  const graphStatuses =
    command === "artifacts" &&
    query.positional[0] === "show" &&
    !query.filters.status.length
      ? ["draft", "proposed", "current", "superseded", "retired"]
      : command === "context" &&
          query.purpose === "decision" &&
          !query.filters.status.length
        ? ["draft", "proposed", "current", "superseded", "retired"]
        : command === "context" && query.purpose === "decision"
          ? ["draft", "proposed", "current", "superseded", "retired"]
          : statuses;
  const loaded = await loadFreshArchitectureGraph(root, {
    statuses: graphStatuses,
  });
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
  const graph = loaded.graph;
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
      const selected = await selectedBody(scope, graph, { id: node.id });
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
        ...nodeMetadata(node, buildAdjacency(graph).relationCounts),
        body,
        ...evidence,
      };
      const bounded = boundedShow(base, item, query.format, query.maxBytes);
      await confirmSnapshot(loaded, scope, graph, [item]);
      return {
        result: bounded.result,
        exitCode: bounded.tooSmall ? 1 : 0,
        output: bounded.output,
      };
    }
    const { items } = graphItems(graph, query);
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
    await confirmSnapshot(loaded, scope, graph);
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
    const selected = query.bulk
      ? {
          items: graph.nodes.map((node) =>
            nodeMetadata(node, buildAdjacency(graph).relationCounts),
          ),
          edges: graph.edges,
        }
      : traverse(graph, [rootNode], query);
    const { items, edges } = selected;
    const edgeOmissions = {
      count: query.bulk ? 0 : Math.max(0, edges.length - DISCOVERY_LIMIT),
    };
    const result = {
      ...base,
      items,
      edges: query.bulk ? edges : edges.slice(0, DISCOVERY_LIMIT),
      edgeOmissions,
      globals: graph.globalRules,
      sourceCount: graph.inventory.length,
      provider: providerStubs(edges, graph.nodes),
      diagnostics: [],
    };
    if (query.bulk) {
      await confirmSnapshot(loaded, scope, graph);
      return { result, exitCode: 0, output: `${JSON.stringify(result)}\n` };
    }
    const queryHash = sha256(
      JSON.stringify({
        command,
        id: rootNode?.id,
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
        nextCursor: (position) => cursorFor(start + position, graph, queryHash),
      },
      items.slice(start),
      query.format,
      query.maxBytes,
      query.limit,
    );
    await confirmSnapshot(loaded, scope, graph);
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
    const selected =
      query.purpose === "decision"
        ? decisionContext(graph, rootNode, query)
        : traverse(graph, [rootNode], query);
    const queryHash = sha256(
      JSON.stringify({
        command,
        id: identity,
        purpose: query.purpose,
        direction: query.direction,
        depth: query.depth,
        relations: normalizedValues(query.relations),
        filters: normalizedFilterSignature(query.filters),
        search: query.search ? query.search.toLowerCase() : undefined,
        limit: query.limit,
        acknowledge: [...new Set(query.acknowledge)].sort(compare),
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
        const selectedSource = await selectedBody(scope, graph, item);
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
    const boundedEdges = selected.edges.slice(0, DISCOVERY_LIMIT);
    const edgeOmissions = {
      count: Math.max(0, selected.edges.length - DISCOVERY_LIMIT),
    };
    const resultBase = {
      ...base,
      edges: boundedEdges,
      edgeOmissions,
      ...(selected.coverage
        ? {
            coverage: {
              ...selected.coverage,
              omittedEdges: edgeOmissions.count,
              reviewComplete:
                selected.coverage.reviewComplete && edgeOmissions.count === 0,
            },
          }
        : {}),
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
        if (
          result.coverage &&
          (start > 0 || result.omissions.count > 0 || incompleteEvidence)
        )
          result.coverage.reviewComplete = false;
      },
    );
    await confirmSnapshot(loaded, scope, graph, wrapped.result.items);
    return {
      result: wrapped.result,
      exitCode: wrapped.tooSmall ? 1 : 0,
      output: serialize(wrapped.result, query.format),
      retryable: false,
    };
  }
  throw Object.assign(new Error(`Unknown query '${command}'.`), {
    exitCode: 2,
  });
}

export async function runArchitectureQuery(
  args,
  {
    root = process.cwd(),
    stdout = process.stdout,
    stderr = process.stderr,
  } = {},
) {
  const [command, ...tail] = args;
  let query;
  try {
    if (!["artifacts", "graph", "context"].includes(command))
      throw Object.assign(new Error(`Unknown query command '${command}'.`), {
        exitCode: 2,
      });
    query = parseOptions(tail, command);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await executeAttempt(root, command, query);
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

export function architectureQueryHelp() {
  return `Architecture queries\n\n  artifacts list [filters]     Discover artifact metadata\n  artifacts show <id>          Read one selected artifact\n  graph [--bulk --format json] Show scoped graph metadata\n  context --id <id> [options]  Read a bounded architecture context\n\nOptions: --format text|json --search <text> --type <type> --section <01..12>\n        --tag <tag> --status <status> --relation <name> --direction incoming|outgoing|both\n        --depth <n> --max-bytes <n> --limit <n> --cursor <token>\n        context: --purpose decision --acknowledge <warning-code>\n`;
}
