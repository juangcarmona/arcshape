import {
  qualifyArtifactId,
  projectDiagramEntity,
  projectComponentReading,
} from "./diagram-entities.mjs";

const knowledgeTypes = new Set([
  "quality-scenario",
  "risk",
  "technical-debt",
  "architecture-decision",
  "constraint",
  "crosscutting-concept",
]);

// Resolve the authored view against the published graph. This is a disposable
// projection: every element, endpoint and fact still belongs to the graph.
export function projectUmlComponentView(view, graph) {
  const notation = view.metadata?.notation;
  const fail = (message) => {
    throw new Error(`${view.id}: ${message}`);
  };
  if (
    notation?.language !== "uml" ||
    notation.diagram !== "component" ||
    view.metadata?.["view-profile"]?.perspective !== "static"
  )
    fail("requires explicitly static UML component notation");
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const members = new Set(
    (view.metadata.includes || []).map(qualifyArtifactId),
  );
  const resolve = (id, type) => {
    const node = typeof id === "string" && nodes.get(qualifyArtifactId(id));
    if (!node || !members.has(node.id) || node.type !== type)
      fail(`invalid or unpublished ${type} member ${id}`);
    return node;
  };
  const roles = new Map();
  const elements = Object.entries(notation.elements)
    .map(([id, role]) => {
      if (!["component", "interface"].includes(role))
        fail(`unsupported role ${role}`);
      const node = resolve(
        id,
        role === "component" ? "building-block" : "interface",
      );
      if (roles.has(node.id)) fail(`duplicate member ${node.id}`);
      roles.set(node.id, role);
      return {
        id: node.id,
        role,
        title: node.title,
        source: node.source,
        sourceDigest: node.sourceDigest,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
  const fact = (from, field, to) => {
    const elementField = /^(source|destination)\.element$/.exec(field)?.[1];
    const edge = graph.edges.find(
      (candidate) =>
        candidate.authored &&
        candidate.from === from &&
        candidate.to === to &&
        (elementField
          ? candidate.field === elementField &&
            candidate.endpointPart === "element"
          : candidate.field === field),
    );
    if (!edge) fail(`missing authored ${field} fact from ${from} to ${to}`);
    return {
      source: edge.source,
      field,
      ...(edge.line ? { line: edge.line } : {}),
    };
  };
  const connectors = [];
  for (const element of elements) {
    if (element.role !== "interface") continue;
    const node = nodes.get(element.id);
    const owner = node.metadata.owner && qualifyArtifactId(node.metadata.owner);
    if (
      roles.get(owner) !== "component" ||
      !nodes
        .get(owner)
        ?.metadata?.["implements-interfaces"]?.some(
          (id) => qualifyArtifactId(id) === element.id,
        )
    )
      fail(`interface ${element.id} lacks an included implementing owner`);
    connectors.push({
      id: "provided:" + element.id,
      kind: "provided-interface",
      from: owner,
      to: element.id,
      provenance: [
        fact(element.id, "owner", owner),
        fact(owner, "implements-interfaces", element.id),
      ],
    });
  }
  for (const [id, role] of Object.entries(notation.relationships).sort(
    ([a], [b]) => a.localeCompare(b, "en"),
  )) {
    if (role !== "usage") fail(`unsupported relationship role ${role}`);
    const node = resolve(id, "connection");
    const { source, destination } = node.metadata;
    if (!source?.element || !destination?.element || source.interface)
      fail(`unsupported endpoints for ${id}`);
    const from = qualifyArtifactId(source.element);
    const to = qualifyArtifactId(destination.interface || destination.element);
    if (
      roles.get(from) !== "component" ||
      roles.get(qualifyArtifactId(destination.element)) !== "component" ||
      (destination.interface
        ? roles.get(to) !== "interface"
        : roles.get(to) !== "component")
    )
      fail(`connection ${id} has an endpoint outside the view`);
    if (
      destination.interface &&
      qualifyArtifactId(nodes.get(to).metadata.owner) !==
        qualifyArtifactId(destination.element)
    )
      fail(`connection ${id} has an inconsistent interface owner`);
    connectors.push({
      id: node.id,
      kind: "usage",
      sourceDigest: node.sourceDigest,
      from,
      to,
      source: { element: from },
      destination: {
        element: qualifyArtifactId(destination.element),
        ...(destination.interface ? { interface: to } : {}),
      },
      provenance: [
        fact(node.id, "source.element", from),
        fact(
          node.id,
          "destination.element",
          qualifyArtifactId(destination.element),
        ),
        ...(destination.interface
          ? [fact(node.id, "destination.interface", to)]
          : []),
      ],
    });
  }
  const ids = [
    ...elements.map((e) => e.id),
    ...connectors.filter((c) => c.kind === "usage").map((c) => c.id),
  ];
  const entities = Object.fromEntries(
    ids.map((id) => {
      const entity = projectDiagramEntity(nodes.get(id), graph, view.id);
      entity.readingGroups = projectComponentReading(nodes.get(id), graph);
      entity.knowledge = entity.relations.flatMap((relation) => {
        const target = nodes.get(relation.to);
        return target && knowledgeTypes.has(target.type)
          ? [
              {
                ...relation,
                id: target.id,
                title: target.title,
                type: target.type,
                status: target.status,
              },
            ]
          : [];
      });
      entity.interfacesAndConnections = entity.relations.flatMap((relation) => {
        const target = nodes.get(relation.to);
        const endpoint =
          entity.type === "connection" &&
          ["source", "destination"].includes(relation.relation);
        const provider =
          entity.type === "interface" &&
          ["owner", "implements-interfaces"].includes(relation.relation);
        const structuralTarget =
          target &&
          ["building-block", "participant", "infrastructure-node"].includes(
            target.type,
          );
        return target &&
          (["interface", "connection"].includes(target.type) ||
            ((endpoint || provider) && structuralTarget))
          ? [
              {
                ...relation,
                id: target.id,
                title: target.title,
                type: target.type,
                status: target.status,
              },
            ]
          : [];
      });
      return [id, entity];
    }),
  );
  return {
    id: view.id,
    title: view.title,
    source: view.source,
    sourceDigest: view.sourceDigest,
    profile: {
      ...view.metadata["view-profile"],
      scope: qualifyArtifactId(view.metadata["view-profile"].scope),
    },
    elements,
    connectors,
    entities,
  };
}
