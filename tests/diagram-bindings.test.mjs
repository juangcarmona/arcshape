import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveDiagramBindings } from "../packages/cli/src/arc42-site/diagram-bindings.mjs";
import { validateArtifact } from "../packages/cli/src/architecture-artifacts/index.mjs";

const sourcePath = resolve(
  "docs/architecture/05-building-block-view/diagrams/containers.archify.json",
);
const source = await readFile(sourcePath, "utf8");
function fixture(nodes = { cli: "BLK-CLI", maintainer: "STK-MAINTAINER" }) {
  const view = {
    id: "arcshape:VIEW-CLI",
    type: "architecture-view",
    title: "CLI view",
    source: "docs/architecture/05-building-block-view/VIEW-CLI.md",
    metadata: {
      includes: ["BLK-CLI", "STK-MAINTAINER"],
      diagrams: [{ source: "./diagrams/containers.archify.json", nodes }],
    },
  };
  return {
    graph: {
      nodes: [
        view,
        {
          id: "arcshape:BLK-CLI",
          type: "building-block",
          title: "CLI",
          source: "cli.md",
        },
        {
          id: "arcshape:STK-MAINTAINER",
          type: "stakeholder",
          title: "Maintainer",
          source: "maintainer.md",
        },
      ],
    },
    projectRoot: process.cwd(),
    references: [{ sourcePath, source }],
  };
}
describe("authored diagram bindings", () => {
  it("resolves only explicitly bound shapes to members of the owning view", () => {
    const binding = resolveDiagramBindings(fixture()).get(sourcePath);
    expect(binding.viewId).toBe("arcshape:VIEW-CLI");
    expect(binding.nodes.cli).toMatchObject({
      id: "arcshape:BLK-CLI",
      source: "cli.md",
    });
    expect(binding.nodes.maintainer.id).toBe("arcshape:STK-MAINTAINER");
    expect(binding.nodes.provider).toBeUndefined();
  });
  it("rejects unknown shapes, nonmembers, unpublished targets and duplicate owners", () => {
    expect(() =>
      resolveDiagramBindings(fixture({ missing: "BLK-CLI" })),
    ).toThrow(/unknown diagram node/);
    expect(() => resolveDiagramBindings(fixture({ cli: "MISSING" }))).toThrow(
      /published member/,
    );
    const nonmember = fixture();
    nonmember.graph.nodes[0].metadata.includes = ["STK-MAINTAINER"];
    expect(() => resolveDiagramBindings(nonmember)).toThrow(/published member/);
    const duplicate = fixture();
    duplicate.graph.nodes.push({
      ...duplicate.graph.nodes[0],
      id: "arcshape:VIEW-OTHER",
    });
    expect(() => resolveDiagramBindings(duplicate)).toThrow(
      /multiple owning views/,
    );
  });
  it("marks an excluded lifecycle target unavailable without publishing its metadata", () => {
    const input = fixture();
    const fullGraph = input.graph;
    const graph = {
      nodes: fullGraph.nodes.filter((node) => node.id !== "arcshape:BLK-CLI"),
    };
    const binding = resolveDiagramBindings({ ...input, graph, fullGraph }).get(
      sourcePath,
    );
    expect(binding.unavailable).toEqual(["cli"]);
    expect(binding.nodes.cli).toBeUndefined();
    expect(binding.nodes.maintainer.id).toBe("arcshape:STK-MAINTAINER");
  });
  it("rejects unpublished sources rather than reading arbitrary paths", () => {
    const input = fixture();
    input.graph.nodes[0].metadata.diagrams[0].source =
      "./elsewhere.archify.json";
    expect(() => resolveDiagramBindings(input)).toThrow(/not published/);
  });
  it("restricts diagram declarations to views and validates their shape", () => {
    const view = {
      id: "VIEW-CLI",
      type: "architecture-view",
      title: "CLI",
      summary: "CLI view",
      "arc42-section": "05",
      status: "current",
      schema: "arcshape/v1",
      includes: ["BLK-CLI"],
      diagrams: [
        {
          source: "./diagrams/containers.archify.json",
          nodes: { cli: "BLK-CLI" },
        },
      ],
    };
    expect(validateArtifact(view)).toEqual([]);
    expect(
      validateArtifact({
        ...view,
        diagrams: [{ source: "https://example.org/a", nodes: {} }],
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateArtifact({
        ...view,
        type: "building-block",
        responsibility: "Dispatch",
      }).length,
    ).toBeGreaterThan(0);
  });
});
