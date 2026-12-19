import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { JSDOM } from "jsdom";
import {
  validateArtifact,
  validateRelationships,
} from "../packages/cli/src/architecture-artifacts/index.mjs";
import { projectComponentReading } from "../packages/cli/src/arc42-site/diagram-entities.mjs";
import { projectUmlComponentView } from "../packages/cli/src/arc42-site/uml-projection.mjs";
import { componentNotation } from "../packages/cli/src/arc42-site/uml-component-notation.mjs";
import {
  DEFAULT_LAYOUT_OPTIONS,
  layoutComponentView,
} from "../packages/cli/src/arc42-site/elk-layout.mjs";
import { renderUmlSvg } from "../packages/cli/src/arc42-site/uml-svg.mjs";
import { renderUmlComponentView } from "../packages/cli/src/arc42-site/uml-component.mjs";
import { createUmlMarkerResolver } from "../packages/cli/src/arc42-site/uml-markers.mjs";
import { createArchitecturePublication } from "../packages/cli/src/arc42-site/publication.mjs";
import { compileArchitectureGraph } from "../packages/cli/src/architecture-artifacts/graph.mjs";

const artifact = (id, type, fields = {}) => ({
  id,
  type,
  title: id,
  summary: id + " summary",
  status: "current",
  "arc42-section": "05",
  ...fields,
});
const q = (id) => "arcshape:" + id;
function fixture() {
  const block = (id) =>
    artifact(id, "building-block", { responsibility: id + " responsibility" });
  const a = block("A"),
    b = block("B"),
    c = block("C");
  b["implements-interfaces"] = ["API"];
  const api = artifact("API", "interface", {
    owner: "B",
    "interface-contract": "Read only",
  });
  const conn = artifact("USES", "connection", {
    source: { element: "A" },
    destination: { element: "B", interface: "API" },
    interaction: "Read",
  });
  const quality = artifact("Q", "quality-scenario", {
    stimulus: "Change",
    response: "Report",
    concerns: ["A"],
  });
  const view = artifact("VIEW", "architecture-view", {
    includes: ["A", "B", "C", "API", "USES"],
    "view-profile": {
      purpose: "Inspect components",
      perspective: "static",
      scope: "B",
      "c4-level": "component",
    },
    notation: {
      language: "uml",
      diagram: "component",
      elements: {
        A: "component",
        B: "component",
        C: "component",
        API: "interface",
      },
      relationships: { USES: "usage" },
    },
  });
  const artifacts = [a, b, c, api, conn, quality, view];
  const nodes = artifacts.map((item) => ({
    ...item,
    id: q(item.id),
    source: item.id + ".md",
    sourceDigest: "sha256:" + item.id,
    metadata: item,
  }));
  const edges = [
    { from: q("API"), to: q("B"), field: "owner", relation: "owner" },
    {
      from: q("B"),
      to: q("API"),
      field: "implements-interfaces",
      relation: "implements-interfaces",
    },
    {
      from: q("USES"),
      to: q("A"),
      field: "source",
      relation: "source",
      endpointPart: "element",
    },
    {
      from: q("USES"),
      to: q("B"),
      field: "destination",
      relation: "destination",
      endpointPart: "element",
    },
    {
      from: q("USES"),
      to: q("API"),
      field: "destination.interface",
      relation: "destination.interface",
    },
    { from: q("Q"), to: q("A"), field: "concerns", relation: "concerns" },
  ].map((edge) => ({
    ...edge,
    authored: true,
    source: edge.from.slice(9) + ".md",
    line: 9,
  }));
  return {
    artifacts,
    graph: { nodes, edges },
    view: nodes.at(-1),
    metadata: view,
  };
}
const measurements = (labels) =>
  labels.map((label) => ({
    lines: [label],
    width: label.length * 8,
    ascent: 14,
    descent: 3,
    lineHeight: 19,
  }));
function notationFor({ view, graph }) {
  const projection = projectUmlComponentView(view, graph);
  return componentNotation(
    projection,
    measurements(projection.elements.map((e) => e.title)),
  );
}

