import { createHash } from "node:crypto";

export const PUBLICATION_SCHEMA = "arcshape/publication-v1";
export const CITATION_STATES = [
  "current",
  "stale",
  "missing",
  "malformed",
  "unsupported",
  "unavailable",
];

const NAVIGATION_STATES = ["current", "stale", "missing", "unavailable"];
const EXTERNAL_REFERENCE_LIMIT = 20;

function externalReferences(edges) {
  const grouped = new Map();
  for (const edge of edges) {
    if (
      !edge.authored ||
      !["product-ref", "external-ref"].includes(edge.relation)
    )
      continue;
    const [provider, ...targetParts] = edge.to.split(":");
    if (!provider || targetParts.length === 0) continue;
    const reference = grouped.get(edge.to) ?? {
      id: edge.to,
      provider,
      targetId: targetParts.join(":"),
      causes: new Map(),
    };
    const cause = {
      relation: edge.relation,
      source: edge.source,
      field: edge.field,
      ...(edge.line === undefined ? {} : { line: edge.line }),
    };
    reference.causes.set(
      `${cause.source}\0${cause.field}\0${cause.line ?? ""}`,
      cause,
    );
    grouped.set(edge.to, reference);
  }
  const references = [...grouped.values()].sort((a, b) =>
    a.id.localeCompare(b.id, "en"),
  );
  return {
    count: references.length,
    items: references.slice(0, EXTERNAL_REFERENCE_LIMIT).map((reference) => {
      const causes = [...reference.causes.values()].sort((a, b) =>
        `${a.source}\0${a.field}\0${a.line ?? ""}`.localeCompare(
          `${b.source}\0${b.field}\0${b.line ?? ""}`,
          "en",
        ),
      );
      return {
        id: reference.id,
        provider: reference.provider,
        targetId: reference.targetId,
        state: "not-requested",
        causeCount: causes.length,
        causes: causes.slice(0, EXTERNAL_REFERENCE_LIMIT),
        omittedCauses: Math.max(0, causes.length - EXTERNAL_REFERENCE_LIMIT),
      };
    }),
    omitted: Math.max(0, references.length - EXTERNAL_REFERENCE_LIMIT),
  };
}

export function sourceUnitKey(source) {
  return createHash("sha256").update(String(source)).digest("hex").slice(0, 24);
}

export function projectViewProfile(node) {
  const profile =
    node.type === "architecture-view" && node.metadata?.["view-profile"];
  if (!profile) return undefined;
  return {
    purpose: profile.purpose,
    perspective: profile.perspective,
    scope: profile.scope.includes(":")
      ? profile.scope
      : `arcshape:${profile.scope}`,
    ...(profile["c4-level"] ? { c4Level: profile["c4-level"] } : {}),
  };
}

/**
 * Select rendered units only when the shared source inventory grants the
 * architecture role. Typed source units must also belong to the selected
 * graph lifecycle view. This pure projection is shared by publication modes.
 */
export function projectAllowedArchitectureUnits({
  inventory,
  graph,
  units = [],
  includeSelections = [],
  blockedSelections = [],
}) {
  if (
    !Array.isArray(inventory) ||
    !Array.isArray(units) ||
    !Array.isArray(includeSelections) ||
    !Array.isArray(blockedSelections)
  )
    throw new TypeError(
      "Allowed-unit projection requires inventory, units and include selections.",
    );
  if (!graph || !Array.isArray(graph.nodes))
    throw new TypeError("Allowed-unit projection requires the selected graph.");

  const inventoryByPath = new Map(inventory.map((item) => [item.path, item]));
  const selectedNodeBySource = new Map(
    graph.nodes.map((node) => [node.source, node]),
  );
  const seen = new Set();
  const projected = [];
  const includedPaths = new Set();
  for (const unit of units) {
    if (!unit || typeof unit.source !== "string")
      throw new TypeError("Every rendered unit must have a source path.");
    if (seen.has(unit.source))
      throw new TypeError(`Rendered source unit is duplicated: ${unit.source}`);
    seen.add(unit.source);
    const source = inventoryByPath.get(unit.source);
    const architecture = source?.roles?.includes("architecture") === true;
    const supplementary =
      !architecture &&
      source?.roles?.includes("consumer") === true &&
      isExplicitlyIncluded(unit.source, includeSelections);
    if (!architecture && !supplementary) continue;
    if (
      architecture &&
      source.classification === "typed-artifact" &&
      !selectedNodeBySource.has(unit.source)
    )
      continue;
    if (source.digest && unit.digest && source.digest !== unit.digest)
      throw new Error(
        `${unit.source}: rendered unit digest does not match the shared source inventory`,
      );
    projected.push({
      ...unit,
      role: architecture ? "architecture" : "supplementary",
      digest: unit.digest ?? source.digest ?? null,
    });
    if (
      (architecture || supplementary) &&
      isExplicitlyIncluded(unit.source, includeSelections)
    )
      includedPaths.add(unit.source);
  }

  const represented = new Set(projected.map((unit) => unit.source));
  const unsupported = [...selectedNodeBySource.values()]
    .filter((node) => !represented.has(node.source))
    .map((node) => ({ id: node.id, source: node.source }))
    .sort((left, right) => left.id.localeCompare(right.id, "en"));

  const selections = includeSelections.map((selection) => {
    const path = selection?.path;
    if (typeof path !== "string")
      throw new TypeError("Every include selection must have a path.");
    const matched = [...includedPaths].filter((source) =>
      selection.kind === "directory"
        ? source === path || source.startsWith(`${path}/`)
        : source === path,
    );
    return {
      path,
      kind: selection.kind,
      selected: matched.length,
      blocked: blockedSelections.filter((blocked) =>
        selection.kind === "directory"
          ? blocked === path || blocked.startsWith(`${path}/`)
          : blocked === path,
      ),
      state: (() => {
        const blocked = blockedSelections.some((item) =>
          selection.kind === "directory"
            ? item === path || item.startsWith(`${path}/`)
            : item === path,
        );
        if (matched.length && blocked) return "partially-blocked";
        if (matched.length) return "selected";
        return blocked ? "blocked" : "empty";
      })(),
    };
  });
  return {
    units: projected.sort((left, right) =>
      left.source.localeCompare(right.source, "en"),
    ),
    unsupported,
    includeSelections: selections,
  };
}

