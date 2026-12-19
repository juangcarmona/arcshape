import { projectUmlComponentView } from "./uml-projection.mjs";
import { componentNotation } from "./uml-component-notation.mjs";
import { measureSvgLabels } from "./svg-text-metrics.mjs";
import { layoutComponentView } from "./elk-layout.mjs";
import { renderUmlSvg } from "./uml-svg.mjs";
import { projectViewProfile } from "./publication.mjs";

const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Compose the browser workspace around a shared, immutable SVG projection.
export async function renderUmlComponentView(
  view,
  graph,
  {
    interactive = true,
    returnRoute = "#/",
    measureLabels = measureSvgLabels,
    layoutOptions,
  } = {},
) {
  const projection = projectUmlComponentView(view, graph);
  const metrics = await measureLabels(
    projection.elements.map((element) => element.title),
  );
  const notation = componentNotation(projection, metrics);
  const geometry = await layoutComponentView(notation, layoutOptions);
  const svg = renderUmlSvg(notation, geometry, {
    interactive,
    occurrenceKey: returnRoute,
  });
  const canvasStyle = `--uml-natural-width:${geometry.width}px;--uml-natural-height:${geometry.height}px`;
  const legend = `<p class="uml-legend">UML component diagram · ▣ Component · ○ Provided interface · ⇢ «use» Usage dependency${interactive ? '<span class="uml-interaction-hint"> · Drag to pan · Touch: focus or zoom first · Arrow keys to move · Tab/Enter to inspect</span>' : ""}</p>`;
  if (!interactive)
    return `<figure class="uml-diagram" style="${canvasStyle}"><figcaption>${escape(view.title)}</figcaption>${svg}${legend}</figure>`;
  const profile = projectViewProfile(view);
  const ids = Object.keys(projection.entities);
  const inspector = {
    viewId: view.id,
    viewTitle: view.title,
    viewSource: view.source,
    returnRoute:
      returnRoute +
      (returnRoute.includes("?") ? "&" : "?") +
      "diagram=" +
      view.id,
    shapes: ids.map((id) => ({ id, label: projection.entities[id].title })),
    nodes: Object.fromEntries(ids.map((id) => [id, projection.entities[id]])),
  };
  const context = profile
    ? `<div class="native-workspace-context"><span>${escape(profile.perspective)} · ${escape(profile.c4Level ? "C4 " + profile.c4Level : "view")} · Scope: ${escape(graph.nodes.find((node) => node.id === profile.scope)?.title || profile.scope)}</span><details><summary>View purpose</summary><p>${escape(profile.purpose)}</p></details></div>`
    : "";
  return `<figure class="native-diagram uml-diagram" style="${canvasStyle}" data-uml-diagram id="diagram-${escape(view.id)}"><dialog class="native-workspace" open role="none"><div class="native-workspace-head"><span class="native-workspace-title">${escape(view.title)}</span><div class="native-workspace-actions"><button type="button" class="native-focus">Focus diagram</button><button type="button" class="native-return" hidden>Back to documentation</button></div></div>${context}<div class="native-workspace-body"><div class="uml-viewport"><div class="uml-controls"><button type="button" data-uml-zoom="in" aria-label="Zoom in">+</button><button type="button" data-uml-zoom="out" aria-label="Zoom out">−</button><button type="button" data-uml-zoom="fit">Fit diagram</button></div>${svg}${legend}</div><section class="native-inspector" data-diagram-inspector="${escape(JSON.stringify(inspector))}" aria-label="Diagram entity inspector"><label><span class="native-sr-only">Inspect diagram element</span><select><option value="">Choose an element</option>${inspector.shapes.map(({ id, label }) => `<option value="${escape(id)}">${escape(label)}</option>`).join("")}</select></label><div class="native-inspector-detail" aria-live="polite"></div></section></div></dialog></figure>`;
}
