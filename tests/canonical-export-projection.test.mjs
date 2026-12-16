import { describe, expect, it } from "vitest";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCanonicalExportProjection } from "../packages/cli/src/arc42-site/export-projection.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-export-projection-"));
  await mkdir(join(root, "docs/architecture/proposals"), { recursive: true });
  await mkdir(join(root, "docs/adr"), { recursive: true });
  await mkdir(join(root, ".arcshape/cache"), { recursive: true });
  await writeFile(
    join(root, "docs/architecture/README.md"),
    "# Architecture\n",
  );
  await writeFile(join(root, "docs/adr/ADR-0001.md"), "# Decision\n");
  await writeFile(join(root, "docs/adr/sibling.md"), "# Sibling\n");
  await writeFile(
    join(root, "docs/architecture/proposals/draft.md"),
    "# Unselected proposal\n",
  );
  await writeFile(join(root, ".arcshape/cache/private.md"), "# Cache\n");
  return root;
}

describe("canonical export projection", () => {
  it("keeps file includes exact and reports excluded private selections", async () => {
    const root = await fixture();
    try {
      const projection = await createCanonicalExportProjection({
        root,
        includes: ["docs/adr/ADR-0001.md"],
      });
      const defaultProjection = await createCanonicalExportProjection({ root });
      expect(projection.sourceFingerprint).not.toBe(
        defaultProjection.sourceFingerprint,
      );
      expect(projection.units.map(({ source }) => source)).toContain(
        "docs/adr/ADR-0001.md",
      );
      expect(projection.units.map(({ source }) => source)).not.toContain(
        "docs/adr/sibling.md",
      );
      expect(projection.includeSelections).toEqual([
        expect.objectContaining({
          path: "docs/adr/ADR-0001.md",
          kind: "file",
          state: "selected",
        }),
      ]);
      expect(projection.scope.consumerRoots).not.toContain(".");

      const excludedRoot = await createCanonicalExportProjection({
        root,
        includes: [".arcshape/cache"],
      });
      expect(excludedRoot.units.map(({ source }) => source)).not.toContain(
        ".arcshape/cache/private.md",
      );
      expect(excludedRoot.blockedIncludes).toContainEqual(
        expect.objectContaining({ path: ".arcshape/cache", state: "blocked" }),
      );

      const partial = await createCanonicalExportProjection({
        root,
        includes: ["docs"],
      });
      expect(partial.units.map(({ source }) => source)).not.toContain(
        "docs/architecture/proposals/draft.md",
      );
      expect(partial.blockedIncludes).toContainEqual(
        expect.objectContaining({
          path: "docs",
          state: "partially-blocked",
          blocked: ["docs/architecture/proposals"],
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("retries once when a selected source changes during projection", async () => {
    const root = await fixture();
    try {
      let reads = 0;
      let changed = false;
      const projection = await createCanonicalExportProjection({
        root,
        includes: ["docs/adr/ADR-0001.md"],
        afterSourceRead: async (source) => {
          if (source !== "docs/adr/ADR-0001.md") return;
          reads += 1;
          if (!changed) {
            changed = true;
            await writeFile(join(root, source), "# Changed decision\n");
          }
        },
      });
      expect(reads).toBeGreaterThanOrEqual(2);
      expect(
        projection.units
          .find(({ source }) => source === "docs/adr/ADR-0001.md")
          .bytes.toString(),
      ).toBe("# Changed decision\n");
      expect(
        (await readFile(join(root, "docs/adr/ADR-0001.md"))).toString(),
      ).toBe("# Changed decision\n");
      expect((await projection.verifyFresh()).fresh).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("retains native current, stale and unresolved citation observations", async () => {
    const root = await fixture();
    const target = `---\nid: IF-STATE\ntype: context-definition\ntitle: State\nsummary: State fixture\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Current state\n---\nBody\n`;
    try {
      await mkdir(join(root, "docs/architecture/01-introduction"), {
        recursive: true,
      });
      await writeFile(
        join(root, "docs/architecture/01-introduction/IF-STATE.md"),
        target,
      );
      const digest = computeArchitectureDigestV1(Buffer.from(target));
      const consumerPath = "docs/adr/ADR-0001.md";
      const consumer = join(root, consumerPath);
      await writeFile(
        consumer,
        `[State](<../architecture/01-introduction/IF-STATE.md>)\n<!-- arcshape:cite id="IF-STATE" hash="${digest}" -->\n`,
      );
      const current = await createCanonicalExportProjection({
        root,
        includes: [consumerPath],
      });
      expect(current.observations.get(consumerPath).native).toMatchObject({
        state: "current",
        checked: 1,
      });
      expect(
        current.observations.get(consumerPath).native.citations[0],
      ).toMatchObject({
        status: "current",
        navigationStatus: "current",
      });

      await writeFile(
        consumer,
        `[Moved](<../architecture/01-introduction/moved.md>)\n<!-- arcshape:cite id="IF-STATE" hash="sha256-v1:${"0".repeat(64)}" -->\n`,
      );
      const stale = await createCanonicalExportProjection({
        root,
        includes: [consumerPath],
      });
      expect(
        stale.observations.get(consumerPath).native.citations[0],
      ).toMatchObject({
        status: "stale",
        navigationStatus: "stale",
      });

      await writeFile(
        consumer,
        `<!-- arcshape:cite id="IF-MISSING" hash="${digest}" -->\n`,
      );
      const unresolved = await createCanonicalExportProjection({
        root,
        includes: [consumerPath],
      });
      expect(
        unresolved.observations.get(consumerPath).native.citations[0],
      ).toMatchObject({
        status: "missing",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
