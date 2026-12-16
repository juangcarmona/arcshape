import { execFile } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

const execFileAsync = promisify(execFile);
const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../packages/cli",
);
const repositoryRoot = resolve(packageRoot, "../..");
const temporaryDirectories = [];
const originalEmail = process.env.CONFLUENCE_EMAIL;
const originalToken = process.env.CONFLUENCE_API_TOKEN;

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (originalEmail === undefined) delete process.env.CONFLUENCE_EMAIL;
  else process.env.CONFLUENCE_EMAIL = originalEmail;
  if (originalToken === undefined) delete process.env.CONFLUENCE_API_TOKEN;
  else process.env.CONFLUENCE_API_TOKEN = originalToken;
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("packed export compatibility", () => {
  it("preserves legacy, mixed and F-CORE sources in local vaults and mocked Confluence", async () => {
    const npmCli = process.env.npm_execpath;
    expect(npmCli, "run this test with npm test").toBeTruthy();

    const sandbox = await mkdtemp(join(tmpdir(), "arcshape-141-packed-"));
    temporaryDirectories.push(sandbox);
    const tarballs = join(sandbox, "tarballs");
    const packageDirectory = join(sandbox, "node_modules", "@arcshape", "cli");
    await mkdir(tarballs, { recursive: true });
    await mkdir(packageDirectory, { recursive: true });
    const packed = await execFileAsync(
      process.execPath,
      [
        npmCli,
        "pack",
        "--json",
        "--silent",
        "--ignore-scripts",
        "--pack-destination",
        tarballs,
      ],
      { cwd: packageRoot, encoding: "utf8", timeout: 120_000 },
    );
    const tarballName = JSON.parse(packed.stdout)[0].filename;
    await execFileAsync(
      "tar",
      [
        "-xzf",
        join(tarballs, tarballName),
        "-C",
        packageDirectory,
        "--strip-components=1",
      ],
      { encoding: "utf8", timeout: 30_000 },
    );
    await symlink(
      join(repositoryRoot, "node_modules"),
      join(packageDirectory, "node_modules"),
      "dir",
    );
    const packedSync = await import(
      pathToFileURL(join(packageDirectory, "src/bin/sync.mjs"))
    );
    const packedConfluence = await import(
      pathToFileURL(join(packageDirectory, "src/bin/confluence.mjs"))
    );
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);

    for (const shape of ["F-LEGACY", "F-MIXED", "F-CORE"]) {
      const fixture = join(sandbox, shape.toLowerCase());
      await seedFixture(fixture, shape);
      const architecture = join(fixture, "docs/architecture");
      const consumerPath = join(fixture, "docs/consumer-notes/decision.md");
      await mkdir(dirname(consumerPath), { recursive: true });
      await writeFile(
        consumerPath,
        "# Consumer decision note\n\nconsumer-body-secret\n",
      );
      const consumerBytes = await readFile(consumerPath);
      const sourceFiles = await markdownFiles(architecture);
      const sourceBytes = new Map(
        await Promise.all(
          sourceFiles.map(async (path) => [
            path,
            await readFile(join(architecture, path)),
          ]),
        ),
      );
      const assertArchitectureUnchanged = async (after) => {
        const currentFiles = await markdownFiles(architecture);
        expect(
          currentFiles,
          `${shape} architecture inventory ${after}`,
        ).toEqual(sourceFiles);
        for (const source of sourceFiles) {
          expect(
            await readFile(join(architecture, source)),
            `${shape} source bytes ${after}: ${source}`,
          ).toEqual(sourceBytes.get(source));
        }
        expect(await readFile(consumerPath)).toEqual(consumerBytes);
      };

      const vault = join(fixture, "vault");
      await mkdir(vault);
      const originalCwd = process.cwd();
      process.chdir(fixture);
      try {
        const obsidian = await packedSync.runSync([
          "obsidian",
          "--vault",
          vault,
        ]);
        expect(obsidian.exitCode, `${shape} Obsidian sync`).toBe(0);
        const vaultTarget = join(vault, "Architecture", shape.toLowerCase());
        const copiedReadme = await readFile(join(vaultTarget, "README.md"));
        expect(copiedReadme).toEqual(sourceBytes.get("README.md"));
        const copiedManifest = JSON.parse(
          await readFile(join(vaultTarget, ".arcshape-sync.json"), "utf8"),
        );
        expect(copiedManifest.version).toBe(1);
        expect(copiedManifest.provenance.version).toBe(1);
        for (const source of Object.keys(copiedManifest.files)) {
          const bytes = sourceBytes.get(source);
          if (!bytes) continue;
          expect(
            await readFile(join(vaultTarget, source)),
            `${shape} exact vault copy: ${source}`,
          ).toEqual(bytes);
        }
        await assertArchitectureUnchanged("after Obsidian sync");
        const vaultRepresentation = (await textFiles(vaultTarget)).join("\n");
        expect(vaultRepresentation).not.toContain("consumer-body-secret");
        expect(vaultRepresentation).not.toContain("docs/consumer-notes");

        let page = {
          id: `page-${shape}`,
          title: `${shape} architecture`,
          status: "current",
          version: { number: 1 },
          body: { storage: { value: "<p></p>" } },
        };
        vi.stubGlobal("fetch", async (_input, init = {}) => {
          if (init.method === "PUT") {
            const request = JSON.parse(init.body);
            page = {
              ...page,
              version: { number: request.version.number },
              body: { storage: { value: request.body.value } },
            };
          }
          return new Response(JSON.stringify(page), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        });
        process.env.CONFLUENCE_EMAIL = "qualification@example.invalid";
        process.env.CONFLUENCE_API_TOKEN = "fixture-token";
        const confluence = await packedConfluence.runConfluenceSync({
          baseUrl: "https://example.atlassian.net/wiki",
          pageId: page.id,
        });
        expect(confluence.exitCode, `${shape} mocked Confluence sync`).toBe(0);
        const html = page.body.storage.value;
        expect(html).toContain("ArcShape source provenance");
        expect(html).toContain("docs/architecture/README.md");
        expect(html).not.toContain("<script");
        expect(html).not.toContain("consumer-body-secret");
        expect(html).not.toContain("docs/consumer-notes");
        if (shape === "F-LEGACY") {
          expect(html).toContain("Legacy architecture narrative");
          expect(html).toContain("ADR-0042-preserved.md");
        } else {
          expect(html).toContain("Reserve a resource");
          expect(html).toContain("ADR-0002");
          expect(html).toContain("Fixture Mermaid");
        }
        await assertArchitectureUnchanged("after mocked Confluence sync");
        vi.unstubAllGlobals();
      } finally {
        process.chdir(originalCwd);
      }
    }
  }, 120_000);
});