function isExplicitlyIncluded(source, selections) {
  return selections.some((selection) =>
    selection?.kind === "file"
      ? selection.path === source
      : selection?.kind === "directory" &&
        (selection.path === source || source.startsWith(`${selection.path}/`)),
  );
}

/** Build the disposable, deterministic view of the shared architecture graph. */
export function createArchitecturePublication({
  graph,
  citationReport,
  units = [],
  statuses = ["current"],
  capability = "snapshot",
  sourceRevision,
  rendererVersion = "arcshape-reader-v1",
  coverage = null,
  umlOrigins = new Map(),
}) {
  if (!graph || graph.schema !== "arcshape/graph-v1")
    throw new TypeError("Publication requires an arcshape/graph-v1 graph.");
  const unitProjection = projectAllowedArchitectureUnits({
    inventory: graph.inventory,
    graph,
    units,
  });
  const allowedUnits = unitProjection.units
    .map(({ source, title, summary, html, digest, sourceLink }) => ({
      key: sourceUnitKey(source),
      source,
      title,
      summary: summary ?? "",
      digest,
      sourceLink,
      html,
    }))
    .sort((a, b) => a.source.localeCompare(b.source, "en"));
  const unitBySource = new Map(allowedUnits.map((unit) => [unit.source, unit]));
  const citationStates = summarizeCitations(citationReport);
  const publishedUnits = new Map(allowedUnits.map((unit) => [unit.key, unit]));
  const publishedIds = new Set(graph.nodes.map((node) => node.id));
  const nodes = graph.nodes
    .map((node) => ({
      id: node.id,
      localId: node.localId,
      type: node.type,
      title: node.title,
      summary: node.summary,
      status: node.status,
      section: node.section,
      source: node.source,
      sourceDigest: node.sourceDigest,
      tags: Array.isArray(node.metadata?.tags) ? node.metadata.tags : [],
      applicability: node.applicability,
      ...(projectViewProfile(node)
        ? { viewProfile: projectViewProfile(node) }
        : {}),
      ...(node.type === "architecture-view" &&
      node.metadata?.notation?.language === "uml" &&
      node.metadata.notation.diagram === "component"
        ? {
            umlDiagram: {
              origins: [...(umlOrigins.get(node.id) ?? [])]
                .filter(([, source]) => unitBySource.has(source))
                .map(([route]) => route)
                .sort(),
              elements: [
                ...Object.keys(node.metadata.notation.elements),
                ...Object.keys(node.metadata.notation.relationships),
              ]
                .map((id) => (id.includes(":") ? id : `arcshape:${id}`))
                .filter((id) => publishedIds.has(id)),
            },
          }
        : {}),
      unitKey: unitBySource.has(node.source)
        ? sourceUnitKey(node.source)
        : null,
      citations: citationStates.byTarget.get(node.id) ?? emptyCitationState(),
    }))
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
  const edges = graph.edges
    .map((edge) => ({
      from: edge.from,
      to: edge.to,
      relation: edge.relation,
      source: edge.source,
      field: edge.field,
      authored: edge.authored,
      ...(edge.line === undefined ? {} : { line: edge.line }),
      ...(edge.endpoint === undefined ? {} : { endpoint: edge.endpoint }),
      ...(edge.endpointPart === undefined
        ? {}
        : { endpointPart: edge.endpointPart }),
      ...(edge.order === undefined ? {} : { order: edge.order }),
      ...(edge.direction === undefined ? {} : { direction: edge.direction }),
      ...(edge.index === undefined ? {} : { index: edge.index }),
    }))
    .sort((a, b) =>
      `${a.from}\0${a.relation}\0${a.to}\0${a.source}\0${a.field}\0${a.authored}`.localeCompare(
        `${b.from}\0${b.relation}\0${b.to}\0${b.source}\0${b.field}\0${b.authored}`,
        "en",
      ),
    );
  const resources = Object.fromEntries(
    allowedUnits.map((unit) => [unit.key, `units/${unit.key}.js`]),
  );
  const manifest = {
    schema: PUBLICATION_SCHEMA,
    capability,
    statuses: [...new Set(statuses)],
    provenance: {
      graphSchema: graph.schema,
      compilerVersion: graph.compilerVersion,
      contractVersion: graph.contractVersion,
      graphScopeFingerprint: graph.scopeFingerprint,
      graphInventoryFingerprint: graph.inventoryFingerprint,
      sourceRevision: sourceRevision ?? null,
      rendererVersion,
    },
    roots: graph.roots,
    coverage: {
      profile: coverage,
      architectureSourceCount: graph.inventory.filter((item) =>
        item.roles?.includes("architecture"),
      ).length,
      consumerSourceCount: graph.inventory.filter((item) =>
        item.roles?.includes("consumer"),
      ).length,
      typedArtifactCount: nodes.length,
      untypedArchitectureSourceCount: graph.inventory.filter(
        (item) =>
          item.roles?.includes("architecture") &&
          item.classification === "untyped-source",
      ).length,
      missingSections: coverage?.missingSections ?? [],
      unlistedSections: coverage?.unlistedSections ?? [],
      citationStates: citationStates.counts,
      navigationStates: citationStates.navigationCounts,
      citationCount: citationStates.citationCount,
      citationObservation: {
        schema: citationReport?.schema ?? "arcshape/citations-v1",
        source: citationReport?.source ?? null,
        available: Boolean(citationReport && citationReport.source),
      },
      unsupportedTypedSources: unitProjection.unsupported,
    },
    nodes,
    edges,
    externalReferences: externalReferences(graph.edges),
    units: allowedUnits.map(
      ({ key, source, title, summary, digest, sourceLink }) => ({
        key,
        source,
        title,
        summary,
        digest,
        sourceLink: sourceLink ?? null,
      }),
    ),
    resources,
  };
  return { manifest, units: publishedUnits };
}

