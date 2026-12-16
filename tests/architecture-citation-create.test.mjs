import { describe, expect, it, vi } from "vitest";
import * as fsPromises from "node:fs/promises";
import {
  mkdtemp,
  mkdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createArchitectureCitation } from "../packages/cli/src/architecture-artifacts/citations/create.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, stat: vi.fn(actual.stat) };
});

const artifact = (id, title = id) =>
  `---\nid: ${id}\ntype: context-definition\ntitle: ${JSON.stringify(title)}\nsummary: ${id} summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: ${id} definition\n---\nBody ${id}\n`;

async function fixture() {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), "arcshape-citation-create-")),
  );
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

  it("retries when the target changes during optional consumer validation", async () => {
    const root = await fixture();
    const targetPath = join(
      root,
      "docs/architecture/01-introduction/target.md",
    );
    const consumerPath = join(root, "docs/proposals/existing.md");
    await mkdir(join(root, "docs/proposals"), { recursive: true });
    await writeFile(consumerPath, "Existing consumer\n");
    const changed = artifact("IF-TARGET", "Changed after first read");
    // Synchronize a real repository write at the optional-consumer stat
    // boundary; graph compilation and target reads remain real filesystem I/O.
    const originalStat = fsPromises.stat.getMockImplementation();
    let injected = false;
    fsPromises.stat.mockImplementation(async (path, ...args) => {
      if (!injected && String(path) === consumerPath) {
        injected = true;
        await writeFile(targetPath, changed);
      }
      return originalStat(path, ...args);
    });
    try {
      const result = await createArchitectureCitation({
        root,
        id: "IF-TARGET",
        consumer: "docs/proposals/existing.md",
      });
      expect(injected).toBe(true);
      expect(result).toMatchObject({
        ok: true,
        digest: computeArchitectureDigestV1(Buffer.from(changed)),
      });
    } finally {
      fsPromises.stat.mockReset().mockImplementation(originalStat);
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns SOURCE_CHANGED after a second target drift during consumer validation", async () => {
    const root = await fixture();
    const targetPath = join(
      root,
      "docs/architecture/01-introduction/target.md",
    );
    const consumerPath = join(root, "docs/proposals/existing.md");
    await mkdir(join(root, "docs/proposals"), { recursive: true });
    await writeFile(consumerPath, "Existing consumer\n");
    const originalStat = fsPromises.stat.getMockImplementation();
    let injections = 0;
    fsPromises.stat.mockImplementation(async (path, ...args) => {
      if (String(path) === consumerPath && injections < 2) {
        injections += 1;
        await writeFile(
          targetPath,
          artifact("IF-TARGET", `Changed during attempt ${injections}`),
        );
      }
      return originalStat(path, ...args);
    });
    try {
      const result = await createArchitectureCitation({
        root,
        id: "IF-TARGET",
        consumer: "docs/proposals/existing.md",
      });
      expect(injections).toBe(2);
      expect(result.ok).toBe(false);
      expect(result.diagnostics[0].code).toBe("SOURCE_CHANGED");
      expect(result).not.toHaveProperty("marker");
    } finally {
      fsPromises.stat.mockReset().mockImplementation(originalStat);
      await rm(root, { recursive: true, force: true });
    }
  });
});
