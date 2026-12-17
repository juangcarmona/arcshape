import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  lstat,
  readFile,
  realpath,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCanonicalExportProjection } from "../packages/cli/src/arc42-site/export-projection.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";
import { sourceUnitKey } from "../packages/cli/src/arc42-site/publication.mjs";
import { runConfluenceSync } from "../packages/cli/src/bin/confluence.mjs";
import { runSync } from "../packages/cli/src/bin/sync.mjs";

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tempRoots = [];

afterEach(async () => {
  await Promise.all(
    tempRoots
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("publication source compatibility", () => {
  it("keeps ordinary Markdown provenance consistent across folder and snapshot outputs", async () => {
    const root = await fixtureRoot("arcshape-publication-compat-");
    const ordinarySource = "docs/architecture/01-section-01/README.md";
    const typedSource = "docs/architecture/05-section-05/CTX-EXPORT.md";
    const proposedSource = "docs/architecture/01-section-01/CTX-PROPOSED.md";
    await writeFile(
      join(root, ordinarySource),
      sectionReadme("01", "Ordinary section narrative is preserved."),
    );
    const typedBytes = Buffer.from(contextArtifact("CTX-EXPORT", "05"));
    await writeFile(join(root, typedSource), typedBytes);
    await writeFile(
      join(root, proposedSource),
      contextArtifact("CTX-PROPOSED", "01", {
        status: "proposed",
        body: "Proposed lifecycle body must stay outside publication.",
      }),
    );
    await mkdir(join(root, "docs/consumer-notes"), { recursive: true });
    await mkdir(join(root, "docs/architecture/proposals"), { recursive: true });
    await writeFile(
      join(root, "docs/consumer-notes/private.md"),
      "Private consumer body must stay outside publication.\n",
    );
    await writeFile(
      join(root, "docs/architecture/proposals/unselected.md"),
      "Unselected proposal source must stay outside publication.\n",
    );
    await mkdir(join(root, ".arcshape/cache"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/cache/private.md"),
      "Cached body must stay outside publication.\n",
    );

    const projection = await createCanonicalExportProjection({ root });
    expect(projection.units.map((unit) => unit.source)).not.toContain(
      "docs/architecture/proposals/unselected.md",
    );
    expect(projection.units.map((unit) => unit.source)).not.toContain(
      proposedSource,
    );
    expect(projection.graph.nodes.map((node) => node.id)).not.toContain(
      "arcshape:CTX-PROPOSED",
    );
    expect(projection.units.map((unit) => unit.source)).not.toContain(
      ".arcshape/cache/private.md",
    );
    const folder = join(root, "published-folder");
    const snapshot = join(root, "published-snapshot.html");
    buildSite(root, ["--format", "interactive", "--out", folder]);
    buildSite(root, ["--format", "snapshot", "--out", snapshot]);

    const folderManifest = JSON.parse(
      await readFile(join(folder, "publication.json"), "utf8"),
    );
    const snapshotHtml = await readFile(snapshot, "utf8");
    const snapshotPublication = readSnapshotPublication(snapshotHtml);
    const expectedSources = [ordinarySource, typedSource];
    for (const publication of [folderManifest, snapshotPublication]) {
      const units = publication.units;
      for (const source of expectedSources) {
        const projected = projection.units.find(
          (unit) => unit.source === source,
        );
        const published = units.find((unit) => unit.source === source);
        expect(
          projected,
          `shared export projection for ${source}`,
        ).toBeDefined();
        expect(
          published,
          `generated publication source for ${source}`,
        ).toMatchObject({
          key: sourceUnitKey(source),
          source,
          digest: projected.digest,
        });
      }
      expect(JSON.stringify(units)).not.toContain("Private consumer body");
      expect(JSON.stringify(units)).not.toContain("Unselected proposal source");
      expect(JSON.stringify(units)).not.toContain("Cached body");
      expect(JSON.stringify(units)).not.toContain("Proposed lifecycle body");
      expect(publication.nodes.map((node) => node.id)).not.toContain(
        "arcshape:CTX-PROPOSED",
      );
    }

    const folderResource =
      folderManifest.resources[sourceUnitKey(ordinarySource)];
    expect(await readFile(join(folder, folderResource), "utf8")).toContain(
      "Ordinary section narrative is preserved.",
    );
    expect(snapshotHtml).toContain("Ordinary section narrative is preserved.");
    const folderRepresentations = await generatedTextFiles(folder);
    for (const representation of [...folderRepresentations, snapshotHtml]) {
      expect(representation).not.toContain("Private consumer body");
      expect(representation).not.toContain("Unselected proposal source");
      expect(representation).not.toContain("Cached body");
      expect(representation).not.toContain("Proposed lifecycle body");
    }
    expect(await readFile(join(root, ordinarySource), "utf8")).toBe(
      sectionReadme("01", "Ordinary section narrative is preserved."),
    );
    expect(await readFile(join(root, typedSource))).toEqual(typedBytes);
  }, 30_000);

  it("keeps canonical export scope and provenance aligned across Obsidian and Confluence", async () => {
    const root = await fixtureRoot("arcshape-export-sync-scope-");
    const originalCwd = process.cwd();
    const originalEmail = process.env.CONFLUENCE_EMAIL;
    const originalToken = process.env.CONFLUENCE_API_TOKEN;
    const sourcePath = "docs/architecture/01-section-01/README.md";
    const targetPath = "docs/architecture/05-section-05/CTX-CURRENT.md";
    const diagramPath = "docs/architecture/08-section-08/diagram-gallery.md";
    const appendixPath = "docs/architecture/appendix/CTX-APPENDIX.md";
    const targetBytes = Buffer.from(contextArtifact("CTX-CURRENT", "05"));
    const digest = computeArchitectureDigestV1(targetBytes);
    const authoredBytes = Buffer.from(
      sectionReadme(
        "01",
        `Current architecture remains readable.\n\n<script>alert(1)</script>\n\n[Current interface](<../05-section-05/CTX-CURRENT.md>)\n<!-- arcshape:cite id="CTX-CURRENT" hash="${digest}" -->`,
      ),
    );
    const nativeJsonBytes = await readFile(
      join(repository, "tests/fixtures/native-diagrams/workflow.json"),
    );
    const diagramBytes = Buffer.from(
      "# Diagram gallery\n\n```archify\n" +
        nativeJsonBytes.toString("utf8") +
        "\n```\n\n```mermaid\nflowchart LR\n  A[Fixture Mermaid] --> B[Published]\n```\n",
    );
    expect(diagramBytes.includes(nativeJsonBytes)).toBe(true);
    let page = {
      id: "page1",
      title: "Architecture fixture",
      status: "current",
      version: { number: 1 },
      body: { storage: { value: "<p></p>" } },
    };
    let fetchCalls = 0;
    const output = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);

    try {
      process.chdir(root);
      process.env.CONFLUENCE_EMAIL = "fixture@example.invalid";
      process.env.CONFLUENCE_API_TOKEN = "fixture-token";
      await writeFile(join(root, sourcePath), authoredBytes);
      await writeFile(join(root, targetPath), targetBytes);
      await writeFile(join(root, diagramPath), diagramBytes);
      await writeFile(
        join(root, "docs/architecture/01-section-01/CTX-PROPOSED.md"),
        contextArtifact("CTX-PROPOSED", "01", {
          status: "proposed",
          body: "PROPOSED_PRIVATE_SENTINEL",
        }),
      );
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/cache/private.md"),
        "CACHE_PRIVATE_SENTINEL\n",
      );

      vi.stubGlobal("fetch", async (_input, init = {}) => {
        fetchCalls += 1;
        if (init.method === "PUT") {
          const request = JSON.parse(init.body);
          page.version.number = request.version.number;
          page.body.storage.value = request.body.value;
        }
        return new Response(JSON.stringify(page), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      });

      const vault = join(root, "vault");
      await mkdir(vault);
      const firstVaultSync = await runSync(["obsidian", "--vault", vault]);
      expect(firstVaultSync.exitCode).toBe(0);
      const vaultTarget = join(vault, "Architecture", basename(root));
      const vaultManifestPath = join(vaultTarget, ".arcshape-sync.json");
      const firstManifest = JSON.parse(
        await readFile(vaultManifestPath, "utf8"),
      );
      const firstFingerprint = firstManifest.provenance.sourceFingerprint;
      expect(Object.keys(firstManifest.files)).not.toContain(
        "01-section-01/CTX-PROPOSED.md",
      );
      expect(
        Object.keys(firstManifest.files).some((path) => path.includes("cache")),
      ).toBe(false);
      expect(firstManifest.provenance.mappings).toContainEqual(
        expect.objectContaining({
          source: targetPath,
          identity: "arcshape:CTX-CURRENT",
        }),
      );
      expect(
        await readFile(join(vaultTarget, "01-section-01/README.md")),
      ).toEqual(authoredBytes);
      expect(
        await readFile(join(vaultTarget, "05-section-05/CTX-CURRENT.md")),
      ).toEqual(targetBytes);
      expect(
        await readFile(join(vaultTarget, "08-section-08/diagram-gallery.md")),
      ).toEqual(diagramBytes);
      const vaultProvenance = await readFile(
        join(vaultTarget, "_arcshape-provenance.md"),
        "utf8",
      );
      expect(vaultProvenance).toContain("current / navigation current");
      expect(vaultProvenance).not.toContain("PROPOSED_PRIVATE_SENTINEL");
      expect(vaultProvenance).not.toContain("CACHE_PRIVATE_SENTINEL");

      const confluence = await runConfluenceSync({
        baseUrl: "https://example.atlassian.net/wiki",
        pageId: "page1",
      });
      expect(confluence.exitCode).toBe(0);
      const confluenceManifest = JSON.parse(
        await readFile(
          join(root, ".arcshape/confluence-sync/page1.json"),
          "utf8",
        ),
      );
      expect(confluenceManifest.provenance.sourceFingerprint).toBe(
        firstFingerprint,
      );
      const confluenceHtml = page.body.storage.value;
      expect(confluenceHtml).toContain("Current interface");
      expect(confluenceHtml).toContain("current / navigation current");
      expect(confluenceHtml).not.toContain("<!-- arcshape:cite");
      expect(confluenceHtml).not.toContain("<script");
      expect(confluenceHtml).not.toContain("PROPOSED_PRIVATE_SENTINEL");
      expect(confluenceHtml).not.toContain("CACHE_PRIVATE_SENTINEL");
      expect(confluenceHtml).toContain("diagram_type");
      expect(confluenceHtml).toContain("workflow");
      expect(confluenceHtml).toContain(
        "Native and Mermaid source documents remain readable references",
      );
      expect(await readFile(join(root, sourcePath))).toEqual(authoredBytes);
      expect(await readFile(join(root, diagramPath))).toEqual(diagramBytes);

      const cachePath = ".arcshape/cache/private.md";
      const vaultManifestBeforeBlockedInclude =
        await readFile(vaultManifestPath);
      const vaultProvenanceBeforeBlockedInclude = await readFile(
        join(vaultTarget, "_arcshape-provenance.md"),
      );
      const blockedVaultInclude = await runSync([
        "obsidian",
        "--vault",
        vault,
        "--include",
        cachePath,
      ]);
      expect(blockedVaultInclude.exitCode).toBe(1);
      expect(blockedVaultInclude.result.conflicts).toContainEqual(
        expect.objectContaining({
          path: cachePath,
          reason: expect.stringContaining("explicit include is blocked"),
        }),
      );
      expect(await readFile(vaultManifestPath)).toEqual(
        vaultManifestBeforeBlockedInclude,
      );
      expect(
        await readFile(join(vaultTarget, "_arcshape-provenance.md")),
      ).toEqual(vaultProvenanceBeforeBlockedInclude);
      const confluenceManifestPath = join(
        root,
        ".arcshape/confluence-sync/page1.json",
      );
      const confluenceManifestBeforeBlockedInclude = await readFile(
        confluenceManifestPath,
      );
      const blockedConfluenceInclude = await runConfluenceSync({
        baseUrl: "https://example.atlassian.net/wiki",
        pageId: "page1",
        include: [cachePath],
      });
      expect(blockedConfluenceInclude.exitCode).toBe(1);
      expect(blockedConfluenceInclude.result.action).toBe("conflict");
      expect(blockedConfluenceInclude.result.includeSelections).toContainEqual(
        expect.objectContaining({ path: cachePath, state: "blocked" }),
      );
      expect(fetchCalls).toBe(3);
      expect(await readFile(confluenceManifestPath)).toEqual(
        confluenceManifestBeforeBlockedInclude,
      );

      await mkdir(dirname(join(root, appendixPath)), { recursive: true });
      const appendixBytes = Buffer.from(contextArtifact("CTX-APPENDIX", "01"));
      await writeFile(join(root, appendixPath), appendixBytes);
      const expandedVaultSync = await runSync(["obsidian", "--vault", vault]);
      expect(expandedVaultSync.exitCode).toBe(0);
      const expandedManifest = JSON.parse(
        await readFile(vaultManifestPath, "utf8"),
      );
      expect(expandedManifest.provenance.sourceFingerprint).not.toBe(
        firstFingerprint,
      );
      expect(expandedManifest.provenance.mappings).toContainEqual(
        expect.objectContaining({
          source: appendixPath,
          identity: "arcshape:CTX-APPENDIX",
        }),
      );
      expect(
        await readFile(join(vaultTarget, "appendix/CTX-APPENDIX.md")),
      ).toEqual(appendixBytes);
      expect(await readFile(join(root, sourcePath))).toEqual(authoredBytes);
      expect(await readFile(join(root, targetPath))).toEqual(targetBytes);
      expect(await readFile(join(root, diagramPath))).toEqual(diagramBytes);
      await expect(
        runConfluenceSync({
          baseUrl: "https://example.atlassian.net/wiki",
          pageId: "page1",
        }),
      ).rejects.toThrow(
        `${appendixPath}: typed source is in the shared inventory but is not supported by this reader layout`,
      );
      expect(fetchCalls).toBe(3);
    } finally {
      process.chdir(originalCwd);
      if (originalEmail === undefined) delete process.env.CONFLUENCE_EMAIL;
      else process.env.CONFLUENCE_EMAIL = originalEmail;
      if (originalToken === undefined) delete process.env.CONFLUENCE_API_TOKEN;
      else process.env.CONFLUENCE_API_TOKEN = originalToken;
      vi.unstubAllGlobals();
      output.mockRestore();
    }
  }, 30_000);

  it("maps an outside-layout typed source in export and reports the reader limitation", async () => {
    const root = await fixtureRoot("arcshape-publication-outside-layout-");
    const source = "docs/architecture/appendix/CTX-APPENDIX.md";
    const bytes = Buffer.from(contextArtifact("CTX-APPENDIX", "01"));
    await mkdir(dirname(join(root, source)), { recursive: true });
    await writeFile(join(root, source), bytes);

    const projection = await createCanonicalExportProjection({ root });
    const appendixUnit = projection.units.find(
      (unit) => unit.source === source,
    );
    expect(appendixUnit).toMatchObject({
      source,
      identity: "arcshape:CTX-APPENDIX",
      role: "architecture",
      lifecycle: "current",
      pin: computeArchitectureDigestV1(bytes),
      bytes,
    });
    expect(projection.unsupported).not.toContainEqual(
      expect.objectContaining({ source }),
    );
    expect(await readFile(join(root, source))).toEqual(bytes);

    const outputs = [
      { format: "interactive", path: join(root, "unsupported-interactive") },
      { format: "snapshot", path: join(root, "unsupported-snapshot.html") },
    ];
    for (const { format, path } of outputs) {
      const build = runSiteBuild(root, ["--format", format, "--out", path]);
      expect(build.status, `${format} unsupported layout exit`).toBe(2);
      expect(build.stderr).toContain(
        `${source}: typed source is in the shared inventory but is not supported by this reader layout`,
      );
      await expect(lstat(path)).rejects.toMatchObject({
        code: "ENOENT",
      });
    }
  }, 30_000);
});

async function fixtureRoot(prefix) {
  const root = await realpath(await mkdtemp(join(tmpdir(), prefix)));
  tempRoots.push(root);
  const architecture = join(root, "docs/architecture");
  await mkdir(architecture, { recursive: true });
  await writeFile(join(architecture, "README.md"), "# Architecture fixture\n");
  for (let number = 1; number <= 12; number += 1) {
    const section = String(number).padStart(2, "0");
    const sectionDirectory = join(
      architecture,
      `${section}-section-${section}`,
    );
    await mkdir(sectionDirectory, { recursive: true });
    await writeFile(
      join(sectionDirectory, "README.md"),
      sectionReadme(section, `Section ${section} narrative.`),
    );
  }
  return root;
}

function sectionReadme(section, body) {
  return `---\ntitle: Section ${section}\narc42-section: "${section}"\ndescription: Fixture section.\n---\n\n# Section ${section}\n\n${body}\n`;
}

function contextArtifact(id, section, { status = "current", body } = {}) {
  return `---\nid: ${id}\ntype: context-definition\ntitle: ${id}\nsummary: Publication compatibility fixture.\narc42-section: "${section}"\nstatus: ${status}\nschema: arcshape/v1\ncategory: capability\ndefinition: ${id} is an architecture-owned fixture.\n---\n\n# ${id}\n${body ?? "Typed unit body is architecture-owned."}\n`;
}

function buildSite(root, args) {
  return execFileSync(
    process.execPath,
    [
      join(repository, "packages/cli/src/bin/arcshape.mjs"),
      "site",
      "build",
      "--docs",
      "docs/architecture",
      ...args,
      "--diagram-engine",
      "mermaid",
    ],
    {
      cwd: root,
      env: {
        ...process.env,
        GITHUB_ACTIONS: "true",
        PUPPETEER_SKIP_DOWNLOAD: "true",
      },
      encoding: "utf8",
      timeout: 30_000,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
}

function runSiteBuild(root, args) {
  return spawnSync(
    process.execPath,
    [
      join(repository, "packages/cli/src/bin/arcshape.mjs"),
      "site",
      "build",
      "--docs",
      "docs/architecture",
      ...args,
      "--diagram-engine",
      "mermaid",
    ],
    {
      cwd: root,
      env: {
        ...process.env,
        GITHUB_ACTIONS: "true",
        PUPPETEER_SKIP_DOWNLOAD: "true",
      },
      encoding: "utf8",
      timeout: 30_000,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
}

function readSnapshotPublication(html) {
  const match =
    /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
      html,
    );
  if (!match)
    throw new Error("Generated snapshot publication data is missing.");
  return JSON.parse(match[1]).publication;
}

async function generatedTextFiles(directory) {
  const contents = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      contents.push(...(await generatedTextFiles(path)));
    } else if (entry.isFile()) {
      contents.push(await readFile(path, "utf8"));
    }
  }
  return contents;
}