function emptyCitationState() {
  return {
    states: Object.fromEntries(CITATION_STATES.map((state) => [state, 0])),
    navigationStates: Object.fromEntries(
      NAVIGATION_STATES.map((state) => [state, 0]),
    ),
  };
}

function summarizeCitations(report) {
  const byTarget = new Map();
  const counts = Object.fromEntries(CITATION_STATES.map((state) => [state, 0]));
  const navigationCounts = Object.fromEntries(
    NAVIGATION_STATES.map((state) => [state, 0]),
  );
  for (const citation of report?.citations ?? []) {
    if (Object.hasOwn(counts, citation.status)) counts[citation.status] += 1;
    if (Object.hasOwn(navigationCounts, citation.navigationStatus))
      navigationCounts[citation.navigationStatus] += 1;
    if (!citation.targetId) continue;
    if (!byTarget.has(citation.targetId))
      byTarget.set(citation.targetId, emptyCitationState());
    const state = byTarget.get(citation.targetId);
    if (Object.hasOwn(state.states, citation.status))
      state.states[citation.status] += 1;
    if (Object.hasOwn(state.navigationStates, citation.navigationStatus))
      state.navigationStates[citation.navigationStatus] += 1;
  }
  return {
    byTarget,
    counts,
    navigationCounts,
    citationCount: report?.citations?.length ?? 0,
  };
}

export function encodePublicationJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function buildUnitResource(key, unit) {
  if (!/^[a-f0-9]{24}$/.test(key))
    throw new TypeError("Publication unit key is invalid.");
  const body = encodePublicationJson({
    key,
    html: unit.html,
    digest: unit.digest,
  });
  return `window.arcshapePublicationUnits.register(${JSON.stringify(key)},${body});\n`;
}