describe("canonical UML component projection", () => {
  it("projects the real section 05 identities and linked quality/risk knowledge", async () => {
    const { graph, diagnostics } = await compileArchitectureGraph(
      process.cwd(),
    );
    expect(diagnostics).toEqual([]);
    const view = graph.nodes.find(
      (node) => node.id === q("VIEW-CLI-COMPONENTS"),
    );
    const projection = projectUmlComponentView(view, graph);
    expect(
      projection.elements
        .filter((e) => e.role === "component")
        .map((e) => e.id)
        .sort(),
    ).toEqual(
      [
        "BLK-CLI",
        "BLK-GRAPH",
        "BLK-QUERIES",
        "BLK-CITATIONS",
        "BLK-READER",
        "BLK-UPGRADE",
      ]
        .map(q)
        .sort(),
    );
    expect(
      projection.elements
        .filter((e) => e.role === "interface")
        .map((e) => e.id),
    ).toEqual([q("IF-ARCH-QUERIES")]);
    expect(
      projection.connectors
        .filter((e) => e.kind === "usage")
        .map((e) => e.id)
        .sort(),
    ).toEqual(["CONN-CLI-QUERY", "CONN-QUERY-GRAPH"].map(q).sort());
    const provided = projection.connectors.find(
      (e) => e.kind === "provided-interface",
    );
    expect(provided.provenance.map((p) => p.field)).toEqual([
      "owner",
      "implements-interfaces",
    ]);
    expect(
      projection.entities[q("IF-ARCH-QUERIES")].interfacesAndConnections.map(
        (item) => item.id,
      ),
    ).toContain(q("BLK-QUERIES"));
    expect(
      projection.entities[q("CONN-CLI-QUERY")].interfacesAndConnections.map(
        (item) => item.id,
      ),
    ).toEqual(
      expect.arrayContaining([
        q("BLK-CLI"),
        q("BLK-QUERIES"),
        q("IF-ARCH-QUERIES"),
      ]),
    );
    expect(
      projection.entities[q("BLK-QUERIES")].knowledge.map((k) => k.id),
    ).toContain(q("QSC-SELECTED-ARCHITECTURE"));
    expect(
      projection.entities[q("BLK-GRAPH")].knowledge.map((k) => k.id),
    ).toContain(q("RISK-SOURCE-DRIFT"));
    expect(
      projection.entities[q("BLK-CITATIONS")].knowledge.map((k) => k.id),
    ).toContain(q("RISK-SOURCE-DRIFT"));
  }, 30_000);

  it("preserves explicit identities, endpoint and located realization facts", () => {
    const f = fixture();
    expect(validateArtifact(f.metadata)).toEqual([]);
    expect(validateRelationships(f.artifacts)).toEqual([]);
    const p = projectUmlComponentView(f.view, f.graph);
    expect(p.elements.map((e) => e.id)).toEqual([
      q("A"),
      q("API"),
      q("B"),
      q("C"),
    ]);
    expect(p.connectors).toEqual([
      {
        id: "provided:" + q("API"),
        kind: "provided-interface",
        from: q("B"),
        to: q("API"),
        provenance: [
          { source: "API.md", field: "owner", line: 9 },
          { source: "B.md", field: "implements-interfaces", line: 9 },
        ],
      },
      {
        id: q("USES"),
        kind: "usage",
        sourceDigest: "sha256:USES",
        from: q("A"),
        to: q("API"),
        source: { element: q("A") },
        destination: { element: q("B"), interface: q("API") },
        provenance: [
          { source: "USES.md", field: "source.element", line: 9 },
          { source: "USES.md", field: "destination.element", line: 9 },
          { source: "USES.md", field: "destination.interface", line: 9 },
        ],
      },
    ]);
    expect(p.entities[q("A")].knowledge).toMatchObject([
      {
        id: q("Q"),
        relation: "concerns",
        direction: "incoming",
        source: "Q.md",
      },
    ]);
    expect(p.entities[q("A")].interfacesAndConnections).toMatchObject([
      { id: q("USES"), relation: "source" },
    ]);
    expect(p.entities[q("B")].knowledge).toEqual([]);
  });

  it("rejects incompatible perspective, missing ownership facts and unsupported endpoints", () => {
    const f = fixture();
    f.metadata["view-profile"].perspective = "runtime";
    expect(validateArtifact(f.metadata).map((d) => d.code)).toContain(
      "ARTIFACT_SCHEMA_INVALID",
    );
    expect(validateRelationships(f.artifacts).map((d) => d.code)).toContain(
      "VIEW_NOTATION_INVALID",
    );
    expect(() => projectUmlComponentView(f.view, f.graph)).toThrow(/static/);
    f.metadata["view-profile"].perspective = "static";
    f.graph.edges = f.graph.edges.filter(
      (edge) => edge.field !== "implements-interfaces",
    );
    expect(() => projectUmlComponentView(f.view, f.graph)).toThrow(
      /missing authored implements/,
    );
    const g = fixture();
    g.artifacts[4].source.interface = "API";
    expect(validateRelationships(g.artifacts).map((d) => d.code)).toContain(
      "VIEW_NOTATION_INVALID",
    );
    expect(() => projectUmlComponentView(g.view, g.graph)).toThrow(
      /unsupported endpoints/,
    );
  });

  it("rejects invalid roles, duplicate aliases, missing members and inconsistent owners", () => {
    const f = fixture();
    f.metadata.notation.elements.A = "package";
    expect(validateArtifact(f.metadata).map((d) => d.code)).toContain(
      "ARTIFACT_SCHEMA_INVALID",
    );
    f.metadata.notation.elements.A = "component";
    f.metadata.notation.elements[q("A")] = "component";
    expect(validateRelationships(f.artifacts).map((d) => d.code)).toContain(
      "VIEW_NOTATION_INVALID",
    );
    expect(() => projectUmlComponentView(f.view, f.graph)).toThrow(/duplicate/);
    const g = fixture();
    g.metadata.includes = g.metadata.includes.filter((id) => id !== "B");
    expect(() => projectUmlComponentView(g.view, g.graph)).toThrow(
      /unpublished/,
    );
    const h = fixture();
    h.artifacts[4].destination.element = "C";
    expect(() => projectUmlComponentView(h.view, h.graph)).toThrow(
      /inconsistent interface owner/,
    );
  });
});

