export const UML_FONT = "14px Arial, sans-serif";
export const UML_LINE_HEIGHT = 19;

// The supported UML subset owns glyphs and label bounds. Layout receives only
// dimensions and attachment geometry; a layout attachment is not a UML Port.
export function componentNotation(
  projection,
  measurements,
  usageMeasurements = [],
) {
  if (measurements.length !== projection.elements.length)
    throw new Error("Every UML element requires a measured label");
  const elements = projection.elements.map((element, index) => {
    const label = measurements[index];
    const textHeight =
      label.ascent +
      label.descent +
      (label.lines.length - 1) * label.lineHeight;
    const component = element.role === "component";
    const width = Math.max(
      component ? 170 : 48,
      Math.ceil(label.width + (component ? 32 : 32)),
    );
    const height = component
      ? Math.ceil(34 + textHeight + 10)
      : Math.ceil(Math.max(18, textHeight));
    const firstBaseline = component ? 34 + label.ascent : label.ascent;
    return {
      ...element,
      width,
      height,
      label: {
        lines: label.lines,
        x: component ? width / 2 : 26,
        y: firstBaseline,
        lineHeight: label.lineHeight,
        anchor: component ? "middle" : "start",
      },
      glyph: component
        ? { kind: "component", icon: { x: width - 25, y: 7 } }
        : { kind: "provided-interface", cx: 9, cy: 9, radius: 9 },
      anchors: {
        in: { x: 0, y: component ? height / 2 : 9, side: "WEST" },
        usageIn: component
          ? { x: 0, y: height / 2, side: "WEST" }
          : { x: 9, y: 0, side: "NORTH" },
        out: { x: width, y: height / 2, side: "EAST" },
        providedOut: { x: width, y: height / 4, side: "EAST" },
      },
    };
  });
  const usages = projection.connectors.filter((edge) => edge.kind === "usage");
  if (usageMeasurements.length && usageMeasurements.length !== usages.length)
    throw new Error("Every displayed usage label requires a measurement");
  const labels = new Map(
    usages.map((edge, index) => [edge.id, usageMeasurements[index]]),
  );
  const connectors = projection.connectors.map((edge) => {
    const label = labels.get(edge.id);
    return !label
      ? edge
      : {
          ...edge,
          label: {
            ...label,
            width: Math.ceil(label.width + 10),
            height: Math.ceil(
              label.ascent +
                label.descent +
                (label.lines.length - 1) * label.lineHeight +
                8,
            ),
          },
        };
  });
  return { ...projection, elements, connectors };
}
