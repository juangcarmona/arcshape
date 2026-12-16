import { marked } from "marked";
import { createHash, randomUUID } from "node:crypto";
import { posix } from "node:path";
import { parse as parseHtml } from "parse5";
import { CURRENT_STATUSES } from "../registry.mjs";
import {
  architectureGraphMatchesScope,
  loadFreshArchitectureGraph,
  readScopedSource,
  verifyArchitectureGraphSnapshot,
} from "../graph.mjs";
import { computeArchitectureDigestV1 } from "./digest-v1.mjs";
import { parseArchitectureCitations } from "./parser.mjs";

const STATUS_NAMES = [
  "current",
  "stale",
  "missing",
  "malformed",
  "unsupported",
  "unavailable",
];

/**
 * Read-only verification of native citation comments against a single fresh
 * architecture snapshot. A detected source race retries the entire operation
 * once; this function never writes to the repository.
 * @param {{root?: string, consumers?: string[]}} options
 */
export async function verifyArchitectureCitations({
  root = process.cwd(),
  consumers = [],
  scopeOptions = {},
} = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let result;
    try {
      result = await verifyAttempt(root, consumers, scopeOptions);
    } catch (error) {
      return unavailableResult([
        diagnostic(
          "VERIFICATION_UNAVAILABLE",
          "<repository>",
          `Architecture citation verification could not complete (${error.message}).`,
        ),
      ]);
    }
    if (!result.retry) return result.value;
  }
  return unavailableResult([
    diagnostic(
      "SOURCE_CHANGED",
      "<repository>",
      "Source changed during both verification attempts; no mixed-snapshot result was accepted.",
    ),
  ]);
}

async function verifyAttempt(root, requestedConsumers, scopeOptions) {
  const loaded = await loadFreshArchitectureGraph(root, {
    statuses: CURRENT_STATUSES,
    scopeOptions,
  });
  if (!loaded.graph || !loaded.scope) {
    const diagnostics = (loaded.diagnostics ?? []).map((item) => ({
      ...item,
      code: item.code ?? "GRAPH_UNAVAILABLE",
    }));
    return { value: unavailableResult(diagnostics) };
  }
  const snapshot = {
    graph: loaded.graph,
    scope: loaded.scope,
    source: loaded.source,
    diagnostics: loaded.diagnostics ?? [],
  };
  const initiallyFresh = await verifyArchitectureGraphSnapshot(
    snapshot,
    root,
    scopeOptions,
  );
  if (!initiallyFresh.fresh) {
    const retry = initiallyFresh.diagnostics?.some(
      ({ code }) => code === "SOURCE_CHANGED",
    );
    return {
      retry,
      value: unavailableResult(initiallyFresh.diagnostics ?? []),
    };
  }
  const scope = initiallyFresh.scope;
  const inventory = new Map(scope.inventory.map((item) => [item.path, item]));

  const consumerPaths = selectConsumers(scope.inventory, requestedConsumers);
  if (!consumerPaths.ok)
    return { value: unavailableResult(consumerPaths.diagnostics) };

  const sourceBytes = new Map();
  const pathsToRead = new Set([
    ...consumerPaths.paths,
    ...loaded.graph.nodes.map((node) => node.source),
  ]);
  for (const path of [...pathsToRead].sort(compareText)) {
    const item = inventory.get(path);
    if (!item) {
      return {
        retry: true,
        value: unavailableResult([
          diagnostic(
            "SOURCE_CHANGED",
            path,
            "Selected graph source is absent from the source inventory.",
          ),
        ]),
      };
    }
    try {
      const bytes = await readScopedSource(scope, item);
      sourceBytes.set(path, bytes);
    } catch (error) {
      return {
        retry: true,
        value: unavailableResult([
          diagnostic(
            "SOURCE_CHANGED",
            path,
            `Selected source could not be read consistently (${error.message}).`,
          ),
        ]),
      };
    }
  }

  const evaluated = evaluateArchitectureCitationSources({
    graph: loaded.graph,
    scope,
    sourceBytes,
    consumers: consumerPaths.paths,
    source: loaded.source,
  });

  const finalCheck = await verifyArchitectureGraphSnapshot(
    snapshot,
    root,
    scopeOptions,
  );
  if (!finalCheck.fresh) {
    const retry = finalCheck.diagnostics?.some(
      ({ code }) => code === "SOURCE_CHANGED",
    );
    return {
      retry,
      value: unavailableResult(finalCheck.diagnostics ?? []),
    };
  }
  return { value: evaluated };
}