describe("notation compatibility", () => {
  it("rejects a descendant interface target only in the UML subset", () => {
    const f = fixture();
    f.artifacts[2]["part-of"] = "B";
    f.artifacts[2]["implements-interfaces"] = ["API"];
    f.artifacts[4].destination.element = "C";
    const notation = f.metadata.notation;
    delete f.metadata.notation;
    expect(validateRelationships(f.artifacts)).toEqual([]);
    f.metadata.notation = notation;
    expect(validateRelationships(f.artifacts).map((d) => d.code)).toContain(
      "VIEW_NOTATION_INVALID",
    );
    expect(() => projectUmlComponentView(f.view, f.graph)).toThrow(
      /inconsistent interface owner/,
    );
  });
});

describe("geometry and SVG", () => {
  it("routes repeated usages to distinct points on the interface circle", async () => {
    const notation = notationFor(fixture());
    const usage = notation.connectors.find((edge) => edge.kind === "usage");
    notation.connectors.push({ ...usage, id: usage.id + "-second" });
    const geometry = await layoutComponentView(notation);
    const routes = [usage.id, usage.id + "-second"].map(
      (id) => geometry.edges.find((edge) => edge.id === id).points,
    );
    expect(routes[0][0]).not.toEqual(routes[1][0]);
    expect(routes[0].at(-1)).not.toEqual(routes[1].at(-1));
    const target = geometry.nodes.find((node) => node.id === usage.to);
    const glyph = notation.elements.find((node) => node.id === usage.to).glyph;
    for (const route of routes) {
      const end = route.at(-1);
      expect(
        Math.hypot(end.x - target.x - glyph.cx, end.y - target.y - glyph.cy),
      ).toBeCloseTo(glyph.radius, 2);
    }
  });
  it("separates geometric fan-in and fan-out attachments", async () => {
    const notation = notationFor(fixture());
    const usage = notation.connectors.find((edge) => edge.kind === "usage");
    const api = notation.elements.find((node) => node.id === usage.to);
    const secondApi = api.id + "-second";
    notation.elements.push({ ...api, id: secondApi });
    notation.connectors.push(
      { ...usage, id: usage.id + "-fan-in", from: q("C") },
      { ...usage, id: usage.id + "-fan-out", to: secondApi },
    );
    const geometry = await layoutComponentView(notation);
    const route = (id) => geometry.edges.find((edge) => edge.id === id).points;
    expect(route(usage.id).at(-1)).not.toEqual(
      route(usage.id + "-fan-in").at(-1),
    );
    expect(route(usage.id)[0]).not.toEqual(route(usage.id + "-fan-out")[0]);
  });
  it("replays identical normalized geometry in independent ELK processes", async () => {
    const notation = notationFor(fixture());
    const layoutModule = new URL(
      "../packages/cli/src/arc42-site/elk-layout.mjs",
      import.meta.url,
    ).href;
    const script = `
      import { readFileSync } from "node:fs";
      import { layoutComponentView } from ${JSON.stringify(layoutModule)};
      const notation = JSON.parse(readFileSync(0, "utf8"));
      process.stdout.write(JSON.stringify(await layoutComponentView(notation)));
    `;
    const replay = () =>
      execFileSync(process.execPath, ["--input-type=module", "-e", script], {
        input: JSON.stringify(notation),
        encoding: "utf8",
        timeout: 30_000,
      });
    const first = replay();
    expect(replay()).toBe(first);
    expect(first).toBe(JSON.stringify(await layoutComponentView(notation)));
    expect(first).not.toContain('"$H"');
  });

  it("namespaces SVG references by occurrence without changing canonical selection", async () => {
    const notation = notationFor(fixture());
    const geometry = await layoutComponentView(notation);
    const first = renderUmlSvg(notation, geometry, {
      occurrenceKey: "#/section/05",
    });
    const second = renderUmlSvg(notation, geometry, {
      occurrenceKey: "#/section/06",
    });
    expect(
      renderUmlSvg(notation, geometry, { occurrenceKey: "#/section/05" }),
    ).toBe(first);
    const document = new JSDOM(first + second).window.document;
    const markers = [...document.querySelectorAll("marker")];
    expect(new Set(markers.map((marker) => marker.id)).size).toBe(2);
    for (const svg of document.querySelectorAll("svg")) {
      const marker = svg.querySelector("marker");
      expect(
        svg.querySelector(".uml-dependency").getAttribute("marker-end"),
      ).toBe(`url(#${marker.id})`);
      expect(
        svg.querySelector('[data-uml-element="arcshape:USES"]'),
      ).not.toBeNull();
    }
    const other = { ...notation, id: "arcshape:VIEW_A" };
    const collision = { ...notation, id: "arcshape:VIEW-A" };
    expect(renderUmlSvg(other, geometry)).not.toBe(
      renderUmlSvg(collision, geometry),
    );
  });

  it("normalizes reproducible geometry and preserves semantics across layout options", async () => {
    const notation = notationFor(fixture());
    const before = structuredClone(notation);
    const first = await layoutComponentView(notation);
    const again = await layoutComponentView(notation);
    const alternative = await layoutComponentView(notation, {
      ...DEFAULT_LAYOUT_OPTIONS,
      "elk.direction": "RIGHT",
    });
    expect(first).toEqual(again);
    expect(JSON.stringify(first)).not.toContain("$H");
    expect(alternative).not.toEqual(first);
    expect(notation).toEqual(before);
    expect(first.nodes.map((n) => n.id).sort()).toEqual(
      notation.elements.map((e) => e.id).sort(),
    );
    expect(first.edges.map((e) => e.id).sort()).toEqual(
      notation.connectors.map((e) => e.id).sort(),
    );
    const provided = first.edges.find((e) => e.id.startsWith("provided:"));
    const usage = first.edges.find((e) => e.id === q("USES"));
    expect(provided.points.at(-1)).not.toEqual(usage.points.at(-1));
    for (const n of first.nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.x + n.width).toBeLessThanOrEqual(first.width + 0.01);
      expect(n.y + n.height).toBeLessThanOrEqual(first.height + 0.01);
    }
    await expect(
      layoutComponentView(notation, {
        ...DEFAULT_LAYOUT_OPTIONS,
        "elk.randomSeed": "0",
      }),
    ).rejects.toThrow(/Unsupported/);
  });

  it("renders escaped labels, component glyphs, provided circles and usage arrows", async () => {
    const f = fixture();
    f.graph.nodes[0].title = 'A <script> & "quoted"';
    const notation = notationFor(f);
    const geometry = await layoutComponentView(notation);
    const html = renderUmlSvg(notation, geometry);
    const doc = new JSDOM(html).window.document;
    expect(doc.querySelectorAll(".uml-node")).toHaveLength(4);
    expect(doc.querySelectorAll(".uml-ownership")).toHaveLength(1);
    expect(doc.querySelectorAll(".uml-dependency")).toHaveLength(1);
    expect(
      doc.querySelector('[data-uml-element="arcshape:USES"]'),
    ).not.toBeNull();
    expect(
      doc
        .querySelector('[data-uml-element="arcshape:API"]')
        ?.getAttribute("data-uml-role"),
    ).toBe("interface");
    expect(doc.querySelector("script,iframe")).toBeNull();
    expect(
      doc
        .querySelector('[data-uml-element="arcshape:A"]')
        ?.getAttribute("aria-label"),
    ).toContain("<script>");
    expect(
      renderUmlSvg(notation, geometry, { interactive: false }),
    ).not.toContain("data-uml-element");
    const workspace = await renderUmlComponentView(f.view, f.graph, {
      measureLabels: async (labels) => measurements(labels),
      returnRoute: "#/section/05",
    });
    const data = JSON.parse(
      new JSDOM(workspace).window.document.querySelector(
        "[data-diagram-inspector]",
      ).dataset.diagramInspector,
    );
    expect(data.returnRoute).toBe("#/section/05?diagram=arcshape:VIEW");
    expect(data.nodes[q("A")].knowledge[0].id).toBe(q("Q"));
  });
});

