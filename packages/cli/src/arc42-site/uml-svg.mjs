import { createHash } from "node:crypto";
import { UML_FONT } from "./uml-component-notation.mjs";

const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Serialize only admitted notation and normalized geometry. No layout or
// architectural inference occurs here.
export function renderUmlSvg(
  notation,
  geometry,
  { interactive = true, occurrenceKey = "" } = {},
) {
  // SVG IDs are global to a document, including static publications with
  // multiple occurrences of the same view. Selection IDs remain canonical.
  const marker =
    "uml-arrow-" +
    createHash("sha256")
      .update(notation.id + "\0" + occurrenceKey)
      .digest("hex")
      .slice(0, 20);
  const positions = new Map(geometry.nodes.map((node) => [node.id, node]));
  const routes = new Map(geometry.edges.map((edge) => [edge.id, edge.points]));
  const selectable = (id, title) =>
    interactive
      ? ` data-uml-element="${escape(id)}" aria-label="${escape(title)}"`
      : "";
  const edges = notation.connectors
    .map((connector) => {
      const points = routes.get(connector.id);
      if (!points) throw new Error(`Missing route for ${connector.id}`);
      const path = points
        .map(({ x, y }, i) => `${i ? "L" : "M"}${x},${y}`)
        .join(" ");
      if (connector.kind === "provided-interface")
        return `<path class="uml-ownership" d="${path}"/>`;
      if (connector.kind !== "usage")
        throw new Error(`Unsupported connector ${connector.kind}`);
      const title = notation.entities[connector.id].title;
      const labelBox = geometry.edges.find(
        (edge) => edge.id === connector.id,
      )?.label;
      const label =
        connector.label && labelBox
          ? `<rect class="uml-edge-label-bg" x="${labelBox.x}" y="${labelBox.y}" width="${labelBox.width}" height="${labelBox.height}" rx="2"/><text class="uml-edge-label" style="font:${UML_FONT}">${connector.label.lines.map((line, index) => `<tspan x="${labelBox.x + 5}" y="${labelBox.y + 4 + connector.label.ascent + index * connector.label.lineHeight}">${escape(line)}</tspan>`).join("")}</text>`
          : "";
      return `<g class="uml-usage"${selectable(connector.id, "Usage dependency: " + title)}><title>${escape(title)}</title><path class="uml-usage-ring" d="${path}"/><path class="uml-usage-gap" d="${path}"/><path class="uml-hit" d="${path}"/><path class="uml-dependency" d="${path}" marker-end="url(#${marker})"/>${label}</g>`;
    })
    .join("");
  const elements = notation.elements
    .map((element) => {
      const box = positions.get(element.id);
      if (!box) throw new Error(`Missing position for ${element.id}`);
      const { x, y, width, height } = box;
      const label = element.label;
      const text = label.lines
        .map(
          (line, index) =>
            `<tspan x="${x + label.x}" y="${y + label.y + index * label.lineHeight}">${escape(line)}</tspan>`,
        )
        .join("");
      const glyph = element.glyph;
      let shape;
      let ring;
      if (glyph.kind === "component") {
        shape = `<rect class="uml-shape" x="${x}" y="${y}" width="${width}" height="${height}" rx="2"/><g class="uml-icon" transform="translate(${x + glyph.icon.x} ${y + glyph.icon.y})"><rect width="15" height="19"/><rect x="-4" y="3" width="8" height="5"/><rect x="-4" y="11" width="8" height="5"/></g>`;
        ring = `M${x - 3},${y - 3}h${width + 6}v${height + 6}h${-width - 6}Z`;
      } else if (glyph.kind === "provided-interface") {
        shape = `<circle class="uml-shape" cx="${x + glyph.cx}" cy="${y + glyph.cy}" r="${glyph.radius}"/>`;
        const cx = x + glyph.cx,
          cy = y + glyph.cy,
          r = glyph.radius + 3;
        ring = `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
      } else throw new Error(`Unsupported glyph ${glyph.kind}`);
      return `<g class="uml-node" data-uml-role="${element.role}" data-semantic-kind="${escape(notation.entities[element.id].type)}"${selectable(element.id, element.role + ": " + element.title)}><title>${escape(element.title)}</title>${shape}<path class="semantic-ring" d="${ring}"/><text class="uml-label" style="font:${UML_FONT}" text-anchor="${label.anchor}">${text}</text></g>`;
    })
    .join("");
  return `<svg class="uml-canvas" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${geometry.width} ${geometry.height}" role="group" aria-label="${escape(notation.title)}"><defs><marker id="${marker}" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1 L10 6 L1 11" fill="none" stroke="currentColor" stroke-width="1.5"/></marker></defs>${edges}${elements}</svg>`;
}