async function seedFixture(root, shape) {
  const docs = join(root, "docs/architecture");
  await mkdir(docs, { recursive: true });
  await mkdir(join(root, ".arcshape"), { recursive: true });
  if (shape === "F-LEGACY") {
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01", "09"]\n',
    );
    await writeFile(
      join(docs, "README.md"),
      "# Legacy architecture\n\n[Decision](09-architecture-decisions/ADR-0042-preserved.md)\n",
    );
    await writeSection(
      docs,
      "01",
      "Introduction and Goals",
      "Legacy architecture narrative.",
    );
    await writeSection(
      docs,
      "09",
      "Architecture Decisions",
      "Legacy decision collection.",
    );
    await writeFile(
      join(docs, "09-architecture-decisions/ADR-0042-preserved.md"),
      "# ADR 0042: Preserve the route\n\nStatus: Accepted\n\nThe authored decision remains unchanged.\n",
    );
    return;
  }

  await writeFile(
    join(root, ".arcshape/config.yaml"),
    `schema: arcshape/v1\nsection-profile: [${Array.from({ length: 12 }, (_, index) => `"${String(index + 1).padStart(2, "0")}"`).join(", ")}]\n`,
  );
  await writeFile(
    join(docs, "README.md"),
    `# ${shape}\n\nCanonical architecture fixture.\n`,
  );
  const sectionDirectories = new Map();
  for (let index = 1; index <= 12; index += 1) {
    const number = String(index).padStart(2, "0");
    const directory = join(docs, `${number}-section-${number}`);
    await writeSection(
      docs,
      number,
      `Section ${number}`,
      `Fixture section ${number}.`,
    );
    sectionDirectories.set(number, directory);
  }
  if (shape === "F-MIXED") {
    await writeFile(
      join(sectionDirectories.get("05"), "legacy-notes.md"),
      "# Legacy notes\n\nNarrative content beside typed artifacts.\n",
    );
  }
  const artifactRoot = join(
    packageRoot,
    "src/templates/architecture/examples/f-core/artifacts",
  );
  for (const filename of await readdir(artifactRoot)) {
    if (!filename.endsWith(".md")) continue;
    const content = await readFile(join(artifactRoot, filename), "utf8");
    const section = /^arc42-section:\s*["']?(\d{2})/m.exec(content)?.[1];
    if (!section || !sectionDirectories.has(section))
      throw new Error(`Missing section for F-CORE artifact ${filename}`);
    const target = join(sectionDirectories.get(section), "artifacts");
    await mkdir(target, { recursive: true });
    await writeFile(join(target, filename), content);
  }
  const gallery = join(sectionDirectories.get("08"), "diagram-gallery.md");
  await writeFile(
    gallery,
    "# Diagram gallery\n\n```mermaid\nflowchart LR\n  A[Fixture Mermaid] --> B[Published]\n```\n",
  );
}

async function writeSection(docs, number, title, body) {
  const directory = join(
    docs,
    `${number}-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`,
  );
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "README.md"),
    `---\ntitle: ${title}\narc42-section: "${number}"\ndescription: Export compatibility fixture.\n---\n\n# ${title}\n\n${body}\n`,
  );
}

async function markdownFiles(directory, prefix = "") {
  const entries = await readdir(join(directory, prefix), {
    withFileTypes: true,
  });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return markdownFiles(directory, path);
      return entry.name.endsWith(".md") ? [path] : [];
    }),
  );
  return files.flat().sort();
}

async function textFiles(directory, prefix = "") {
  const entries = await readdir(join(directory, prefix), {
    withFileTypes: true,
  });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return textFiles(directory, path);
      return readFile(join(directory, path), "utf8");
    }),
  );
  return files.flat();
}