describe("UML Markdown markers", () => {
  it("ignores fenced examples and rejects duplicate or malformed markers", () => {
    const f = fixture(),
      resolve = createUmlMarkerResolver(f.graph, f.graph);
    const doc = (body) => ({ file: "section.md", body });
    expect(
      resolve(
        doc("```md\n<!-- arcshape-view: VIEW -->\n```\n"),
        "#/section/05",
      ),
    ).toEqual([]);
    expect(
      resolve(doc("<!-- arcshape-view: VIEW -->\n"), "#/section/05")[0]
        .available,
    ).toBe(true);
    expect(() =>
      resolve(
        doc(
          "<!-- arcshape-view: VIEW -->\n\n<!-- arcshape-view: arcshape:VIEW -->\n",
        ),
        "#/section/05",
      ),
    ).toThrow(/duplicate/);
    expect(() =>
      resolve(doc("<!-- arcshape-view: ??? -->\n"), "#/section/05"),
    ).toThrow(/invalid/);
    expect(() =>
      resolve(
        doc("Before <!-- arcshape-view: VIEW --> after.\n"),
        "#/section/05",
      ),
    ).toThrow(/standalone/);
    expect(() => resolve(doc("<!-- arcshape-view: VIEW -->\n"), "#/")).toThrow(
      /section documents/,
    );
  });

  it("does not publish an incomplete view or expose filtered members", () => {
    const f = fixture();
    const selected = {
      ...f.graph,
      nodes: f.graph.nodes.filter((n) => n.id !== q("API")),
    };
    const resolve = createUmlMarkerResolver(f.graph, selected);
    const result = resolve(
      { file: "section.md", body: "<!-- arcshape-view: VIEW -->\n" },
      "#/section/05",
    );
    expect(result[0].available).toBe(false);
    const excludedView = createUmlMarkerResolver(f.graph, {
      ...selected,
      nodes: selected.nodes.filter((n) => n.id !== q("VIEW")),
    });
    expect(
      excludedView(
        { file: "section.md", body: "<!-- arcshape-view: VIEW -->\n" },
        "#/section/05",
      )[0],
    ).toMatchObject({ available: false, view: undefined });
  });
});

