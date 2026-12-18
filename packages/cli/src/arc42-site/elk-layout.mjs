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
      node.ports.push({
        id,
        x: anchor.x,
        y: anchor.y,
        width: 0,
        height: 0,
        layoutOptions: { "elk.port.side": anchor.side },
      });
    input.edges.push({
      id: connector.id,
      sources: [sourcePort],
      targets: [targetPort],
    });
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
        return {
          id: edge.id,
          points: [
            section.startPoint,
            ...(section.bendPoints || []),
            section.endPoint,
          ].map(point),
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
