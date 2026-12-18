import { dirname, resolve } from "node:path";
import { parseNativeDiagram } from "./native-diagrams.mjs";
import { projectViewProfile } from "./publication.mjs";

// A binding is authored by a view and may only name members of that view.
// Match the source to a diagram already resolved by the reader's safe loader.
export function resolveDiagramBindings({
  graph,
  fullGraph = graph,
  projectRoot,
  references,
}) {
  const sources = new Map(
    references.map((reference) => [reference.sourcePath, reference]),
  );
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const allNodes = new Map(fullGraph.nodes.map((node) => [node.id, node]));
  const qualify = (id) => (id.includes(":") ? id : `arcshape:${id}`);
  const bindings = new Map();
  for (const view of graph.nodes.filter(
    (node) => node.type === "architecture-view",
  )) {
    for (const diagram of view.metadata?.diagrams ?? []) {
      const path = resolve(projectRoot, dirname(view.source), diagram.source);
      const reference = sources.get(path);
      if (!reference)
        throw new Error(
          `${view.source}: diagram source is not published: ${diagram.source}`,
        );
      if (bindings.has(path))
        throw new Error(
          `${view.source}: diagram source has multiple owning views: ${diagram.source}`,
        );
      const data = parseNativeDiagram(reference.source, {
        location: diagram.source,
      });
      if (data.diagram_type !== "architecture")
        throw new Error(
          `${view.source}: bindings require an architecture diagram`,
        );
      const shapes = new Set(data.components.map((component) => component.id));
      const members = new Set((view.metadata.includes ?? []).map(qualify));
      const resolved = {};
      const unavailable = [];
      for (const [shape, target] of Object.entries(diagram.nodes)) {
        const id = qualify(target);
        const node = nodes.get(id);
        if (!shapes.has(shape))
          throw new Error(`${view.source}: unknown diagram node ${shape}`);
        if (!allNodes.has(id) || !members.has(id))
          throw new Error(
            `${view.source}: binding ${shape} must target a published member of the view: ${target}`,
          );
        // The view can include artifacts outside this publication's lifecycle.
        if (!node) {
          unavailable.push(shape);
          continue;
        }
        const fields = ["responsibility", "category", "boundary", "concerns"]
          .filter((field) => node.metadata?.[field] !== undefined)
          .map((field) => ({ field, value: node.metadata[field] }));
        const relations = (graph.edges ?? [])
          .filter(
            (edge) => edge.authored && (edge.from === id || edge.to === id),
          )
          .map(({ from, relation, to, source, field, line }) => ({
            relation,
            direction: from === id ? "outgoing" : "incoming",
            to: from === id ? to : from,
            source,
            field,
            ...(line ? { line } : {}),
          }));
        resolved[shape] = {
          id,
          title: node.title,
          type: node.type,
          summary: node.summary,
          status: node.status,
          source: node.source,
          fields,
          relations,
          scopedViews: graph.nodes.flatMap((candidate) => {
            const profile = projectViewProfile(candidate);
            return candidate.id !== view.id && profile?.scope === id
              ? [{ id: candidate.id, title: candidate.title, ...profile }]
              : [];
          }),
        };
      }
      bindings.set(path, {
        viewId: view.id,
        viewTitle: view.title,
        viewSource: view.source,
        nodes: resolved,
        unavailable,
      });
    }
  }
  return bindings;
}