it("publishes return origins only for allowed source units", () => {
  const { graph, view } = fixture();
  const inventory = [
    {
      path: "section.md",
      roles: ["architecture"],
      classification: "untyped-source",
    },
    {
      path: "excluded.md",
      roles: ["architecture"],
      classification: "typed-artifact",
    },
  ];
  const publication = createArchitecturePublication({
    graph: { ...graph, schema: "arcshape/graph-v1", inventory, roots: [] },
    units: [
      { source: "section.md", title: "Section", html: "<p>Section</p>" },
      { source: "excluded.md", title: "Excluded", html: "<p>Excluded</p>" },
    ],
    umlOrigins: new Map([
      [
        view.id,
        new Map([
          ["#/section/05", "section.md"],
          ["#/section/06", "excluded.md"],
        ]),
      ],
    ]),
  });
  expect(
    publication.manifest.nodes.find((node) => node.id === view.id).umlDiagram
      .origins,
  ).toEqual(["#/section/05"]);
});

describe("bounded section-led reading", () => {
  it("retains every parallel connection title for incoming and outgoing peers", () => {
    const { graph } = fixture();
    const first = graph.nodes.find((node) => node.id === q("USES"));
    first.title = "Read prices";
    const second = {
      ...first,
      id: q("USES-SECOND"),
      title: "Reserve stock",
      source: "second.md",
    };
    graph.nodes.push(second);
    graph.edges.push(
      ...graph.edges
        .filter((edge) => edge.from === first.id)
        .map((edge) => ({ ...edge, from: second.id, source: second.source })),
    );
    const before = structuredClone(graph);
    for (const [id, key, peer] of [
      ["A", "depends-on", "B"],
      ["B", "used-by", "A"],
    ]) {
      const groups = projectComponentReading(
        graph.nodes.find((node) => node.id === q(id)),
        graph,
      );
      const items = groups.find((group) => group.key === key).items;
      expect(items).toHaveLength(1);
      expect(items[0].id).toBe(q(peer));
      expect(
        items[0].connections.map(({ id, title, source }) => ({
          id,
          title,
          source,
        })),
      ).toEqual([
        { id: q("USES"), title: "Read prices", source: "USES.md" },
        { id: q("USES-SECOND"), title: "Reserve stock", source: "second.md" },
      ]);
      expect(new Set(items[0].facts.map((fact) => fact.from))).toEqual(
        new Set([first.id, second.id]),
      );
    }
    expect(graph).toEqual(before);
  });
  it("derives provided/used contracts and peers from the real shop without changing its graph", async () => {
    const { graph, diagnostics } = await compileArchitectureGraph(
      "examples/online-store",
    );
    expect(diagnostics).toEqual([]);
    const before = structuredClone(graph);
    const view = graph.nodes.find(
      (node) => node.id === q("VIEW-SHOP-CHECKOUT"),
    );
    const projection = projectUmlComponentView(view, graph);
    const entity = projection.entities[q("BLK-ORDERS")];
    const groups = new Map(
      entity.readingGroups.map((group) => [group.key, group.items]),
    );
    expect(groups.get("provides").map((item) => item.id)).toEqual([
      q("IF-ORDERS"),
    ]);
    expect(
      groups
        .get("uses")
        .map((item) => item.id)
        .sort(),
    ).toEqual(["IF-CATALOG", "IF-ORDER-DATA", "IF-PUBLISH"].map(q).sort());
    expect(
      groups
        .get("depends-on")
        .map((item) => item.id)
        .sort(),
    ).toEqual(["BLK-CATALOG", "BLK-ORDER-DATA", "BLK-BUS"].map(q).sort());
    expect(groups.get("used-by").map((item) => item.id)).toEqual([
      q("BLK-WEB"),
    ]);
    expect(
      groups
        .get("provides")[0]
        .facts.map((fact) => fact.field)
        .sort(),
    ).toEqual(["implements-interfaces", "owner"]);
    for (const group of groups.values())
      for (const item of group) {
        expect(item.facts.length).toBeGreaterThan(0);
        for (const fact of item.facts) {
          expect(fact.source).toMatch(/\.md$/);
          expect(fact.line).toBeGreaterThan(0);
        }
      }
    expect(
      entity.knowledge.find((item) => item.type === "architecture-decision")
        .status,
    ).toBe("proposed");
    expect(graph).toEqual(before);
  }, 30_000);

  it("keeps measured usage labels and canonical providers in normalized geometry", async () => {
    const { view, graph } = fixture();
    const projection = projectUmlComponentView(view, graph);
    const usages = projection.connectors.filter(
      (edge) => edge.kind === "usage",
    );
    const notation = componentNotation(
      projection,
      measurements(projection.elements.map((e) => e.title)),
      measurements(usages.map((edge) => projection.entities[edge.id].title)),
    );
    const geometry = await layoutComponentView(notation);
    const owner = geometry.nodes.find((node) => node.id === q("B"));
    const contract = geometry.nodes.find((node) => node.id === q("API"));
    expect(contract.y + contract.height).toBeLessThan(owner.y);
    const label = geometry.edges.find((edge) => edge.id === q("USES")).label;
    expect(label.width).toBeGreaterThan(0);
    expect(label.height).toBeGreaterThan(0);
    expect(label.x).toBeGreaterThanOrEqual(0);
    expect(label.y).toBeGreaterThanOrEqual(0);
    expect(label.x + label.width).toBeLessThanOrEqual(geometry.width);
    expect(label.y + label.height).toBeLessThanOrEqual(geometry.height);
    const svg = new JSDOM(renderUmlSvg(notation, geometry)).window.document;
    expect(svg.querySelector(".uml-edge-label").textContent).toBe(
      projection.entities[q("USES")].title,
    );
    expect(svg.querySelectorAll(".uml-node")).toHaveLength(
      projection.elements.length,
    );
    expect(geometry.nodes.map((node) => node.id).sort()).toEqual(
      projection.elements.map((node) => node.id).sort(),
    );
    expect(geometry.edges.map((edge) => edge.id).sort()).toEqual(
      projection.connectors.map((edge) => edge.id).sort(),
    );
  });
});

