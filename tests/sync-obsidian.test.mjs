import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fsp from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { runSync } from "../packages/cli/src/bin/sync.mjs";

const originalCwd = process.cwd();
let root;
let vault;
let writeSpy;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "arcshape-obsidian-"));
  vault = join(root, "vault");
  await mkdir(join(root, "docs/architecture"), { recursive: true });
  await mkdir(join(root, "docs/adr"), { recursive: true });
  await mkdir(vault);
  await writeFile(
    join(root, "docs/architecture/README.md"),
    "# Architecture\n\n[ADR](../adr/ADR-0001.md)\n",
  );
  await writeFile(
    join(root, "docs/adr/ADR-0001.md"),
    "# ADR 0001\n\nStatus: Proposed\n",
  );
  process.chdir(root);
  writeSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
});

afterEach(async () => {
  process.chdir(originalCwd);
  writeSpy?.mockRestore();
  await rm(root, { recursive: true, force: true });
});

describe("Obsidian sync", () => {
  it("previews and synchronizes nested Markdown with portable links", async () => {
    const preview = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
      "--dry-run",
    ]);
    expect(preview.exitCode).toBe(0);
    expect(preview.result.created).toContain("adr/ADR-0001.md");

    const target = join(vault, "Architecture", basename(root));
    await expect(
      readFile(join(target, "architecture/README.md"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });

    const synced = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
    ]);
    expect(synced.exitCode).toBe(0);
    expect(
      await readFile(join(target, "architecture/README.md"), "utf8"),
    ).toContain("[ADR](../adr/ADR-0001.md)");
    expect(await readFile(join(target, "architecture/README.md"))).toEqual(
      await readFile(join(root, "docs/architecture/README.md")),
    );
    expect(await readFile(join(target, "adr/ADR-0001.md"), "utf8")).toContain(
      "Status: Proposed",
    );
    expect(await readFile(join(target, "adr/ADR-0001.md"))).toEqual(
      await readFile(join(root, "docs/adr/ADR-0001.md")),
    );
    expect(
      await readFile(join(target, "_arcshape-provenance.md"), "utf8"),
    ).toContain("Source snapshot:");
    const manifest = JSON.parse(
      await readFile(join(target, ".arcshape-sync.json"), "utf8"),
    );
    expect(manifest.version).toBe(1);
    expect(manifest.provenance.version).toBe(1);

    const repeated = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
    ]);
    expect(repeated.exitCode).toBe(0);
    expect(repeated.result.unchanged).toHaveLength(3);
  });

  it("loads a legacy v1 manifest without provenance during a read-only preview", async () => {
    const target = join(vault, "Architecture", basename(root));
    await runSync(["obsidian", "--vault", vault, "--include", "docs/adr"]);
    const manifestPath = join(target, ".arcshape-sync.json");
    const currentManifest = JSON.parse(await readFile(manifestPath, "utf8"));
    const legacyBytes = Buffer.from(
      `${JSON.stringify({ version: 1, files: currentManifest.files }, null, 2)}\n`,
    );
    await writeFile(manifestPath, legacyBytes);

    const preview = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
      "--dry-run",
    ]);

    expect(preview.exitCode).toBe(0);
    expect(preview.result.conflicts).toEqual([]);
    expect(preview.result.unchanged).toHaveLength(3);
    expect(await readFile(manifestPath)).toEqual(legacyBytes);
  });

  it("reports removed sources as orphans without deleting or disowning vault copies", async () => {
    const legacyNotePath = join(root, "docs/adr/legacy-note.md");
    await writeFile(legacyNotePath, "# Legacy note\n\nUntyped source.\n");
    const target = join(vault, "Architecture", basename(root));
    await runSync(["obsidian", "--vault", vault, "--include", "docs/adr"]);

    const orphanPath = "adr/ADR-0001.md";
    const destination = join(target, orphanPath);
    const originalDestinationBytes = await readFile(destination);
    const manifestPath = join(target, ".arcshape-sync.json");
    const originalManifest = JSON.parse(await readFile(manifestPath, "utf8"));
    const originalOwnedDigest = originalManifest.files[orphanPath];
    expect(originalOwnedDigest).toMatch(/^sha256:[a-f0-9]{64}$/);

    await rm(join(root, "docs/adr/ADR-0001.md"));
    const result = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
    ]);

    expect(result.exitCode).toBe(0);
    expect(result.result.orphaned).toContain(orphanPath);
    expect(await readFile(destination)).toEqual(originalDestinationBytes);
    const nextManifest = JSON.parse(await readFile(manifestPath, "utf8"));
    expect(nextManifest.files[orphanPath]).toBe(originalOwnedDigest);
    expect(await readFile(join(target, "adr/legacy-note.md"), "utf8")).toBe(
      "# Legacy note\n\nUntyped source.\n",
    );
  });

  it("updates only managed copies and reports vault edits as conflicts", async () => {
    const target = join(vault, "Architecture", basename(root));
    await runSync(["obsidian", "--vault", vault, "--include", "docs/adr"]);
    await writeFile(
      join(root, "docs/adr/ADR-0001.md"),
      "# ADR 0001\n\nStatus: Accepted\n",
    );
    const updated = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
    ]);
    expect(updated.exitCode).toBe(0);
    expect(updated.result.updated).toContain("adr/ADR-0001.md");

    await writeFile(join(target, "adr/ADR-0001.md"), "Vault authored\n");
    await writeFile(
      join(root, "docs/adr/ADR-0001.md"),
      "# ADR 0001\n\nStatus: Superseded\n",
    );
    const conflict = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      "docs/adr",
    ]);
    expect(conflict.exitCode).toBe(1);
    expect(conflict.result.conflicts).toContainEqual(
      expect.objectContaining({ path: "adr/ADR-0001.md" }),
    );
    expect(await readFile(join(target, "adr/ADR-0001.md"), "utf8")).toBe(
      "Vault authored\n",
    );
  });

  it("preserves a concurrent vault edit and leaves later targets and ownership unchanged", async () => {
    const target = join(vault, "Architecture", basename(root));
    const readme = join(target, "architecture/README.md");
    const sidecar = join(target, "_arcshape-provenance.md");
    const manifestPath = join(target, ".arcshape-sync.json");
    await runSync(["obsidian", "--vault", vault, "--include", "docs/adr"]);
    const previousSidecar = await readFile(sidecar);
    const previousManifest = await readFile(manifestPath);
    await writeFile(
      join(root, "docs/architecture/README.md"),
      "# Updated canonical architecture\n",
    );

    const originalWriteFile = fsp.writeFile;
    let injected = false;
    fsp.writeFile = async (path, data, ...args) => {
      const result = await originalWriteFile(path, data, ...args);
      if (!injected && String(path).includes(".arcshape-sync-stage-")) {
        injected = true;
        await originalWriteFile(readme, "# Concurrent custom vault edit\n");
      }
      return result;
    };
    syncBuiltinESMExports();
    try {
      const result = await runSync([
        "obsidian",
        "--vault",
        vault,
        "--include",
        "docs/adr",
      ]);
      expect(result.exitCode).toBe(1);
      expect(result.result.conflicts).toContainEqual(
        expect.objectContaining({ path: "docs/architecture/README.md" }),
      );
      expect(await readFile(readme, "utf8")).toBe(
        "# Concurrent custom vault edit\n",
      );
      expect(await readFile(sidecar)).toEqual(previousSidecar);
      expect(await readFile(manifestPath)).toEqual(previousManifest);
      expect(result.result.created).toEqual([]);
      expect(result.result.updated).toEqual([]);
      expect(result.result.orphaned).toEqual([]);
    } finally {
      fsp.writeFile = originalWriteFile;
      syncBuiltinESMExports();
    }
  });

  it("requires an existing selected vault", async () => {
    await expect(
      runSync(["obsidian", "--vault", join(root, "missing")]),
    ).rejects.toThrow("Obsidian vault directory does not exist");
  });
});
