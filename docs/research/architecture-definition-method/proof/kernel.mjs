// Research experiment only. Does not parse or implement an ArcShape file format.
import { createHash } from "node:crypto";

export const POLICY = "direct-review/v0-research";
const endpoints = {
  "part-of": [["element"], ["element"]],
  provides: [["element"], ["contract"]],
  consumes: [["element"], ["contract"]],
  governs: [["rule", "decision"], ["element", "contract"]],
  verifies: [["verification"], ["rule", "contract", "quality-scenario"]],
  selects: [["view"], ["element", "contract", "rule", "decision"]],
};

export function digest(source) {
  return `sha256:${createHash("sha256")
    .update(source.replace(/\r\n?/g, "\n"), "utf8")
    .digest("hex")}`;
}

// Serialize synthetic input text once. The digest hashes this whole text;
// the digest operation itself does no JSON/YAML semantic canonicalization.
export function record(id, kind, definition, relations = [], state = "active") {
  const data = { id, kind, definition, relations, state };
  return {
    ...data,
    path: `synthetic/${id}.json`,
    source: `${JSON.stringify(data, null, 2)}\n`,
  };
}

export function model(namespace, records) {
  const byId = new Map();
  for (const item of records) {
    if (byId.has(item.id)) throw new Error(`duplicate identity: ${item.id}`);
    byId.set(item.id, item);
  }
  const edgeIds = new Set();
  const edges = [];
  for (const item of records) {
    for (const relation of item.relations) {
      if (edgeIds.has(relation.id)) throw new Error("duplicate relation identity");
      edgeIds.add(relation.id);
      const target = byId.get(relation.target);
      if (!target) throw new Error(`unresolved target: ${relation.target}`);
      const spec = endpoints[relation.type];
      if (!spec || !spec[0].includes(item.kind) || !spec[1].includes(target.kind)) {
        throw new Error(`invalid relation endpoints: ${relation.id}`);
      }
      edges.push({ ...relation, source: item.id });
    }
  }
  const composition = edges.filter((e) => e.type === "part-of");
  for (const item of records) {
    if (composition.filter((e) => e.source === item.id).length > 1) {
      throw new Error("multiple composition parents in software dimension");
    }
    const seen = new Set([item.id]);
    let current = item.id;
    while (true) {
      const parent = composition.find((e) => e.source === current)?.target;
      if (!parent) break;
      if (seen.has(parent)) throw new Error("composition cycle");
      seen.add(parent);
      current = parent;
    }
  }
  return { namespace, byId, edges };
}

export function verifyCitation(citation, models) {
  if (!/^sha256:[0-9a-f]{64}$/.test(citation.digest)) {
    return { integrity: "malformed", resolution: "not-checked" };
  }
  const targetModel = models.get(citation.model);
  if (!targetModel) {
    return { integrity: "valid", resolution: "unavailable", freshness: "unknown" };
  }
  const item = targetModel.byId.get(citation.id);
  if (!item) return { integrity: "valid", resolution: "unresolved" };
  return {
    integrity: "valid",
    resolution: "resolved",
    freshness: digest(item.source) === citation.digest ? "current" : "stale",
    lifecycle: item.state,
    // Deliberately no implementation-conformance or approval result.
  };
}

export function reviewCandidates(before, after, policy = POLICY) {
  if (before.namespace !== after.namespace) throw new Error("model identity changed");
  const ids = [...new Set([...before.byId.keys(), ...after.byId.keys()])].sort();
  const hash = (m, id) => (m.byId.has(id) ? digest(m.byId.get(id).source) : null);
  const changed = ids.filter((id) => hash(before, id) !== hash(after, id));
  const key = (e) => JSON.stringify([e.id, e.source, e.type, e.target]);
  const oldEdges = new Map(before.edges.map((e) => [key(e), e]));
  const newEdges = new Map(after.edges.map((e) => [key(e), e]));
  const edgeKeys = [...new Set([...oldEdges.keys(), ...newEdges.keys()])].sort();
  const candidates = [];
  const representations = [];
  const add = (edge, cause, candidate, disposition) => {
    candidates.push({
      candidate,
      cause,
      relation: edge.id,
      type: edge.type,
      disposition,
      candidateDigest: hash(after, candidate) ?? hash(before, candidate),
      causeBefore: hash(before, cause),
      causeAfter: hash(after, cause),
      policy,
    });
  };
  for (const edgeKey of edgeKeys) {
    const edge = newEdges.get(edgeKey) ?? oldEdges.get(edgeKey);
    const disposition = !oldEdges.has(edgeKey)
      ? "added"
      : !newEdges.has(edgeKey)
        ? "removed"
        : "existing";
    if (edge.type === "selects") {
      if (changed.includes(edge.target)) {
        representations.push({ view: edge.source, cause: edge.target });
      }
      continue;
    }
    // All supported semantic edges question source when target changes.
    if (changed.includes(edge.target)) add(edge, edge.target, edge.source, disposition);
    // Provider realization, governance and composition also question target.
    if (["provides", "governs", "part-of"].includes(edge.type) && changed.includes(edge.source)) {
      add(edge, edge.source, edge.target, disposition);
    }
  }
  const ordered = candidates.sort((a, b) => {
    const ka = JSON.stringify([a.candidate, a.cause, a.relation, a.disposition]);
    const kb = JSON.stringify([b.candidate, b.cause, b.relation, b.disposition]);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  return { changed, candidates: ordered, representations, policy };
}

export function acknowledgmentFingerprint(candidate) {
  return digest(JSON.stringify(candidate));
}

export function coverage(expected, declarations, citations) {
  const unclassified = [];
  const invalid = [];
  for (const path of expected) {
    const declaration = declarations[path];
    const count = citations.filter((c) => c.consumer === path).length;
    if (!declaration) unclassified.push(path);
    else if (declaration.mode === "bound" && count === 0) invalid.push(path);
    else if (
      declaration.mode === "exempt" &&
      (!declaration.reason?.trim() || count > 0)
    ) invalid.push(path);
    else if (!["bound", "exempt"].includes(declaration.mode)) invalid.push(path);
  }
  return {
    status: unclassified.length || invalid.length ? "incomplete" : "complete",
    expected: expected.length,
    unclassified,
    invalid,
  };
}