/**
 * Evaluate citations from one already compiled state and its exact source bytes.
 * This pure state seam is shared by filesystem, proposal, and immutable history
 * providers; callers own source acquisition and snapshot freshness.
 */
export function evaluateArchitectureCitationSources({
  graph,
  scope,
  sourceBytes,
  consumers = [],
  source = "provided",
} = {}) {
  if (
    !graph ||
    !Array.isArray(graph.nodes) ||
    !Array.isArray(scope?.inventory) ||
    !(sourceBytes instanceof Map)
  )
    return unavailableResult([
      diagnostic(
        "VERIFICATION_UNAVAILABLE",
        "<state>",
        "Citation evaluation requires one compiled graph, inventory and source-byte map.",
      ),
    ]);
  if (!architectureGraphMatchesScope(graph, scope))
    return unavailableResult([
      diagnostic(
        "SOURCE_CHANGED",
        "<state>",
        "Compiled graph and evaluated source inventory do not describe the same snapshot.",
      ),
    ]);
  const consumerPaths = selectConsumers(scope.inventory, consumers);
  if (!consumerPaths.ok) return unavailableResult(consumerPaths.diagnostics);
  const inventory = new Map(scope.inventory.map((item) => [item.path, item]));
  const nodesById = new Map(graph.nodes.map((node) => [node.id, node]));
  const sourceText = new Map();
  const documentDiagnostics = [];
  for (const path of new Set([
    ...consumerPaths.paths,
    ...graph.nodes.map((node) => node.source),
  ])) {
    const item = inventory.get(path);
    const bytes = sourceBytes.get(path);
    if (
      !item ||
      !Buffer.isBuffer(bytes) ||
      bytes.length !== item.bytes ||
      `sha256:${createHash("sha256").update(bytes).digest("hex")}` !==
        item.rawDigest
    )
      return unavailableResult([
        diagnostic(
          "SOURCE_CHANGED",
          path,
          "Selected source bytes do not match the evaluated inventory snapshot.",
        ),
      ]);
    try {
      sourceText.set(
        path,
        new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
          bytes,
        ),
      );
    } catch {
      documentDiagnostics.push(
        diagnostic(
          "SOURCE_ENCODING_INVALID",
          path,
          "Source is not valid UTF-8 and could not be parsed as Markdown.",
        ),
      );
    }
  }
  const targetDigests = new Map();
  const targetReadErrors = new Map();
  for (const node of graph.nodes) {
    const bytes = sourceBytes.get(node.source);
    if (!bytes) continue;
    try {
      new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
      targetDigests.set(node.id, computeArchitectureDigestV1(bytes));
    } catch {
      targetReadErrors.set(node.id, "TARGET_ENCODING_INVALID");
    }
  }
  const pinEdges = [];
  for (const node of graph.nodes) {
    const text = sourceText.get(node.source);
    if (text === undefined) continue;
    for (const citation of parseArchitectureCitations(text, {
      path: node.source,
    }))
      if (citation.status === "valid" && nodesById.has(citation.targetId))
        pinEdges.push({ from: node.id, to: citation.targetId, citation });
  }
  const cyclicPins = findCyclicPins(graph.nodes, pinEdges);
  const citations = [];
  for (const consumerPath of consumerPaths.paths) {
    const text = sourceText.get(consumerPath);
    if (text === undefined) {
      documentDiagnostics.push(
        diagnostic(
          "CONSUMER_ENCODING_INVALID",
          consumerPath,
          "Consumer is not valid UTF-8.",
        ),
      );
      continue;
    }
    const parsed = parseArchitectureCitations(text, { path: consumerPath });
    const navigationByCitation = renderedNavigationCandidates(text, parsed);
    for (const citation of parsed)
      citations.push(
        resolveCitation({
          citation,
          consumerPath,
          nodesById,
          targetDigests,
          targetReadErrors,
          cyclicPins,
          navigationCandidate: navigationByCitation.get(citation.startOffset),
        }),
      );
  }
  citations.sort(
    (left, right) =>
      compareText(left.consumer, right.consumer) ||
      left.startOffset - right.startOffset,
  );
  const counts = Object.fromEntries(STATUS_NAMES.map((status) => [status, 0]));
  for (const citation of citations) counts[citation.status] += 1;
  const diagnostics = [
    ...documentDiagnostics,
    ...citations.flatMap((citation) => citation.diagnostics),
  ].sort(compareDiagnostics);
  return {
    schema: "arcshape/citations-v1",
    source,
    coverage: {
      consumers: consumerPaths.paths,
      consumerCount: consumerPaths.paths.length,
      citationCount: citations.length,
      empty: consumerPaths.paths.length === 0 || citations.length === 0,
    },
    counts,
    citations,
    diagnostics,
    exitCode:
      documentDiagnostics.length === 0 &&
      citations.every((citation) => citation.status === "current")
        ? 0
        : 1,
  };
}

