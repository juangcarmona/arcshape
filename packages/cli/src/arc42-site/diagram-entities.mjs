import { projectViewProfile } from "./publication.mjs";

export const qualifyArtifactId = (id) =>
  id.includes(":") ? id : `arcshape:${id}`;

export function projectDiagramEntity(node, graph, viewId) {
  const fields = [
    "responsibility",
    "category",
    "boundary",
    "concerns",
    "interface-contract",
    "interaction",
  ]
    .filter((field) => node.metadata?.[field] !== undefined)
    .map((field) => ({ field, value: node.metadata[field] }));
  const relations = (graph.edges ?? [])
    .filter(
      (edge) => edge.authored && (edge.from === node.id || edge.to === node.id),
    )
    .map(({ from, relation, to, source, field, line }) => ({
      relation,
      direction: from === node.id ? "outgoing" : "incoming",
      to: from === node.id ? to : from,
      source,
      field,
      ...(line ? { line } : {}),
    }));
  return {
    id: node.id,
    title: node.title,
    type: node.type,
    summary: node.summary,
    status: node.status,
    source: node.source,
    fields,
    relations,
    scopedViews: graph.nodes.flatMap((candidate) => {
      const profile = projectViewProfile(candidate);
      return candidate.id !== viewId && profile?.scope === node.id
        ? [{ id: candidate.id, title: candidate.title, ...profile }]
        : [];
    }),
  };
}

// A read-only summary of located graph facts, not another authored model.
export function projectComponentReading(node, graph) {
  if (node.type !== "building-block") return null;
  const nodes = new Map(graph.nodes.map((item) => [item.id, item]));
  const groups = new Map([
    ["provides", { key: "provides", label: "Provides", items: new Map() }],
    ["owns", { key: "owns", label: "Owns contracts", items: new Map() }],
    [
      "implements",
      { key: "implements", label: "Implements contracts", items: new Map() },
    ],
    ["uses", { key: "uses", label: "Uses contracts", items: new Map() }],
    [
      "depends-on",
      { key: "depends-on", label: "Outgoing connections", items: new Map() },
    ],
    [
      "used-by",
      { key: "used-by", label: "Incoming connections", items: new Map() },
    ],
  ]);
  const add = (key, id, facts, description, connection) => {
    const target = nodes.get(id);
    if (!target) return;
    const items = groups.get(key).items;
    if (!items.has(id))
      items.set(id, {
        id,
        title: target.title,
        type: target.type,
        status: target.status,
        description: description || target.summary,
        facts: [],
      });
    const item = items.get(id);
    if (connection) {
      item.connections ||= [];
      if (!item.connections.some((entry) => entry.id === connection.id))
        item.connections.push({
          id: connection.id,
          title: connection.title,
          source: connection.source,
        });
      item.connections.sort(
        (a, b) =>
          a.title.localeCompare(b.title, "en") ||
          a.id.localeCompare(b.id, "en"),
      );
    }
    for (const fact of facts) {
      if (
        !item.facts.some(
          (entry) =>
            entry.from === fact.from &&
            entry.field === fact.field &&
            entry.to === fact.to,
        )
      )
        item.facts.push({
          from: fact.from,
          to: fact.to,
          source: fact.source,
          field: fact.field,
          ...(fact.line ? { line: fact.line } : {}),
        });
    }
  };
  const ownership = new Map();
  const implementations = new Map();
  for (const edge of graph.edges || []) {
    if (!edge.authored) continue;
    if (edge.relation === "owner" && edge.to === node.id)
      ownership.set(edge.from, edge);
    if (edge.relation === "implements-interfaces" && edge.from === node.id)
      implementations.set(edge.to, edge);
  }
  for (const id of new Set([...ownership.keys(), ...implementations.keys()])) {
    const owns = ownership.has(id),
      implementsContract = implementations.has(id);
    add(
      owns && implementsContract ? "provides" : owns ? "owns" : "implements",
      id,
      [ownership.get(id), implementations.get(id)].filter(Boolean),
    );
  }
  for (const connection of graph.nodes) {
    if (connection.type !== "connection") continue;
    const source = qualifyArtifactId(connection.metadata.source.element);
    const destination = qualifyArtifactId(
      connection.metadata.destination.element,
    );
    if (source !== node.id && destination !== node.id) continue;
    const facts = (graph.edges || []).filter(
      (edge) => edge.authored && edge.from === connection.id,
    );
    if (source === node.id) {
      add("depends-on", destination, facts, connection.title, connection);
      if (connection.metadata.destination.interface)
        add(
          "uses",
          qualifyArtifactId(connection.metadata.destination.interface),
          facts,
        );
    }
    if (destination === node.id)
      add("used-by", source, facts, connection.title, connection);
  }
  return [...groups.values()]
    .filter((group) => group.items.size)
    .map(({ key, label, items }) => ({
      key,
      label,
      items: [...items.values()].sort(
        (a, b) =>
          a.title.localeCompare(b.title, "en") ||
          a.id.localeCompare(b.id, "en"),
      ),
    }));
}
