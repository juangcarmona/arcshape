import { Marked } from "marked";
import { qualifyArtifactId } from "./diagram-entities.mjs";

// Markers are Markdown HTML tokens, not text matches: examples inside fenced
// code must never create a live view or an allowed return route.
export function createUmlMarkerResolver(fullGraph, publishedGraph) {
  const fullViews = new Map(
    fullGraph.nodes
      .filter((node) => node.type === "architecture-view")
      .map((node) => [node.id, node]),
  );
  const published = new Map(
    publishedGraph.nodes.map((node) => [node.id, node]),
  );
  const marked = new Marked({ gfm: true });
  return function resolveMarkers(document, route) {
    const ids = [];
    marked.walkTokens(marked.lexer(document.body), (token) => {
      if (token.type !== "html" || !token.text.includes("arcshape-view:"))
        return;
      const match =
        /^\s*<!--\s*arcshape-view:\s*([A-Za-z0-9][A-Za-z0-9._:-]*)\s*-->\s*$/.exec(
          token.text,
        );
      if (!match) throw new Error(`${document.file}: invalid UML view marker`);
      if (!token.block)
        throw new Error(
          `${document.file}: UML view marker must be a standalone HTML block`,
        );
      ids.push(match[1]);
    });
    const seen = new Set();
    return ids.map((id) => {
      if (!/^#\/section\/\d{2}(?:\/[A-Za-z0-9_%./-]+)?$/.test(route))
        throw new Error(
          `${document.file}: UML view markers belong in section documents`,
        );
      const qualified = qualifyArtifactId(id);
      if (seen.has(qualified))
        throw new Error(`${document.file}: duplicate UML view marker ${id}`);
      seen.add(qualified);
      const full = fullViews.get(qualified);
      const notation = full?.metadata?.notation;
      if (!notation)
        throw new Error(`${document.file}: unknown UML view ${id}`);
      const members = [
        ...Object.keys(notation.elements),
        ...Object.keys(notation.relationships),
      ];
      const view = published.get(qualified);
      return {
        id,
        view,
        available:
          !!view &&
          members.every((member) => published.has(qualifyArtifactId(member))),
      };
    });
  };
}
