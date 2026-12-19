import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { compileArchitectureGraph } from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { projectUmlComponentView } from "../packages/cli/src/arc42-site/uml-projection.mjs";

describe("canonical online-store example", () => {
  it("resolves both Component views from shared Markdown identities", async () => {
    const { graph, diagnostics } = await compileArchitectureGraph(
      resolve("examples/online-store"),
    );
    expect(diagnostics).toEqual([]);
    const views = ["VIEW-SHOP-COMPONENTS", "VIEW-SHOP-PERSISTENCE"].map((id) =>
      graph.nodes.find((n) => n.id === `arcshape:${id}`),
    );
    const projections = views.map((view) =>
      projectUmlComponentView(view, graph),
    );
    const orders = projections.map((p) =>
      p.elements.find((e) => e.id === "arcshape:BLK-ORDERS"),
    );
    expect(orders[0].source).toEqual(orders[1].source);
    expect(orders[0].sourceDigest).toEqual(orders[1].sourceDigest);
    expect(orders[0].source).toContain("BLK-ORDERS.md");
    expect(views.every((v) => !v.metadata["view-profile"]["c4-level"])).toBe(
      true,
    );
    expect(
      graph.nodes.find((n) => n.id === "arcshape:ADR-SHOP-0001").status,
    ).toBe("proposed");
  });
});