it("distinguishes contract ownership from implementation without inferring provides", () => {
  const owner = {
    id: q("OWNER"),
    title: "Owner",
    type: "building-block",
    metadata: {},
    status: "current",
  };
  const implementation = {
    id: q("IMPLEMENTATION"),
    title: "Implementation",
    type: "building-block",
    metadata: {},
    status: "current",
  };
  const contract = {
    id: q("CONTRACT"),
    title: "Contract",
    type: "interface",
    metadata: {},
    status: "current",
  };
  const graph = {
    nodes: [owner, implementation, contract],
    edges: [
      {
        from: contract.id,
        to: owner.id,
        relation: "owner",
        authored: true,
        source: "contract.md",
        field: "owner",
        line: 8,
      },
      {
        from: implementation.id,
        to: contract.id,
        relation: "implements-interfaces",
        authored: true,
        source: "implementation.md",
        field: "implements-interfaces",
        line: 9,
      },
    ],
  };
  const owned = projectComponentReading(owner, graph);
  expect(owned.map((group) => group.label)).toEqual(["Owns contracts"]);
  expect(owned[0].items[0].facts[0].field).toBe("owner");
  const implemented = projectComponentReading(implementation, graph);
  expect(implemented.map((group) => group.label)).toEqual([
    "Implements contracts",
  ]);
  expect(implemented[0].items[0].facts[0].field).toBe("implements-interfaces");
});

