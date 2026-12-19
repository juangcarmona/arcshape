import { createHash } from "node:crypto";
import ELK from "elkjs/lib/elk.bundled.js";

export const ELK_VERSION = "0.9.3";
export const DEFAULT_LAYOUT_OPTIONS = Object.freeze({
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.randomSeed": "42",
  "elk.padding": "[top=24,left=24,bottom=24,right=24]",
  "elk.spacing.nodeNode": "40",
  "elk.layered.spacing.nodeNodeBetweenLayers": "92",
});
const elk = new ELK();
const cache = new Map();
const rounded = (n) => {
  if (!Number.isFinite(n)) throw new Error("ELK returned non-finite geometry");
  return Math.round(n * 1000) / 1000;
};
const point = ({ x, y }) => ({ x: rounded(x), y: rounded(y) });

// Translate only geometric constraints into ELK. Port IDs are local routing
// anchors; they never enter the semantic graph or the UML projection.
export async function layoutComponentView(
  notation,
  options = DEFAULT_LAYOUT_OPTIONS,
) {
  const permitted = new Set(Object.keys(DEFAULT_LAYOUT_OPTIONS));
  if (
    Object.keys(options).some((key) => !permitted.has(key)) ||
    options["elk.algorithm"] !== "layered" ||
    options["elk.edgeRouting"] !== "ORTHOGONAL" ||
    !["RIGHT", "DOWN"].includes(options["elk.direction"]) ||
    !/^[1-9][0-9]*$/.test(String(options["elk.randomSeed"]))
  )
    throw new Error("Unsupported component layout options");
  const input = {
    id: "component-layout",
    layoutOptions: { ...options },
    children: notation.elements.map(({ id, width, height }) => ({
      id,
      width,
      height,
      layoutOptions: { "elk.portConstraints": "FIXED_POS" },
      ports: [],
    })),
    edges: [],
  };
  const nodes = new Map(input.children.map((node) => [node.id, node]));
  const specs = new Map(
    notation.elements.map((element) => [element.id, element]),
  );
  const attachments = new Map();
  const circleTargets = new Map();
  const attach = (node, id, anchor) => {
    const key = `${node.id}:${anchor.side}`;
    if (!attachments.has(key)) attachments.set(key, []);
    attachments.get(key).push({ node, id, anchor });
  };
  for (const connector of notation.connectors) {
    const source = nodes.get(connector.from),
      target = nodes.get(connector.to);
    if (!source || !target)
      throw new Error(`Unknown layout endpoint for ${connector.id}`);
    const sourcePort = connector.id + ":out",
      targetPort = connector.id + ":in";
    for (const [node, id, anchor] of [
      [
        source,
        sourcePort,
        connector.kind === "provided-interface"
          ? specs.get(source.id).anchors.providedOut
          : specs.get(source.id).anchors.out,
      ],
      [
        target,
        targetPort,
        connector.kind === "usage"
          ? specs.get(target.id).anchors.usageIn
          : specs.get(target.id).anchors.in,
      ],
    ])
      attach(node, id, anchor);
    input.edges.push({
      id: connector.id,
      sources: [sourcePort],
      targets: [targetPort],
    });
  }
  // Distinct geometric attachments keep independently selectable connectors
  // from sharing their first or last segment. These are not UML ports.
  for (const group of attachments.values()) {
    group.sort((a, b) => a.id.localeCompare(b.id, "en"));
    for (const [index, { node, id, anchor }] of group.entries()) {
      let { x, y } = anchor;
      if (group.length > 1) {
        const fraction = index / (group.length - 1);
        const glyph = specs.get(node.id).glyph;
        if (glyph.kind === "provided-interface" && anchor.side === "NORTH") {
          const dx = (fraction * 2 - 1) * glyph.radius * 0.7;
          x = glyph.cx + dx;
          y = glyph.cy - Math.sqrt(glyph.radius ** 2 - dx ** 2);
        } else if (anchor.side === "WEST" || anchor.side === "EAST") {
          y = node.height * (0.18 + 0.64 * fraction);
        } else {
          x = node.width * (0.18 + 0.64 * fraction);
        }
      }
      node.ports.push({
        id,
        x,
        y,
        width: 0,
        height: 0,
        layoutOptions: { "elk.port.side": anchor.side },
      });
      if (
        specs.get(node.id).glyph.kind === "provided-interface" &&
        anchor.side === "NORTH"
      )
        circleTargets.set(id, { nodeId: node.id, x, y });
    }
  }
  const key = createHash("sha256")
    .update(
      JSON.stringify({
        engine: ELK_VERSION,
        source: notation.sourceDigest,
        notation: notation.elements,
        connectors: notation.connectors,
        input,
      }),
    )
    .digest("hex");
  if (cache.has(key)) return cache.get(key);
  const pending = elk.layout(input).then((result) => {
    const positioned = new Map(result.children.map((node) => [node.id, node]));
    const targets = new Map(
      input.edges.map((edge) => [edge.id, circleTargets.get(edge.targets[0])]),
    );
    const geometry = {
      width: rounded(result.width),
      height: rounded(result.height),
      nodes: result.children.map((node) => ({
        id: node.id,
        x: rounded(node.x),
        y: rounded(node.y),
        width: rounded(node.width),
        height: rounded(node.height),
      })),
      edges: result.edges.map((edge) => {
        if (edge.sections?.length !== 1)
          throw new Error(`Unsupported ELK route for ${edge.id}`);
        const section = edge.sections[0];
        const circle = targets.get(edge.id);
        // ELK snaps north ports to the bounding rectangle. Extend the final
        // segment to the actual circumference of the interface glyph.
        const end = circle
          ? {
              x: positioned.get(circle.nodeId).x + circle.x,
              y: positioned.get(circle.nodeId).y + circle.y,
            }
          : section.endPoint;
        return {
          id: edge.id,
          points: [section.startPoint, ...(section.bendPoints || []), end].map(
            point,
          ),
        };
      }),
    };
    return geometry;
  });
  if (cache.size >= 32) cache.delete(cache.keys().next().value);
  cache.set(key, pending);
  try {
    return await pending;
  } catch (error) {
    cache.delete(key);
    throw error;
  }
}
