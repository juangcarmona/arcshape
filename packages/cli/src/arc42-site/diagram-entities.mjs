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
