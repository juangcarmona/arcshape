import { createHash } from "node:crypto";
import ELK from "elkjs/lib/elk.bundled.js";

export const ELK_VERSION = "0.9.3";
export const DEFAULT_LAYOUT_OPTIONS = Object.freeze({
  "elk.algorithm": "layered",
  "elk.direction": "DOWN",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.randomSeed": "42",
  "elk.padding": "[top=24,left=24,bottom=24,right=24]",
  "elk.spacing.nodeNode": "32",
  "elk.layered.spacing.nodeNodeBetweenLayers": "48",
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
  const specs = new Map(
    notation.elements.map((element) => [element.id, element]),
  );
  const components = notation.elements.filter(
    (element) => element.role === "component",
  );
  const providers = new Map();
  const provided = notation.connectors.filter(
    (edge) => edge.kind === "provided-interface",
  );
  for (const edge of provided) {
    if (
      specs.get(edge.from)?.role !== "component" ||
      specs.get(edge.to)?.role !== "interface" ||
      providers.has(edge.to)
    )
      throw new Error(`Invalid provider assembly for ${edge.id}`);
    providers.set(edge.to, edge.from);
  }
  // ELK sees a bounding assembly per provider. The normalized result below
  // contains only original glyph/connector IDs, never these routing groups.
  const assemblies = new Map(
    components.map((component) => {
      const interfaces = notation.elements.filter(
        (element) => providers.get(element.id) === component.id,
      );
      const rowWidth =
        interfaces.reduce((width, element) => width + element.width, 0) +
        Math.max(0, interfaces.length - 1) * 20;
      const width = Math.max(component.width, rowWidth);
      const header = interfaces.length
        ? Math.max(...interfaces.map((element) => element.height)) +
          Math.max(24, 8 + 6 * (interfaces.length - 1) + 10)
        : 0;
      const height = header + component.height;
      const placements = new Map([
        [component.id, { x: (width - component.width) / 2, y: header }],
      ]);
      let x = (width - rowWidth) / 2;
      for (const element of interfaces) {
        placements.set(element.id, { x, y: 0 });
        x += element.width + 20;
      }
      return [
        component.id,
        {
          id: component.id,
          width,
          height,
          interfaces,
          placements,
          ports: [],
        },
      ];
    }),
  );
  // Standalone glyphs remain valid geometry inputs. Semantic ownership is
  // validated by the projection, never invented or redefined by layout.
  for (const element of notation.elements) {
    if (element.role !== "interface" || providers.has(element.id)) continue;
    assemblies.set(element.id, {
      id: element.id,
      width: element.width,
      height: element.height,
      interfaces: [],
      placements: new Map([[element.id, { x: 0, y: 0 }]]),
      ports: [],
    });
  }
  const usages = notation.connectors.filter((edge) => edge.kind === "usage");
  const attachmentGroups = new Map();
  const attach = (key, value) => {
    if (!attachmentGroups.has(key)) attachmentGroups.set(key, []);
    attachmentGroups.get(key).push(value);
  };
  for (const edge of usages) {
    if (!assemblies.has(edge.from) || !specs.has(edge.to))
      throw new Error(`Unknown layout endpoint for ${edge.id}`);
    attach("out:" + edge.from, { edge, end: "out" });
    attach("in:" + edge.to, { edge, end: "in" });
  }
  const endpoints = new Map();
  for (const group of attachmentGroups.values()) {
    group.sort((a, b) => a.edge.id.localeCompare(b.edge.id, "en"));
    for (const [index, { edge, end }] of group.entries()) {
      const id = end === "out" ? edge.from : edge.to;
      const spec = specs.get(id);
      const assembly = assemblies.get(providers.get(id) || id);
      if (!assembly)
        throw new Error(`Unknown assembly endpoint for ${edge.id}`);
      const placement = assembly.placements.get(id);
      const fraction = group.length === 1 ? 0.5 : index / (group.length - 1);
      let x, y, side;
      if (spec.role === "interface") {
        const dx = (fraction * 2 - 1) * spec.glyph.radius * 0.65;
        x = placement.x + spec.glyph.cx + dx;
        y =
          placement.y +
          spec.glyph.cy -
          Math.sqrt(spec.glyph.radius ** 2 - dx ** 2);
        side = "NORTH";
      } else {
        x = end === "out" ? placement.x + spec.width : placement.x;
        y = placement.y + spec.height * (0.18 + 0.64 * fraction);
        side = end === "out" ? "EAST" : "WEST";
      }
      const portId = edge.id + ":" + end;
      // Fixed ELK ports sit on the assembly boundary. The last segment is
      // extended to the original glyph's circumference/edge after layout.
      assembly.ports.push({
        id: portId,
        x: side === "WEST" ? 0 : side === "EAST" ? assembly.width : x,
        y: side === "NORTH" ? 0 : y,
        width: 0,
        height: 0,
        layoutOptions: { "elk.port.side": side },
      });
      endpoints.set(portId, { assembly: assembly.id, x, y });
    }
  }
  const input = {
    id: "component-layout",
    layoutOptions: { ...options },
    children: [...assemblies.values()].map(({ id, width, height, ports }) => ({
      id,
      width,
      height,
      ports,
      layoutOptions: { "elk.portConstraints": "FIXED_POS" },
    })),
    edges: usages.map((edge) => ({
      id: edge.id,
      sources: [edge.id + ":out"],
      targets: [edge.id + ":in"],
      ...(edge.label
        ? {
            labels: [
              {
                id: edge.id + ":label",
                text: notation.entities[edge.id].title,
                width: edge.label.width,
                height: edge.label.height,
                layoutOptions: { "elk.edgeLabels.placement": "CENTER" },
              },
            ],
          }
        : {}),
    })),
  };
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
    const position = (id) => {
      const assembly = assemblies.get(providers.get(id) || id);
      const origin = positioned.get(assembly.id);
      const local = assembly.placements.get(id);
      return { x: origin.x + local.x, y: origin.y + local.y };
    };
    const labels = new Map(
      (result.edges || [])
        .filter((edge) => edge.labels?.length)
        .map((edge) => [
          edge.id,
          {
            ...point(edge.labels[0]),
            width: rounded(edge.labels[0].width),
            height: rounded(edge.labels[0].height),
          },
        ]),
    );
    const routes = new Map(
      (result.edges || []).map((edge) => {
        if (edge.sections?.length !== 1)
          throw new Error(`Unsupported ELK route for ${edge.id}`);
        const section = edge.sections[0];
        const endpoint = endpoints.get(edge.id + ":in");
        const sourceEndpoint = endpoints.get(edge.id + ":out");
        const sourceOrigin = positioned.get(sourceEndpoint.assembly);
        const origin = positioned.get(endpoint.assembly);
        return [
          edge.id,
          [
            {
              x: sourceOrigin.x + sourceEndpoint.x,
              y: sourceOrigin.y + sourceEndpoint.y,
            },
            ...(section.bendPoints || []),
            { x: origin.x + endpoint.x, y: origin.y + endpoint.y },
          ],
        ];
      }),
    );
    return {
      width: rounded(result.width),
      height: rounded(result.height),
      nodes: notation.elements.map((element) => ({
        id: element.id,
        ...point(position(element.id)),
        width: rounded(element.width),
        height: rounded(element.height),
      })),
      edges: notation.connectors.map((edge) => {
        if (edge.kind === "usage")
          return {
            id: edge.id,
            points: routes.get(edge.id).map(point),
            ...(labels.has(edge.id) ? { label: labels.get(edge.id) } : {}),
          };
        const assembly = assemblies.get(edge.from);
        const owner = specs.get(edge.from),
          iface = specs.get(edge.to);
        const ownerPosition = position(edge.from),
          interfacePosition = position(edge.to);
        const index = assembly.interfaces.findIndex(
          (element) => element.id === edge.to,
        );
        const fraction = (index + 1) / (assembly.interfaces.length + 1);
        const start = {
          x: ownerPosition.x + owner.width * fraction,
          y: ownerPosition.y,
        };
        const end = {
          x: interfacePosition.x + iface.glyph.cx,
          y: interfacePosition.y + iface.glyph.cy + iface.glyph.radius,
        };
        const lane = ownerPosition.y - 8 - index * 6;
        return {
          id: edge.id,
          points: [
            start,
            { x: start.x, y: lane },
            { x: end.x, y: lane },
            end,
          ].map(point),
        };
      }),
    };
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