function selectConsumers(inventory, requested) {
  const consumerItems = inventory.filter((item) =>
    item.roles.includes("consumer"),
  );
  if (requested.length === 0) {
    return {
      ok: true,
      paths: consumerItems.map((item) => item.path).sort(compareText),
    };
  }
  const byPath = new Map(consumerItems.map((item) => [item.path, item]));
  const paths = [...new Set(requested)];
  const diagnostics = [];
  for (const path of paths) {
    if (
      typeof path !== "string" ||
      path.startsWith("/") ||
      path.includes("\\") ||
      path.split("/").some((part) => !part || part === "." || part === "..")
    ) {
      diagnostics.push(
        diagnostic(
          "CONSUMER_PATH_INVALID",
          String(path),
          "Consumer must be a normalized repository-relative POSIX path.",
        ),
      );
    } else if (!byPath.has(path)) {
      diagnostics.push(
        diagnostic(
          "CONSUMER_MISSING_OR_OUT_OF_SCOPE",
          path,
          "Explicit consumer is missing or outside configured consumer roots.",
        ),
      );
    }
  }
  return diagnostics.length
    ? { ok: false, diagnostics }
    : { ok: true, paths: paths.sort(compareText) };
}

function resolveCitation({
  citation,
  consumerPath,
  nodesById,
  targetDigests,
  targetReadErrors,
  cyclicPins,
  navigationCandidate,
}) {
  const diagnostics = citation.diagnostics.map((item) => ({
    ...item,
    file: consumerPath,
    line: citation.line,
    column: citation.column,
  }));
  let status = citation.status;
  const target = citation.targetId
    ? nodesById.get(citation.targetId)
    : undefined;
  let actualDigest;
  if (status === "valid") {
    if (!target) {
      status = "missing";
      diagnostics.push(
        atCitation(
          "TARGET_MISSING",
          consumerPath,
          citation,
          `No valid architecture artifact has identity '${citation.targetId}'.`,
        ),
      );
    } else if (
      cyclicPins.edgeKeys.has(`${consumerPath}:${citation.startOffset}`) ||
      cyclicPins.ids.has(target.id)
    ) {
      status = "malformed";
      diagnostics.push(
        atCitation(
          "PIN_CYCLE",
          consumerPath,
          citation,
          `Target '${target.id}' participates in a self or multi-artifact content-pin cycle.`,
        ),
      );
    } else if (targetReadErrors.has(target.id)) {
      status = "unavailable";
      diagnostics.push(
        atCitation(
          targetReadErrors.get(target.id),
          consumerPath,
          citation,
          `Target '${target.id}' is not valid UTF-8 and cannot be current.`,
        ),
      );
    } else {
      actualDigest = targetDigests.get(target.id);
      if (!actualDigest) {
        status = "unavailable";
        diagnostics.push(
          atCitation(
            "TARGET_UNAVAILABLE",
            consumerPath,
            citation,
            `Target source '${target.source}' could not be hashed.`,
          ),
        );
      } else if (actualDigest !== citation.hash) {
        status = "stale";
        diagnostics.push(
          atCitation(
            "PIN_STALE",
            consumerPath,
            citation,
            `Expected ${citation.hash}; current target content is ${actualDigest}.`,
          ),
        );
      } else status = "current";
    }
  }
  const navigation = inspectNavigation(
    navigationCandidate,
    consumerPath,
    target,
  );
  if (navigation.status === "stale" || navigation.status === "unavailable") {
    diagnostics.push(
      atCitation(
        `NAVIGATION_${navigation.status.toUpperCase()}`,
        consumerPath,
        citation,
        navigation.message,
      ),
    );
  }
  return {
    consumer: consumerPath,
    line: citation.line,
    column: citation.column,
    startOffset: citation.startOffset,
    endOffset: citation.endOffset,
    raw: citation.raw,
    targetId: citation.targetId ?? null,
    expectedDigest: citation.hash ?? null,
    actualDigest: actualDigest ?? null,
    targetPath: target?.source ?? null,
    targetLifecycle: target?.status ?? null,
    status,
    navigationStatus: navigation.status,
    navigationPath: navigation.path ?? null,
    diagnostics,
  };
}

