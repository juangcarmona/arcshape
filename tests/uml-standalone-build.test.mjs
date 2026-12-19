import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readdir, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

async function files(root) {
  const found = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) found.push(...(await files(path)));
    else found.push(path);
  }
  return found;
}

describe("Archify-independent UML publication", () => {
  it("builds real architecture without vendored assets and ships no legacy viewer", async () => {
    const staging = await mkdtemp(join(tmpdir(), "arcshape-uml-no-vendor-"));
    try {
      const pkg = join(staging, "package");
      const site = join(staging, "site");
      await cp(resolve("packages/cli"), pkg, {
        recursive: true,
        filter: (path) => !path.includes(`${sep}assets${sep}archify`),
      });
      await symlink(
        resolve("node_modules"),
        join(staging, "node_modules"),
        "dir",
      );
      const assets = (await files(resolve("docs/architecture"))).filter(
        (path) => path.includes(`${sep}diagrams${sep}`),
      );
      const before = await Promise.all(assets.map((path) => readFile(path)));
      const output = execFileSync(
        process.execPath,
        [
          join(pkg, "src/bin/arcshape.mjs"),
          "site",
          "build",
          "--diagram-engine",
          "uml",
          "--format",
          "interactive",
          "--out",
          site,
        ],
        { cwd: process.cwd(), encoding: "utf8", timeout: 60_000 },
      );
      expect(output).toContain("interactive site written");
      const generated = await files(site);
      expect(
        generated.some((path) => path.includes(`${sep}diagrams${sep}`)),
      ).toBe(false);
      const text = (
        await Promise.all(
          generated
            .filter((path) => /\.(html|js)$/.test(path))
            .map((path) => readFile(path, "utf8")),
        )
      ).join("\n");
      expect(text).toContain("data-uml-diagram");
      expect(text).not.toContain("window.Archify");
      expect(text).not.toContain("data-native-frame");
      const after = await Promise.all(assets.map((path) => readFile(path)));
      expect(after).toEqual(before);
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }, 90_000);
});
