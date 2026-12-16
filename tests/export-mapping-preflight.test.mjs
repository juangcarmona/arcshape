import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { runSync } from "../packages/cli/src/bin/sync.mjs";

const originalCwd = process.cwd();
let root;
let vault;
let target;
let writeSpy;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "arcshape-export-mapping-"));
  vault = join(root, "vault");
  target = join(vault, "Architecture", basename(root));
  await mkdir(join(root, "docs/architecture"), { recursive: true });
  await mkdir(vault);
  await writeFile(
    join(root, "docs/architecture/README.md"),
    "# Architecture\n\nCanonical overview.\n",
  );
  process.chdir(root);
  writeSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
});

afterEach(async () => {
  process.chdir(originalCwd);
  writeSpy?.mockRestore();
  await rm(root, { recursive: true, force: true });
});

describe("export mapping preflight", () => {
  it("rejects an authored sidecar path collision before creating the target", async () => {
    await writeFile(
      join(root, "docs/architecture/_arcshape-provenance.md"),
      "# Authored note\n",
    );

    const result = await runSync(["obsidian", "--vault", vault]);

    expect(result.exitCode).toBe(1);
    expect(result.result.conflicts).toContainEqual(
      expect.objectContaining({
        path: "_arcshape-provenance.md",
        reason: "generated provenance sidecar collides with an authored source",
      }),
    );
    await expect(readdir(target)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await listFiles(vault)).toEqual([]);
  });

  it("rejects a repository-escaping include before writing to the vault", async () => {
    await expect(
      runSync([
        "obsidian",
        "--vault",
        vault,
        "--include",
        "../outside/guide.md",
      ]),
    ).rejects.toMatchObject({
      code: "SCOPE_INVALID",
      diagnostics: expect.arrayContaining([
        expect.objectContaining({ code: "SOURCE_SCOPE_ESCAPE" }),
      ]),
    });

    expect(await listFiles(vault)).toEqual([]);
  });

  it("preserves established destinations when an include would remap them", async () => {
    const initial = await runSync(["obsidian", "--vault", vault]);
    expect(initial.exitCode).toBe(0);
    expect(initial.result.created).toContain("README.md");
    const manifestPath = join(target, ".arcshape-sync.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    expect(manifest.provenance.mappings).toContainEqual({
      source: "docs/architecture/README.md",
      destination: "README.md",
      identity: "docs/architecture/README.md",
    });

    const initialFiles = await snapshot(target);
    await mkdir(join(root, "docs/extra"), { recursive: true });
    await writeFile(join(root, "docs/extra/technical-note.md"), "# Note\n");

    const expanded = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/extra",
    ]);

    expect(expanded.exitCode).toBe(1);
    expect(expanded.result.conflicts).toContainEqual(
      expect.objectContaining({
        path: "docs/architecture/README.md",
        reason: expect.stringContaining(
          "explicit include changes the existing destination mapping",
        ),
      }),
    );
    expect(expanded.result.created).toEqual([]);
    expect(expanded.result.updated).toEqual([]);
    expect(await snapshot(target)).toEqual(initialFiles);
    await expect(
      readFile(join(target, "architecture/README.md")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("reports ambiguous remapping from an older v1 manifest before writes", async () => {
    const initial = await runSync(["obsidian", "--vault", vault]);
    expect(initial.exitCode).toBe(0);

    const manifestPath = join(target, ".arcshape-sync.json");
    const legacyManifest = JSON.parse(await readFile(manifestPath, "utf8"));
    delete legacyManifest.provenance.mappings;
    await writeFile(
      manifestPath,
      `${JSON.stringify(legacyManifest, null, 2)}\n`,
    );
    const before = await snapshot(target);

    await mkdir(join(root, "docs/extra"), { recursive: true });
    await writeFile(join(root, "docs/extra/technical-note.md"), "# Note\n");
    const result = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/extra",
    ]);

    expect(result.exitCode).toBe(1);
    expect(result.result.conflicts).toContainEqual(
      expect.objectContaining({
        path: "docs/architecture/README.md",
        reason: expect.stringContaining(
          "legacy destination mapping ambiguous with README.md",
        ),
      }),
    );
    expect(await snapshot(target)).toEqual(before);
  });

  it("rejects malformed optional mapping metadata without changing the vault", async () => {
    const initial = await runSync(["obsidian", "--vault", vault]);
    expect(initial.exitCode).toBe(0);

    const manifestPath = join(target, ".arcshape-sync.json");
    const originalManifest = await readFile(manifestPath);
    const malformedManifest = JSON.parse(originalManifest.toString("utf8"));
    malformedManifest.provenance.mappings = { unexpected: "object" };
    await writeFile(
      manifestPath,
      `${JSON.stringify(malformedManifest, null, 2)}\n`,
    );
    const before = await snapshot(target);

    await expect(runSync(["obsidian", "--vault", vault])).rejects.toThrow(
      "cannot read sync manifest: manifest provenance mappings are invalid",
    );

    expect(await snapshot(target)).toEqual(before);
    await writeFile(manifestPath, originalManifest);
    const recovered = await runSync(["obsidian", "--vault", vault]);
    expect(recovered.exitCode).toBe(0);
    expect(recovered.result.conflicts).toEqual([]);
  });

  it("keeps literal escaped characters in allowed supplementary paths", async () => {
    await mkdir(join(root, "docs/extra"), { recursive: true });
    const sourcePath = "docs/extra/guide %2F [draft].md";
    const contents = Buffer.from("# Draft guide\n\nLiteral path.\n");
    await writeFile(join(root, sourcePath), contents);

    const result = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      sourcePath,
    ]);

    expect(result.exitCode).toBe(0);
    expect(result.result.created).toContain("extra/guide %2F [draft].md");
    expect(await readFile(join(target, "extra/guide %2F [draft].md"))).toEqual(
      contents,
    );
  });

  it("rejects a target path outside the vault before touching existing files", async () => {
    const existing = join(vault, "keep.md");
    await writeFile(existing, "Vault-owned file.\n");

    await expect(
      runSync(["obsidian", "--vault", vault, "--path", "../outside"]),
    ).rejects.toThrow("--path must select a child directory inside the vault");

    expect(await readFile(existing, "utf8")).toBe("Vault-owned file.\n");
    expect(await listFiles(vault)).toEqual(["keep.md"]);
  });
});

async function snapshot(path) {
  return Promise.all(
    (await listFiles(path)).map(async (relativePath) => [
      relativePath,
      await readFile(join(path, relativePath)),
    ]),
  );
}

async function listFiles(path, prefix = "") {
  const entries = await readdir(path, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    const absolutePath = join(path, entry.name);
    if (entry.isDirectory())
      files.push(...(await listFiles(absolutePath, relativePath)));
    else files.push(relativePath);
  }
  return files.sort();
}
