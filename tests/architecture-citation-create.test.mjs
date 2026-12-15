import { describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createArchitectureCitation } from "../packages/cli/src/architecture-artifacts/citations/create.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";

const artifact = (id, title = id) =>
  `---\nid: ${id}\ntype: context-definition\ntitle: ${JSON.stringify(title)}\nsummary: ${id} summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: ${id} definition\n---\nBody ${id}\n`;

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-citation-create-"));
  await mkdir(join(root, "docs/architecture/01-introduction"), {
    recursive: true,
  });
  await writeFile(
    join(root, "docs/architecture/01-introduction/target.md"),
    artifact("IF-TARGET", "[Target] *Title*"),
  );
  return root;
}

describe("architecture citation creation", () => {
  it("creates a stdout-ready pin from exact target bytes without writing files", async () => {
    const root = await fixture();
    try {
      const source = await readFile(
        join(root, "docs/architecture/01-introduction/target.md"),
      );
      const before = await readFile(
        join(root, "docs/architecture/01-introduction/target.md"),
      );
      const result = await createArchitectureCitation({
        root,
        id: "IF-TARGET",
        consumer: "docs/proposals/new-consumer.md",
      });
      expect(result).toMatchObject({
        ok: true,
        targetId: "arcshape:IF-TARGET",
        targetPath: "docs/architecture/01-introduction/target.md",
        targetStatus: "proposed",
        digest: computeArchitectureDigestV1(source),
        navigation:
          "[\\[Target\\] \\*Title\\*](<../architecture/01-introduction/target.md>)",
      });
      expect(result.marker).toBe(
        `<!-- arcshape:cite id="IF-TARGET" hash="${computeArchitectureDigestV1(source)}" -->`,
      );
      expect(result.text).toBe(`${result.navigation}\n${result.marker}`);
      expect(
        await readFile(
          join(root, "docs/architecture/01-introduction/target.md"),
        ),
      ).toEqual(before);
      await expect(
        readFile(join(root, "docs/proposals/new-consumer.md")),
      ).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("fails without a success pin for missing, invalid, or out-of-scope targets/consumers", async () => {
    const root = await fixture();
    try {
      const missing = await createArchitectureCitation({
        root,
        id: "IF-ABSENT",
      });
      expect(missing.ok).toBe(false);
      expect(missing.diagnostics[0].code).toBe("TARGET_MISSING");
      expect(missing).not.toHaveProperty("marker");

      const invalid = await createArchitectureCitation({
        root,
        id: "../outside",
      });
      expect(invalid.diagnostics[0].code).toBe("INVALID_ID");

      const outside = await createArchitectureCitation({
        root,
        id: "IF-TARGET",
        consumer: "private/consumer.md",
      });
      expect(outside.diagnostics[0].code).toBe("CONSUMER_PATH_OUT_OF_SCOPE");

      const traversal = await createArchitectureCitation({
        root,
        id: "IF-TARGET",
        consumer: "docs/../private.md",
      });
      expect(traversal.diagnostics[0].code).toBe("CONSUMER_PATH_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects invalid UTF-8 before creating a pin", async () => {
    const root = await fixture();
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/target.md"),
        Buffer.from([0xff, 0xfe]),
      );
      const result = await createArchitectureCitation({
        root,
        id: "IF-TARGET",
      });
      expect(result.ok).toBe(false);
      expect(result.diagnostics[0].code).toBe("TARGET_ENCODING_INVALID");
      expect(result).not.toHaveProperty("marker");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
