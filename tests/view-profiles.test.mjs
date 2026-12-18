import { describe, expect, it } from "vitest";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as yaml from "js-yaml";
import {
  validateArtifact,
  validateRelationships,
} from "../packages/cli/src/architecture-artifacts/index.mjs";
import {
  compileArchitectureGraph,
  selectArchitectureLifecycle,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { createArchitecturePublication } from "../packages/cli/src/arc42-site/publication.mjs";

const block = (id, parent) => ({
  id,
  type: "building-block",
  title: id,
  summary: id,
  "arc42-section": "05",
  status: "current",
  schema: "arcshape/v1",
  responsibility: id,
  ...(parent ? { "part-of": parent } : {}),
});
const view = (id, level, scope, includes, refines) => ({
  id,
  type: "architecture-view",
  title: id,
  summary: id,
  "arc42-section": "05",
  status: "current",
  schema: "arcshape/v1",
  includes,
  "view-profile": {
    purpose: `Describe ${id}`,
    perspective: "static",
    scope,
    "c4-level": level,
  },
  ...(refines ? { refines } : {}),
});
const fixture = () => [
  block("SYSTEM"),
  block("APP", "SYSTEM"),
  block("MODULE", "APP"),
  view("CONTEXT", "context", "SYSTEM", ["SYSTEM"]),
  view("CONTAINERS", "container", "SYSTEM", ["APP"], "CONTEXT"),
  view("COMPONENTS", "component", "APP", ["MODULE"], "CONTAINERS"),
];
const codes = (items) =>
  validateRelationships(items).map((issue) => issue.code);

describe("declared view profiles", () => {
  it("keeps legacy views valid and rejects malformed profiles", () => {
    const current = fixture()[3];
    const { "view-profile": profile, ...legacy } = current;
    expect(validateArtifact(legacy)).toEqual([]);
    expect(validateArtifact(current)).toEqual([]);
    for (const changed of [
      { purpose: "  " },
      { perspective: "runtime" },
      { "c4-level": "unknown" },
      { scope: "../file" },
      { extra: true },
    ])
      expect(
        validateArtifact({
          ...current,
          "view-profile": { ...profile, ...changed },
        }).length,
      ).toBeGreaterThan(0);
  });
  it("requires resolved scope kinds and explicit adjacent composition", () => {
    expect(codes(fixture())).toEqual([]);
    const missing = fixture();
    missing[3]["view-profile"].scope = "MISSING";
    expect(codes(missing)).toContain("RELATIONSHIP_TARGET_MISSING");
    const wrongKind = fixture();
    wrongKind[3]["view-profile"].scope = "CONTEXT";
    expect(codes(wrongKind)).toContain("RELATIONSHIP_TARGET_KIND_INVALID");
    const sibling = fixture();
    sibling[1]["part-of"] = undefined;
    expect(codes(sibling)).toContain("C4_REFINEMENT_INVALID");
    const missingMember = fixture();
    missingMember[4].includes = [];
    expect(codes(missingMember)).toContain("C4_REFINEMENT_INVALID");
    const skipped = fixture();
    skipped[5].refines = "CONTEXT";
    expect(codes(skipped)).toContain("C4_REFINEMENT_INVALID");
    const generic = fixture();
    delete generic[5]["view-profile"]["c4-level"];
    expect(codes(generic)).toContain("C4_REFINEMENT_INVALID");
  });
  it("rejects self, cycles, and duplicate aliases in related views", () => {
    const cyclic = fixture();
    cyclic[3].refines = "COMPONENTS";
    expect(codes(cyclic)).toContain("VIEW_REFINEMENT_CYCLE");
    const self = fixture();
    self[3]["related-views"] = ["CONTEXT"];
    expect(codes(self)).toContain("RELATIONSHIP_SELF_REFERENCE");
    const duplicate = fixture();
    duplicate[3]["related-views"] = ["CONTAINERS", "arcshape:CONTAINERS"];
    expect(codes(duplicate)).toContain("VIEW_REFERENCE_DUPLICATE");
    const malformed = fixture();
    malformed[4].includes = "APP";
    expect(() => validateRelationships(malformed)).not.toThrow();
  });
  it("supports an explicitly composed code scope and separate perspectives", () => {
    const items = fixture();
    items[4]["view-profile"].scope = "arcshape:SYSTEM";
    items[5].refines = "arcshape:CONTAINERS";
    items.push(view("CODE", "code", "MODULE", [], "COMPONENTS"));
    items.push({
      ...view("RUNTIME", undefined, "APP", ["MODULE"]),
      "view-profile": {
        purpose: "Observe runtime",
        perspective: "runtime",
        scope: "APP",
      },
      "related-views": ["COMPONENTS"],
    });
    items.push({
      ...view("DEPLOYMENT", undefined, "APP", ["MODULE"]),
      "view-profile": {
        purpose: "Observe deployment",
        perspective: "deployment",
        scope: "APP",
      },
    });
    expect(codes(items)).toEqual([]);
    items[7].refines = "COMPONENTS";
    expect(codes(items)).toContain("C4_REFINEMENT_INVALID");
  });
  it("publishes authored scope and refinement edges with derived inverses and preserves filtered targets", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-view-profile-"));
    try {
      const folder = join(root, "docs/architecture/05-building-block-view");
      await mkdir(folder, { recursive: true });
      const artifacts = fixture();
      artifacts[3].status = "proposed";
      artifacts[5]["related-views"] = ["RUNTIME"];
      artifacts.push({
        ...view("RUNTIME", undefined, "APP", ["MODULE"]),
        "view-profile": {
          purpose: "Observe runtime",
          perspective: "runtime",
          scope: "APP",
        },
      });
      for (const item of artifacts)
        await writeFile(
          join(folder, item.id + ".md"),
          `---\n${yaml.dump(item)}---\n# ${item.title}\n`,
        );
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.edges).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            from: "arcshape:COMPONENTS",
            to: "arcshape:APP",
            relation: "view-scope",
            field: "view-profile.scope",
            source: "docs/architecture/05-building-block-view/COMPONENTS.md",
            line: expect.any(Number),
            authored: true,
          }),
          expect.objectContaining({
            from: "arcshape:APP",
            to: "arcshape:COMPONENTS",
            relation: "scoped-views",
            authored: false,
          }),
          expect.objectContaining({
            from: "arcshape:CONTAINERS",
            to: "arcshape:COMPONENTS",
            relation: "refined-by",
            authored: false,
          }),
          expect.objectContaining({
            from: "arcshape:RUNTIME",
            to: "arcshape:COMPONENTS",
            relation: "related-view-from",
            authored: false,
          }),
        ]),
      );
      const selected = selectArchitectureLifecycle(graph, {
        statuses: ["current"],
      }).graph;
      const { manifest } = createArchitecturePublication({ graph: selected });
      expect(
        manifest.nodes.find((node) => node.id === "arcshape:COMPONENTS")
          .viewProfile,
      ).toEqual({
        purpose: "Describe COMPONENTS",
        perspective: "static",
        scope: "arcshape:APP",
        c4Level: "component",
      });
      expect(
        manifest.nodes.some((node) => node.id === "arcshape:CONTEXT"),
      ).toBe(false);
      expect(manifest.edges).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            from: "arcshape:CONTAINERS",
            to: "arcshape:CONTEXT",
            relation: "refines",
          }),
        ]),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
