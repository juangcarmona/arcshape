import { describe, expect, it } from "vitest";
import { ARTIFACT_TYPES } from "../packages/cli/src/architecture-artifacts/registry.mjs";
import {
  SEMANTIC_FAMILIES,
  SECTION_COLOR_FAMILIES,
  semanticColor,
  semanticFamily,
} from "../packages/cli/src/arc42-site/semantic-colors.mjs";

// Independent sRGB composition and WCAG relative luminance. Threshold assertions
// use the unrounded ratio; the policy's own code does not calculate contrast.
const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((part) => parseInt(part, 16));
function luminance(channels) {
  return channels
    .map((channel) => channel / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    .reduce(
      (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index],
      0,
    );
}
function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
const tint = (foreground, background) =>
  foreground.map((channel, index) => channel * 0.06 + background[index] * 0.94);

describe("owner semantic colour policy", () => {
  it("covers each canonical kind once without changing the ontology", () => {
    const kinds = Object.values(SEMANTIC_FAMILIES).flatMap(
      (family) => family.kinds,
    );
    expect(new Set(kinds).size).toBe(kinds.length);
    expect([...kinds].sort()).toEqual(Object.keys(ARTIFACT_TYPES).sort());
    for (const kind of kinds)
      expect(semanticFamily(kind), kind).not.toBe("neutral");
    expect(SECTION_COLOR_FAMILIES).toHaveLength(12);
    expect(SECTION_COLOR_FAMILIES[10]).toBe("neutral");
    expect(semanticFamily("risk")).toBe("restrictions");
    expect(semanticFamily("technical-debt")).toBe("debt");
  });

  it("keeps the owner's distinct quality, infrastructure, deployment and contract roles", () => {
    const expected = {
      "building-block": ["#0B7285", "#43C4DA"],
      interface: ["#18794E", "#4FCB8C"],
      "architecture-view": ["#6941C6", "#AB8FFA"],
      "runtime-scenario": ["#466C10", "#A5D05A"],
      "quality-scenario": ["#56607A", "#A9B2C5"],
      "technical-debt": ["#B0287A", "#F27EC2"],
      risk: ["#B42318", "#F7776C"],
      "infrastructure-node": ["#47536B", "#8E9AB0"],
      "deployment-environment": ["#47536B", "#8E9AB0"],
      deployment: ["#0B7285", "#43C4DA"],
    };
    for (const [kind, pair] of Object.entries(expected)) {
      expect(
        [semanticColor(kind, "light"), semanticColor(kind, "dark")],
        kind,
      ).toEqual(pair);
    }
  });

  it("keeps unknown and untyped records neutral instead of inventing a family", () => {
    for (const kind of [undefined, "", "unknown-kind", "05"]) {
      expect(semanticFamily(kind)).toBe("neutral");
      expect(semanticColor(kind, "light")).toBe(
        SEMANTIC_FAMILIES.neutral.light,
      );
    }
  });

  it("meets normal-text contrast on the declared light/dark surfaces and six-percent tints", () => {
    for (const [name, palette] of Object.entries(SEMANTIC_FAMILIES)) {
      for (const [appearance, surfaces] of [
        ["light", ["#FFFFFF", "#F6F7F9"]],
        ["dark", ["#0F1216", "#141920", "#1A2029"]],
      ]) {
        const foreground = rgb(palette[appearance]);
        for (const surface of surfaces) {
          const background = rgb(surface);
          expect(
            contrast(foreground, background),
            `${name}/${appearance}/${surface}`,
          ).toBeGreaterThanOrEqual(4.5);
          expect(
            contrast(foreground, tint(foreground, background)),
            `${name}/${appearance}/${surface}/tint`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});