function inspectNavigation(navigationCandidate, consumerPath, target) {
  const rawDestination = navigationCandidate;
  if (!rawDestination) return { status: "missing" };
  if (!target)
    return {
      status: "unavailable",
      message: "Navigation cannot be resolved without a valid target.",
    };
  let destination;
  try {
    destination = decodeURIComponent(rawDestination.split(/[?#]/, 1)[0]);
  } catch {
    return {
      status: "unavailable",
      message: "Navigation destination contains invalid percent encoding.",
    };
  }
  if (destination.startsWith("/") || destination.includes("\\")) {
    return {
      status: "unavailable",
      message: "Navigation destination is not a scoped relative Markdown path.",
    };
  }
  const resolved = posix.normalize(
    posix.join(posix.dirname(consumerPath), destination),
  );
  if (resolved === ".." || resolved.startsWith("../")) {
    return {
      status: "unavailable",
      message: "Navigation destination escapes the repository.",
    };
  }
  return resolved === target.source
    ? { status: "current", path: destination }
    : {
        status: "stale",
        path: destination,
        message: `Navigation points to '${resolved}' while identity '${target.id}' resolves to '${target.source}'.`,
      };
}

function renderedNavigationCandidates(text, citations) {
  const candidatesByCitation = new Map();
  const candidatesByOffset = new Map();
  for (const citation of citations) {
    const candidate = immediatelyPrecedingLink(text, citation.startOffset);
    if (!candidate) continue;
    candidatesByCitation.set(citation.startOffset, candidate);
    candidatesByOffset.set(candidate.destinationOffset, candidate.destination);
  }
  if (candidatesByOffset.size === 0) return new Map();

  const sentinelPrefix = createNavigationSentinelPrefix(text);
  const sentinelToOffset = new Map();
  const insertions = [...candidatesByOffset.entries()].sort(
    ([left], [right]) => left - right,
  );
  const parts = [];
  let cursor = 0;
  insertions.forEach(([offset], index) => {
    const sentinel = `${sentinelPrefix}${index}-`;
    parts.push(text.slice(cursor, offset), sentinel);
    cursor = offset;
    sentinelToOffset.set(sentinel, offset);
  });
  parts.push(text.slice(cursor));

  const rendered = marked.parse(parts.join(""));
  if (typeof rendered !== "string") return new Map();
  const document = parseHtml(rendered);
  const liveOffsets = new Set();
  visitRenderedNodes(document, (node) => {
    if (node.tagName !== "a") return;
    const href = node.attrs?.find(({ name }) => name === "href")?.value;
    if (typeof href !== "string") return;
    if (!href.startsWith(sentinelPrefix)) return;
    const sentinelEnd = href.indexOf("-", sentinelPrefix.length);
    if (sentinelEnd < 0) return;
    const sentinel = href.slice(0, sentinelEnd + 1);
    const offset = sentinelToOffset.get(sentinel);
    if (offset !== undefined) liveOffsets.add(offset);
  });

  for (const [citationOffset, candidate] of candidatesByCitation) {
    if (!liveOffsets.has(candidate.destinationOffset)) {
      candidatesByCitation.delete(citationOffset);
    }
  }
  return new Map(
    [...candidatesByCitation].map(([citationOffset, candidate]) => [
      citationOffset,
      candidate.destination,
    ]),
  );
}

function createNavigationSentinelPrefix(source) {
  let prefix;
  do {
    prefix = `ARCSHAPE-NAVIGATION-${randomUUID()}-`;
  } while (source.includes(prefix));
  return prefix;
}

function visitRenderedNodes(node, visit) {
  visit(node);
  for (const child of node.childNodes ?? []) visitRenderedNodes(child, visit);
  for (const child of node.content?.childNodes ?? [])
    visitRenderedNodes(child, visit);
}

function immediatelyPrecedingLink(text, citationOffset) {
  const prefix = text.slice(0, citationOffset);
  let end = prefix.length;
  if (prefix.endsWith("\r\n")) end -= 2;
  else if (prefix.endsWith("\r") || prefix.endsWith("\n")) end -= 1;

  const previousLf = prefix.lastIndexOf("\n", end - 1);
  const previousCr = prefix.lastIndexOf("\r", end - 1);
  const lineStart = Math.max(previousLf, previousCr) + 1;
  const line = prefix.slice(lineStart, end);
  if (!line || /^\s*$/.test(line)) return null;

  const destination = immediateLinkDestination(line);
  if (!destination) return null;
  return {
    destination: destination.value,
    destinationOffset: lineStart + destination.offset,
  };
}

// Scan the supported created-link line in one pass. Escaped label brackets
// cannot trigger regex backtracking on an adversarial run of backslashes.
function immediateLinkDestination(block) {
  let end = block.length;
  while (end > 0 && /\s/.test(block[end - 1])) end -= 1;
  if (end === 0) return null;

  let cursor = block.lastIndexOf("\n", end - 1) + 1;
  while (cursor < end && /\s/.test(block[cursor])) cursor += 1;
  if (block[cursor] !== "[") return null;
  cursor += 1;

  while (cursor < end) {
    const character = block[cursor];
    if (character === "\\" && cursor + 1 < end) {
      cursor += 2;
      continue;
    }
    if (character === "\n") return null;
    if (character === "]") break;
    cursor += 1;
  }
  if (block.slice(cursor, cursor + 3) !== "](<") return null;

  const destinationStart = cursor + 3;
  let destinationEnd = destinationStart;
  while (
    destinationEnd < end &&
    block[destinationEnd] !== ">" &&
    block[destinationEnd] !== "\n"
  ) {
    destinationEnd += 1;
  }
  if (
    destinationEnd === destinationStart ||
    block.slice(destinationEnd, destinationEnd + 2) !== ">)" ||
    destinationEnd + 2 !== end
  ) {
    return null;
  }
  return {
    value: block.slice(destinationStart, destinationEnd),
    offset: destinationStart,
  };
}

function findCyclicPins(nodes, edges) {
  const adjacency = new Map(nodes.map((node) => [node.id, []]));
  for (const edge of edges) adjacency.get(edge.from)?.push(edge);
  let sequence = 0;
  const stack = [];
  const active = new Set();
  const index = new Map();
  const low = new Map();
  const cyclic = { edgeKeys: new Set(), ids: new Set() };
  function visit(id) {
    index.set(id, sequence);
    low.set(id, sequence);
    sequence += 1;
    stack.push(id);
    active.add(id);
    for (const edge of adjacency.get(id) ?? []) {
      if (!index.has(edge.to)) {
        visit(edge.to);
        low.set(id, Math.min(low.get(id), low.get(edge.to)));
      } else if (active.has(edge.to))
        low.set(id, Math.min(low.get(id), index.get(edge.to)));
    }
    if (low.get(id) !== index.get(id)) return;
    const members = new Set();
    let member;
    do {
      member = stack.pop();
      active.delete(member);
      members.add(member);
    } while (member !== id);
    for (const edge of adjacency.get(id) ?? []) {
      if (members.has(edge.to) && (members.size > 1 || edge.to === id)) {
        const citation = edge.citation;
        cyclic.edgeKeys.add(`${citation.sourcePath}:${citation.startOffset}`);
      }
    }
    if (members.size > 1) {
      for (const memberId of members) cyclic.ids.add(memberId);
      for (const source of members) {
        for (const edge of adjacency.get(source) ?? []) {
          if (members.has(edge.to))
            cyclic.edgeKeys.add(
              `${edge.citation.sourcePath}:${edge.citation.startOffset}`,
            );
        }
      }
    } else if ((adjacency.get(id) ?? []).some((edge) => edge.to === id)) {
      cyclic.ids.add(id);
    }
  }
  for (const node of nodes) if (!index.has(node.id)) visit(node.id);
  return cyclic;
}

function atCitation(code, file, citation, message) {
  return { code, file, line: citation.line, column: citation.column, message };
}

function diagnostic(code, file, message) {
  return { code, file, message };
}

function unavailableResult(diagnostics) {
  return {
    schema: "arcshape/citations-v1",
    source: null,
    coverage: {
      consumers: [],
      consumerCount: 0,
      citationCount: 0,
      empty: true,
    },
    counts: Object.fromEntries(
      STATUS_NAMES.map((status) => [status, status === "unavailable" ? 1 : 0]),
    ),
    citations: [],
    diagnostics: [...diagnostics].sort(compareDiagnostics),
    exitCode: 1,
  };
}

function compareDiagnostics(left, right) {
  return (
    compareText(left.file ?? "", right.file ?? "") ||
    (left.line ?? 0) - (right.line ?? 0) ||
    (left.column ?? 0) - (right.column ?? 0) ||
    compareText(left.code ?? "", right.code ?? "")
  );
}

function compareText(left, right) {
  return String(left).localeCompare(String(right), "en");
}
