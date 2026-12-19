import { dirname, resolve } from "node:path";
import { parseNativeDiagram } from "./native-diagrams.mjs";
import { projectViewProfile } from "./publication.mjs";

import {
  qualifyArtifactId,
  projectDiagramEntity,
} from "./diagram-entities.mjs";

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
  const qualify = qualifyArtifactId;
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
        resolved[shape] = projectDiagramEntity(node, graph, view.id);
      }
      const profile = projectViewProfile(view);
      bindings.set(path, {
        viewId: view.id,
        viewTitle: view.title,
        viewSource: view.source,
        ...(profile
          ? {
              viewProfile: {
                ...profile,
                scopeTitle: nodes.get(profile.scope)?.title ?? null,
              },
            }
          : {}),
        nodes: resolved,
        unavailable,
      });
    }
  }
  return bindings;
}