it("reserves ownership routing clearance for six provided interfaces", async () => {
  const notation = notationFor(fixture());
  const iface = notation.elements.find((node) => node.role === "interface");
  const provider = notation.connectors.find(
    (edge) => edge.kind === "provided-interface",
  );
  for (let index = 1; index < 6; index++) {
    const id = iface.id + "-" + index;
    notation.elements.push({ ...iface, id });
    notation.connectors.push({
      ...provider,
      id: provider.id + "-" + index,
      to: id,
    });
  }
  const geometry = await layoutComponentView(notation);
  const nodes = new Map(geometry.nodes.map((node) => [node.id, node]));
  const hits = (a, b, x, y, width, height) => {
    if (Math.abs(a.x - b.x) < 0.01)
      return (
        a.x > x + 0.01 &&
        a.x < x + width - 0.01 &&
        Math.min(Math.max(a.y, b.y), y + height - 0.01) >
          Math.max(Math.min(a.y, b.y), y + 0.01)
      );
    if (Math.abs(a.y - b.y) < 0.01)
      return (
        a.y > y + 0.01 &&
        a.y < y + height - 0.01 &&
        Math.min(Math.max(a.x, b.x), x + width - 0.01) >
          Math.max(Math.min(a.x, b.x), x + 0.01)
      );
    throw new Error("Non-orthogonal route");
  };
  for (const edge of geometry.edges) {
    for (let index = 1; index < edge.points.length; index++) {
      const a = edge.points[index - 1],
        b = edge.points[index];
      for (const element of notation.elements.filter(
        (node) => node.role === "interface",
      )) {
        const box = nodes.get(element.id);
        expect(
          hits(
            a,
            b,
            box.x + element.label.x,
            box.y,
            box.width - element.label.x,
            box.height,
          ),
        ).toBe(false);
      }
    }
  }
});
