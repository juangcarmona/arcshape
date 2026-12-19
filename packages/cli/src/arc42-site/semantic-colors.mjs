// Presentation families only. Artifact kinds and their meanings remain canonical.
export const SEMANTIC_FAMILIES = Object.freeze({
  people: {
    light: "#2359B5",
    dark: "#80A9FF",
    kinds: ["stakeholder", "participant"],
  },
  structure: {
    light: "#0B7285",
    dark: "#43C4DA",
    kinds: ["building-block", "connection", "deployment"],
  },
  interfaces: { light: "#18794E", dark: "#4FCB8C", kinds: ["interface"] },
  views: { light: "#6941C6", dark: "#AB8FFA", kinds: ["architecture-view"] },
  behaviour: { light: "#466C10", dark: "#A5D05A", kinds: ["runtime-scenario"] },
  decisions: {
    light: "#B54708",
    dark: "#F79C50",
    kinds: [
      "solution-approach",
      "architecture-decision",
      "crosscutting-concept",
    ],
  },
  context: {
    light: "#8A6100",
    dark: "#E3B544",
    kinds: ["context-definition", "technical-term"],
  },
  quality: { light: "#56607A", dark: "#A9B2C5", kinds: ["quality-scenario"] },
  restrictions: {
    light: "#B42318",
    dark: "#F7776C",
    kinds: ["constraint", "risk"],
  },
  debt: { light: "#B0287A", dark: "#F27EC2", kinds: ["technical-debt"] },
  infrastructure: {
    light: "#47536B",
    dark: "#8E9AB0",
    kinds: ["infrastructure-node", "deployment-environment"],
  },
  neutral: { light: "#56607A", dark: "#A9B2C5", kinds: [] },
});

for (const family of Object.values(SEMANTIC_FAMILIES)) {
  Object.freeze(family.kinds);
  Object.freeze(family);
}

const familyByKind = new Map(
  Object.entries(SEMANTIC_FAMILIES).flatMap(([family, { kinds }]) =>
    kinds.map((kind) => [kind, family]),
  ),
);

export const semanticFamily = (kind) => familyByKind.get(kind) || "neutral";
export const semanticColor = (kind, appearance) =>
  SEMANTIC_FAMILIES[semanticFamily(kind)][
    appearance === "dark" ? "dark" : "light"
  ];

// Section headings describe editorial purpose; section 11 mixes risk and debt.
export const SECTION_COLOR_FAMILIES = Object.freeze([
  "people",
  "restrictions",
  "context",
  "decisions",
  "structure",
  "behaviour",
  "infrastructure",
  "decisions",
  "decisions",
  "quality",
  "neutral",
  "context",
]);

const entries = Object.entries(SEMANTIC_FAMILIES);
const variables = (appearance) =>
  entries
    .map(([family, colors]) => `--semantic-${family}:${colors[appearance]};`)
    .join("");
const selectors = entries.flatMap(([family, { kinds }]) =>
  [
    ...kinds.map((kind) => `[data-kind="${kind}"]`),
    ...kinds.map((kind) => `[data-semantic-kind="${kind}"]`),
    `[data-category="${family}"]`,
  ].map(
    (selector) => `${selector}{--semantic-color:var(--semantic-${family});}`,
  ),
);

export const semanticColorStyle = `
:root{${variables("light")}}
@media (prefers-color-scheme:dark){:root:not([data-appearance="light"]){${variables("dark")}}}
:root[data-appearance="dark"]{${variables("dark")}}
[data-semantic-kind],.explorer-node{--semantic-color:var(--semantic-neutral);}
${selectors.join("\n")}
`;
