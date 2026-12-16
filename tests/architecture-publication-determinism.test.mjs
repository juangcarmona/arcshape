import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tempRoots = [];

afterEach(async () => {
  await Promise.all(
    tempRoots
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("architecture publication provenance", () => {
  it("binds repeatable CLI output to graph, config, toolchain, and exact dirty source bytes", async () => {
    const root = await realpath(
      await mkdtemp(join(tmpdir(), "arcshape-139-deterministic-provenance-")),
    );
    tempRoots.push(root);
    await writeFixture(root);
    initializeGitFixture(root);

    const head = git(root, "rev-parse", "HEAD");
    const folderA = join(root, "folder-a");
    const folderB = join(root, "folder-b");
    const snapshotA = join(root, "snapshot-a.html");
    const snapshotB = join(root, "snapshot-b.html");

    buildSite(root, "interactive", folderA);
    buildSite(root, "interactive", folderB);
    buildSite(root, "snapshot", snapshotA);
    buildSite(root, "snapshot", snapshotB);

    expect(await byteInventory(folderB)).toEqual(await byteInventory(folderA));
    expect(await readFile(snapshotB)).toEqual(await readFile(snapshotA));

    const folderManifest = JSON.parse(
      await readFile(join(folderA, "publication.json"), "utf8"),
    );
    const snapshotManifest = snapshotPublication(
      await readFile(snapshotA, "utf8"),
    );
    const initial = folderManifest.provenance;
    expect(snapshotManifest.provenance).toEqual(initial);
    expect(initial).toMatchObject({
      graphSchema: "arcshape/graph-v1",
      compilerVersion: expect.any(String),
      contractVersion: expect.any(String),
      graphScopeFingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
      graphInventoryFingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
      sourceRevision: head,
      rendererVersion: expect.stringMatching(/^sha256:[a-f0-9]{64}$/),
    });
    expect(folderManifest.coverage.profile).toMatchObject({
      profileSource: "declared",
      expectedSections: ["05"],
      observedSections: ["05"],
    });
    expect(folderManifest.nodes).toContainEqual(
      expect.objectContaining({ id: "arcshape:BLK-PROVENANCE-001" }),
    );
    expect(Object.keys(initial).sort()).toEqual(
      [
        "graphSchema",
        "compilerVersion",
        "contractVersion",
        "graphScopeFingerprint",
        "graphInventoryFingerprint",
        "sourceRevision",
        "rendererVersion",
      ].sort(),
    );
    expect(clockMetadataKeys(folderManifest)).toEqual([]);

    const originalScopeFingerprint = initial.graphScopeFingerprint;
    const originalInventoryFingerprint = initial.graphInventoryFingerprint;
    const configPath = join(root, ".arcshape/config.yaml");
    await writeFile(
      configPath,
      configText(["05"], ["docs/architecture/06-section-06"]),
    );
    buildSite(root, "snapshot", snapshotB);
    const changedConfig = snapshotPublication(
      await readFile(snapshotB, "utf8"),
    );
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(changedConfig.provenance.sourceRevision).toBe(head);
    expect(changedConfig.provenance.graphScopeFingerprint).not.toBe(
      originalScopeFingerprint,
    );
    expect(changedConfig.provenance.graphInventoryFingerprint).toBe(
      originalInventoryFingerprint,
    );
    expect(changedConfig.coverage.profile.expectedSections).toEqual(["05"]);

    const artifactPath = join(
      root,
      "docs/architecture/05-section-05/BLK-PROVENANCE-001.md",
    );
    const originalSource = await readFile(artifactPath, "utf8");
    await writeFile(configPath, configText(["05"]));
    await writeFile(
      artifactPath,
      `${originalSource}\nDirty source under the same HEAD.\n`,
    );
    buildSite(root, "snapshot", snapshotB);
    const changedSource = snapshotPublication(
      await readFile(snapshotB, "utf8"),
    );
    const sourceNode = (publication) =>
      publication.nodes.find(
        (node) => node.id === "arcshape:BLK-PROVENANCE-001",
      );

    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(changedSource.provenance.sourceRevision).toBe(head);
    expect(changedSource.provenance.graphScopeFingerprint).toBe(
      originalScopeFingerprint,
    );
    expect(changedSource.provenance.graphInventoryFingerprint).not.toBe(
      originalInventoryFingerprint,
    );
    expect(sourceNode(changedSource).sourceDigest).not.toBe(
      sourceNode(snapshotManifest).sourceDigest,
    );
    expect(await readFile(snapshotB)).not.toEqual(await readFile(snapshotA));
  }, 120_000);
});

async function writeFixture(root) {
  const architecture = join(root, "docs/architecture");
  await mkdir(architecture, { recursive: true });
  await writeFile(join(architecture, "README.md"), "# Provenance fixture\n");
  const configDirectory = join(root, ".arcshape");
  await mkdir(configDirectory, { recursive: true });
  await writeFile(join(configDirectory, "config.yaml"), configText(["05"]));

  for (const number of ["05"]) {
    const section = join(architecture, `${number}-section-${number}`);
    await mkdir(section, { recursive: true });
    await writeFile(
      join(section, "README.md"),
      `---\ntitle: Section ${number}\narc42-section: "${number}"\ndescription: Provenance fixture section.\n---\n\n# Section ${number}\n`,
    );
  }
  await writeFile(
    join(architecture, "05-section-05/BLK-PROVENANCE-001.md"),
    '---\nid: BLK-PROVENANCE-001\ntype: building-block\ntitle: Provenance fixture block\nsummary: A typed source for deterministic publication evidence.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nresponsibility: Bind publication identity to source content.\n---\n\n# Provenance fixture block\n\nInitial body.\n',
  );
  await mkdir(join(root, "openspec"), { recursive: true });
  await writeFile(join(root, "openspec/consumer.md"), "consumer only\n");
}

function configText(profile, exclusions = []) {
  return `schema: arcshape/v1\nsection-profile: [${profile.map((section) => `"${section}"`).join(", ")}]\nexclusions: [${exclusions.map((path) => `"${path}"`).join(", ")}]\n`;
}

function initializeGitFixture(root) {
  git(root, "init", "-q");
  git(root, "config", "user.name", "ArcShape Test");
  git(root, "config", "user.email", "test@arcshape.invalid");
  git(root, "add", "docs/architecture", ".arcshape/config.yaml", "openspec");
  git(root, "commit", "-qm", "deterministic publication fixture");
}

function git(root, ...args) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function buildSite(root, format, output) {
  execFileSync(
    process.execPath,
    [
      join(repository, "packages/cli/src/bin/arcshape.mjs"),
      "site",
      "build",
      "--docs",
      "docs/architecture",
      "--format",
      format,
      "--out",
      output,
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
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 120_000,
    },
  );
}

async function byteInventory(root) {
  const entries = [];
  async function visit(directory) {
    for (const entry of (
      await readdir(directory, { withFileTypes: true })
    ).sort((left, right) => left.name.localeCompare(right.name, "en"))) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile())
        entries.push([
          relative(root, path).split(sep).join("/"),
          createHash("sha256")
            .update(await readFile(path))
            .digest("hex"),
        ]);
      else throw new Error(`Unexpected generated output entry: ${path}`);
    }
  }
  await visit(root);
  return entries;
}

function snapshotPublication(html) {
  const match =
    /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
      html,
    );
  if (!match) throw new Error("Snapshot publication metadata is missing.");
  return JSON.parse(match[1]).publication;
}

function clockMetadataKeys(value) {
  const found = [];
  function visit(current) {
    if (!current || typeof current !== "object") return;
    for (const [key, nested] of Object.entries(current)) {
      if (
        /^(?:createdAt|generatedAt|publishedAt|buildAt|buildTime|buildTimestamp|timestamp|timestampUtc)$/i.test(
          key,
        )
      )
        found.push(key);
      visit(nested);
    }
  }
  visit(value);
  return found;
}
