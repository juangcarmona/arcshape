import {
  closeDisplayOptions,
  openDisplayOptions,
} from "./helpers/explorer-controls.mjs";
import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  mkdtemp,
  rename,
  realpath,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  chromium,
  expect as playwrightExpect,
  firefox,
} from "@playwright/test";
import {
  buildUnitResource,
  createArchitecturePublication,
  encodePublicationJson,
  projectAllowedArchitectureUnits,
  sourceUnitKey,
} from "../packages/cli/src/arc42-site/publication.mjs";
import { buildSnapshotHtml } from "../packages/cli/src/arc42-site/shell.mjs";
import { verifyArchitectureCitations } from "../packages/cli/src/architecture-artifacts/citations/verify.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";

// The partial-profile contract invokes the real CLI against a temporary project.
// Keep this named fixture budget separate from any product performance target.
const productPublicationFixtureTimeout = 20_000;

async function openExplorerDisclosure(page, selector) {
  const disclosure = page.locator(selector);
  if (!(await disclosure.evaluate((element) => element.open)))
    await disclosure.locator("summary").click();
}

const graph = {
  schema: "arcshape/graph-v1",
  compilerVersion: "test-compiler",
  contractVersion: "arcshape/v1",
  scopeFingerprint: "scope-hash",
  inventoryFingerprint: "inventory-hash",
  roots: { architecture: ["docs/architecture"], consumer: ["openspec"] },
  inventory: [
    { path: "docs/architecture/01/BLK-a.md", roles: ["architecture"] },
    { path: "openspec/private.md", roles: ["consumer"] },
  ],
  nodes: [
    {
      id: "arcshape:BLK-a",
      localId: "BLK-a",
      type: "building-block",
      title: "A",
      summary: "Summary",
      status: "current",
      section: "05",
      source: "docs/architecture/01/BLK-a.md",
      sourceDigest: "sha256-source",
      applicability: {
        appliesTo: { state: "unknown" },
        decidesFor: { state: "unknown" },
      },
    },
  ],
  edges: [
    {
      from: "arcshape:BLK-a",
      to: "arcshape:IF-a",
      relation: "implements-interfaces",
      source: "docs/architecture/01/BLK-a.md",
      field: "implements-interfaces",
      authored: true,
      line: 12,
    },
    {
      from: "arcshape:IF-a",
      to: "arcshape:BLK-a",
      relation: "implemented-by",
      source: "docs/architecture/01/BLK-a.md",
      field: "implements-interfaces",
      authored: false,
      line: 12,
    },
  ],
};

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tempRoots = [];
const hostileExecutionGlobals = [
  "__arcshapeA11MetadataExecuted",
  "__arcshapeA11ScriptExecuted",
  "__arcshapeA11EventExecuted",
  "__arcshapeA11UrlExecuted",
  "__arcshapeA11CommentExecuted",
];
const safeHostileBodySentinel = "A11-safe-body-sentinel";

async function createCanonicalTempDirectory(prefix) {
  return realpath(await mkdtemp(join(tmpdir(), prefix)));
}

afterEach(async () => {
  await Promise.all(
    tempRoots
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("architecture publication projection", () => {
  it("maps snapshot units to normalized UTF-16 ranges in the shared no-script fallback", () => {
    const source = "docs/architecture/README.md";
    const key = sourceUnitKey(source);
    const digest = "sha256:test-body";
    const publication = {
      nodes: [],
      units: [{ key, source, digest }],
      resources: { [key]: `units/${key}.js` },
    };
    const snapshot = buildSnapshotHtml({
      readme: {
        source,
        title: "Snapshot README",
        description: "Fixture",
        html: "ignored for publication snapshots",
      },
      sections: [],
      stackName: "Range fixture",
      publication,
      publicationUnits: new Map([
        [key, { key, digest, html: "<p>A\r\n🧭\0</p>" }],
      ]),
    });
    const data = readSnapshotData(snapshot);
    const bodyStore =
      /<noscript id="arcshape-snapshot-unit-bodies">([\s\S]*?)<\/noscript>/.exec(
        snapshot,
      )?.[1];
    expect(bodyStore).toBeDefined();
    expect(data.units).toEqual({
      [key]: {
        key,
        digest,
        start: expect.any(Number),
        end: expect.any(Number),
      },
    });
    const range = data.units[key];
    expect(bodyStore.slice(range.start, range.end)).toBe("<p>A\n🧭\uFFFD</p>");
    expect(range.end - range.start).toBe("<p>A\n🧭\uFFFD</p>".length);
    expect(snapshot).not.toContain('"html":"<p>A');

    expect(() =>
      buildSnapshotHtml({
        readme: { source, title: "Snapshot README", description: "", html: "" },
        sections: [],
        stackName: "Incomplete range fixture",
        publication,
        publicationUnits: new Map([
          [key, { key, digest, html: "<p>body</p>" }],
          [
            "000000000000000000000000",
            { key: "000000000000000000000000", digest, html: "<p>missing</p>" },
          ],
        ]),
      }),
    ).toThrow(/does not contain exactly one body range/);
  });

  it.each([
    { browserName: "Chromium", browserType: chromium },
    { browserName: "Firefox", browserType: firefox },
  ])(
    "loads normalized snapshot ranges in $browserName and rejects missing local ranges without folder requests",
    async ({ browserType }) => {
      const source = "docs/architecture/README.md";
      const key = sourceUnitKey(source);
      const digest = "sha256:test-body";
      const publication = {
        nodes: [],
        units: [{ key, source, digest }],
        resources: { [key]: `units/${key}.js` },
      };
      const snapshot = buildSnapshotHtml({
        readme: {
          source,
          title: "Snapshot\r\n🧭\0 README",
          description: "Fixture",
          html: "ignored for publication snapshots",
        },
        sections: [],
        stackName: "Range fixture",
        publication,
        publicationUnits: new Map([
          [key, { key, digest, html: "<p>inside\rA\n🧭\0</p>" }],
        ]),
      });
      const data = readSnapshotData(snapshot);
      const expectedBody = "<p>inside\nA\n🧭\uFFFD</p>";

      const browser = await browserType.launch({
        headless: true,
        args: browserType === chromium ? ["--no-sandbox"] : [],
      });
      try {
        const page = await browser.newPage();
        await page.setContent(snapshot);
        const loadedBody = await page.evaluate(async (unitKey) => {
          const unit = await window.arcshapePublication.loadUnit(unitKey);
          return unit.html;
        }, key);
        expect(loadedBody).toBe(expectedBody);

        for (const units of [
          {
            ...data.units,
            [key]: { ...data.units[key], start: -1 },
          },
          {},
        ]) {
          const alteredData = { ...data, units };
          const alteredSnapshot = snapshot.replace(
            /<script id="arc42-data" type="application\/json">[\s\S]*?<\/script>/,
            `<script id="arc42-data" type="application/json">${JSON.stringify(alteredData).replace(/</g, "\\u003c")}</script>`,
          );
          const badPage = await browser.newPage();
          const unitRequests = [];
          badPage.on("request", (request) => {
            if (request.url().includes(`/units/${key}.js`))
              unitRequests.push(request.url());
          });
          await badPage.setContent(alteredSnapshot);
          const error = await badPage.evaluate(async (unitKey) => {
            try {
              await window.arcshapePublication.loadUnit(unitKey);
              return null;
            } catch (caught) {
              return caught.message;
            }
          }, key);
          expect(error).toMatch(/local snapshot source range/);
          expect(unitRequests).toEqual([]);
          await badPage.close();
        }
        await page.close();
      } finally {
        await browser.close();
      }
    },
    process.platform === "win32" ? 60_000 : 30_000,
  );

  it("projects only shared-inventory architecture units in the selected graph", () => {
    const projection = projectAllowedArchitectureUnits({
      inventory: [
        { path: "docs/architecture/README.md", roles: ["architecture"] },
        {
          path: "docs/architecture/current.md",
          roles: ["architecture"],
          classification: "typed-artifact",
        },
        {
          path: "docs/architecture/old.md",
          roles: ["architecture"],
          classification: "typed-artifact",
        },
        {
          path: "docs/architecture/private.md",
          roles: ["consumer"],
        },
      ],
      graph: {
        nodes: [
          {
            id: "arcshape:BLK-current",
            source: "docs/architecture/current.md",
          },
          {
            id: "arcshape:BLK-missing",
            source: "docs/architecture/missing.md",
          },
        ],
      },
      units: [
        { source: "docs/architecture/README.md", html: "narrative" },
        { source: "docs/architecture/current.md", html: "current" },
        { source: "docs/architecture/old.md", html: "superseded" },
        { source: "docs/architecture/private.md", html: "private" },
      ],
    });

    expect(projection.units.map(({ source }) => source)).toEqual([
      "docs/architecture/current.md",
      "docs/architecture/README.md",
    ]);
    expect(projection.unsupported).toEqual([
      { id: "arcshape:BLK-missing", source: "docs/architecture/missing.md" },
    ]);
    expect(JSON.stringify(projection)).not.toContain("private");
    expect(JSON.stringify(projection)).not.toContain("superseded");
  });

  it("keeps graph identity, separate citation and navigation states, and no source bodies in metadata", () => {
    const body = "<p>\u003c/script> private-body-sentinel</p>";
    const publication = createArchitecturePublication({
      graph,
      citationReport: {
        schema: "arcshape/citations-v1",
        source: "memory",
        citations: [
          {
            targetId: "arcshape:BLK-a",
            status: "stale",
            navigationStatus: "current",
          },
          {
            targetId: "arcshape:BLK-a",
            status: "current",
            navigationStatus: "stale",
          },
        ],
      },
      units: [
        {
          source: "docs/architecture/01/BLK-a.md",
          title: "A",
          summary: "Summary",
          digest: "sha256-source",
          html: body,
        },
      ],
      statuses: ["current"],
      capability: "folder-interactive",
    });

    expect(publication.manifest.schema).toBe("arcshape/publication-v1");
    expect(publication.manifest.nodes[0]).toMatchObject({
      id: "arcshape:BLK-a",
      unitKey: sourceUnitKey("docs/architecture/01/BLK-a.md"),
      citations: {
        states: { current: 1, stale: 1, missing: 0 },
        navigationStates: { current: 1, stale: 1, missing: 0 },
      },
    });
    expect(publication.manifest.edges.map((edge) => edge.authored)).toEqual([
      true,
      false,
    ]);
    expect(publication.manifest.coverage.citationStates).toMatchObject({
      current: 1,
      stale: 1,
      malformed: 0,
      unsupported: 0,
      unavailable: 0,
    });
    expect(JSON.stringify(publication.manifest)).not.toContain(body);
    expect(JSON.stringify(publication.manifest)).not.toContain("private.md");
    expect(
      publication.units.get(sourceUnitKey("docs/architecture/01/BLK-a.md"))
        .html,
    ).toBe(body);
  });

  it("orders canonical metadata deterministically and safely encodes executable unit resources", () => {
    const left = createArchitecturePublication({
      graph: {
        ...graph,
        inventory: [
          { path: "a.md", roles: ["architecture"] },
          { path: "b.md", roles: ["architecture"] },
        ],
      },
      units: [
        { source: "z.md", title: "Z", html: "<p>Z</p>" },
        { source: "a.md", title: "A", html: "<p>A</p>" },
      ],
    });
    const right = createArchitecturePublication({
      graph: {
        ...graph,
        inventory: [
          { path: "a.md", roles: ["architecture"] },
          { path: "b.md", roles: ["architecture"] },
        ],
        nodes: [...graph.nodes],
        edges: [...graph.edges],
      },
      units: [
        { source: "a.md", title: "A", html: "<p>A</p>" },
        { source: "z.md", title: "Z", html: "<p>Z</p>" },
      ],
    });
    expect(encodePublicationJson(left.manifest)).toBe(
      encodePublicationJson(right.manifest),
    );

    const key = sourceUnitKey("docs/architecture/01/BLK-a.md");
    const resource = buildUnitResource(key, { html: "</script><img src=x>" });
    expect(resource).toContain(
      `window.arcshapePublicationUnits.register("${key}"`,
    );
    expect(resource.toLowerCase()).not.toContain("</script>");
    expect(createHash("sha256").update(key).digest("hex")).toHaveLength(64);
  });

  it("uses unique allowlisted resource paths for every publication unit", () => {
    const publication = createArchitecturePublication({
      graph: {
        ...graph,
        inventory: [
          { path: "docs/architecture/a.md", roles: ["architecture"] },
          { path: "docs/architecture/b.md", roles: ["architecture"] },
        ],
      },
      units: [
        { source: "docs/architecture/a.md", title: "A", html: "A" },
        { source: "docs/architecture/b.md", title: "B", html: "B" },
      ],
    });
    expect(Object.values(publication.manifest.resources)).toEqual(
      Object.keys(publication.manifest.resources).map(
        (key) => `units/${key}.js`,
      ),
    );
    expect(new Set(Object.values(publication.manifest.resources)).size).toBe(2);
  });
});

describe("generated publication contract", () => {
  it(
    "loads only the sections declared by the shared project profile",
    async () => {
      const root = await createCanonicalTempDirectory(
        "arcshape-139-partial-profile-",
      );
      tempRoots.push(root);
      await writeReaderFixture(root, "docs/architecture", "Partial profile", {
        sectionNumbers: ["01"],
        profile: ["01"],
      });
      const snapshot = join(root, "published.html");
      buildSite(root, ["--format", "snapshot", "--out", snapshot]);
      const html = await readFile(snapshot, "utf8");
      const publication = JSON.parse(
        html.match(
          /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
        )[1],
      ).publication;

      expect(publication.coverage.profile).toMatchObject({
        profileSource: "declared",
        expectedSections: ["01"],
        observedSections: ["01"],
        missingSections: [],
      });
      expect(publication.coverage.missingSections).toEqual([]);
    },
    productPublicationFixtureTimeout,
  );

  it("reports narrative sections even when the graph has no typed artifacts", async () => {
    const root = await createCanonicalTempDirectory("arcshape-139-legacy-");
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Legacy narrative");
    execFileSync("git", ["init", "-q"], { cwd: root });
    execFileSync("git", ["config", "user.name", "ArcShape Test"], {
      cwd: root,
    });
    execFileSync("git", ["config", "user.email", "test@arcshape.invalid"], {
      cwd: root,
    });
    execFileSync("git", ["add", "docs/architecture"], { cwd: root });
    execFileSync("git", ["commit", "-qm", "fixture"], { cwd: root });
    const revision = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
    }).trim();
    const snapshot = join(root, "published.html");
    buildSite(root, ["--format", "snapshot", "--out", snapshot]);
    const html = await readFile(snapshot, "utf8");
    buildSite(root, ["--format", "snapshot", "--out", snapshot]);
    expect(await readFile(snapshot, "utf8")).toBe(html);
    const publication = JSON.parse(
      html.match(
        /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
      )[1],
    ).publication;

    expect(publication.coverage.typedArtifactCount).toBe(0);
    expect(publication.coverage.profile.observedSections).toEqual(
      Array.from({ length: 12 }, (_, index) =>
        String(index + 1).padStart(2, "0"),
      ),
    );
    expect(publication.coverage.missingSections).toEqual([]);
    expect(publication.provenance.sourceRevision).toBe(revision);
    expect(publication.provenance.rendererVersion).toMatch(
      /^sha256:[a-f0-9]{64}$/,
    );

    const interactive = join(root, "published-reader");
    buildSite(root, ["--format", "interactive", "--out", interactive]);
    const interactiveHtml = await readFile(
      join(interactive, "index.html"),
      "utf8",
    );
    const payloadMatch = interactiveHtml.match(
      /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
    );
    const pageData = JSON.parse(payloadMatch[1]);
    expect(
      pageData.publication.coverage.untypedArchitectureSourceCount,
    ).toBeGreaterThan(0);
    const browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox"],
    });
    try {
      const page = await browser.newPage();
      await page.setContent(interactiveHtml);
      await page.evaluate(() => {
        location.hash = "#/explorer";
      });
      await playwrightExpect(page.locator(".explorer-empty")).toContainText(
        "legacy or unclassified architecture sources remain in the narrative sections",
      );
      const trulyEmpty = structuredClone(pageData);
      trulyEmpty.publication.nodes = [];
      trulyEmpty.publication.edges = [];
      trulyEmpty.publication.coverage.typedArtifactCount = 0;
      trulyEmpty.publication.coverage.untypedArchitectureSourceCount = 0;
      const emptyHtml = interactiveHtml.replace(
        payloadMatch[0],
        `<script id="arc42-data" type="application/json">${encodePublicationJson(trulyEmpty)}</script>`,
      );
      await page.setContent(emptyHtml);
      await page.evaluate(() => {
        location.hash = "#/explorer";
      });
      await playwrightExpect(page.locator(".explorer-empty")).toHaveText(
        "This publication contains no typed artifacts or unclassified architecture sources.",
      );
    } finally {
      await browser.close();
    }

    const sectionPath = join(root, "docs/architecture/01-section-01/README.md");
    await writeFile(
      sectionPath,
      (await readFile(sectionPath, "utf8")) +
        "\nDirty source under the same HEAD.\n",
    );
    buildSite(root, ["--format", "snapshot", "--out", snapshot]);
    const changedHtml = await readFile(snapshot, "utf8");
    const changedPublication = JSON.parse(
      changedHtml.match(
        /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
      )[1],
    ).publication;
    expect(
      execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: root,
        encoding: "utf8",
      }).trim(),
    ).toBe(revision);
    expect(changedPublication.provenance.graphInventoryFingerprint).not.toBe(
      publication.provenance.graphInventoryFingerprint,
    );
    expect(changedHtml).not.toBe(html);
  }, 120_000);

  it("keeps legacy diagrams readable and hostile Markdown inert across publication routes", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-139-legacy-diagrams-",
    );
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Legacy diagrams");

    const architecture = join(root, "docs/architecture");
    const sectionSource = join(architecture, "01-section-01/README.md");
    const hostileMetadata = `</script><script>window.${hostileExecutionGlobals[0]} = true;</script>`;
    const hostileBody = [
      `Visible authored text: ${safeHostileBodySentinel}.`,
      "<script>window.__arcshapeA11ScriptExecuted = true;</script>",
      '<div title="quoted" onmouseover="window.__arcshapeA11EventExecuted = true">quoted content</div>',
      "[unsafe link](javascript:window.__arcshapeA11UrlExecuted=true)",
      "<!-- source comment --> --><script>window.__arcshapeA11CommentExecuted = true;</script>",
    ].join("\n\n");
    const legacyMarkdown =
      `---\ntitle: Section 01\narc42-section: "01"\ndescription: ${JSON.stringify(`Legacy section with supported diagrams. ${hostileMetadata}`)}\n---\n\n` +
      "# Section 01\n\n" +
      "This legacy route marker keeps the authored section searchable.\n\n" +
      hostileBody +
      "\n\n" +
      "Legacy context is a separately searchable architecture source.\n\n" +
      "```archify\n" +
      (await readFile(
        new URL("./fixtures/native-diagrams/sequence.json", import.meta.url),
        "utf8",
      )) +
      "\n```\n\n" +
      "```mermaid\nflowchart LR\naccTitle: Legacy reader and shared unit\nReader[Legacy reader] --> Unit[Shared publication unit]\n```\n";
    await writeFile(sectionSource, legacyMarkdown);
    const authoredSectionBytes = await readFile(sectionSource);
    const artifactSource = join(architecture, "01-section-01/CTX-LEGACY.md");
    const authoredArtifact =
      '---\nid: CTX-LEGACY\ntype: context-definition\ntitle: Legacy context\nsummary: A typed source linked from the legacy section.\narc42-section: "01"\nstatus: current\nschema: arcshape/v1\ncategory: capability\ndefinition: A minimal authored context for publication routing.\n---\n\n# Legacy context\n\nThis body belongs to the architecture source.\n\n' +
      hostileBody +
      "\n";
    await writeFile(artifactSource, authoredArtifact);
    const authoredArtifactBytes = await readFile(artifactSource);

    const folder = join(root, "published-folder");
    const snapshot = join(root, "published-snapshot.html");
    // buildSite selects Mermaid explicitly; the default auto mode may convert
    // supported Mermaid flowcharts into native figures.
    const folderLog = buildSite(root, [
      "--format",
      "interactive",
      "--out",
      folder,
    ]);
    const snapshotLog = buildSite(root, [
      "--format",
      "snapshot",
      "--out",
      snapshot,
    ]);
    expect(folderLog).toContain("publication-bodies:");
    expect(snapshotLog).toContain("publication-bodies:");

    const folderManifest = JSON.parse(
      await readFile(join(folder, "publication.json"), "utf8"),
    );
    const snapshotHtml = await readFile(snapshot, "utf8");
    const folderHtml = await readFile(join(folder, "index.html"), "utf8");
    const folderData = readSnapshotData(folderHtml);
    const snapshotData = readSnapshotData(snapshotHtml);
    const expectedDescription = `Legacy section with supported diagrams. ${hostileMetadata}`;
    for (const generatedPage of [folderHtml, snapshotHtml]) {
      expect(generatedPage).not.toContain(hostileMetadata);
    }
    for (const data of [folderData, snapshotData]) {
      expect(
        data.sections.find(({ number }) => number === "01")?.description,
      ).toBe(expectedDescription);
    }
    const sourcePath = "docs/architecture/01-section-01/README.md";
    const sectionUnit = folderManifest.units.find(
      (unit) => unit.source === sourcePath,
    );
    expect(sectionUnit).toBeDefined();
    const snapshotSectionUnit = snapshotData.publication.units.find(
      (unit) => unit.source === sourcePath,
    );
    expect(snapshotSectionUnit).toMatchObject({
      key: sectionUnit.key,
      source: sectionUnit.source,
      digest: sectionUnit.digest,
    });
    const folderBody = await readPublishedUnitBody(folder, sectionUnit.key);
    const snapshotBody = readSnapshotUnitBody(
      snapshotHtml,
      snapshotData,
      sectionUnit.key,
    );
    for (const body of [folderBody, snapshotBody]) {
      expect(body).toContain(
        "This legacy route marker keeps the authored section searchable.",
      );
      expect(body).toContain("Legacy reader and shared unit");
      expect(body).toContain('class="diagram"');
      expect(body).toContain("Renderer: Mermaid");
      expect(body).toContain(safeHostileBodySentinel);
      expect(body).not.toContain("<script>");
      expect(body).not.toContain("<div title=");
      expect(body).not.toContain('href="javascript:');
    }
    expect(folderBody).toContain('class="native-diagram"');
    expect(folderBody).toContain("data-native-frame");
    expect(folderBody).toContain("native-open");
    expect(snapshotBody).toContain('class="native-diagram"');
    expect(snapshotBody).toContain("<img");
    expect(snapshotBody).not.toContain("data-native-frame");
    expect(snapshotBody).not.toContain("native-open");

    const expectedArtifact = {
      id: "arcshape:CTX-LEGACY",
      source: "docs/architecture/01-section-01/CTX-LEGACY.md",
    };
    const artifactUnit = folderManifest.units.find(
      (unit) => unit.source === expectedArtifact.source,
    );
    expect(artifactUnit).toBeDefined();
    const artifactBody = await readPublishedUnitBody(folder, artifactUnit.key);
    expect(
      readSnapshotUnitBody(snapshotHtml, snapshotData, artifactUnit.key),
    ).toBe(artifactBody);
    for (const publication of [folderManifest, snapshotData.publication]) {
      expect(publication.nodes).toHaveLength(1);
      expect(publication.nodes[0]).toMatchObject(expectedArtifact);
      expect(publication.edges).toEqual([]);
    }
    expect(artifactBody).not.toContain("<script>");
    expect(artifactBody).not.toContain("<div title=");
    expect(artifactBody).not.toContain('href="javascript:');
    expect(artifactBody).toContain(safeHostileBodySentinel);
    expect(await readFile(sectionSource)).toEqual(authoredSectionBytes);
    expect(await readFile(artifactSource)).toEqual(authoredArtifactBytes);
    expect(snapshotData.publication.nodes[0]).toMatchObject({
      sourceDigest: folderManifest.nodes[0].sourceDigest,
    });
    expect(artifactUnit.sourceLink).toBeNull();
    expect(
      snapshotData.publication.units.find(
        (unit) => unit.source === expectedArtifact.source,
      ).sourceLink,
    ).toBeNull();

    const server = await servePublicationRoutes(folder, snapshot);
    try {
      const baseUrl = server.baseUrl;
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          for (const entry of [
            {
              name: "folder-file",
              url: pathToFileURL(join(folder, "index.html")).href,
              folderMode: true,
            },
            {
              name: "folder-static",
              url: `${baseUrl}index.html`,
              folderMode: true,
            },
            {
              name: "snapshot-file",
              url: pathToFileURL(snapshot).href,
              folderMode: false,
            },
            {
              name: "snapshot-static",
              url: `${baseUrl}snapshot.html`,
              folderMode: false,
            },
          ]) {
            await verifyLegacyDiagramJourney(browser, entry, {
              expectedSectionBody: entry.folderMode ? folderBody : snapshotBody,
              expectedArtifactBody: artifactBody,
              artifactId: expectedArtifact.id,
              hostileExecutionGlobals,
              openNativeViewer: entry.name === "folder-static",
            });
          }
          await verifyLegacyDiagramFallbacks(browser, baseUrl);
        } finally {
          await browser.close();
        }
      }
    } finally {
      await server.close();
    }
  }, 120_000);

  it("publishes encoded repository source links for artifact details in both build modes", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-140-source-links-",
    );
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Source links");
    const gitInit = spawnSync("git", ["init", "-q"], {
      cwd: root,
      encoding: "utf8",
    });
    expect(gitInit.status, gitInit.stderr).toBe(0);
    const gitRemote = spawnSync(
      "git",
      ["remote", "add", "origin", "https://github.com/example/arcshape.git"],
      { cwd: root, encoding: "utf8" },
    );
    expect(gitRemote.status, gitRemote.stderr).toBe(0);

    const artifactPath = join(
      root,
      "docs/architecture/01-section-01/BLK-source links.md",
    );
    await writeFile(
      artifactPath,
      '---\nid: BLK-SOURCE-LINKS\ntype: building-block\ntitle: Source link fixture\nsummary: Verifies the authored repository source URL.\narc42-section: "01"\nstatus: current\nschema: arcshape/v1\nresponsibility: Keeps the source destination bound to its repository and ref.\n---\n\n# Source link fixture\n',
    );

    const folder = join(root, "published-folder");
    const snapshot = join(root, "published-snapshot.html");
    const sourceRef = "feature/reader source links";
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      folder,
      "--source-ref",
      sourceRef,
    ]);
    buildSite(root, [
      "--format",
      "snapshot",
      "--out",
      snapshot,
      "--source-ref",
      sourceRef,
    ]);

    const sourcePath = "docs/architecture/01-section-01/BLK-source links.md";
    const expectedSourceLink =
      "https://github.com/example/arcshape/blob/feature%2Freader%20source%20links/docs/architecture/01-section-01/BLK-source%20links.md";
    const folderManifest = JSON.parse(
      await readFile(join(folder, "publication.json"), "utf8"),
    );
    const folderUnit = folderManifest.units.find(
      (unit) => unit.source === sourcePath,
    );
    expect(folderUnit).toMatchObject({
      key: expect.any(String),
      sourceLink: expectedSourceLink,
    });

    const snapshotData = readSnapshotData(await readFile(snapshot, "utf8"));
    const snapshotUnit = snapshotData.publication.units.find(
      (unit) => unit.source === sourcePath,
    );
    expect(snapshotUnit).toMatchObject({
      key: folderUnit.key,
      sourceLink: expectedSourceLink,
    });
    // The old repository-relative value resolved below the generated output
    // directory, where the authored docs file does not exist.
    expect(folderUnit.sourceLink).not.toBe(sourcePath);
    expect(await exists(join(folder, sourcePath))).toBe(false);
    expect(new URL(folderUnit.sourceLink).origin).toBe("https://github.com");
  }, 120_000);

  it("records explicit body-free ProductShape observations and exact consumer pins", async () => {
    const root = await createCanonicalTempDirectory("arcshape-139-product-");
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Provider fixture");
    const id = "FR-PUBLICATION-OBSERVATION";
    const digest = `sha256:${"a".repeat(64)}`;
    const source = "docs/architecture/01-section-01/CTX-product.md";
    await writeFile(
      join(root, source),
      `---\nid: CTX-product\ntype: context-definition\ntitle: Product-linked context\nsummary: Architecture retains a product reference.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${id}\n---\nArchitecture-owned text.\n\n<!-- pdac:cite id="${id}" digest="${digest}" -->\n`,
    );
    const calls = await installProductObservationFixture(root, {
      id,
      digest,
      lifecycle: "proposed",
    });
    const output = join(root, "published.html");

    buildSite(root, ["--format", "snapshot", "--out", output]);
    expect(await exists(calls)).toBe(false);
    const defaultPublication = readSnapshotPublication(
      await readFile(output, "utf8"),
    );
    expect(defaultPublication.productProvider).toMatchObject({
      requested: false,
      state: "not-requested",
      referencesReported: 0,
    });

    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    const log = buildSite(root, [
      "--format",
      "snapshot",
      "--out",
      output,
      "--include-product",
    ]);
    const html = await readFile(output, "utf8");
    const publication = readSnapshotPublication(html);
    expect(log).toContain("publication-bodies:");
    expect(publication.productProvider).toMatchObject({
      requested: true,
      state: "available",
      asOf: "publication-build",
      referenceCount: 1,
      referencesReported: 1,
      consumersReported: 1,
    });
    expect(publication.productProvider.references[0]).toMatchObject({
      id: `productshape:${id}`,
      availability: "available",
      referenceState: "current",
      reference: { lifecycle: "proposed", digest },
      consumers: [{ source, pinState: "current" }],
    });
    expect(JSON.stringify(publication.productProvider)).not.toContain(
      "PRODUCT_BODY_SECRET",
    );
    expect(html).not.toContain("PRODUCT_BODY_SECRET");
    expect(html).toContain("Product references at this build");
    expect((await readFile(calls, "utf8")).trim().split("\n")).toHaveLength(2);

    await installProductObservationFixture(root, {
      id,
      digest,
      lifecycle: "proposed",
      citationSource: "docs/architecture/01-section-01/OTHER.md",
    });
    buildSite(root, [
      "--format",
      "snapshot",
      "--out",
      output,
      "--include-product",
    ]);
    const wrongConsumer = readSnapshotPublication(
      await readFile(output, "utf8"),
    ).productProvider;
    expect(wrongConsumer.consumers).toMatchObject([
      { source, availability: "available", referenceState: "current" },
    ]);
    expect(wrongConsumer.references[0].consumers).toMatchObject([
      { source, pinState: "missing" },
    ]);
  }, 60_000);

  it("keeps explicit ProductShape requests disabled without permission and exposes stale pins", async () => {
    const denied = await createCanonicalTempDirectory(
      "arcshape-139-product-denied-",
    );
    tempRoots.push(denied);
    await writeReaderFixture(denied, "docs/architecture", "Denied fixture");
    const id = "FR-DENIED-OBSERVATION";
    const digest = `sha256:${"b".repeat(64)}`;
    const source = "docs/architecture/01-section-01/CTX-product.md";
    await writeProductReference(denied, source, id, digest);
    const deniedCalls = await installProductObservationFixture(denied, {
      id,
      digest,
    });
    const deniedOutput = join(denied, "published.html");
    buildSite(denied, [
      "--format",
      "snapshot",
      "--out",
      deniedOutput,
      "--include-product",
    ]);
    expect(await exists(deniedCalls)).toBe(false);
    expect(
      readSnapshotPublication(await readFile(deniedOutput, "utf8"))
        .productProvider.references[0],
    ).toMatchObject({ availability: "disabled", cause: "provider-disabled" });

    const stale = await createCanonicalTempDirectory(
      "arcshape-139-product-stale-",
    );
    tempRoots.push(stale);
    await writeReaderFixture(stale, "docs/architecture", "Stale fixture");
    await writeProductReference(stale, source, id, digest);
    await mkdir(join(stale, ".arcshape"), { recursive: true });
    await writeFile(
      join(stale, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    await installProductObservationFixture(stale, {
      id,
      digest,
      citationStatus: "stale",
    });
    const staleOutput = join(stale, "published.html");
    buildSite(stale, [
      "--format",
      "snapshot",
      "--out",
      staleOutput,
      "--include-product",
    ]);
    expect(
      readSnapshotPublication(await readFile(staleOutput, "utf8"))
        .productProvider.references[0].consumers[0],
    ).toMatchObject({ source, pinState: "stale" });

    const unresolved = await createCanonicalTempDirectory(
      "arcshape-139-product-unresolved-",
    );
    tempRoots.push(unresolved);
    await writeReaderFixture(unresolved, "docs/architecture", "Unresolved");
    await writeProductReference(unresolved, source, id, digest);
    await mkdir(join(unresolved, ".arcshape"), { recursive: true });
    await writeFile(
      join(unresolved, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    await installProductObservationFixture(unresolved, {
      id,
      digest,
      citationStatus: "unresolved",
    });
    const unresolvedOutput = join(unresolved, "published.html");
    buildSite(unresolved, [
      "--format",
      "snapshot",
      "--out",
      unresolvedOutput,
      "--include-product",
    ]);
    expect(
      readSnapshotPublication(await readFile(unresolvedOutput, "utf8"))
        .productProvider.references[0].consumers[0],
    ).toMatchObject({ source, pinState: "unresolved" });

    const missing = await createCanonicalTempDirectory(
      "arcshape-139-product-missing-",
    );
    tempRoots.push(missing);
    await writeReaderFixture(missing, "docs/architecture", "Missing");
    await writeProductReference(missing, source, id, digest);
    await mkdir(join(missing, ".arcshape"), { recursive: true });
    await writeFile(
      join(missing, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    await installProductObservationFixture(missing, {
      id,
      digest,
      missing: true,
    });
    const missingOutput = join(missing, "published.html");
    buildSite(missing, [
      "--format",
      "snapshot",
      "--out",
      missingOutput,
      "--include-product",
    ]);
    expect(
      readSnapshotPublication(await readFile(missingOutput, "utf8"))
        .productProvider.references[0],
    ).toMatchObject({
      availability: "available",
      referenceState: "missing",
      cause: "unknown-id",
      consumers: [{ source, pinState: "missing" }],
    });

    const absent = await createCanonicalTempDirectory(
      "arcshape-139-product-absent-",
    );
    tempRoots.push(absent);
    await writeReaderFixture(absent, "docs/architecture", "Absent provider");
    await writeProductReference(absent, source, id, digest);
    await mkdir(join(absent, ".arcshape"), { recursive: true });
    await writeFile(
      join(absent, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    const absentOutput = join(absent, "published.html");
    buildSite(absent, [
      "--format",
      "snapshot",
      "--out",
      absentOutput,
      "--include-product",
    ]);
    expect(
      readSnapshotPublication(await readFile(absentOutput, "utf8"))
        .productProvider.references[0],
    ).toMatchObject({
      availability: "absent",
      cause: "provider-absent",
      consumers: [{ source, pinState: "unavailable" }],
    });
  }, 90_000);

  it("renders as-of citation and provider observations without changing authority", async () => {
    const root = await createCanonicalTempDirectory("arcshape-140-authority-");
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Authority fixture");
    const source = "docs/architecture/01-section-01/CTX-product.md";
    const sourcePath = join(root, source);
    const artifactId = "CTX-PRODUCT-LINK";
    await writeFile(
      sourcePath,
      `---\nid: ${artifactId}\ntype: context-definition\ntitle: Product-linked context\nsummary: Architecture links to an authoritative product source.\narc42-section: "01"\nstatus: current\nschema: arcshape/v1\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: FR-PUBLICATION-INTENT\n---\n\n# Product-linked context\n\nThis architecture source records the link; it does not copy the product definition.\n`,
    );
    const localSource = join(
      root,
      "docs/architecture/01-section-01/CTX-LOCAL.md",
    );
    await writeFile(
      localSource,
      '---\nid: CTX-LOCAL\ntype: context-definition\ntitle: Local context\nsummary: Architecture-owned local context.\narc42-section: "01"\nstatus: current\nschema: arcshape/v1\ncategory: capability\ndefinition: This local definition is the context authority.\n---\n\n# Local context\n\nThe local architecture definition remains authoritative.\n',
    );
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );

    const cli = join(repository, "packages/cli/src/bin/arcshape.mjs");
    const consumer = "openspec/architecture-authority-pin.md";
    await mkdir(join(root, "openspec"), { recursive: true });
    const pin = JSON.parse(
      execFileSync(
        process.execPath,
        [
          cli,
          "citations",
          "create",
          "--root",
          root,
          "--id",
          artifactId,
          "--consumer",
          consumer,
          "--format",
          "json",
        ],
        { cwd: root, encoding: "utf8" },
      ),
    );
    expect(pin.ok).toBe(true);
    await writeFile(
      join(root, consumer),
      `# Native citation fixture\n\n${pin.text}\n`,
    );
    await writeFile(
      sourcePath,
      `${await readFile(sourcePath, "utf8")}\nAuthored after the pin was created.\n`,
    );
    const output = join(root, "published");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      output,
      "--site-base",
      "/",
      "--include-product",
    ]);
    const manifest = JSON.parse(
      await readFile(join(output, "publication.json"), "utf8"),
    );
    expect(
      manifest.nodes.find((node) => node.id === `arcshape:${artifactId}`),
    ).toMatchObject({ citations: { states: { stale: 1 } } });
    expect(manifest.productProvider).toMatchObject({
      requested: true,
      state: "absent",
      asOf: "publication-build",
      references: [
        {
          id: "productshape:FR-PUBLICATION-INTENT",
          availability: "absent",
          cause: "provider-absent",
        },
      ],
    });
    expect(JSON.stringify(manifest.productProvider)).not.toContain(
      "PRODUCT_BODY_SECRET",
    );

    const server = createServer(async (request, response) => {
      const path = resolve(
        output,
        decodeURIComponent(
          new URL(request.url, "http://127.0.0.1").pathname.slice(1),
        ),
      );
      if (path !== output && !path.startsWith(`${output}${sep}`)) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      try {
        const body = await readFile(path);
        response.writeHead(200, {
          "Content-Type": path.endsWith(".js")
            ? "text/javascript; charset=utf-8"
            : path.endsWith(".json")
              ? "application/json; charset=utf-8"
              : "text/html; charset=utf-8",
        });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
          });
          await page.goto(
            `http://127.0.0.1:${server.address().port}/index.html#/explorer?source=all&a=light`,
          );
          const search = page.getByRole("searchbox", {
            name: "Search artifact metadata",
          });
          await search.fill(artifactId);
          await playwrightExpect(
            page.locator(`.explorer-node[data-id="arcshape:${artifactId}"]`),
          ).toHaveCount(1);
          await page
            .locator(`.explorer-node[data-id="arcshape:${artifactId}"]`)
            .click();
          const detail = page.locator(".explorer-detail");
          await playwrightExpect(detail.locator(".detail-title")).toHaveText(
            "Product-linked context",
          );
          await playwrightExpect(
            detail.locator(".explorer-citation-observation"),
          ).toContainText("stale 1");
          await playwrightExpect(
            detail.locator(".explorer-citation-observation"),
          ).toContainText("Stale pins need review");
          await playwrightExpect(
            detail.locator(".explorer-citation-observation"),
          ).toContainText("Navigation targets: current 1");
          await playwrightExpect(
            detail.locator(".explorer-provider-observation"),
          ).toContainText(
            "ProductShape provider: absent · as of publication-build",
          );
          await playwrightExpect(
            detail.locator(".explorer-product-references li"),
          ).toContainText("cause provider-absent");
          await playwrightExpect(
            detail.locator(".explorer-product-references li"),
          ).toContainText("not a fallback product definition");
          await playwrightExpect(
            detail.locator(".detail-body .doc-body"),
          ).toContainText("it does not copy the product definition");
          await playwrightExpect(detail).not.toContainText(
            "PRODUCT_BODY_SECRET",
          );

          await detail.getByRole("button", { name: "Close details" }).click();
          await expect
            .poll(() =>
              page.evaluate((id) => {
                const focused = document.activeElement;
                const rect = focused?.getBoundingClientRect();
                return {
                  route: location.hash.split("?")[0],
                  emptyDetail:
                    !document.querySelector(".explorer-detail") &&
                    Boolean(document.querySelector(".explorer-map-guidance")),
                  focusedArtifact: focused?.dataset.id === id,
                  focusVisible:
                    Boolean(rect) &&
                    rect.width > 0 &&
                    rect.height > 0 &&
                    rect.bottom > 0 &&
                    rect.top < window.innerHeight,
                };
              }, `arcshape:${artifactId}`),
            )
            .toEqual({
              route: "#/explorer",
              emptyDetail: true,
              focusedArtifact: true,
              focusVisible: true,
            });
          await search.fill("CTX-LOCAL");
          await playwrightExpect(
            page.locator('.explorer-node[data-id="arcshape:CTX-LOCAL"]'),
          ).toHaveCount(1);
          const browserErrors = [];
          const failedRequests = [];
          const onPageError = (error) => {
            if (browserErrors.length < 8) {
              browserErrors.push({ type: "pageerror", message: error.message });
            }
          };
          const onConsole = (message) => {
            if (message.type() === "error" && browserErrors.length < 8) {
              browserErrors.push({
                type: "console",
                message: message.text().slice(0, 500),
              });
            }
          };
          const onRequestFailed = (request) => {
            if (failedRequests.length < 8) {
              failedRequests.push({
                url: request.url().slice(0, 500),
                error: request.failure()?.errorText?.slice(0, 300) ?? null,
              });
            }
          };
          page.on("pageerror", onPageError);
          page.on("console", onConsole);
          page.on("requestfailed", onRequestFailed);
          try {
            await page
              .locator('.explorer-node[data-id="arcshape:CTX-LOCAL"]')
              .click();
            await playwrightExpect(
              page.locator(".explorer-authority-note"),
            ).toContainText("owned by its architecture source");
            await playwrightExpect(
              page.locator(".explorer-detail .detail-body .doc-body"),
            ).toContainText(
              "local architecture definition remains authoritative",
            );
            await playwrightExpect(
              page.locator(".explorer-product-references"),
            ).toHaveCount(0);
          } catch (error) {
            const pageState = await page
              .evaluate(() => ({
                url: location.href,
                hash: location.hash,
                selectedIds: Array.from(
                  document.querySelectorAll(".explorer-node.is-selected"),
                )
                  .map((node) => node.getAttribute("data-id"))
                  .slice(0, 8),
                activeNodeId:
                  document.activeElement?.getAttribute("data-id") ?? null,
                detailPresent: Boolean(
                  document.querySelector(".explorer-detail"),
                ),
                detailTitle:
                  document.querySelector(".explorer-detail .detail-title")
                    ?.textContent ?? null,
                detailBodyPresent: Boolean(
                  document.querySelector(
                    ".explorer-detail .detail-body .doc-body",
                  ),
                ),
              }))
              .catch((stateError) => ({
                stateCaptureError: String(stateError.message).slice(0, 500),
              }));
            console.info(
              `[publication-ctx-local-click-failure] ${JSON.stringify({
                browser: browserType.name(),
                pageState,
                browserErrors,
                failedRequests,
                assertion: String(error.message).slice(0, 1000),
              })}`,
            );
            throw error;
          } finally {
            page.off("pageerror", onPageError);
            page.off("console", onConsole);
            page.off("requestfailed", onRequestFailed);
          }
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await once(server, "close");
    }
  }, 120_000);

  it("renders checked-state boundaries across public ProductShape and native observations", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-140-state-matrix-",
    );
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "State matrix fixture");
    await cp(
      join(repository, "docs/product/model"),
      join(root, "docs/product/model"),
      { recursive: true },
    );
    await cp(join(repository, ".product"), join(root, ".product"), {
      recursive: true,
    });
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );

    const productShapeBin = join(
      repository,
      "node_modules/@prodshape/cli/dist/bin.js",
    );
    const productPackage = join(repository, "node_modules/@prodshape/cli");
    const adopterPackage = join(root, "node_modules/@prodshape/cli");
    await mkdir(dirname(adopterPackage), { recursive: true });
    await symlink(
      productPackage,
      adopterPackage,
      process.platform === "win32" ? "junction" : "dir",
    );

    const productId = "FR-ARC42-DOCUMENTATION";
    const firstInspect = JSON.parse(
      execFileSync(
        process.execPath,
        [productShapeBin, "inspect", productId, "--format", "json"],
        { cwd: root, encoding: "utf8" },
      ),
    );
    const productSource = join(root, firstInspect.path);
    await writeFile(
      productSource,
      `${await readFile(productSource, "utf8")}\n<!-- PRODUCT_BODY_SECRET -->\n`,
    );
    const inspected = JSON.parse(
      execFileSync(
        process.execPath,
        [productShapeBin, "inspect", productId, "--format", "json"],
        { cwd: root, encoding: "utf8" },
      ),
    );
    const productPayload = execFileSync(
      process.execPath,
      [
        productShapeBin,
        "cite",
        "--id",
        productId,
        "--digest",
        inspected.digest,
      ],
      { cwd: root, encoding: "utf8" },
    ).trim();
    expect(productPayload).toMatch(
      /^pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:[a-f0-9]{64}"$/,
    );

    const evidenceBytes = Buffer.from(
      "# Authored evidence reference\nThis source is intentionally not fetched by the site build.\n",
    );
    await mkdir(join(root, "evidence"), { recursive: true });
    await writeFile(join(root, "evidence/observation.md"), evidenceBytes);
    const evidenceDigest = `sha256:${createHash("sha256").update(evidenceBytes).digest("hex")}`;
    const originalProductContext =
      "docs/architecture/01-section-01/CTX-PRODUCT.md";
    const movedProductContext =
      "docs/architecture/01-section-01/CTX-PRODUCT-MOVED.md";
    const productContext = `---\nid: CTX-PRODUCT\ntype: context-definition\ntitle: Product-linked proposed context\nsummary: Architecture retains a product reference and authored evidence link.\narc42-section: "01"\nstatus: proposed\nschema: arcshape/v1\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${productId}\nevidence:\n  - path: evidence/observation.md\n    digest: ${evidenceDigest}\n---\n\n# Product-linked proposed context\n\nThis architecture source links to product intent without copying its definition.\n\n<!-- ${productPayload} -->\n`;
    await writeFile(join(root, originalProductContext), productContext);

    const supersededPath = "docs/architecture/01-section-01/CTX-SUPERSEDED.md";
    await writeFile(
      join(root, supersededPath),
      '---\nid: CTX-SUPERSEDED\ntype: context-definition\ntitle: Superseded local context\nsummary: This authored architecture context is superseded.\narc42-section: "01"\nstatus: superseded\nschema: arcshape/v1\ncategory: capability\ndefinition: Architecture-owned historical context.\n---\n\n# Superseded local context\n\nThe authored lifecycle is not a citation state.\n',
    );

    const arcshapeBin = join(repository, "packages/cli/src/bin/arcshape.mjs");
    const createNativePin = (id, consumer) =>
      JSON.parse(
        execFileSync(
          process.execPath,
          [
            arcshapeBin,
            "citations",
            "create",
            "--root",
            root,
            "--id",
            id,
            "--consumer",
            consumer,
            "--format",
            "json",
          ],
          { cwd: root, encoding: "utf8" },
        ),
      );
    const proposedConsumer = "openspec/proposed-context.md";
    const supersededConsumer = "openspec/superseded-context.md";
    await mkdir(join(root, "openspec"), { recursive: true });
    const proposedPin = createNativePin("CTX-PRODUCT", proposedConsumer);
    const supersededPin = createNativePin("CTX-SUPERSEDED", supersededConsumer);
    expect(proposedPin.ok).toBe(true);
    expect(supersededPin.ok).toBe(true);
    await writeFile(
      join(root, proposedConsumer),
      `# Proposed context review\n\n${proposedPin.text}\n`,
    );
    await writeFile(
      join(root, supersededConsumer),
      `# Superseded context review\n\n${supersededPin.text}\n`,
    );
    await mkdir(dirname(join(root, movedProductContext)), { recursive: true });
    await rename(
      join(root, originalProductContext),
      join(root, movedProductContext),
    );
    await writeFile(
      join(root, supersededPath),
      `${await readFile(join(root, supersededPath), "utf8")}\nAuthored after pin creation.\n`,
    );

    const outputAvailable = join(root, "published-available");
    const outputNotRequested = join(root, "published-not-requested");
    const outputUnavailable = join(root, "published-unavailable");
    const common = [
      "--format",
      "interactive",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ];
    buildSite(root, [
      ...common,
      "--out",
      outputAvailable,
      "--site-base",
      "/available/",
      "--include-product",
    ]);
    buildSite(root, [
      ...common,
      "--out",
      outputNotRequested,
      "--site-base",
      "/not-requested/",
    ]);

    const availableManifest = JSON.parse(
      await readFile(join(outputAvailable, "publication.json"), "utf8"),
    );
    expect(availableManifest.productProvider).toMatchObject({
      requested: true,
      state: "available",
      packageVersion: "0.26.0",
      asOf: "publication-build",
    });
    expect(availableManifest.productProvider.references[0]).toMatchObject({
      id: `productshape:${productId}`,
      availability: "available",
      referenceState: "current",
      reference: {
        lifecycle: inspected.status,
        source: inspected.path,
        digest: inspected.digest,
      },
      consumers: [{ source: movedProductContext, pinState: "current" }],
    });
    expect(
      availableManifest.nodes.find(
        (node) => node.id === "arcshape:CTX-PRODUCT",
      ),
    ).toMatchObject({
      status: "proposed",
      citations: { states: { current: 1 }, navigationStates: { stale: 1 } },
    });
    expect(
      availableManifest.nodes.find(
        (node) => node.id === "arcshape:CTX-SUPERSEDED",
      ),
    ).toMatchObject({
      status: "superseded",
      citations: { states: { stale: 1 }, navigationStates: { current: 1 } },
    });
    expect(
      await readFile(join(outputAvailable, "index.html"), "utf8"),
    ).not.toContain("PRODUCT_BODY_SECRET");

    const copiedManifest = JSON.parse(
      await readFile(join(productPackage, "package.json"), "utf8"),
    );
    await rm(adopterPackage, { recursive: true, force: true });
    await mkdir(adopterPackage, { recursive: true });
    await writeFile(
      join(adopterPackage, "package.json"),
      JSON.stringify(copiedManifest),
    );
    buildSite(root, [
      ...common,
      "--out",
      outputUnavailable,
      "--site-base",
      "/unavailable/",
      "--include-product",
    ]);
    const unavailableManifest = JSON.parse(
      await readFile(join(outputUnavailable, "publication.json"), "utf8"),
    );
    expect(unavailableManifest.productProvider).toMatchObject({
      requested: true,
      state: "unavailable",
      asOf: "publication-build",
    });
    expect(unavailableManifest.productProvider.references[0]).toMatchObject({
      availability: "unavailable",
      cause: "public-bin-unreadable",
    });
    const notRequestedManifest = JSON.parse(
      await readFile(join(outputNotRequested, "publication.json"), "utf8"),
    );
    expect(notRequestedManifest.productProvider).toMatchObject({
      requested: false,
      state: "not-requested",
      referencesReported: 0,
    });

    const outputs = new Map([
      ["available", outputAvailable],
      ["not-requested", outputNotRequested],
      ["unavailable", outputUnavailable],
    ]);
    const server = createServer(async (request, response) => {
      const segments = new URL(request.url, "http://127.0.0.1").pathname
        .split("/")
        .filter(Boolean);
      const output = outputs.get(segments[0]);
      if (!output) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      const relative = segments.slice(1).join("/") || "index.html";
      const path = resolve(output, decodeURIComponent(relative));
      if (path !== output && !path.startsWith(`${output}${sep}`)) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      try {
        const body = await readFile(path);
        response.writeHead(200, {
          "Content-Type": path.endsWith(".js")
            ? "text/javascript; charset=utf-8"
            : path.endsWith(".json")
              ? "application/json; charset=utf-8"
              : "text/html; charset=utf-8",
        });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
          });
          const visitArtifact = async (base, id) => {
            await page.goto(
              `http://127.0.0.1:${server.address().port}/${base}/index.html#/explorer?source=all&a=light`,
            );
            const search = page.getByRole("searchbox", {
              name: "Search artifact metadata",
            });
            await search.fill(id);
            const node = page.locator(
              `.explorer-node[data-id="arcshape:${id}"]`,
            );
            await playwrightExpect(node).toHaveCount(1);
            await node.click();
            return page.locator(".explorer-detail");
          };
          const detail = await visitArtifact("available", "CTX-PRODUCT");
          await playwrightExpect(
            detail.locator(".explorer-facts"),
          ).toContainText("proposed");
          await playwrightExpect(
            detail.locator(".explorer-citation-observation"),
          ).toContainText("current 1");
          await playwrightExpect(
            detail.locator(".explorer-citation-observation"),
          ).toContainText("Navigation targets: stale 1");
          await playwrightExpect(
            detail.locator(".explorer-evidence-observation"),
          ).toContainText("not checked as of this publication build");
          await playwrightExpect(
            detail.locator(".explorer-provider-observation"),
          ).toContainText(
            "ProductShape provider: available · as of publication-build",
          );
          await playwrightExpect(
            detail.locator(".explorer-product-references li"),
          ).toContainText("ProductShape lifecycle active");
          await playwrightExpect(
            detail.locator(".explorer-product-references li"),
          ).toContainText(inspected.path);
          await playwrightExpect(
            detail.locator(".explorer-product-references li"),
          ).toContainText("consumer pin current");
          await playwrightExpect(detail).not.toContainText(
            "PRODUCT_BODY_SECRET",
          );
          await playwrightExpect(detail).toContainText(
            "not a fallback product definition",
          );

          const unavailableDetail = await visitArtifact(
            "unavailable",
            "CTX-PRODUCT",
          );
          await playwrightExpect(
            unavailableDetail.locator(".explorer-provider-observation"),
          ).toContainText(
            "ProductShape provider: unavailable · as of publication-build",
          );
          await playwrightExpect(
            unavailableDetail.locator(".explorer-product-references li"),
          ).toContainText("cause public-bin-unreadable");
          await playwrightExpect(unavailableDetail).toContainText(
            "not a fallback product definition",
          );

          const notRequestedDetail = await visitArtifact(
            "not-requested",
            "CTX-PRODUCT",
          );
          await playwrightExpect(
            notRequestedDetail.locator(".explorer-provider-observation"),
          ).toContainText(
            "ProductShape provider: not-requested · as of not requested",
          );
          await playwrightExpect(
            notRequestedDetail.locator(".explorer-product-references li"),
          ).toContainText("not requested");

          const supersededDetail = await visitArtifact(
            "available",
            "CTX-SUPERSEDED",
          );
          await playwrightExpect(
            supersededDetail.locator(".explorer-facts"),
          ).toContainText("superseded");
          await playwrightExpect(
            supersededDetail.locator(".explorer-citation-observation"),
          ).toContainText("stale 1");
          await playwrightExpect(
            supersededDetail.locator(".explorer-citation-observation"),
          ).toContainText("Stale pins need review");
          await playwrightExpect(
            supersededDetail.locator(".explorer-citation-observation"),
          ).toContainText("Navigation targets: current 1");
          await playwrightExpect(
            supersededDetail.locator(".explorer-evidence-observation"),
          ).toContainText("not checked as of this publication build");
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await once(server, "close");
    }
  }, 180_000);

  it("retries provider-time source races after observations and preserves prior publication on recurrence", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-139-provider-race-",
    );
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Provider race");
    const id = "FR-RACING-OBSERVATION";
    const digest = `sha256:${"c".repeat(64)}`;
    const source = "docs/architecture/01-section-01/CTX-product.md";
    await writeProductReference(root, source, id, digest);
    const output = join(root, "published.html");
    buildSite(root, ["--format", "snapshot", "--out", output]);
    const previous = await readFile(output);
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    const racedSource = join(root, "docs/architecture/01-section-01/README.md");
    const calls = await installProductObservationFixture(root, {
      id,
      digest,
      mutatePath: racedSource,
    });

    expect(() =>
      buildSite(root, [
        "--format",
        "snapshot",
        "--out",
        output,
        "--include-product",
      ]),
    ).toThrow(/Architecture sources changed while publishing/);
    const operations = (await readFile(calls, "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    expect(
      operations.filter(({ operation }) => operation === "inspect"),
    ).toHaveLength(2);
    expect(
      operations.filter(({ operation }) => operation === "citations"),
    ).toHaveLength(2);
    expect(await readFile(output)).toEqual(previous);
  }, 90_000);

  it("builds graph and bodies from the selected implicit custom reader root", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-139-custom-root-",
    );
    tempRoots.push(root);
    const output = await createCanonicalTempDirectory(
      "arcshape-139-custom-publication-",
    );
    tempRoots.push(output);
    await writeReaderFixture(root, "docs/architecture", "Default graph");
    await writeFile(
      join(root, "docs/architecture/01-section-01/BLK-default.md"),
      '---\nid: BLK-default\ntype: building-block\ntitle: Default graph node\nsummary: Default graph node.\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Decoy root.\n---\n\n# Default graph node\n',
    );
    await writeReaderFixture(
      root,
      "examples/custom-reader",
      "Selected custom reader",
    );
    const customArtifact = join(
      root,
      "examples/custom-reader/01-section-01/CTX-custom.md",
    );
    await writeFile(
      customArtifact,
      '---\nid: CTX-custom\ntype: context-definition\ntitle: Custom root context\nsummary: Custom root context.\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Valid custom root artifact.\n---\n\n# Custom root context\n',
    );
    const customDigest = computeArchitectureDigestV1(
      await readFile(customArtifact),
    );
    await mkdir(join(root, "openspec"), { recursive: true });
    await writeFile(
      join(root, "openspec/custom-reader-consumer.md"),
      `# Custom reader consumer\n\n<!-- arcshape:cite id="CTX-custom" hash="${customDigest}" -->\n`,
    );
    const customReport = await verifyArchitectureCitations({
      root,
      scopeOptions: {
        readerDocsDir: join(root, "examples/custom-reader"),
      },
    });
    expect(customReport.diagnostics).toEqual([]);
    expect(customReport.counts).toMatchObject({
      current: 1,
      unavailable: 0,
    });
    buildSite(
      root,
      ["--format", "interactive", "--out", output],
      "examples/custom-reader",
    );

    const manifest = JSON.parse(
      await readFile(join(output, "publication.json"), "utf8"),
    );
    const html = await readFile(join(output, "index.html"), "utf8");
    expect(manifest.nodes.map((node) => node.id)).toEqual([
      "arcshape:CTX-custom",
    ]);
    expect(manifest.nodes[0].citations.states.current).toBe(1);
    expect(manifest.coverage.citationStates).toMatchObject({
      current: 1,
      unavailable: 0,
    });
    expect(html).not.toContain("Selected custom reader");
    const customReadme = manifest.units.find(
      (unit) => unit.source === "examples/custom-reader/README.md",
    );
    expect(customReadme).toBeDefined();
    const customUnitResource = await readFile(
      join(output, "units", `${customReadme.key}.js`),
      "utf8",
    );
    const customFallback = await readFile(
      join(output, "fallback", "units", `${customReadme.key}.html`),
      "utf8",
    );
    expect(customUnitResource).toContain("Selected custom reader");
    expect(customFallback).toContain("Selected custom reader");

    await symlink(
      join(root, "examples/custom-reader"),
      join(root, "custom-reader-alias"),
      "dir",
    );
    const aliasOutput = join(output, "alias-site");
    buildSite(
      root,
      ["--format", "interactive", "--out", aliasOutput],
      "custom-reader-alias",
    );
    const aliasManifest = JSON.parse(
      await readFile(join(aliasOutput, "publication.json"), "utf8"),
    );
    expect(aliasManifest.units).toHaveLength(14);
    expect(aliasManifest.units.every((unit) => unit.key && unit.digest)).toBe(
      true,
    );
    expect(aliasManifest.units[0].source).toMatch(/^examples\/custom-reader\//);

    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [openspec]\n",
    );
    expect(() =>
      buildSite(
        root,
        ["--format", "interactive", "--out", join(output, "configured")],
        "examples/custom-reader",
      ),
    ).toThrow(/ARTIFACT_SCHEMA_INVALID/);
  }, 120_000);

  it("retries one changed-source publication and preserves the prior snapshot after a second race", async () => {
    const root = await createCanonicalTempDirectory("arcshape-139-race-");
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Race fixture");
    const output = join(root, "published.html");
    const sectionPath = join(root, "docs/architecture/01-section-01/README.md");
    buildSite(root, ["--format", "snapshot", "--out", output]);
    const previousOutput = await readFile(output);
    // Mutate inside the generator before its progress write returns. A parent
    // stdout callback cannot establish ordering against final verification.
    const mutationHook = join(root, "publication-race-hook.mjs");
    await writeFile(
      mutationHook,
      [
        'import { appendFileSync } from "node:fs";',
        `const source = ${JSON.stringify(sectionPath)};`,
        "const originalWrite = process.stdout.write;",
        "let mutations = 0;",
        "process.stdout.write = function (chunk, ...args) {",
        "  if (/^arc42-snapshot: \\d+ sections,/.test(String(chunk)) && mutations < 2) {",
        "    mutations += 1;",
        '    appendFileSync(source, "\\nInjected race " + mutations + ".\\n");',
        "  }",
        "  return originalWrite.call(this, chunk, ...args);",
        "};",
      ].join("\n"),
    );
    const previousSource = await readFile(sectionPath, "utf8");
    let stdout = "";
    let stderr = "";
    const child = spawn(
      process.execPath,
      [
        join(repository, "packages/cli/src/bin/arcshape.mjs"),
        "site",
        "build",
        "--docs",
        "docs/architecture",
        "--format",
        "snapshot",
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
          NODE_OPTIONS: [
            process.env.NODE_OPTIONS,
            `--import=${pathToFileURL(mutationHook).href}`,
          ]
            .filter(Boolean)
            .join(" "),
        },
      },
    );
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    const [exitCode] = await once(child, "close");

    expect([...stdout.matchAll(/arc42-snapshot: \d+ sections,/g)]).toHaveLength(
      2,
    );
    expect(await readFile(sectionPath, "utf8")).toBe(
      previousSource + "\nInjected race 1.\n\nInjected race 2.\n",
    );
    expect(exitCode).toBe(2);
    expect(stdout + stderr).toContain(
      "Architecture sources changed while publishing",
    );
    expect(await readFile(output)).toEqual(previousOutput);
  }, 120_000);

  it("restores an owned publication when staged directory replacement fails", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-139-publication-rollback-",
    );
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Rollback fixture");
    const authoredSource = await readFileInventory(
      join(root, "docs/architecture"),
    );
    expect(authoredSource.size).toBe(13);
    const output = join(root, "published-folder");
    buildSite(root, ["--format", "interactive", "--out", output]);
    expect(await readFileInventory(join(root, "docs/architecture"))).toEqual(
      authoredSource,
    );

    const sibling = join(root, "adopter-owned.txt");
    const siblingBytes = Buffer.from(
      "keep this unrelated file byte-for-byte\n",
    );
    await writeFile(sibling, siblingBytes);
    const previousPublication = await readFileInventory(output);
    const authoredTree = await readFileInventory(
      join(root, "docs/architecture"),
    );
    const trace = join(root, "rollback-fault-trace.txt");
    const shim = join(root, "rollback-fault.mjs");
    await writeFile(
      shim,
      [
        'import fs from "node:fs";',
        'import { appendFileSync } from "node:fs";',
        'import { syncBuiltinESMExports } from "node:module";',
        'import { basename } from "node:path";',
        `const output = ${JSON.stringify(output)};`,
        `const trace = ${JSON.stringify(trace)};`,
        "const originalRename = fs.promises.rename;",
        "let priorMoved = false;",
        "fs.promises.rename = async function (from, to, ...args) {",
        "  const source = String(from);",
        "  const destination = String(to);",
        "  if (priorMoved && basename(source) === 'candidate' && destination === output) {",
        "    appendFileSync(trace, 'candidate-rename-failed\\n');",
        "    throw Object.assign(new Error('synthetic staged candidate rename failure'), { code: 'EIO' });",
        "  }",
        "  const result = await originalRename.call(fs.promises, from, to, ...args);",
        "  if (source === output && basename(destination) === 'previous') {",
        "    priorMoved = true;",
        "    appendFileSync(trace, 'previous-moved\\n');",
        "  } else if (priorMoved && basename(source) === 'previous' && destination === output) {",
        "    priorMoved = false;",
        "    appendFileSync(trace, 'previous-restored\\n');",
        "  }",
        "  return result;",
        "};",
        "syncBuiltinESMExports();",
        "",
      ].join("\n"),
    );

    const result = spawnSync(
      process.execPath,
      [
        join(repository, "packages/cli/src/bin/arcshape.mjs"),
        "site",
        "build",
        "--docs",
        "docs/architecture",
        "--format",
        "interactive",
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
          NODE_OPTIONS: [
            process.env.NODE_OPTIONS,
            `--import=${pathToFileURL(shim).href}`,
          ]
            .filter(Boolean)
            .join(" "),
        },
        encoding: "utf8",
        timeout: 120_000,
      },
    );

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "synthetic staged candidate rename failure",
    );
    expect((await readFile(trace, "utf8")).trim().split("\n")).toEqual([
      "previous-moved",
      "candidate-rename-failed",
      "previous-restored",
    ]);
    expect(await readFileInventory(output)).toEqual(previousPublication);
    expect(await readFile(sibling)).toEqual(siblingBytes);
    expect(await readFileInventory(join(root, "docs/architecture"))).toEqual(
      authoredTree,
    );
    expect(
      (await readdir(root)).filter((name) =>
        name.startsWith(".arcshape-publish-"),
      ),
    ).toEqual([]);
  }, 120_000);

  it("preserves an owned snapshot when its staged write fails", async () => {
    const root = await createCanonicalTempDirectory(
      "arcshape-139-snapshot-rollback-",
    );
    tempRoots.push(root);
    await writeReaderFixture(root, "docs/architecture", "Snapshot rollback");
    const authoredSource = await readFileInventory(
      join(root, "docs/architecture"),
    );
    expect(authoredSource.size).toBe(13);
    const snapshot = join(root, "published.html");
    buildSite(root, ["--format", "snapshot", "--out", snapshot]);
    expect(await readFileInventory(join(root, "docs/architecture"))).toEqual(
      authoredSource,
    );
    const previousSnapshot = await readFile(snapshot);
    const sectionPath = join(root, "docs/architecture/01-section-01/README.md");
    await writeFile(
      sectionPath,
      `${await readFile(sectionPath, "utf8")}\nAuthored update for replacement.\n`,
    );
    const authoredTree = await readFileInventory(
      join(root, "docs/architecture"),
    );
    const sibling = join(root, "adopter-owned.txt");
    const siblingBytes = Buffer.from(
      "keep this unrelated file byte-for-byte\n",
    );
    await writeFile(sibling, siblingBytes);

    const unownedOutput = join(root, "adopter-page.html");
    const unownedBytes = Buffer.from("This file belongs to the adopter.\n");
    await writeFile(unownedOutput, unownedBytes);
    const invoke = (output, shim) =>
      spawnSync(
        process.execPath,
        [
          join(repository, "packages/cli/src/bin/arcshape.mjs"),
          "site",
          "build",
          "--docs",
          "docs/architecture",
          "--format",
          "snapshot",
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
            ...(shim
              ? {
                  NODE_OPTIONS: [
                    process.env.NODE_OPTIONS,
                    `--import=${pathToFileURL(shim).href}`,
                  ]
                    .filter(Boolean)
                    .join(" "),
                }
              : {}),
          },
          encoding: "utf8",
          timeout: 120_000,
        },
      );

    const unrelatedResult = invoke(unownedOutput);
    expect(unrelatedResult.status).toBe(2);
    expect(unrelatedResult.stderr).toContain(
      "output already exists and is not an ArcShape-generated site",
    );
    expect(await readFile(unownedOutput)).toEqual(unownedBytes);

    const trace = join(root, "snapshot-write-fault.txt");
    const shim = join(root, "snapshot-write-fault.mjs");
    await writeFile(
      shim,
      [
        'import fs from "node:fs";',
        'import { appendFileSync } from "node:fs";',
        'import { syncBuiltinESMExports } from "node:module";',
        `const trace = ${JSON.stringify(trace)};`,
        "const originalWriteFile = fs.promises.writeFile;",
        "let injected = false;",
        "fs.promises.writeFile = async function (path, data, ...args) {",
        "  const destination = String(path);",
        "  const contents = typeof data === 'string' ? data : data.toString('utf8');",
        "  if (!injected && contents.startsWith('<!-- Generated by ArcShape from canonical Markdown. -->')) {",
        "    injected = true;",
        "    appendFileSync(trace, destination);",
        "    await originalWriteFile.call(fs.promises, path, contents.slice(0, 32), ...args);",
        "    throw Object.assign(new Error('synthetic snapshot write failure'), { code: 'EIO' });",
        "  }",
        "  return originalWriteFile.call(fs.promises, path, data, ...args);",
        "};",
        "syncBuiltinESMExports();",
        "",
      ].join("\n"),
    );

    const failedResult = invoke(snapshot, shim);
    expect(failedResult.status).toBe(1);
    expect(failedResult.stderr).toContain("synthetic snapshot write failure");
    const failedWritePath = await readFile(trace, "utf8");
    expect(failedWritePath).not.toBe(snapshot);
    expect(dirname(failedWritePath)).toBe(dirname(snapshot));
    expect(failedWritePath.slice(dirname(snapshot).length + 1)).toMatch(
      /^\.published\.html\.arcshape-[a-f0-9-]+\.tmp$/,
    );
    expect(Buffer.compare(await readFile(snapshot), previousSnapshot)).toBe(0);
    expect(await exists(failedWritePath)).toBe(false);
    expect(await readFile(sibling)).toEqual(siblingBytes);
    expect(await readFileInventory(join(root, "docs/architecture"))).toEqual(
      authoredTree,
    );
    expect(
      (await readdir(root)).filter((name) =>
        name.startsWith(".published.html.arcshape-"),
      ),
    ).toEqual([]);

    const collisionToken = "00000000-0000-4000-8000-000000000001";
    const collisionPath = join(
      root,
      `.published.html.arcshape-${collisionToken}.tmp`,
    );
    const collisionBytes = Buffer.from("preserve the existing staged file\n");
    const collisionShim = join(root, "snapshot-collision.mjs");
    await writeFile(
      collisionShim,
      [
        'import fs from "node:fs";',
        'import crypto from "node:crypto";',
        'import { syncBuiltinESMExports } from "node:module";',
        `const collision = ${JSON.stringify(collisionPath)};`,
        "fs.writeFileSync(collision, 'preserve the existing staged file\\n', { flag: 'wx' });",
        `crypto.randomUUID = () => ${JSON.stringify(collisionToken)};`,
        "syncBuiltinESMExports();",
        "",
      ].join("\n"),
    );
    const collisionResult = invoke(snapshot, collisionShim);
    expect(collisionResult.status).toBe(1);
    expect(collisionResult.stderr).toContain("EEXIST");
    expect(await readFile(collisionPath)).toEqual(collisionBytes);
    expect(await readFile(snapshot)).toEqual(previousSnapshot);
    expect(await readFile(sibling)).toEqual(siblingBytes);
    expect(await readFileInventory(join(root, "docs/architecture"))).toEqual(
      authoredTree,
    );

    const renameTrace = join(root, "snapshot-rename-fault.txt");
    const renameShim = join(root, "snapshot-rename-fault.mjs");
    await writeFile(
      renameShim,
      [
        'import fs from "node:fs";',
        'import { appendFileSync } from "node:fs";',
        'import { syncBuiltinESMExports } from "node:module";',
        `const output = ${JSON.stringify(snapshot)};`,
        `const trace = ${JSON.stringify(renameTrace)};`,
        "const originalRename = fs.promises.rename;",
        "fs.promises.rename = async function (source, destination) {",
        "  if (destination === output && String(source).includes('.published.html.arcshape-')) {",
        "    appendFileSync(trace, String(source));",
        "    throw Object.assign(new Error('synthetic snapshot rename collision'), { code: 'EEXIST' });",
        "  }",
        "  return originalRename.call(fs.promises, source, destination);",
        "};",
        "syncBuiltinESMExports();",
        "",
      ].join("\n"),
    );
    const renameResult = invoke(snapshot, renameShim);
    expect(renameResult.status).toBe(1);
    expect(renameResult.stderr).toContain(
      "synthetic snapshot rename collision",
    );
    const stagedPath = await readFile(renameTrace, "utf8");
    expect(stagedPath).not.toBe(snapshot);
    expect(dirname(stagedPath)).toBe(dirname(snapshot));
    expect(await exists(stagedPath)).toBe(false);
    expect(await readFile(snapshot)).toEqual(previousSnapshot);
    expect(await readFile(sibling)).toEqual(siblingBytes);
    expect(await readFileInventory(join(root, "docs/architecture"))).toEqual(
      authoredTree,
    );
  }, 120_000);

  // Each browser gets a fresh fixture and independent bounded case. Across
  // both serial cases, all eight rendered journeys and their checks still run.
  it.sequential.each(["chromium", "firefox"])(
    "matches the admitted F-CORE graph and excludes consumer bodies in both build modes (%s)",
    async (browserName) => {
      const root = await makeFcoreRepository();
      const consumerPath = "openspec/a12-review-consumer.md";
      const generatedPin = JSON.parse(
        execFileSync(
          process.execPath,
          [
            join(repository, "packages/cli/src/bin/arcshape.mjs"),
            "citations",
            "create",
            "--root",
            root,
            "--id",
            "IF-RESERVE",
            "--consumer",
            consumerPath,
            "--format",
            "json",
          ],
          { cwd: root, encoding: "utf8" },
        ),
      );
      expect(generatedPin.ok).toBe(true);
      const currentPin = JSON.parse(
        execFileSync(
          process.execPath,
          [
            join(repository, "packages/cli/src/bin/arcshape.mjs"),
            "citations",
            "create",
            "--root",
            root,
            "--id",
            "BLK-reservation",
            "--consumer",
            consumerPath,
            "--format",
            "json",
          ],
          { cwd: root, encoding: "utf8" },
        ),
      );
      expect(currentPin.ok).toBe(true);
      await writeFile(
        join(root, consumerPath),
        `# Synthetic citation state review\n\n${generatedPin.text}\n${currentPin.text}\n`,
      );
      const interfacePath = join(
        root,
        "docs/architecture/05-section-05/f-core/IF-RESERVE.md",
      );
      const originalInterface = await readFile(interfacePath, "utf8");
      await writeFile(
        interfacePath,
        originalInterface.replace(
          "summary: Accepts a reservation request",
          "summary: Accepts a changed reservation request",
        ),
      );
      const staleRun = spawnSync(
        process.execPath,
        [
          join(repository, "packages/cli/src/bin/arcshape.mjs"),
          "citations",
          "verify",
          "--root",
          root,
          "--consumer",
          consumerPath,
          "--format",
          "json",
        ],
        { cwd: root, encoding: "utf8" },
      );
      expect(staleRun.error).toBeUndefined();
      expect(staleRun.status).toBe(1);
      const staleReport = JSON.parse(staleRun.stdout);
      expect(staleReport.citations).toContainEqual(
        expect.objectContaining({
          status: "stale",
          targetId: "arcshape:IF-RESERVE",
        }),
      );
      expect(staleReport.citations).toContainEqual(
        expect.objectContaining({
          status: "current",
          targetId: "arcshape:BLK-reservation",
        }),
      );
      const output = join(root, "published-folder");
      const snapshot = join(root, "published.html");
      const folderBuildLog = buildSite(root, [
        "--format",
        "interactive",
        "--out",
        output,
        "--site-base",
        "/preview/docs/",
        "--status",
        "current",
        "--status",
        "proposed",
        "--status",
        "superseded",
      ]);
      const snapshotBuildLog = buildSite(root, [
        "--format",
        "snapshot",
        "--out",
        snapshot,
        "--status",
        "current",
        "--status",
        "proposed",
        "--status",
        "superseded",
      ]);
      const manifest = JSON.parse(
        await readFile(`${output}/publication.json`, "utf8"),
      );
      const resourceNames = await readdir(`${output}/units`);
      const generatedHtml = await readFile(`${output}/index.html`, "utf8");
      const dataText = generatedHtml.match(
        /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
      )?.[1];
      const expected = JSON.parse(
        await readFile(
          join(
            repository,
            "packages/cli/src/templates/architecture/examples/f-core/expected-relations.json",
          ),
          "utf8",
        ),
      );
      const compiled =
        await import("../packages/cli/src/architecture-artifacts/graph.mjs");
      const result = await compiled.compileArchitectureGraph(root);
      const selected = compiled.selectArchitectureLifecycle(result.graph, {
        statuses: ["current", "proposed", "superseded"],
      }).graph;
      expect(manifest.schema).toBe("arcshape/publication-v1");
      expect(expected.artifactFiles).toHaveLength(25);
      expect(manifest.coverage.architectureSourceCount).toBe(38);
      expect(manifest.units).toHaveLength(38);
      for (const log of [folderBuildLog, snapshotBuildLog])
        expect(log).toMatch(
          /publication-bodies: 38 unit\(s\), \d+ UTF-8 source-body byte\(s\), \d+ folder unit resource\(s\)\/\d+ byte\(s\), \d+ folder fallback page\(s\)\/\d+ byte\(s\), \d+ snapshot-unit-map byte\(s\), \d+ no-script index byte\(s\), \d+ total generated representation byte\(s\)/,
        );
      const readBodyAccounting = (log) => {
        const match =
          /publication-bodies: 38 unit\(s\), (\d+) UTF-8 source-body byte\(s\), (\d+) folder unit resource\(s\)\/(\d+) byte\(s\), (\d+) folder fallback page\(s\)\/(\d+) byte\(s\), (\d+) snapshot-unit-map byte\(s\), (\d+) no-script index byte\(s\), (\d+) total generated representation byte\(s\)/.exec(
            log,
          );
        expect(match).not.toBeNull();
        const [
          ,
          unique,
          folderResourceCount,
          folderResources,
          fallbackPageCount,
          fallbackPages,
          snapshotUnitMap,
          noScriptIndex,
          total,
        ] = match.map(Number);
        expect(total).toBe(
          folderResources + fallbackPages + snapshotUnitMap + noScriptIndex,
        );
        return {
          unique,
          folderResourceCount,
          folderResources,
          fallbackPageCount,
          fallbackPages,
          snapshotUnitMap,
          noScriptIndex,
          total,
        };
      };
      const folderBodyAccounting = readBodyAccounting(folderBuildLog);
      const snapshotBodyAccounting = readBodyAccounting(snapshotBuildLog);
      expect(folderBodyAccounting.unique).toBe(snapshotBodyAccounting.unique);
      expect(folderBodyAccounting.folderResourceCount).toBe(38);
      expect(folderBodyAccounting.folderResources).toBeGreaterThan(0);
      expect(folderBodyAccounting.fallbackPageCount).toBe(38);
      expect(folderBodyAccounting.fallbackPages).toBeGreaterThan(0);
      expect(folderBodyAccounting.snapshotUnitMap).toBe(2);
      expect(folderBodyAccounting.noScriptIndex).toBeGreaterThan(0);
      expect(snapshotBodyAccounting.folderResourceCount).toBe(0);
      expect(snapshotBodyAccounting.fallbackPageCount).toBe(0);
      expect(snapshotBodyAccounting.folderResources).toBe(0);
      expect(snapshotBodyAccounting.snapshotUnitMap).toBeGreaterThan(0);
      expect(snapshotBodyAccounting.noScriptIndex).toBeGreaterThan(0);
      expect(manifest.nodes.map((node) => node.id).sort()).toEqual(
        expected.expectedIdentities.slice().sort(),
      );
      expect(
        sortRows(
          manifest.edges
            .filter((edge) => edge.authored)
            .map(canonicalPublicationEdge),
        ),
      ).toEqual(
        sortRows(
          expected.authoredEdges.map(([from, relation, to]) => [
            `arcshape:${from}`,
            relation,
            `arcshape:${to}`,
          ]),
        ),
      );
      expect(manifest.nodes.map((node) => node.id)).toEqual(
        selected.nodes.map((node) => node.id),
      );
      expect(
        manifest.nodes.find((node) => node.id === "arcshape:IF-RESERVE").tags,
      ).toContain("review-interface-tag");
      expect(
        manifest.edges.map((edge) => [
          edge.from,
          edge.relation,
          edge.to,
          edge.authored,
        ]),
      ).toEqual(
        selected.edges.map((edge) => [
          edge.from,
          edge.relation,
          edge.to,
          edge.authored,
        ]),
      );
      expect(resourceNames).toEqual(
        expect.arrayContaining(
          Object.keys(manifest.resources).map((key) => `${key}.js`),
        ),
      );
      expect(
        JSON.parse(dataText).sections.every(
          (section) => !Object.hasOwn(section, "html"),
        ),
      ).toBe(true);
      expect(JSON.parse(dataText).units).toEqual({});
      expect(manifest.coverage).toHaveProperty("citationStates");
      const snapshotHtml = await readFile(snapshot, "utf8");
      const snapshotPublication = readSnapshotPublication(snapshotHtml);
      for (const publication of [manifest, snapshotPublication]) {
        expect(publication.coverage.citationStates.current).toBeGreaterThan(0);
        expect(publication.coverage.citationStates.stale).toBeGreaterThan(0);
        expect(
          publication.nodes.find(
            (node) => node.id === "arcshape:BLK-reservation",
          ).citations.states.current,
        ).toBeGreaterThan(0);
        expect(
          publication.nodes.find((node) => node.id === "arcshape:IF-RESERVE")
            .citations.states.stale,
        ).toBe(1);
      }
      expect(snapshotPublication.coverage.citationStates).toEqual(
        manifest.coverage.citationStates,
      );
      expect(generatedHtml).toContain("script-src 'self'");
      expect(
        manifest.nodes.find((node) => node.id === "arcshape:ADR-0001").status,
      ).toBe("proposed");
      expect(
        manifest.nodes.find((node) => node.id === "arcshape:ADR-0000").status,
      ).toBe("superseded");
      expect(
        manifest.nodes.find((node) => node.id === "arcshape:IF-RESERVE")
          .citations.states.stale,
      ).toBe(1);
      const allFiles = await generatedFileContents(output);
      const snapshotFallbacks = [snapshotHtml].map((html) =>
        [...html.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/g)]
          .map((match) => match[1])
          .join("\n"),
      );
      for (const fallback of snapshotFallbacks)
        expect(fallback.match(/The service implements/g)).toHaveLength(1);
      const reservationUnit = manifest.units.find((unit) =>
        unit.source.endsWith("/BLK-reservation.md"),
      );
      const reservationFallback = await readFile(
        join(output, "fallback", "units", `${reservationUnit.key}.html`),
        "utf8",
      );
      expect(generatedHtml).not.toContain("The service implements");
      expect(generatedHtml).toContain(
        `href="fallback/units/${reservationUnit.key}.html"`,
      );
      expect(reservationFallback).toContain("The service implements");
      expect(reservationFallback).toContain("script-src 'none'");
      expect(allFiles.join("\n") + snapshotHtml).not.toContain(
        "consumer-body-secret",
      );
      expect(snapshotHtml).toContain('"schema":"arcshape/publication-v1"');
      expect(snapshotHtml).not.toContain('script src="units/');

      await exerciseGeneratedViews(
        output,
        snapshot,
        manifest,
        manifest.nodes.find((node) => node.id === "arcshape:BLK-reservation")
          .id,
        browserName,
      );
    },
    180_000,
  );

  it("keeps a selected node visible through the tall desktop overview", async () => {
    const root = await makeFcoreRepository();
    await addDenseOverviewArtifacts(root);
    const snapshot = join(root, "dense-overview.html");
    buildSite(root, [
      "--format",
      "snapshot",
      "--out",
      snapshot,
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ]);
    await verifyDenseOverviewNodeReveal(snapshot);
  }, 120_000);

  it("keeps camera movement independent from the rendered Explorer scope", async () => {
    const root = await makeFcoreRepository();
    const output = join(root, "camera-site");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      output,
      "--site-base",
      "/",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ]);
    const manifest = JSON.parse(
      await readFile(join(output, "publication.json"), "utf8"),
    );
    const server = createServer(async (request, response) => {
      const requestPath = new URL(request.url, "http://127.0.0.1").pathname;
      const file = resolve(output, `.${requestPath}`);
      if (file !== output && !file.startsWith(`${output}${sep}`)) {
        response.writeHead(404);
        response.end();
        return;
      }
      try {
        const body = await readFile(file);
        const type = file.endsWith(".js")
          ? "text/javascript"
          : file.endsWith(".json")
            ? "application/json"
            : "text/html";
        response.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end();
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const pageUrl = `http://127.0.0.1:${server.address().port}/index.html#/explorer?source=all`;
    const screenshotDirectory =
      process.env.ARCSHAPE_EXPLORER_CAMERA_SCREENSHOTS;
    if (screenshotDirectory)
      await mkdir(screenshotDirectory, { recursive: true });
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          for (const viewport of [
            { width: 1440, height: 900 },
            { width: 1920, height: 1080 },
          ]) {
            const page = await browser.newPage({ viewport });
            const pageErrors = [];
            const sourceRequests = [];
            page.on("pageerror", (error) => pageErrors.push(error.message));
            page.on("request", (request) => {
              if (/\/units\/[^/]+\.js(?:$|\?)/.test(request.url()))
                sourceRequests.push(request.url());
            });
            await page.goto(pageUrl);
            await playwrightExpect(page.locator(".explorer-node")).toHaveCount(
              8,
            );
            const initialCounts = await page
              .locator(".explorer-center > .explorer-count")
              .evaluate((element) => ({ ...element.dataset }));
            expect(initialCounts).toMatchObject({
              matchingArtifacts: String(manifest.nodes.length),
              visibleArtifacts: "8",
              matchingRelationships: String(manifest.edges.length),
              filteredArtifacts: "0",
              filteredRelationships: "0",
            });

            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:BLK-reservation",
                ) + "?relationships=all&labels=all&source=authored&a=dark";
            });
            await playwrightExpect(
              page.locator(".explorer-node.is-selected"),
            ).toHaveAttribute("data-id", "arcshape:BLK-reservation");
            await playwrightExpect(
              page.locator(".explorer-detail .detail-body .doc-body"),
            ).toContainText("The service implements");
            expect(sourceRequests).toHaveLength(1);

            const readGraph = () =>
              page.evaluate(() => {
                const count = document.querySelector(
                  ".explorer-center > .explorer-count",
                );
                const edges = [...document.querySelectorAll(".explorer-edge")]
                  .map(
                    (edge) =>
                      `${edge.dataset.from}\0${edge.dataset.relation}\0${edge.dataset.to}`,
                  )
                  .sort();
                return {
                  selectedId: document.querySelector(
                    ".explorer-node.is-selected",
                  )?.dataset.id,
                  nodeIds: [...document.querySelectorAll(".explorer-node")].map(
                    (node) => node.dataset.id,
                  ),
                  edges,
                  counts: { ...count.dataset },
                  displayedEdges: document.querySelectorAll(
                    ".explorer-edge:not(.is-hidden)",
                  ).length,
                  unitRequests: [...document.scripts].filter((script) =>
                    script.src.includes("/units/"),
                  ).length,
                };
              });
            const graphBeforeCamera = await readGraph();
            const readCamera = () =>
              page.locator(".explorer-camera-layer").getAttribute("transform");

            await page.getByRole("button", { name: "Fit selection" }).click();
            const selectedFit = await readCamera();
            const fitSelectionBounds = await page.evaluate(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const selectedId = document.querySelector(
                ".explorer-node.is-selected",
              )?.dataset.id;
              const viewport = canvas.getBoundingClientRect();
              const inside = (element) => {
                const rect = element.getBoundingClientRect();
                return (
                  rect.left >= viewport.left + canvas.clientLeft - 1 &&
                  rect.right <=
                    viewport.left +
                      canvas.clientLeft +
                      canvas.clientWidth +
                      1 &&
                  rect.top >= viewport.top + canvas.clientTop - 1 &&
                  rect.bottom <=
                    viewport.top + canvas.clientTop + canvas.clientHeight + 1
                );
              };
              const neighbors = new Set(
                [...document.querySelectorAll(".explorer-edge:not(.is-hidden)")]
                  .filter(
                    (edge) =>
                      edge.dataset.from === selectedId ||
                      edge.dataset.to === selectedId,
                  )
                  .flatMap((edge) => [edge.dataset.from, edge.dataset.to])
                  .filter((id) => id !== selectedId),
              );
              return {
                selectedFits: inside(
                  document.querySelector(".explorer-node.is-selected"),
                ),
                neighborsFit: [...neighbors].every((id) =>
                  inside(
                    document.querySelector(`.explorer-node[data-id="${id}"]`),
                  ),
                ),
              };
            });
            expect(fitSelectionBounds).toEqual({
              selectedFits: true,
              neighborsFit: true,
            });
            await page.getByRole("button", { name: "Zoom in" }).click();
            expect(await readCamera()).not.toBe(selectedFit);
            const keyboardZoom = await readCamera();
            const zoomButton = page.getByRole("button", { name: "Zoom in" });
            await zoomButton.focus();
            await page.keyboard.press("+");
            expect(await readCamera()).not.toBe(keyboardZoom);
            const keyboardPan = await readCamera();
            await page.keyboard.press("ArrowLeft");
            expect(await readCamera()).not.toBe(keyboardPan);
            const keyboardZoomIn = await readCamera();
            await page.keyboard.press("Shift+=");
            expect(await readCamera()).not.toBe(keyboardZoomIn);
            const wheelPoint = await page.evaluate(() => {
              const svg = document.querySelector(".explorer-svg");
              const layer = document.querySelector(".explorer-camera-layer");
              const canvas = document.querySelector(".explorer-canvas");
              const rect = canvas.getBoundingClientRect();
              const clientX = rect.left + rect.width * 0.63;
              const clientY = rect.top + rect.height * 0.42;
              window.__cameraWheelPlanned = { x: clientX, y: clientY };
              window.__cameraWheelObservation = null;
              canvas.addEventListener(
                "wheel",
                (event) => {
                  const delivered = svg.createSVGPoint();
                  delivered.x = event.clientX;
                  delivered.y = event.clientY;
                  const before = delivered.matrixTransform(
                    layer.getScreenCTM().inverse(),
                  );
                  window.__cameraWheelBefore = {
                    x: before.x,
                    y: before.y,
                    clientX: event.clientX,
                    clientY: event.clientY,
                  };
                },
                { capture: true, once: true },
              );
              canvas.addEventListener(
                "wheel",
                (event) => {
                  window.__cameraWheelObservation = {
                    trusted: event.isTrusted,
                    prevented: event.defaultPrevented,
                  };
                },
                { once: true },
              );
              return { x: clientX, y: clientY };
            });
            await page.mouse.move(wheelPoint.x, wheelPoint.y);
            await page.keyboard.down("Control");
            await page.mouse.wheel(0, -120);
            await page.keyboard.up("Control");
            const wheelResult = await page.evaluate(() => {
              const svg = document.querySelector(".explorer-svg");
              const layer = document.querySelector(".explorer-camera-layer");
              const point = svg.createSVGPoint();
              point.x = window.__cameraWheelBefore.clientX;
              point.y = window.__cameraWheelBefore.clientY;
              const after = point.matrixTransform(
                layer.getScreenCTM().inverse(),
              );
              return {
                ...window.__cameraWheelObservation,
                planned: window.__cameraWheelPlanned,
                delivered: {
                  x: window.__cameraWheelBefore.clientX,
                  y: window.__cameraWheelBefore.clientY,
                },
                anchorDelta: Math.hypot(
                  after.x - window.__cameraWheelBefore.x,
                  after.y - window.__cameraWheelBefore.y,
                ),
                transform: layer.getAttribute("transform"),
              };
            });
            expect(wheelResult).toMatchObject({
              trusted: true,
              prevented: true,
            });
            expect(wheelResult.anchorDelta).toBeLessThan(0.01);
            await page.evaluate(() => {
              const canvas = document.querySelector(".explorer-canvas");
              window.__cameraOrdinaryWheel = null;
              canvas.addEventListener(
                "wheel",
                (event) => {
                  window.__cameraOrdinaryWheel = {
                    trusted: event.isTrusted,
                    prevented: event.defaultPrevented,
                  };
                },
                { once: true },
              );
            });
            const ordinaryTransform = await readCamera();
            await page.mouse.move(wheelPoint.x, wheelPoint.y);
            await page.mouse.wheel(0, 120);
            await playwrightExpect
              .poll(() =>
                page.evaluate(() => window.__cameraOrdinaryWheel !== null),
              )
              .toBe(true);
            const ordinaryWheel = await page.evaluate(() => ({
              ...window.__cameraOrdinaryWheel,
              transform: document
                .querySelector(".explorer-camera-layer")
                .getAttribute("transform"),
            }));
            expect(ordinaryWheel).toMatchObject({
              trusted: true,
              prevented: false,
              transform: ordinaryTransform,
            });
            await page
              .getByRole("button", { name: "Fit visible graph" })
              .click();
            const fitVisible = await page.evaluate(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const canvasRect = canvas.getBoundingClientRect();
              const inner = {
                left: canvasRect.left + canvas.clientLeft,
                top: canvasRect.top + canvas.clientTop,
                right: canvasRect.left + canvas.clientLeft + canvas.clientWidth,
                bottom: canvasRect.top + canvas.clientTop + canvas.clientHeight,
              };
              return {
                allNodesFit: [
                  ...document.querySelectorAll(".explorer-node"),
                ].every((node) => {
                  const rect = node.getBoundingClientRect();
                  return (
                    rect.left >= inner.left - 1 &&
                    rect.right <= inner.right + 1 &&
                    rect.top >= inner.top - 1 &&
                    rect.bottom <= inner.bottom + 1
                  );
                }),
                touchAction: getComputedStyle(canvas).touchAction,
              };
            });
            expect(fitVisible.allNodesFit).toBe(true);
            expect(fitVisible.touchAction).toBe("pan-y");

            const focusedId = await page
              .locator(".explorer-node:not(.is-selected)")
              .first()
              .getAttribute("data-id");
            const focusedNode = page.locator(
              `.explorer-node[data-id="${focusedId}"]`,
            );
            await focusedNode.focus();
            await playwrightExpect(focusedNode).toBeFocused();
            const beforeResize = await page.evaluate(() => {
              const rect = document
                .querySelector(".explorer-canvas")
                .getBoundingClientRect();
              return { width: rect.width, height: rect.height };
            });
            const enlargedViewport = {
              width: Math.min(viewport.width + 180, 1920),
              height: viewport.height + 80,
            };
            await page.setViewportSize(enlargedViewport);
            await page.waitForFunction(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const node = document.activeElement?.matches(".explorer-node")
                ? document.activeElement
                : null;
              if (!canvas || !node) return false;
              const viewportRect = canvas.getBoundingClientRect();
              const rect = node.getBoundingClientRect();
              return (
                rect.left >= viewportRect.left + canvas.clientLeft - 1 &&
                rect.right <=
                  viewportRect.left +
                    canvas.clientLeft +
                    canvas.clientWidth +
                    1 &&
                rect.top >= viewportRect.top + canvas.clientTop - 1 &&
                rect.bottom <=
                  viewportRect.top + canvas.clientTop + canvas.clientHeight + 1
              );
            });
            const afterResize = await page.evaluate(() => {
              const rect = document
                .querySelector(".explorer-canvas")
                .getBoundingClientRect();
              return { width: rect.width, height: rect.height };
            });
            expect(
              afterResize.width !== beforeResize.width ||
                afterResize.height !== beforeResize.height,
            ).toBe(true);
            await playwrightExpect(focusedNode).toBeFocused();
            await playwrightExpect(
              page.locator(".explorer-node.is-selected"),
            ).toHaveAttribute("data-id", "arcshape:BLK-reservation");
            await page.setViewportSize(viewport);
            await page.waitForFunction(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const node = document.activeElement?.matches(".explorer-node")
                ? document.activeElement
                : null;
              if (!canvas || !node) return false;
              const viewportRect = canvas.getBoundingClientRect();
              const rect = node.getBoundingClientRect();
              return (
                rect.left >= viewportRect.left + canvas.clientLeft - 1 &&
                rect.right <=
                  viewportRect.left +
                    canvas.clientLeft +
                    canvas.clientWidth +
                    1 &&
                rect.top >= viewportRect.top + canvas.clientTop - 1 &&
                rect.bottom <=
                  viewportRect.top + canvas.clientTop + canvas.clientHeight + 1
              );
            });
            await playwrightExpect(focusedNode).toBeFocused();

            const blankPoint = await page.evaluate(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const rect = canvas.getBoundingClientRect();
              const nodes = [
                ...document.querySelectorAll(".explorer-node"),
              ].map((node) => node.getBoundingClientRect());
              for (let row = 1; row < 8; row += 1) {
                for (let column = 1; column < 8; column += 1) {
                  const x = rect.left + (rect.width * column) / 8;
                  const y = rect.top + (rect.height * row) / 8;
                  if (
                    nodes.every(
                      (node) =>
                        x < node.left ||
                        x > node.right ||
                        y < node.top ||
                        y > node.bottom,
                    )
                  )
                    return { x, y };
                }
              }
              return null;
            });
            expect(blankPoint).not.toBeNull();
            const beforePan = await readCamera();
            await page.mouse.move(blankPoint.x, blankPoint.y);
            await page.mouse.down();
            await page.mouse.move(blankPoint.x + 44, blankPoint.y + 28, {
              steps: 4,
            });
            await page.mouse.up();
            expect(await readCamera()).not.toBe(beforePan);
            expect(await readGraph()).toMatchObject(graphBeforeCamera);
            const immediatelyClickableId = await page.evaluate(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const bounds = canvas.getBoundingClientRect();
              return [...document.querySelectorAll(".explorer-node")].find(
                (node) => {
                  if (node.classList.contains("is-selected")) return false;
                  const rect = node.getBoundingClientRect();
                  return (
                    rect.left >= bounds.left + canvas.clientLeft &&
                    rect.right <=
                      bounds.left + canvas.clientLeft + canvas.clientWidth &&
                    rect.top >= bounds.top + canvas.clientTop &&
                    rect.bottom <=
                      bounds.top + canvas.clientTop + canvas.clientHeight
                  );
                },
              )?.dataset.id;
            });
            expect(immediatelyClickableId).toBeTruthy();
            await page
              .locator(`.explorer-node[data-id="${immediatelyClickableId}"]`)
              .click();
            await playwrightExpect(
              page.locator(".explorer-node.is-selected"),
            ).toHaveAttribute("data-id", immediatelyClickableId);
            expect(sourceRequests).toHaveLength(2);
            await page.evaluate((id) => {
              location.hash =
                window.arcshapePublication.artifactRoute(id) +
                "?relationships=all&labels=all&source=authored&a=dark";
            }, "arcshape:BLK-reservation");
            await playwrightExpect(
              page.locator(".explorer-node.is-selected"),
            ).toHaveAttribute("data-id", "arcshape:BLK-reservation");
            await playwrightExpect(
              page.locator(".explorer-detail .detail-body .doc-body"),
            ).toContainText("The service implements");
            expect(await readGraph()).toMatchObject(graphBeforeCamera);
            expect(sourceRequests).toHaveLength(2);
            await page.getByRole("button", { name: "Reset camera" }).click();
            const resetFraming = await page.evaluate(() => {
              const selected = document.querySelector(
                '.explorer-node[data-id="arcshape:BLK-reservation"]',
              );
              const canvas = document.querySelector(".explorer-canvas");
              const rect = selected.getBoundingClientRect();
              const viewport = canvas.getBoundingClientRect();
              const screenScale = Math.abs(selected.getScreenCTM().a);
              return {
                zoom: Number(
                  document
                    .querySelector(".explorer-camera-zoom")
                    .textContent.replace("%", ""),
                ),
                titlePixels:
                  parseFloat(
                    getComputedStyle(selected.querySelector("text")).fontSize,
                  ) * screenScale,
                kindPixels:
                  parseFloat(
                    getComputedStyle(
                      selected.querySelector(".explorer-node-type"),
                    ).fontSize,
                  ) * screenScale,
                statusPixels:
                  parseFloat(
                    getComputedStyle(
                      selected.querySelector(".explorer-node-status"),
                    ).fontSize,
                  ) * screenScale,
                selectedVisible:
                  rect.left >= viewport.left + canvas.clientLeft - 1 &&
                  rect.right <=
                    viewport.left +
                      canvas.clientLeft +
                      canvas.clientWidth +
                      1 &&
                  rect.top >= viewport.top + canvas.clientTop - 1 &&
                  rect.bottom <=
                    viewport.top + canvas.clientTop + canvas.clientHeight + 1,
              };
            });
            expect(resetFraming.zoom).toBeGreaterThanOrEqual(100);
            expect(resetFraming.titlePixels).toBeGreaterThanOrEqual(12);
            expect(resetFraming.kindPixels).toBeGreaterThanOrEqual(12);
            expect(resetFraming.statusPixels).toBeGreaterThanOrEqual(12);
            expect(resetFraming.selectedVisible).toBe(true);
            expect(await readGraph()).toMatchObject(graphBeforeCamera);

            await (
              await openDisplayOptions(page)
            )
              .getByRole("combobox", { name: "Relationship source" })
              .selectOption("all");
            await page
              .getByRole("button", { name: "Fit visible graph" })
              .click();
            if (screenshotDirectory) {
              await page.screenshot({
                path: join(
                  screenshotDirectory,
                  `${browserType.name()}-${viewport.width}-all.png`,
                ),
              });
            }
            await (
              await openDisplayOptions(page)
            )
              .getByRole("combobox", { name: "Relationship source" })
              .selectOption("authored");
            await page
              .getByRole("button", { name: "Fit visible graph" })
              .click();
            if (screenshotDirectory) {
              await page.screenshot({
                path: join(
                  screenshotDirectory,
                  `${browserType.name()}-${viewport.width}-authored.png`,
                ),
              });
            }
            expect(await readGraph()).toMatchObject(graphBeforeCamera);
            expect(sourceRequests).toHaveLength(2);
            expect(pageErrors).toEqual([]);

            const readSelectedMetadataScale = () =>
              page.evaluate(() => {
                const selected = document.querySelector(
                  ".explorer-node.is-selected",
                );
                const metadata = selected.querySelector(".explorer-node-type");
                const canvas = document.querySelector(".explorer-canvas");
                const rect = selected.getBoundingClientRect();
                const viewport = canvas.getBoundingClientRect();
                const screenScale = Math.abs(selected.getScreenCTM().a);
                return {
                  nodeCount: document.querySelectorAll(".explorer-node").length,
                  worldWidth:
                    document.querySelector(".explorer-svg").viewBox.baseVal
                      .width,
                  worldHeight:
                    document.querySelector(".explorer-svg").viewBox.baseVal
                      .height,
                  metadataPixels:
                    parseFloat(getComputedStyle(metadata).fontSize) *
                    screenScale,
                  effectiveScale: screenScale,
                  zoomReadout: Number(
                    document
                      .querySelector(".explorer-camera-zoom")
                      .textContent.replace("%", ""),
                  ),
                  cameraTransform: document
                    .querySelector(".explorer-camera-layer")
                    .getAttribute("transform"),
                  selectedRect: {
                    left: rect.left,
                    top: rect.top,
                    right: rect.right,
                    bottom: rect.bottom,
                  },
                  viewportRect: {
                    left: viewport.left + canvas.clientLeft,
                    top: viewport.top + canvas.clientTop,
                    right:
                      viewport.left + canvas.clientLeft + canvas.clientWidth,
                    bottom:
                      viewport.top + canvas.clientTop + canvas.clientHeight,
                  },
                  selectedVisible:
                    rect.left >= viewport.left + canvas.clientLeft - 1 &&
                    rect.right <=
                      viewport.left +
                        canvas.clientLeft +
                        canvas.clientWidth +
                        1 &&
                    rect.top >= viewport.top + canvas.clientTop - 1 &&
                    rect.bottom <=
                      viewport.top + canvas.clientTop + canvas.clientHeight + 1,
                  selectedRevealed:
                    (rect.width > canvas.clientWidth
                      ? rect.left + rect.width / 2 >=
                          viewport.left + canvas.clientLeft - 1 &&
                        rect.left + rect.width / 2 <=
                          viewport.left +
                            canvas.clientLeft +
                            canvas.clientWidth +
                            1
                      : rect.left >= viewport.left + canvas.clientLeft - 1 &&
                        rect.right <=
                          viewport.left +
                            canvas.clientLeft +
                            canvas.clientWidth +
                            1) &&
                    (rect.height > canvas.clientHeight
                      ? rect.top + rect.height / 2 >=
                          viewport.top + canvas.clientTop - 1 &&
                        rect.top + rect.height / 2 <=
                          viewport.top +
                            canvas.clientTop +
                            canvas.clientHeight +
                            1
                      : rect.top >= viewport.top + canvas.clientTop - 1 &&
                        rect.bottom <=
                          viewport.top +
                            canvas.clientTop +
                            canvas.clientHeight +
                            1),
                };
              });
            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:IF-RESERVE",
                ) +
                "?status=current&relationships=all&labels=all&source=authored&a=dark";
            });
            await expect
              .poll(() => page.locator(".explorer-node").count())
              .toBeLessThanOrEqual(9);
            const compactRoute = await readSelectedMetadataScale();
            expect(compactRoute.nodeCount).toBeLessThanOrEqual(9);
            let zoomedCompactRoute = compactRoute;
            for (let step = 0; step < 30; step += 1) {
              await page.getByRole("button", { name: "Zoom in" }).click();
              const nextScale = await readSelectedMetadataScale();
              if (
                Math.abs(
                  nextScale.effectiveScale - zoomedCompactRoute.effectiveScale,
                ) < 0.0001
              ) {
                break;
              }
              zoomedCompactRoute = nextScale;
            }
            expect(zoomedCompactRoute.effectiveScale).toBeCloseTo(8, 3);
            expect(zoomedCompactRoute.metadataPixels).toBeGreaterThan(
              compactRoute.metadataPixels,
            );
            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:IF-RESERVE",
                ) +
                "?status=current,proposed,superseded&relationships=all&labels=all&source=authored&a=dark";
            });
            await expect
              .poll(() => page.locator(".explorer-node").count())
              .toBeGreaterThan(9);
            const expandedRoute = await readSelectedMetadataScale();
            expect(
              expandedRoute.worldWidth !== zoomedCompactRoute.worldWidth ||
                expandedRoute.worldHeight !== zoomedCompactRoute.worldHeight,
            ).toBe(true);
            expect(
              expandedRoute.selectedRevealed,
              JSON.stringify(expandedRoute),
            ).toBe(true);
            expect(expandedRoute.metadataPixels).toBeCloseTo(
              zoomedCompactRoute.metadataPixels,
              1,
            );
            expect(expandedRoute.effectiveScale).toBeCloseTo(
              zoomedCompactRoute.effectiveScale,
              3,
            );
            expect(expandedRoute.zoomReadout).toBe(
              zoomedCompactRoute.zoomReadout,
            );
            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:IF-RESERVE",
                ) +
                "?status=current&relationships=all&labels=all&source=authored&a=dark";
            });
            await expect
              .poll(() => page.locator(".explorer-node").count())
              .toBeLessThanOrEqual(9);
            const returnedCompactRoute = await readSelectedMetadataScale();
            expect(returnedCompactRoute.selectedRevealed).toBe(true);
            expect(returnedCompactRoute.metadataPixels).toBeCloseTo(
              zoomedCompactRoute.metadataPixels,
              1,
            );
            expect(returnedCompactRoute.zoomReadout).toBe(
              zoomedCompactRoute.zoomReadout,
            );
            const compactViewportCenter = await page.evaluate(() => {
              const canvas = document.querySelector(".explorer-canvas");
              const rect = canvas.getBoundingClientRect();
              return {
                x: rect.left + canvas.clientLeft + canvas.clientWidth / 2,
                y: rect.top + canvas.clientTop + canvas.clientHeight / 2,
                zoomOutDelta:
                  -Math.log(
                    (canvas.clientWidth - 24) /
                      document
                        .querySelector(".explorer-node.is-selected")
                        .getBoundingClientRect().width,
                  ) / 0.002,
              };
            });
            await page.mouse.move(
              compactViewportCenter.x,
              compactViewportCenter.y,
            );
            await page.keyboard.down("Control");
            await page.mouse.wheel(0, compactViewportCenter.zoomOutDelta);
            await page.keyboard.up("Control");
            const nearViewportRoute = await readSelectedMetadataScale();
            const nearViewportWidth =
              nearViewportRoute.selectedRect.right -
              nearViewportRoute.selectedRect.left;
            const compactViewportWidth =
              nearViewportRoute.viewportRect.right -
              nearViewportRoute.viewportRect.left;
            expect(nearViewportWidth).toBeGreaterThan(
              compactViewportWidth - 48,
            );
            expect(nearViewportWidth).toBeLessThan(compactViewportWidth);
            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:IF-RESERVE",
                ) +
                "?status=current,proposed,superseded&relationships=all&labels=all&source=authored&a=dark";
            });
            await expect
              .poll(() => page.locator(".explorer-node").count())
              .toBeGreaterThan(9);
            const nearViewportExpandedRoute = await readSelectedMetadataScale();
            expect(
              Math.abs(
                (nearViewportExpandedRoute.selectedRect.left +
                  nearViewportExpandedRoute.selectedRect.right) /
                  2 -
                  (nearViewportExpandedRoute.viewportRect.left +
                    nearViewportExpandedRoute.viewportRect.right) /
                    2,
              ),
            ).toBeLessThan(1);
            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:IF-RESERVE",
                ) +
                "?status=current&relationships=all&labels=all&source=authored&a=dark";
            });
            await expect
              .poll(() => page.locator(".explorer-node").count())
              .toBeLessThanOrEqual(9);
            const nearViewportReturnedRoute = await readSelectedMetadataScale();
            expect(
              Math.abs(
                (nearViewportReturnedRoute.selectedRect.left +
                  nearViewportReturnedRoute.selectedRect.right) /
                  2 -
                  (nearViewportReturnedRoute.viewportRect.left +
                    nearViewportReturnedRoute.viewportRect.right) /
                    2,
              ),
            ).toBeLessThan(1);
            let minimumCompactRoute = returnedCompactRoute;
            for (let step = 0; step < 60; step += 1) {
              await page.getByRole("button", { name: "Zoom out" }).click();
              const nextScale = await readSelectedMetadataScale();
              if (
                Math.abs(
                  nextScale.effectiveScale - minimumCompactRoute.effectiveScale,
                ) < 0.0000001
              ) {
                break;
              }
              minimumCompactRoute = nextScale;
            }
            expect(minimumCompactRoute.effectiveScale).toBeCloseTo(0.001, 6);
            await page.evaluate(() => {
              location.hash =
                window.arcshapePublication.artifactRoute(
                  "arcshape:IF-RESERVE",
                ) +
                "?status=current,proposed,superseded&relationships=all&labels=all&source=authored&a=dark";
            });
            await expect
              .poll(() => page.locator(".explorer-node").count())
              .toBeGreaterThan(9);
            const minimumExpandedRoute = await readSelectedMetadataScale();
            expect(minimumExpandedRoute.effectiveScale).toBeCloseTo(
              minimumCompactRoute.effectiveScale,
              6,
            );
            expect(minimumExpandedRoute.zoomReadout).toBe(
              minimumCompactRoute.zoomReadout,
            );
            expect(pageErrors).toEqual([]);
            await page.close();
          }
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await once(server, "close");
    }
  }, 120_000);

  it("keeps rendered neighborhoods within the node and relationship caps", async () => {
    const root = await makeFcoreRepository();
    await addLargeFcoreNeighborhood(root, 150);
    await addDenseOverviewArtifacts(root);
    const output = join(root, "bounded-overview");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      output,
      "--site-base",
      "/",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ]);
    const manifest = JSON.parse(
      await readFile(join(output, "publication.json"), "utf8"),
    );
    expect(manifest.nodes.length).toBeGreaterThan(120);
    expect(manifest.edges.length).toBeGreaterThan(300);

    const server = createServer(async (request, response) => {
      const requestPath = new URL(request.url, "http://127.0.0.1").pathname;
      const file = resolve(output, `.${requestPath}`);
      if (file !== output && !file.startsWith(`${output}${sep}`)) {
        response.writeHead(404);
        response.end();
        return;
      }
      try {
        const body = await readFile(file);
        const type = file.endsWith(".js")
          ? "text/javascript"
          : file.endsWith(".json")
            ? "application/json"
            : "text/html";
        response.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end();
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const pageUrl = `http://127.0.0.1:${server.address().port}/index.html#/explorer?source=all`;
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
          });
          await page.goto(pageUrl);
          await expect
            .poll(() => page.locator(".explorer-node").count())
            .toBe(8);
          const overview = await page
            .locator(".explorer-center > .explorer-count")
            .evaluate((element) => ({ ...element.dataset }));
          expect(overview).toMatchObject({
            matchingArtifacts: String(manifest.nodes.length),
            visibleArtifacts: "8",
            offViewArtifacts: String(manifest.nodes.length - 8),
            matchingRelationships: String(manifest.edges.length),
            filteredArtifacts: "0",
            filteredRelationships: "0",
          });
          await page
            .getByRole("combobox", { name: "Relationships" })
            .selectOption("all");
          await page.evaluate(() => {
            location.hash =
              window.arcshapePublication.artifactRoute(
                "arcshape:BLK-platform",
              ) + "?relationships=all&source=all&a=light";
          });
          await expect
            .poll(() =>
              page
                .locator(".explorer-node.is-selected")
                .getAttribute("data-id"),
            )
            .toBe("arcshape:BLK-platform");
          await page
            .getByRole("button", {
              name: /Expand (neighborhood|around selected artifact)/,
            })
            .click();
          await expect
            .poll(() => page.locator(".explorer-node").count())
            .toBe(120);
          await expect
            .poll(() => page.locator(".explorer-edge").count())
            .toBe(300);
          await page.getByRole("button", { name: "Fit selection" }).click();
          const bounded = await page.evaluate(() => {
            const count = document.querySelector(
              ".explorer-center > .explorer-count",
            );
            const ids = [...document.querySelectorAll(".explorer-node")].map(
              (node) => node.dataset.id,
            );
            const edges = [...document.querySelectorAll(".explorer-edge")].map(
              (edge) => [
                edge.dataset.from,
                edge.dataset.relation,
                edge.dataset.to,
              ],
            );
            const center = document.querySelector(".explorer-center");
            const canvas = document.querySelector(".explorer-canvas");
            const svg = canvas.querySelector("svg");
            const clientBounds = (element) => {
              const rect = element.getBoundingClientRect();
              return {
                left: rect.left + element.clientLeft,
                right: rect.left + element.clientLeft + element.clientWidth,
                top: rect.top + element.clientTop,
                bottom: rect.top + element.clientTop + element.clientHeight,
              };
            };
            const visible = [
              { left: 0, right: innerWidth, top: 0, bottom: innerHeight },
              clientBounds(center),
              clientBounds(canvas),
              svg.getBoundingClientRect(),
            ].reduce((area, next) => ({
              left: Math.max(area.left, next.left),
              right: Math.min(area.right, next.right),
              top: Math.max(area.top, next.top),
              bottom: Math.min(area.bottom, next.bottom),
            }));
            const selectedId = document.querySelector(
              ".explorer-node.is-selected",
            )?.dataset.id;
            const eligibleNoncenterCount = [
              ...document.querySelectorAll(".explorer-node"),
            ].filter((node) => {
              if (node.dataset.id === selectedId) return false;
              const rect = node.getBoundingClientRect();
              if (
                rect.left < visible.left ||
                rect.right > visible.right ||
                rect.top < visible.top ||
                rect.bottom > visible.bottom
              )
                return false;
              const hit = document.elementFromPoint(
                (rect.left + rect.right) / 2,
                (rect.top + rect.bottom) / 2,
              );
              return Boolean(hit && node.contains(hit));
            }).length;
            const canvasRect = canvas.getBoundingClientRect();
            const centerBounds = clientBounds(center);
            const summaries = [
              ...document.querySelectorAll(".explorer-tile small"),
            ];
            const tileSummaries = summaries.map((summary) => ({
              height: summary.getBoundingClientRect().height,
              maxHeight: Number.parseFloat(getComputedStyle(summary).maxHeight),
              kinds: summary.textContent.split(" · ").length,
              text: summary.textContent,
              title: summary.closest(".explorer-tile").title,
            }));
            return {
              ids,
              edges,
              counts: { ...count.dataset },
              selectedId,
              eligibleNoncenterCount,
              canvasVisibleHeight: Math.max(
                0,
                Math.min(canvasRect.bottom, centerBounds.bottom, innerHeight) -
                  Math.max(canvasRect.top, centerBounds.top, 0),
              ),
              tileSummaries,
            };
          });
          expect(bounded.ids).toHaveLength(120);
          expect(new Set(bounded.ids).size).toBe(120);
          expect(bounded.edges).toHaveLength(300);
          expect(bounded.counts).toMatchObject({
            matchingArtifacts: String(manifest.nodes.length),
            visibleArtifacts: "120",
            offViewArtifacts: String(manifest.nodes.length - 120),
            matchingRelationships: String(manifest.edges.length),
            visibleRelationships: "300",
            offViewRelationships: String(manifest.edges.length - 300),
            filteredArtifacts: "0",
            filteredRelationships: "0",
          });
          expect(bounded.selectedId).toBe("arcshape:BLK-platform");
          expect(bounded.canvasVisibleHeight).toBeGreaterThanOrEqual(200);
          expect(bounded.eligibleNoncenterCount).toBeGreaterThan(0);
          expect(bounded.tileSummaries).toHaveLength(12);
          expect(
            Math.max(...bounded.tileSummaries.map((tile) => tile.kinds)),
          ).toBeGreaterThanOrEqual(19);
          for (const summary of bounded.tileSummaries) {
            expect(summary.height).toBeLessThanOrEqual(summary.maxHeight + 1);
            expect(summary.text).toBeTruthy();
            expect(summary.title).toContain(summary.text);
          }
          const expected = manifest.edges
            .filter(
              (edge) =>
                bounded.ids.includes(edge.from) &&
                bounded.ids.includes(edge.to),
            )
            .slice(0, 300)
            .map((edge) => [edge.from, edge.relation, edge.to]);
          expect(bounded.edges).toEqual(expected);
          await page.screenshot({
            path: `/tmp/arcshape-140-explorer-${browserType.name()}-bounded-neighborhood.png`,
          });
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await once(server, "close");
    }
  }, 120_000);

  it("routes a compact authored path around an unrelated architecture card", async () => {
    const root = await createCanonicalTempDirectory("arcshape-140-route-");
    tempRoots.push(root);
    const output = join(root, "published");
    buildSite(repository, [
      "--format",
      "interactive",
      "--out",
      output,
      "--site-base",
      "/",
    ]);
    const server = createServer(async (request, response) => {
      const requestPath = new URL(request.url, "http://127.0.0.1").pathname;
      const file = resolve(output, `.${requestPath}`);
      if (file !== output && !file.startsWith(`${output}${sep}`)) {
        response.writeHead(404);
        response.end();
        return;
      }
      try {
        const body = await readFile(file);
        response.writeHead(200, {
          "Content-Type": file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".json")
              ? "application/json"
              : "text/html",
        });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = `http://127.0.0.1:${server.address().port}/index.html#/artifact/${encodeURIComponent("arcshape:BLK-QUERIES")}?source=all&relationships=all&a=dark`;
    try {
      const browser = await chromium.launch({
        headless: true,
        args: ["--no-sandbox"],
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        });
        await page.goto(url);
        const route = page.locator(
          '.explorer-edge[data-from="arcshape:VIEW-QUERY-RUNTIME"][data-to="arcshape:IF-ARCH-QUERIES"]',
        );
        await playwrightExpect(route).toBeVisible();
        const proof = await route.evaluate((path) => {
          const obstacle = document
            .querySelector(
              '.explorer-node[data-id="arcshape:BLK-QUERIES"] rect',
            )
            .getBBox();
          const box = {
            left: obstacle.x - 2,
            right: obstacle.x + obstacle.width + 2,
            top: obstacle.y - 2,
            bottom: obstacle.y + obstacle.height + 2,
          };
          const total = path.getTotalLength();
          let insideSamples = 0;
          for (let distance = 0; distance <= total; distance += 2) {
            const point = path.getPointAtLength(distance);
            if (
              point.x > box.left &&
              point.x < box.right &&
              point.y > box.top &&
              point.y < box.bottom
            )
              insideSamples += 1;
          }
          const bounds = path.getBBox();
          const view = path.ownerSVGElement.viewBox.baseVal;
          const visibleEdgeTitles = [
            ...document.querySelectorAll(".explorer-edge:not(.is-hidden)"),
          ].map((edge) => ({
            title: edge.querySelector("title")?.textContent || "",
            authored: edge.dataset.authored,
            source: edge.dataset.source,
            field: edge.dataset.field,
            line: edge.dataset.line,
          }));
          return {
            d: path.getAttribute("d"),
            insideSamples,
            length: total,
            visibleEdgeTitles,
            clipped:
              bounds.x < 0 ||
              bounds.y < 0 ||
              bounds.x + bounds.width > view.width ||
              bounds.y + bounds.height > view.height,
          };
        });
        expect(proof.insideSamples).toBe(0);
        expect(proof.length).toBeGreaterThan(0);
        expect(proof.clipped).toBe(false);
        expect(
          proof.visibleEdgeTitles.some(
            ({ title, authored, source, field, line }) =>
              authored === "false" &&
              title.includes(" · derived · ") &&
              source.length > 0 &&
              field.length > 0 &&
              title.endsWith(`${source} · ${field}${line ? `:${line}` : ""}`),
          ),
        ).toBe(true);
        const beforeHover = proof.d;
        const captionAnchorError = await page.evaluate(() => {
          const route = document.querySelector(
            '.explorer-edge[data-from="arcshape:VIEW-QUERY-RUNTIME"][data-to="arcshape:IF-ARCH-QUERIES"]',
          );
          const leader = document.querySelector(
            '.explorer-edge-label-leader[data-from="arcshape:VIEW-QUERY-RUNTIME"][data-to="arcshape:IF-ARCH-QUERIES"]',
          );
          const label = document.querySelector(
            '.explorer-edge-label[data-from="arcshape:VIEW-QUERY-RUNTIME"][data-to="arcshape:IF-ARCH-QUERIES"]',
          );
          const origin = document.querySelector(
            '.explorer-edge-label-origin[data-from="arcshape:VIEW-QUERY-RUNTIME"][data-to="arcshape:IF-ARCH-QUERIES"]',
          );
          if (!label) return { error: "missing relation caption" };
          const target = leader
            ? leader.getPointAtLength(0)
            : (() => {
                const box = label.getBBox();
                return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
              })();
          let nearest = Infinity;
          const length = route.getTotalLength();
          for (let sample = 0; sample <= 100; sample += 1) {
            const point = route.getPointAtLength((length * sample) / 100);
            nearest = Math.min(
              nearest,
              Math.hypot(target.x - point.x, target.y - point.y),
            );
          }
          return { nearest, hasLeader: !!leader, hasOrigin: !!origin };
        });
        expect(captionAnchorError.error).toBeUndefined();
        expect(captionAnchorError.nearest).toBeLessThan(3);
        expect(captionAnchorError.hasLeader).toBe(captionAnchorError.hasOrigin);
        await page
          .locator('.explorer-node[data-id="arcshape:VIEW-QUERY-RUNTIME"]')
          .hover();
        await playwrightExpect(route).toHaveClass(/is-highlight/);
        await playwrightExpect(
          page.locator(".explorer-node.is-preview"),
        ).toHaveAttribute("data-id", "arcshape:VIEW-QUERY-RUNTIME");
        expect(await route.getAttribute("d")).toBe(beforeHover);
        await page
          .locator('.explorer-node[data-id="arcshape:VIEW-QUERY-RUNTIME"]')
          .focus();
        expect(await route.getAttribute("d")).toBe(beforeHover);
      } finally {
        await browser.close();
      }
    } finally {
      server.close();
      await once(server, "close");
    }
  }, 120_000);

  it("keeps a synthetic long-title selection and its lifecycle reachable on mobile at enlarged text", async () => {
    const root = await makeFcoreRepository();
    const canonicalPath = join(
      root,
      "docs/architecture/05-section-05/f-core/IF-RESERVE.md",
    );
    const canonical = await readFile(canonicalPath, "utf8");
    const longTitle =
      "Architecture query interface and quality node" +
      " additional context".repeat(5);
    const wideTitle = "W".repeat(220);
    const variant = canonical
      .replace("id: IF-RESERVE", "id: IF-MOBILE-LONG-TITLE")
      .replace("title: Reserve a resource", `title: ${longTitle}`)
      .replace("# Reserve a resource", `# ${longTitle}`);
    expect(variant).not.toBe(canonical);
    expect(canonical).toContain("id: IF-RESERVE");
    const variantPath = join(
      root,
      "docs/architecture/05-section-05/f-core/IF-MOBILE-LONG-TITLE.md",
    );
    await writeFile(variantPath, variant);
    const wideVariant = canonical
      .replace("id: IF-RESERVE", "id: IF-WIDE-TITLE")
      .replace("title: Reserve a resource", `title: ${wideTitle}`)
      .replace("# Reserve a resource", `# ${wideTitle}`);
    await writeFile(
      join(root, "docs/architecture/05-section-05/f-core/IF-WIDE-TITLE.md"),
      wideVariant,
    );

    const output = join(root, "published-folder");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      output,
      "--site-base",
      "/preview/docs/",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ]);
    const manifest = JSON.parse(
      await readFile(join(output, "publication.json"), "utf8"),
    );
    const syntheticNode = manifest.nodes.find(
      (node) => node.id === "arcshape:IF-MOBILE-LONG-TITLE",
    );
    expect(syntheticNode).toMatchObject({
      title: longTitle,
      status: "current",
    });
    expect(manifest.nodes).toHaveLength(27);
    expect(await readFile(canonicalPath, "utf8")).toBe(canonical);

    const server = createServer(async (request, response) => {
      const url = new URL(request.url, "http://127.0.0.1");
      const prefix = "/preview/docs/";
      if (!url.pathname.startsWith(prefix)) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      const relative = url.pathname.slice(prefix.length) || "index.html";
      const path = resolve(output, relative);
      if (
        path !== resolve(output) &&
        !path.startsWith(`${resolve(output)}${sep}`)
      ) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      try {
        const body = await readFile(path);
        const type = path.endsWith(".js")
          ? "text/javascript"
          : path.endsWith(".json")
            ? "application/json"
            : "text/html";
        response.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const baseUrl = `http://127.0.0.1:${server.address().port}/preview/docs/`;
    const screenshotDirectory = join(
      tmpdir(),
      "arcshape-140-mobile-longtitle-proof",
    );
    await mkdir(screenshotDirectory, { recursive: true });
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          const page = await browser.newPage({
            viewport: { width: 768, height: 1024 },
            hasTouch: true,
          });
          expect(
            await page.evaluate(() => matchMedia("(pointer:coarse)").matches),
          ).toBe(true);
          await page.goto(`${baseUrl}index.html#/explorer?source=all&a=light`);
          const search = page.getByRole("searchbox", {
            name: "Search artifact metadata",
          });
          await search.fill("IF-MOBILE-LONG-TITLE");
          const node = page.locator(
            '.explorer-node[data-id="arcshape:IF-MOBILE-LONG-TITLE"]',
          );
          await playwrightExpect(node).toBeVisible();
          const detailId = page.locator(".explorer-detail .detail-id");
          await node.click();
          await playwrightExpect(detailId).toHaveText(
            "arcshape:IF-MOBILE-LONG-TITLE",
          );
          await playwrightExpect
            .poll(() => page.evaluate(() => location.hash))
            .toContain("IF-MOBILE-LONG-TITLE");
          await search.fill("");
          const exploreNeighborhood = page.getByRole("button", {
            name: "Explore this neighborhood",
          });
          await playwrightExpect(exploreNeighborhood).toBeVisible();
          await exploreNeighborhood.click();
          await playwrightExpect(node).toBeVisible();
          await playwrightExpect(detailId).toHaveText(
            "arcshape:IF-MOBILE-LONG-TITLE",
          );

          await page.setViewportSize({ width: 1440, height: 900 });
          const titleGeometry = await page.evaluate((id) => {
            const nodes = [...document.querySelectorAll(".explorer-node")];
            const rectangles = nodes.map((node) => ({
              id: node.dataset.id,
              rect: node.querySelector("rect").getBBox(),
            }));
            const overlaps = (a, b) =>
              a.x < b.x + b.width &&
              a.x + a.width > b.x &&
              a.y < b.y + b.height &&
              a.y + a.height > b.y;
            const nodeOverlapCount = rectangles.reduce(
              (count, current, index) =>
                count +
                rectangles
                  .slice(index + 1)
                  .filter((other) => overlaps(current.rect, other.rect)).length,
              0,
            );
            const selected = nodes.find((node) => node.dataset.id === id);
            const selectedRect = selected.querySelector("rect").getBBox();
            const title = selected.querySelector(
              ".explorer-node text:not(.explorer-node-type):not(.explorer-node-status)",
            );
            const titleLines = [...title.querySelectorAll("tspan")].map(
              (line) => ({
                text: line.textContent,
                box: line.getBBox(),
              }),
            );
            if (!titleLines.length)
              titleLines.push({
                text: title.textContent,
                box: title.getBBox(),
              });
            const textBoxesInsideRect = [
              ...selected.querySelectorAll("text"),
            ].every((text) => {
              const box = text.getBBox();
              return (
                box.x >= selectedRect.x &&
                box.x + box.width <= selectedRect.x + selectedRect.width &&
                box.y >= selectedRect.y &&
                box.y + box.height <= selectedRect.y + selectedRect.height
              );
            });
            const edgeEndpointsOutsideNodes = [
              ...document.querySelectorAll(".explorer-edge:not(.is-hidden)"),
            ].every((edge) => {
              const length = edge.getTotalLength();
              const endpoints = [
                edge.getPointAtLength(0),
                edge.getPointAtLength(length),
              ];
              return endpoints.every(
                (point) =>
                  !rectangles.some(
                    ({ rect }) =>
                      point.x > rect.x &&
                      point.x < rect.x + rect.width &&
                      point.y > rect.y &&
                      point.y < rect.y + rect.height,
                  ),
              );
            });
            return {
              nodeCount: nodes.length,
              nodeOverlapCount,
              selectedRect,
              titleLines,
              fullTitle: selected.querySelector("title").textContent,
              accessibleName: selected.getAttribute("aria-label"),
              textBoxesInsideRect,
              edgeEndpointsOutsideNodes,
            };
          }, "arcshape:IF-MOBILE-LONG-TITLE");
          expect(titleGeometry.nodeCount).toBeGreaterThan(1);
          expect(titleGeometry.nodeOverlapCount).toBe(0);
          expect(titleGeometry.titleLines.length).toBeLessThanOrEqual(3);
          expect(
            titleGeometry.titleLines.map((line) => line.text).join(" "),
          ).toContain("Architecture query interface");
          expect(titleGeometry.titleLines.at(-1).text).toContain("…");
          expect(titleGeometry.fullTitle).toBe(
            `${longTitle} · arcshape:IF-MOBILE-LONG-TITLE`,
          );
          expect(titleGeometry.accessibleName).toContain(longTitle);
          expect(titleGeometry.textBoxesInsideRect).toBe(true);
          expect(titleGeometry.edgeEndpointsOutsideNodes).toBe(true);
          await page.goto(`${baseUrl}index.html#/explorer?source=all&a=light`);
          await search.fill("IF-WIDE-TITLE");
          await page
            .locator('.explorer-node[data-id="arcshape:IF-WIDE-TITLE"]')
            .waitFor();
          const unbrokenTitleGeometry = await page.evaluate(() => {
            const node = document.querySelector(
              '.explorer-node[data-id="arcshape:IF-WIDE-TITLE"]',
            );
            const rect = node.querySelector("rect").getBBox();
            const title = node.querySelector(
              "text:not(.explorer-node-type):not(.explorer-node-status)",
            );
            const lines = [...title.querySelectorAll("tspan")].map((line) => {
              const box = line.getBBox();
              return {
                text: line.textContent,
                width: box.width,
                right: box.x + box.width,
              };
            });
            return {
              fullTitle: node.querySelector("title").textContent,
              lines,
              rectRight: rect.x + rect.width,
            };
          });
          expect(unbrokenTitleGeometry.lines).toHaveLength(3);
          expect(
            unbrokenTitleGeometry.lines.every((line) => line.width <= 160),
          ).toBe(true);
          expect(unbrokenTitleGeometry.lines.at(-1).text).toContain("…");
          expect(
            unbrokenTitleGeometry.lines.every(
              (line) => line.right <= unbrokenTitleGeometry.rectRight,
            ),
          ).toBe(true);
          expect(unbrokenTitleGeometry.fullTitle).toBe(
            `${wideTitle} · arcshape:IF-WIDE-TITLE`,
          );
          await page.goto(`${baseUrl}index.html#/explorer?source=all&a=light`);
          await search.fill("IF-MOBILE-LONG-TITLE");
          const mobileNode = page.locator(
            '.explorer-node[data-id="arcshape:IF-MOBILE-LONG-TITLE"]',
          );
          await mobileNode.click();
          await playwrightExpect(detailId).toHaveText(
            "arcshape:IF-MOBILE-LONG-TITLE",
          );
          await playwrightExpect
            .poll(() => page.evaluate(() => location.hash))
            .toContain("IF-MOBILE-LONG-TITLE");
          await search.fill("");
          await playwrightExpect(exploreNeighborhood).toBeVisible();
          await exploreNeighborhood.click();
          await playwrightExpect(mobileNode).toBeVisible();
          await page.setViewportSize({ width: 1920, height: 1080 });
          await page
            .locator(
              '.explorer-node[data-id="arcshape:IF-MOBILE-LONG-TITLE"] .explorer-node-title tspan',
            )
            .first()
            .waitFor();
          const wideTitleGeometry = await page
            .locator(
              '.explorer-node[data-id="arcshape:IF-MOBILE-LONG-TITLE"] .explorer-node-title tspan',
            )
            .evaluateAll((lines) => lines.map((line) => line.textContent));
          expect(wideTitleGeometry).toEqual(
            titleGeometry.titleLines.map((line) => line.text),
          );
          await page.setViewportSize({ width: 768, height: 1024 });

          const detailTitle = page.locator(".explorer-detail .detail-title");
          await playwrightExpect(detailId).toHaveText(
            "arcshape:IF-MOBILE-LONG-TITLE",
          );
          await playwrightExpect(detailTitle).toHaveText(longTitle);
          await playwrightExpect(
            page.locator(".explorer-detail .explorer-facts"),
          ).toContainText("interface");
          await playwrightExpect(
            page.locator(".explorer-detail .explorer-facts"),
          ).toContainText("current");
          await playwrightExpect(
            page.locator(".explorer-detail .detail-body .doc-body"),
          ).toBeVisible();

          const relationInventory = await page.evaluate((id) => {
            const nodes = window.arcshapePublication.manifest.nodes;
            const edges = window.arcshapePublication.manifest.edges
              .filter((edge) => edge.from === id || edge.to === id)
              .map((edge) => {
                const targetId = edge.from === id ? edge.to : edge.from;
                return {
                  relation: edge.relation,
                  title: nodes.find((node) => node.id === targetId).title,
                };
              });
            return {
              edges,
              links: [
                ...document.querySelectorAll(".explorer-relation-list a"),
              ].map((link) => link.textContent.trim()),
            };
          }, "arcshape:IF-MOBILE-LONG-TITLE");
          expect(relationInventory.links).toHaveLength(
            relationInventory.edges.length,
          );
          for (const edge of relationInventory.edges)
            expect(relationInventory.links).toEqual(
              expect.arrayContaining([
                expect.stringContaining(`${edge.relation} → ${edge.title}`),
              ]),
            );

          const readTypography = () =>
            page.evaluate(() => {
              const lifecycleTerm = document.querySelector(".explorer-facts");
              const elements = {
                title: document.querySelector(".detail-title"),
                qualifiedIdentity: document.querySelector(".detail-id"),
                lifecycle: lifecycleTerm,
                summary: document.querySelector(".detail-summary"),
                searchLabel: document.querySelector(".explorer-field"),
                searchInput: document.querySelector(".explorer-field input"),
                filterLabel: [
                  ...document.querySelectorAll("#explorer-kind-filter label"),
                ].find((label) => label.textContent.includes("interface ·")),
                closeAction: document.querySelector(".explorer-actions button"),
                textRelation: document.querySelector(
                  ".explorer-relation-list a",
                ),
              };
              const html = Object.fromEntries(
                Object.entries(elements).map(([name, element]) => {
                  const style = getComputedStyle(element);
                  return [
                    name,
                    {
                      fontSize: Number.parseFloat(style.fontSize),
                      scrollWidth: element.scrollWidth,
                      clientWidth: element.clientWidth,
                      scrollHeight: element.scrollHeight,
                      clientHeight: element.clientHeight,
                    },
                  ];
                }),
              );
              const graphText = (selector) => {
                const element = document.querySelector(selector);
                return element ? getComputedStyle(element).fontSize : null;
              };
              return {
                html,
                graph: {
                  nodeTitle: graphText(
                    ".explorer-node text:not(.explorer-node-type):not(.explorer-node-status)",
                  ),
                  nodeType: graphText(".explorer-node-type"),
                  nodeStatus: graphText(".explorer-node-status"),
                  relationLabel: graphText(".explorer-edge-label"),
                },
                documentWidth: document.documentElement.scrollWidth,
                viewportWidth: window.innerWidth,
              };
            });
          await openExplorerDisclosure(page, ".explorer-advanced-filters");
          const baselineTypography = await readTypography();
          expect(baselineTypography.graph).toEqual({
            nodeTitle: "17.5px",
            nodeType: "16px",
            nodeStatus: "16px",
            relationLabel: "12px",
          });
          await page.evaluate(() => {
            document.documentElement.style.fontSize = "200%";
          });
          await page.setViewportSize({ width: 360, height: 800 });
          const enlargedTypography = await readTypography();
          for (const key of Object.keys(baselineTypography.html)) {
            expect(
              enlargedTypography.html[key].fontSize,
            ).toBeGreaterThanOrEqual(
              baselineTypography.html[key].fontSize * 1.95,
            );
            expect(
              enlargedTypography.html[key].fontSize,
            ).toBeGreaterThanOrEqual(20);
            expect(
              enlargedTypography.html[key].scrollWidth,
              `${key} text should wrap rather than clip horizontally`,
            ).toBeLessThanOrEqual(enlargedTypography.html[key].clientWidth);
            expect(
              enlargedTypography.html[key].scrollHeight,
              `${key} text should remain vertically readable`,
            ).toBeLessThanOrEqual(enlargedTypography.html[key].clientHeight);
          }
          const expectedEnlargedFontSizes = {
            title: 33.6,
            qualifiedIdentity: 23.04,
            lifecycle: 24.96,
            summary: 27.2,
            searchLabel: 24.96,
            searchInput: 24.96,
            filterLabel: 25.28,
            closeAction: 24.96,
            textRelation: 22.4,
          };
          for (const [key, expectedSize] of Object.entries(
            expectedEnlargedFontSizes,
          ))
            expect(enlargedTypography.html[key].fontSize).toBeCloseTo(
              expectedSize,
              1,
            );
          expect(enlargedTypography.graph).toEqual(baselineTypography.graph);
          expect(enlargedTypography.documentWidth).toBeLessThanOrEqual(
            enlargedTypography.viewportWidth,
          );
          const relationLinks = page.locator(".explorer-relation-list a");
          await expect
            .poll(() => relationLinks.count())
            .toBe(relationInventory.edges.length);
          for (
            let index = 0;
            index < relationInventory.edges.length;
            index += 1
          ) {
            const relationLink = relationLinks.nth(index);
            await relationLink.scrollIntoViewIfNeeded();
            const relationViewport = await relationLink.evaluate((link) => {
              const rect = link.getBoundingClientRect();
              return {
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
                width: window.innerWidth,
                height: window.innerHeight,
              };
            });
            expect(relationViewport.top).toBeGreaterThanOrEqual(0);
            expect(relationViewport.bottom).toBeLessThanOrEqual(
              relationViewport.height,
            );
            expect(relationViewport.left).toBeGreaterThanOrEqual(0);
            expect(relationViewport.right).toBeLessThanOrEqual(
              relationViewport.width,
            );
          }

          const interfaceFilter = page
            .locator("#explorer-kind-filter label")
            .filter({ hasText: /interface ·/ })
            .locator("input");
          await interfaceFilter.scrollIntoViewIfNeeded();
          await playwrightExpect(interfaceFilter).toBeVisible();
          const filterViewport = await interfaceFilter.evaluate((input) => {
            const rect = input.getBoundingClientRect();
            return {
              top: rect.top,
              bottom: rect.bottom,
              left: rect.left,
              right: rect.right,
              width: window.innerWidth,
              height: window.innerHeight,
            };
          });
          expect(filterViewport.top).toBeGreaterThanOrEqual(0);
          expect(filterViewport.bottom).toBeLessThanOrEqual(
            filterViewport.height,
          );
          expect(filterViewport.left).toBeGreaterThanOrEqual(0);
          expect(filterViewport.right).toBeLessThanOrEqual(
            filterViewport.width,
          );
          await interfaceFilter.uncheck();
          await playwrightExpect(detailId).toHaveText(
            "arcshape:IF-MOBILE-LONG-TITLE",
          );
          const lifecycleValue = page.locator(
            ".explorer-detail .explorer-facts",
          );
          await lifecycleValue.scrollIntoViewIfNeeded();
          const lifecycleViewport = await lifecycleValue.evaluate((value) => {
            const rect = value.getBoundingClientRect();
            return {
              top: rect.top,
              bottom: rect.bottom,
              left: rect.left,
              right: rect.right,
              width: window.innerWidth,
              height: window.innerHeight,
            };
          });
          expect(lifecycleViewport.top).toBeGreaterThanOrEqual(0);
          expect(lifecycleViewport.bottom).toBeLessThanOrEqual(
            lifecycleViewport.height,
          );
          expect(lifecycleViewport.left).toBeGreaterThanOrEqual(0);
          expect(lifecycleViewport.right).toBeLessThanOrEqual(
            lifecycleViewport.width,
          );
          await playwrightExpect(
            page.getByRole("button", { name: "Clear filters and reveal" }),
          ).toBeVisible();
          const revealFilters = page.getByRole("button", {
            name: "Clear filters and reveal",
          });
          await revealFilters.scrollIntoViewIfNeeded();
          const revealMetrics = await revealFilters.evaluate((button) => {
            const style = getComputedStyle(button);
            const rect = button.getBoundingClientRect();
            return {
              fontSize: Number.parseFloat(style.fontSize),
              minHeight: Number.parseFloat(style.minHeight),
              scrollWidth: button.scrollWidth,
              clientWidth: button.clientWidth,
              scrollHeight: button.scrollHeight,
              clientHeight: button.clientHeight,
              viewport: {
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
                width: window.innerWidth,
                height: window.innerHeight,
              },
            };
          });
          expect(revealMetrics.fontSize).toBeCloseTo(24.96, 1);
          expect(revealMetrics.minHeight).toBeGreaterThanOrEqual(44);
          expect(revealMetrics.scrollWidth).toBeLessThanOrEqual(
            revealMetrics.clientWidth,
          );
          expect(revealMetrics.scrollHeight).toBeLessThanOrEqual(
            revealMetrics.clientHeight,
          );
          expect(revealMetrics.viewport.top).toBeGreaterThanOrEqual(0);
          expect(revealMetrics.viewport.bottom).toBeLessThanOrEqual(
            revealMetrics.viewport.height,
          );
          expect(revealMetrics.viewport.left).toBeGreaterThanOrEqual(0);
          expect(revealMetrics.viewport.right).toBeLessThanOrEqual(
            revealMetrics.viewport.width,
          );
          await page.screenshot({
            path: join(
              screenshotDirectory,
              `${browserType === chromium ? "chromium" : "firefox"}-360-enlarged-filtered.png`,
            ),
            fullPage: true,
          });

          const closeDetails = page.getByRole("button", {
            name: "Close details",
          });
          await revealFilters.scrollIntoViewIfNeeded();
          await playwrightExpect(revealFilters).toBeVisible();
          await revealFilters.click();
          await playwrightExpect(detailId).toHaveText(
            "arcshape:IF-MOBILE-LONG-TITLE",
          );
          await playwrightExpect(
            page.locator(".explorer-detail .explorer-facts"),
          ).toContainText("current");
          await closeDetails.scrollIntoViewIfNeeded();
          await playwrightExpect(closeDetails).toBeVisible();
          const closeViewport = await closeDetails.evaluate((button) => {
            const rect = button.getBoundingClientRect();
            return {
              top: rect.top,
              bottom: rect.bottom,
              left: rect.left,
              right: rect.right,
              width: window.innerWidth,
              height: window.innerHeight,
            };
          });
          expect(closeViewport.top).toBeGreaterThanOrEqual(0);
          expect(closeViewport.bottom).toBeLessThanOrEqual(
            closeViewport.height,
          );
          expect(closeViewport.left).toBeGreaterThanOrEqual(0);
          expect(closeViewport.right).toBeLessThanOrEqual(closeViewport.width);
          await closeDetails.click();
          await playwrightExpect(page.locator(".explorer-detail")).toHaveCount(
            0,
          );
          await playwrightExpect(
            page.locator(".explorer-map-guidance"),
          ).toBeVisible();
          const readReturnedFocus = () =>
            page.evaluate(() => {
              const active = document.activeElement;
              const rect = active.getBoundingClientRect();
              return {
                id: active.getAttribute("data-id"),
                tagName: active.tagName,
                isGraphEntry: active.matches(".explorer-node"),
                isRovingEntry: active.matches('.explorer-node[tabindex="0"]'),
                rect: {
                  top: rect.top,
                  bottom: rect.bottom,
                  left: rect.left,
                  right: rect.right,
                },
                viewport: { width: innerWidth, height: innerHeight },
                hash: location.hash,
                visibleGraphEntries:
                  document.querySelectorAll(".explorer-node").length,
                visibleInViewport:
                  rect.bottom > 0 &&
                  rect.top < window.innerHeight &&
                  rect.right > 0 &&
                  rect.left < window.innerWidth,
              };
            });
          await playwrightExpect
            .poll(async () => {
              const focus = await readReturnedFocus();
              return (
                focus.isGraphEntry &&
                focus.isRovingEntry &&
                focus.visibleInViewport &&
                focus.id === "arcshape:IF-MOBILE-LONG-TITLE"
              );
            })
            .toBe(true);
          const returnedFocus = await readReturnedFocus();
          expect(returnedFocus.isGraphEntry).toBe(true);
          expect(returnedFocus.isRovingEntry).toBe(true);
          expect(returnedFocus.visibleInViewport).toBe(true);
          expect(returnedFocus.id).toBe("arcshape:IF-MOBILE-LONG-TITLE");
          await playwrightExpect(
            page.locator('.explorer-node[tabindex="0"]'),
          ).toHaveCount(1);
          const returnedRoute = await page.evaluate(() => location.hash);
          expect(returnedRoute).toMatch(/^#\/explorer\?/);
          expect(decodeURIComponent(returnedRoute)).toContain(
            "anchor=arcshape:IF-MOBILE-LONG-TITLE",
          );
        } finally {
          await browser.close();
        }
      }
    } finally {
      server.close();
      await once(server, "close");
    }
  }, 120_000);
  it("keeps authored architecture view membership exact across filters, caps and route history", async () => {
    const root = await makeFcoreRepository();
    const artifacts = join(root, "docs/architecture/05-section-05/f-core");
    await writeFile(
      join(artifacts, "VIEW-authored-membership.md"),
      `---\nid: VIEW-authored-membership\ntype: architecture-view\ntitle: Reservation boundary\nsummary: Explicit member selection for the reader fixture.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nincludes:\n  - BLK-reservation\n  - IF-RESERVE\n  - TERM-idempotency\n  - ADR-0001\n---\n\n# Reservation boundary\n\nPurpose: show a service contract and one isolated glossary member.\n\nScope: this authored fixture makes no claim that membership is containment or runtime flow.\n`,
    );
    await writeFile(
      join(artifacts, "VIEW-authored-empty.md"),
      `---\nid: VIEW-authored-empty\ntype: architecture-view\ntitle: Empty authored scope\nsummary: An intentionally empty view.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nincludes: []\n---\n\n# Empty authored scope\n`,
    );
    await addLargeFcoreNeighborhood(root, 150);
    await writeFile(
      join(artifacts, "VIEW-authored-scale.md"),
      `---\nid: VIEW-authored-scale\ntype: architecture-view\ntitle: Scale member scope\nsummary: Exercises the display cap.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nincludes:\n${Array.from({ length: 150 }, (_, index) => `  - BLK-SCALE-${String(index).padStart(3, "0")}`).join("\n")}\n---\n\n# Scale member scope\n`,
    );

    const currentOnly = join(root, "authored-current-only");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      currentOnly,
      "--site-base",
      "/",
      "--status",
      "current",
    ]);
    const currentManifest = JSON.parse(
      await readFile(join(currentOnly, "publication.json"), "utf8"),
    );
    const currentMembership = currentManifest.edges.filter(
      (edge) =>
        edge.from === "arcshape:VIEW-authored-membership" &&
        edge.relation === "includes" &&
        edge.field === "includes" &&
        edge.authored,
    );
    expect(new Set(currentMembership.map((edge) => edge.to)).size).toBe(4);
    expect(
      currentMembership.some((edge) => edge.to === "arcshape:ADR-0001"),
    ).toBe(true);
    expect(
      currentMembership.every(
        (edge) =>
          edge.source.endsWith("/VIEW-authored-membership.md") &&
          Number.isInteger(edge.line),
      ),
    ).toBe(true);

    const full = join(root, "authored-full");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      full,
      "--site-base",
      "/",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ]);
    const served = await servePublicationRoutes(full, join(full, "index.html"));
    const browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox"],
    });
    try {
      const currentPage = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      const currentServed = await servePublicationRoutes(
        currentOnly,
        join(currentOnly, "index.html"),
      );
      try {
        await currentPage.goto(currentServed.baseUrl + "index.html#/explorer");
        await currentPage
          .getByRole("combobox", { name: "Map scope" })
          .selectOption("arcshape:VIEW-authored-membership");
        await expect
          .poll(() => currentPage.locator(".explorer-node").count())
          .toBe(3);
        const currentCounts = currentPage.locator(
          ".explorer-center > .explorer-count",
        );
        await playwrightExpect(currentCounts).toHaveAttribute(
          "data-declared-artifacts",
          "4",
        );
        await playwrightExpect(currentCounts).toHaveAttribute(
          "data-not-published-artifacts",
          "1",
        );
        await playwrightExpect(currentCounts).toHaveAttribute(
          "data-filtered-artifacts",
          "0",
        );
        await playwrightExpect(currentCounts).toHaveAttribute(
          "data-capped-artifacts",
          "0",
        );
        await playwrightExpect(currentCounts).toHaveAttribute(
          "data-shown-artifacts",
          "3",
        );
        await playwrightExpect(
          currentPage.locator(
            '.explorer-node[data-id="arcshape:TERM-idempotency"]',
          ),
        ).toBeVisible();
      } finally {
        await currentServed.close();
      }
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      await page.goto(served.baseUrl + "index.html#/explorer");
      const scope = page.getByRole("combobox", { name: "Map scope" });
      await page.getByRole("combobox", { name: "Layout" }).selectOption("grid");
      await scope.selectOption("arcshape:VIEW-authored-membership");
      await expect.poll(() => page.locator(".explorer-node").count()).toBe(4);
      await playwrightExpect(
        page.getByRole("combobox", { name: "Presentation" }),
      ).toHaveValue("overview");
      await playwrightExpect(
        page.getByRole("combobox", { name: "Layout" }),
      ).toHaveCount(0);
      const membershipColumns = await page
        .locator(".explorer-node")
        .evaluateAll(
          (nodes) =>
            new Set(
              nodes.map((node) =>
                Number(node.querySelector("rect").getAttribute("x")),
              ),
            ).size,
        );
      expect(membershipColumns).toBeGreaterThan(1);
      await scope.selectOption("");
      await playwrightExpect(
        page.getByRole("combobox", { name: "Layout" }),
      ).toHaveValue("grid");
      await scope.selectOption("arcshape:VIEW-authored-membership");
      await expect.poll(() => page.locator(".explorer-node").count()).toBe(4);
      await playwrightExpect(page.locator(".explorer-edge")).toHaveCount(0);
      await playwrightExpect(
        page.locator('.explorer-node[data-id="arcshape:BLK-platform"]'),
      ).toHaveCount(0);
      const counts = page.locator(".explorer-center > .explorer-count");
      await playwrightExpect(counts).toHaveAttribute(
        "data-declared-artifacts",
        "4",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-not-published-artifacts",
        "0",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-filtered-artifacts",
        "0",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-capped-artifacts",
        "0",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-shown-artifacts",
        "4",
      );
      await playwrightExpect(
        page.getByRole("link", { name: "View purpose, scope and source" }),
      ).toBeVisible();
      await playwrightExpect(
        page.getByText(
          /overview keeps a calm grid; relationships appear only in an explicitly selected perspective/i,
        ),
      ).toBeVisible();
      await page
        .getByRole("link", { name: "View purpose, scope and source" })
        .click();
      await playwrightExpect(page.locator(".detail-body")).toContainText(
        "Purpose: show a service contract",
      );
      await playwrightExpect(
        page.locator(".explorer-view-membership"),
      ).toContainText("VIEW-authored-membership.md");
      await playwrightExpect(
        page.locator(".explorer-view-membership"),
      ).toContainText("includes · line");
      await page.getByRole("button", { name: "Close details" }).click();
      await playwrightExpect(page).toHaveURL(
        /view=arcshape%3AVIEW-authored-membership/,
      );
      await page.evaluate(() => {
        location.hash =
          window.arcshapePublication.artifactRoute("arcshape:ADR-0001") +
          "?view=arcshape%3AVIEW-authored-membership";
      });
      await playwrightExpect(page).toHaveURL(/artifact\/arcshape%3AADR-0001/);
      await playwrightExpect(page.locator(".detail-id")).toHaveText(
        "arcshape:ADR-0001",
      );
      await openExplorerDisclosure(page, ".explorer-advanced-filters");
      await page.getByRole("checkbox", { name: "proposed" }).uncheck();
      await playwrightExpect(page.locator(".explorer-node")).toHaveCount(3);
      await playwrightExpect(
        page.locator('.explorer-node[data-id="arcshape:ADR-0001"]'),
      ).toHaveCount(0);
      await playwrightExpect(
        page.locator(".explorer-detail .detail-note").filter({
          hasText: "declared member of the active authored view",
        }),
      ).toContainText("declared member of the active authored view");
      await playwrightExpect(
        page.locator(".explorer-detail .detail-note").filter({
          hasText: "outside the current filters",
        }),
      ).toContainText("outside the current filters");
      await playwrightExpect(
        page.getByRole("button", { name: "Fit selection" }),
      ).toBeDisabled();
      await playwrightExpect(counts).toHaveAttribute(
        "data-declared-artifacts",
        "4",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-filtered-artifacts",
        "1",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-shown-artifacts",
        "3",
      );
      await page.getByRole("checkbox", { name: "proposed" }).check();

      const scaleView = "arcshape:VIEW-authored-scale";
      await scope.selectOption(scaleView);
      await expect.poll(() => page.locator(".explorer-node").count()).toBe(120);
      await playwrightExpect(counts).toHaveAttribute(
        "data-declared-artifacts",
        "150",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-not-published-artifacts",
        "0",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-filtered-artifacts",
        "0",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-capped-artifacts",
        "30",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-shown-artifacts",
        "120",
      );
      const beforeLayout = await page
        .locator(".explorer-node")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort());
      const afterLayout = await page
        .locator(".explorer-node")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort());
      expect(afterLayout).toEqual(beforeLayout);
      await playwrightExpect(
        page.getByRole("combobox", { name: "Presentation" }),
      ).toHaveValue("overview");

      await scope.selectOption("arcshape:VIEW-authored-empty");
      await playwrightExpect(page.locator(".explorer-node")).toHaveCount(0);
      await playwrightExpect(
        page.getByText("This published authored view declares no members."),
      ).toBeVisible();
      await page.evaluate(() => {
        location.hash = "#/explorer?view=arcshape%3AVIEW-unavailable";
      });
      await playwrightExpect(
        page.getByText(/requested view is unavailable/i),
      ).toBeVisible();
      await playwrightExpect(page.locator(".explorer-node")).toHaveCount(0);
      await playwrightExpect(counts).toHaveAttribute(
        "data-matching-artifacts",
        "0",
      );
      await playwrightExpect(counts).toHaveAttribute(
        "data-filtered-artifacts",
        "0",
      );

      await page.evaluate(() => {
        location.hash = "#/explorer?view=arcshape%3AVIEW-authored-membership";
      });
      await playwrightExpect(page.locator(".explorer-node")).toHaveCount(4);
      const selectedMember = page.locator(
        '.explorer-node[data-id="arcshape:TERM-idempotency"]',
      );
      await page.evaluate(() => {
        const count = document.querySelector(
          ".explorer-center > .explorer-count",
        );
        window.authoredCountMutations = [];
        window.authoredCountObserver = new MutationObserver((records) => {
          window.authoredCountMutations.push(...records);
        });
        window.authoredCountObserver.observe(count, {
          attributes: true,
          childList: true,
          characterData: true,
          subtree: true,
        });
      });
      await selectedMember.hover();
      await playwrightExpect(selectedMember).toHaveClass(/is-preview/);
      const pointerPreviewId = await page.evaluate(
        () => document.querySelector(".explorer-node.is-preview")?.dataset.id,
      );
      await page.getByRole("button", { name: "Reset camera" }).click();
      await page.keyboard.press("Tab");
      const keyboardFocus = page.locator(".explorer-node:focus-visible");
      await playwrightExpect(keyboardFocus).toHaveCount(1);
      await playwrightExpect(keyboardFocus).toHaveClass(/is-preview/);
      const keyboardPreviewId = await page.evaluate(
        () => document.querySelector(".explorer-node.is-preview")?.dataset.id,
      );
      expect(pointerPreviewId).toBe("arcshape:TERM-idempotency");
      expect(keyboardPreviewId).not.toBe(pointerPreviewId);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(resolve)),
      );
      expect(
        await page.evaluate(() => window.authoredCountMutations.length),
      ).toBe(0);
      await page.evaluate(() => window.authoredCountObserver.disconnect());
      await page.getByRole("button", { name: "Fit visible graph" }).click();
      await expect
        .poll(() =>
          selectedMember.evaluate((node) => {
            const nodeBounds = node.getBoundingClientRect();
            const svgBounds = node.ownerSVGElement.getBoundingClientRect();
            return (
              nodeBounds.left >= svgBounds.left &&
              nodeBounds.right <= svgBounds.right &&
              nodeBounds.top >= svgBounds.top &&
              nodeBounds.bottom <= svgBounds.bottom
            );
          }),
        )
        .toBe(true);
      await selectedMember.click();
      await playwrightExpect(
        page.locator(".explorer-node.is-selected"),
      ).toHaveAttribute("data-id", "arcshape:TERM-idempotency");
      await playwrightExpect(page).toHaveURL(
        /view=arcshape%3AVIEW-authored-membership/,
      );
      await page.evaluate(() => {
        location.hash =
          window.arcshapePublication.artifactRoute("arcshape:BLK-platform") +
          "?view=arcshape%3AVIEW-authored-membership";
      });
      await playwrightExpect(page.locator(".explorer-node")).toHaveCount(4);
      await playwrightExpect(
        page.locator('.explorer-node[data-id="arcshape:BLK-platform"]'),
      ).toHaveCount(0);
      await playwrightExpect(page.locator(".detail-title")).toHaveText(
        "Booking platform",
      );
      await page.goBack();
      await playwrightExpect(
        page.locator(".explorer-node.is-selected"),
      ).toHaveAttribute("data-id", "arcshape:TERM-idempotency");
      await playwrightExpect(page).toHaveURL(
        /view=arcshape%3AVIEW-authored-membership/,
      );
      await page.goForward();
      await playwrightExpect(page.locator(".explorer-node")).toHaveCount(4);
      await playwrightExpect(
        page.locator('.explorer-node[data-id="arcshape:BLK-platform"]'),
      ).toHaveCount(0);
    } finally {
      await browser.close();
      await served.close();
    }
  }, 180_000);

  it("keeps authored presentation modes and relationship perspectives on the declared members", async () => {
    const root = await makeFcoreRepository();
    const artifacts = join(root, "docs/architecture/05-section-05/f-core");
    await writeFile(
      join(artifacts, "VIEW-authored-presentations.md"),
      `---\nid: VIEW-authored-presentations\ntype: architecture-view\ntitle: Reservation boundary\nsummary: Presentation fixture for authored members and links.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nincludes:\n  - BLK-platform\n  - BLK-reservation\n  - IF-RESERVE\n  - CONN-reservation\n  - PTN-client\n  - TERM-idempotency\n  - ADR-0001\n---\n\n# Reservation boundary\n\nPurpose: exercise independent presentations of one authored member set.\n`,
    );
    const site = join(root, "authored-presentations");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      site,
      "--site-base",
      "/",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
    ]);
    const served = await servePublicationRoutes(site, join(site, "index.html"));
    const screenshotDirectory = process.env.ARCSHAPE_EXPLORER_SCREENSHOT_DIR;
    if (screenshotDirectory)
      await mkdir(screenshotDirectory, { recursive: true });
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
          });
          const unitRequests = [];
          page.on("request", (request) => {
            if (request.url().includes("/units/"))
              unitRequests.push(request.url());
          });
          await page.goto(served.baseUrl + "index.html#/explorer");
          await page
            .getByRole("combobox", { name: "Relationships" })
            .selectOption("none");
          await (
            await openDisplayOptions(page)
          )
            .getByRole("combobox", { name: "Labels" })
            .selectOption("hidden");
          await page
            .getByRole("combobox", { name: "Map scope" })
            .selectOption("arcshape:VIEW-authored-presentations");
          await playwrightExpect(
            page.getByRole("combobox", { name: "Relationships" }),
          ).toHaveCount(0);
          await playwrightExpect(
            page.getByRole("combobox", {
              name: "Labels",
            }),
          ).toHaveCount(0);
          await expect
            .poll(() => page.locator(".explorer-node").count())
            .toBe(7);
          const expectedIds = [
            "arcshape:ADR-0001",
            "arcshape:BLK-platform",
            "arcshape:BLK-reservation",
            "arcshape:CONN-reservation",
            "arcshape:IF-RESERVE",
            "arcshape:PTN-client",
            "arcshape:TERM-idempotency",
          ];
          const visibleIds = () =>
            page
              .locator(".explorer-node")
              .evaluateAll((nodes) => nodes.map((node) => node.dataset.id));
          expect(await visibleIds()).toEqual(expectedIds);
          await playwrightExpect(page.locator(".explorer-edge")).toHaveCount(0);
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-declared-artifacts", "7");
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-shown-artifacts", "7");
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).not.toContainText("Published tuples");
          await page.getByRole("button", { name: "Fit visible graph" }).click();
          if (screenshotDirectory)
            await page.screenshot({
              path: join(
                screenshotDirectory,
                `${browserType.name()}-overview.png`,
              ),
              fullPage: true,
            });

          await page
            .locator('.explorer-node[data-id="arcshape:BLK-reservation"]')
            .click();
          await playwrightExpect(page.locator(".detail-id")).toHaveText(
            "arcshape:BLK-reservation",
          );
          const requestsAfterSelection = unitRequests.length;
          await page
            .getByRole("combobox", { name: "Presentation" })
            .selectOption("focus");
          await playwrightExpect(page).toHaveURL(/presentation=focus/);
          expect(await visibleIds()).toEqual(expectedIds);
          const focusGeometry = await page
            .locator(".explorer-node")
            .evaluateAll((nodes) => {
              const svg = document.querySelector(".explorer-svg");
              const viewBox = svg.viewBox.baseVal;
              return nodes.map((node) => {
                const rect = node.querySelector("rect");
                const x =
                  Number(rect.getAttribute("x")) +
                  Number(rect.getAttribute("width")) / 2;
                const y =
                  Number(rect.getAttribute("y")) +
                  Number(rect.getAttribute("height")) / 2;
                return {
                  id: node.dataset.id,
                  distance: Math.hypot(
                    x - viewBox.width / 2,
                    y - viewBox.height / 2,
                  ),
                };
              });
            });
          expect(
            focusGeometry.find((node) => node.id === "arcshape:BLK-reservation")
              .distance,
          ).toBe(Math.min(...focusGeometry.map((node) => node.distance)));
          await playwrightExpect(page.locator(".explorer-edge")).toHaveCount(0);
          if (screenshotDirectory)
            await page.screenshot({
              path: join(
                screenshotDirectory,
                `${browserType.name()}-focus.png`,
              ),
              fullPage: true,
            });

          await page
            .getByRole("combobox", { name: "Presentation" })
            .selectOption("columns");
          await playwrightExpect(page).toHaveURL(/presentation=columns/);
          expect(await visibleIds()).toEqual(expectedIds);
          const columnKinds = await page
            .locator(".explorer-node")
            .evaluateAll((nodes) => {
              const columnsByKind = new Map();
              for (const node of nodes) {
                const kind = node.dataset.kind;
                const x = Number(node.querySelector("rect").getAttribute("x"));
                if (!columnsByKind.has(kind))
                  columnsByKind.set(kind, new Set());
                columnsByKind.get(kind).add(x);
              }
              return Array.from(columnsByKind, ([kind, columns]) => [
                kind,
                Array.from(columns),
              ]);
            });
          expect(columnKinds.length).toBeGreaterThan(1);
          expect(columnKinds.every(([, columns]) => columns.length === 1)).toBe(
            true,
          );
          await page.getByRole("button", { name: "Fit visible graph" }).click();
          await playwrightExpect(
            page.locator(".explorer-column-heading"),
          ).toHaveCount(columnKinds.length);
          await playwrightExpect(
            page.locator(".explorer-column-heading").first(),
          ).toBeVisible();
          if (screenshotDirectory)
            await page.screenshot({
              path: join(
                screenshotDirectory,
                `${browserType.name()}-columns.png`,
              ),
              fullPage: true,
            });

          const readEdges = () =>
            page
              .locator(".explorer-edge:not(.is-hidden)")
              .evaluateAll((edges) =>
                edges
                  .map((edge) => ({
                    from: edge.dataset.from,
                    to: edge.dataset.to,
                    relation: edge.dataset.relation,
                    authored: edge.dataset.authored,
                    field: edge.dataset.field,
                    source: edge.dataset.source.split("/").at(-1),
                    line: Number(edge.dataset.line),
                  }))
                  .sort((left, right) =>
                    `${left.from}|${left.relation}|${left.to}`.localeCompare(
                      `${right.from}|${right.relation}|${right.to}`,
                    ),
                  ),
              );
          const readVisibleLabels = () =>
            page
              .locator(".explorer-edge-label:not(.is-hidden)")
              .evaluateAll((labels) =>
                labels
                  .map((label) => [
                    label.dataset.from,
                    label.dataset.relation,
                    label.dataset.to,
                  ])
                  .sort((left, right) =>
                    left.join("|").localeCompare(right.join("|")),
                  ),
              );
          await page
            .getByRole("combobox", { name: "Relationship perspective" })
            .selectOption("containment");
          expect((await visibleIds()).sort()).toEqual(
            expectedIds.slice().sort(),
          );
          expect(await readEdges()).toEqual([
            {
              from: "arcshape:BLK-platform",
              to: "arcshape:BLK-reservation",
              relation: "contains",
              authored: "false",
              field: "part-of",
              source: "BLK-reservation.md",
              line: expect.any(Number),
            },
            {
              from: "arcshape:BLK-reservation",
              to: "arcshape:BLK-platform",
              relation: "part-of",
              authored: "true",
              field: "part-of",
              source: "BLK-reservation.md",
              line: expect.any(Number),
            },
          ]);
          expect(await readVisibleLabels()).toEqual([
            ["arcshape:BLK-platform", "contains", "arcshape:BLK-reservation"],
            ["arcshape:BLK-reservation", "part-of", "arcshape:BLK-platform"],
          ]);
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-published-relationships", "2");
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-shown-relationships", "2");
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-capped-relationships", "0");
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-filtered-relationships", "0");
          await playwrightExpect(
            page.locator(".explorer-center > .explorer-count"),
          ).toHaveAttribute("data-off-view-relationships", "0");
          await page
            .getByRole("combobox", { name: "Relationship perspective" })
            .selectOption("connections");
          expect(await readEdges()).toEqual([
            {
              from: "arcshape:CONN-reservation",
              to: "arcshape:IF-RESERVE",
              relation: "destination.interface",
              authored: "true",
              field: "destination.interface",
              source: "CONN-reservation.md",
              line: expect.any(Number),
            },
            {
              from: "arcshape:CONN-reservation",
              to: "arcshape:BLK-reservation",
              relation: "destination",
              authored: "true",
              field: "destination",
              source: "CONN-reservation.md",
              line: expect.any(Number),
            },
            {
              from: "arcshape:CONN-reservation",
              to: "arcshape:PTN-client",
              relation: "source",
              authored: "true",
              field: "source",
              source: "CONN-reservation.md",
              line: expect.any(Number),
            },
          ]);
          expect(await readVisibleLabels()).toEqual([
            [
              "arcshape:CONN-reservation",
              "destination.interface",
              "arcshape:IF-RESERVE",
            ],
            [
              "arcshape:CONN-reservation",
              "destination",
              "arcshape:BLK-reservation",
            ],
            ["arcshape:CONN-reservation", "source", "arcshape:PTN-client"],
          ]);
          const relationshipCounts = page.locator(
            ".explorer-center > .explorer-count",
          );
          await playwrightExpect(relationshipCounts).toHaveAttribute(
            "data-published-relationships",
            "3",
          );
          await playwrightExpect(relationshipCounts).toHaveAttribute(
            "data-filtered-relationships",
            "0",
          );
          await playwrightExpect(relationshipCounts).toHaveAttribute(
            "data-off-view-relationships",
            "0",
          );
          await playwrightExpect(relationshipCounts).toHaveAttribute(
            "data-capped-relationships",
            "0",
          );
          await playwrightExpect(relationshipCounts).toHaveAttribute(
            "data-shown-relationships",
            "3",
          );
          if (screenshotDirectory)
            await page.screenshot({
              path: join(
                screenshotDirectory,
                `${browserType.name()}-connection-perspective.png`,
              ),
              fullPage: true,
            });
          expect(await visibleIds()).toEqual(expectedIds);
          await page
            .getByRole("combobox", { name: "Relationship perspective" })
            .selectOption("none");
          await playwrightExpect(
            page.locator(".explorer-edge:not(.is-hidden)"),
          ).toHaveCount(0);
          await playwrightExpect(
            page.locator(".explorer-edge-label:not(.is-hidden)"),
          ).toHaveCount(0);
          await page
            .getByRole("combobox", { name: "Map scope" })
            .selectOption("");
          await playwrightExpect(
            page.getByRole("combobox", { name: "Relationships" }),
          ).toHaveValue("none");
          await playwrightExpect(
            (await openDisplayOptions(page)).getByRole("combobox", {
              name: "Labels",
            }),
          ).toHaveValue("hidden");
          expect(unitRequests.length).toBe(requestsAfterSelection);
          await page.close();
        } finally {
          await browser.close();
        }
      }
    } finally {
      await served.close();
    }
  }, 180_000);

  it("caps authored connection perspectives at 300 with exact tuple accounting", async () => {
    const root = await makeFcoreRepository();
    const artifacts = join(root, "docs/architecture/05-section-05/f-core");
    const blockIds = ["BLK-CAP-SOURCE", "BLK-CAP-DESTINATION"];
    const interfaceIds = ["IF-CAP-SOURCE", "IF-CAP-DESTINATION"];
    const connectionIds = Array.from(
      { length: 76 },
      (_, index) => `CONN-CAP-${String(index).padStart(3, "0")}`,
    );
    const members = [...blockIds, ...interfaceIds, ...connectionIds].sort();

    for (const [index, id] of blockIds.entries()) {
      const interfaceId = interfaceIds[index];
      await writeFile(
        join(artifacts, `${id}.md`),
        `---\nid: ${id}\ntype: building-block\ntitle: Cap fixture ${id}\nsummary: Owns one endpoint interface.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nresponsibility: Supplies the authored connection cap fixture.\nimplements-interfaces:\n  - ${interfaceId}\n---\n\n# Cap fixture ${id}\n`,
      );
      await writeFile(
        join(artifacts, `${interfaceId}.md`),
        `---\nid: ${interfaceId}\ntype: interface\ntitle: Cap fixture ${interfaceId}\nsummary: Owner-bound endpoint interface.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nowner: ${id}\ninterface-contract: A fixture-only connection endpoint.\n---\n\n# Cap fixture ${interfaceId}\n`,
      );
    }

    for (const [index, id] of connectionIds.entries()) {
      await writeFile(
        join(artifacts, `${id}.md`),
        `---\nid: ${id}\ntype: connection\ntitle: Cap fixture ${id}\nsummary: Exercises the published endpoint-tuple cap.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nsource:\n  element: ${blockIds[0]}\n  interface: ${interfaceIds[0]}\ndestination:\n  element: ${blockIds[1]}\n  interface: ${interfaceIds[1]}\ninteraction: Fixture connection ${index}.\n---\n\n# Cap fixture ${id}\n`,
      );
    }

    await writeFile(
      join(artifacts, "VIEW-authored-cap.md"),
      `---\nid: VIEW-authored-cap\ntype: architecture-view\ntitle: Connection cap fixture\nsummary: One bounded member set with many authored endpoints.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nincludes:\n${members.map((id) => `  - ${id}`).join("\n")}\n---\n\n# Connection cap fixture\n`,
    );

    const expectedIds = members.map((id) => `arcshape:${id}`);
    const expectedEdges = connectionIds.flatMap((id) => {
      const from = `arcshape:${id}`;
      const source = `docs/architecture/05-section-05/f-core/${id}.md`;
      return [
        {
          from,
          to: "arcshape:BLK-CAP-DESTINATION",
          relation: "destination",
          authored: "true",
          field: "destination",
          source,
          line: 12,
        },
        {
          from,
          to: "arcshape:IF-CAP-DESTINATION",
          relation: "destination.interface",
          authored: "true",
          field: "destination.interface",
          source,
          line: 12,
        },
        {
          from,
          to: "arcshape:BLK-CAP-SOURCE",
          relation: "source",
          authored: "true",
          field: "source",
          source,
          line: 9,
        },
        {
          from,
          to: "arcshape:IF-CAP-SOURCE",
          relation: "source.interface",
          authored: "true",
          field: "source.interface",
          source,
          line: 9,
        },
      ];
    });
    expectedEdges.sort((left, right) =>
      `${left.from}\0${left.relation}\0${left.to}\0${left.source}\0${left.field}\0${left.authored}`.localeCompare(
        `${right.from}\0${right.relation}\0${right.to}\0${right.source}\0${right.field}\0${right.authored}`,
        "en",
      ),
    );
    expect(expectedIds).toHaveLength(80);
    expect(expectedEdges).toHaveLength(304);

    const site = join(root, "authored-connection-cap");
    buildSite(root, [
      "--format",
      "interactive",
      "--out",
      site,
      "--site-base",
      "/",
      "--status",
      "current",
    ]);
    const served = await servePublicationRoutes(site, join(site, "index.html"));
    try {
      for (const browserType of [chromium, firefox]) {
        const browser = await browserType.launch({
          headless: true,
          args: browserType === chromium ? ["--no-sandbox"] : [],
        });
        try {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
          });
          const unitRequests = [];
          page.on("request", (request) => {
            if (request.url().includes("/units/"))
              unitRequests.push(request.url());
          });
          await page.goto(
            served.baseUrl + "index.html#/explorer?source=all&a=light",
          );
          await page.waitForLoadState("networkidle");
          expect(unitRequests).toEqual([]);
          await page
            .getByRole("combobox", { name: "Map scope" })
            .selectOption("arcshape:VIEW-authored-cap");
          await expect
            .poll(() => page.locator(".explorer-node").count())
            .toBe(80);
          const visibleIds = () =>
            page
              .locator(".explorer-node")
              .evaluateAll((nodes) =>
                nodes.map((node) => node.dataset.id).sort(),
              );
          expect(await visibleIds()).toEqual(expectedIds);
          const counts = page.locator(".explorer-center > .explorer-count");
          await playwrightExpect(counts).toHaveAttribute(
            "data-declared-artifacts",
            "80",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-shown-artifacts",
            "80",
          );

          await page
            .getByRole("combobox", { name: "Relationship perspective" })
            .selectOption("connections");
          const readVisibleEdges = () =>
            page
              .locator(".explorer-edge:not(.is-hidden)")
              .evaluateAll((edges) =>
                edges.map((edge) => ({
                  from: edge.dataset.from,
                  to: edge.dataset.to,
                  relation: edge.dataset.relation,
                  authored: edge.dataset.authored,
                  field: edge.dataset.field,
                  source: edge.dataset.source,
                  line: Number(edge.dataset.line),
                })),
              );
          await expect
            .poll(() => page.locator(".explorer-edge:not(.is-hidden)").count())
            .toBe(300);
          expect(await readVisibleEdges()).toEqual(expectedEdges.slice(0, 300));
          await playwrightExpect(counts).toHaveAttribute(
            "data-published-relationships",
            "304",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-filtered-relationships",
            "0",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-off-view-relationships",
            "0",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-capped-relationships",
            "4",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-shown-relationships",
            "300",
          );
          expect(unitRequests).toEqual([]);

          await openExplorerDisclosure(page, ".explorer-advanced-filters");
          await page
            .locator('#explorer-kind-filter input[value="building-block"]')
            .uncheck();
          await expect
            .poll(() => page.locator(".explorer-node").count())
            .toBe(78);
          expect(await visibleIds()).toEqual(
            expectedIds.filter((id) => !id.startsWith("arcshape:BLK-CAP-")),
          );
          const expectedInterfaceEdges = expectedEdges.filter((edge) =>
            edge.relation.endsWith(".interface"),
          );
          expect(expectedInterfaceEdges).toHaveLength(152);
          await expect
            .poll(() => page.locator(".explorer-edge:not(.is-hidden)").count())
            .toBe(152);
          expect(await readVisibleEdges()).toEqual(expectedInterfaceEdges);
          await playwrightExpect(counts).toHaveAttribute(
            "data-declared-artifacts",
            "80",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-filtered-artifacts",
            "2",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-shown-artifacts",
            "78",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-published-relationships",
            "304",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-filtered-relationships",
            "152",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-off-view-relationships",
            "0",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-capped-relationships",
            "0",
          );
          await playwrightExpect(counts).toHaveAttribute(
            "data-shown-relationships",
            "152",
          );
          expect(unitRequests).toEqual([]);
        } finally {
          await browser.close();
        }
      }
    } finally {
      await served.close();
    }
  }, 180_000);
});

async function addDenseOverviewArtifacts(root) {
  const source = join(
    repository,
    "packages/cli/src/templates/architecture/examples/f-core/artifacts",
  );
  const templates = (await readdir(source))
    .filter((name) => name.endsWith(".md"))
    .sort();
  for (let section = 1; section <= 12; section += 1) {
    const number = String(section).padStart(2, "0");
    const directory = join(
      root,
      `docs/architecture/${number}-section-${number}/f-core`,
    );
    await mkdir(directory, { recursive: true });
    for (const [index, templateName] of templates.entries()) {
      const original = await readFile(join(source, templateName), "utf8");
      const originalId = /^id:\s*(\S+)$/m.exec(original)?.[1];
      if (!originalId)
        throw new Error(`F-CORE fixture is missing an ID: ${templateName}`);
      const prefix = originalId.split("-")[0];
      const id = `${prefix}-OVERVIEW-${number}-${String(index + 1).padStart(2, "0")}`;
      const content = original
        .replace(/^id:\s*\S+$/m, `id: ${id}`)
        .replace(/^title:.*$/m, `title: Overview fixture ${id}`)
        .replace(/^arc42-section:.*$/m, `arc42-section: "${number}"`)
        .replace(/^summary:.*$/m, `summary: Dense overview fixture ${id}.`);
      await writeFile(join(directory, `${id}.md`), content);
    }
  }
}

async function verifyDenseOverviewNodeReveal(snapshot) {
  const server = createServer(async (_request, response) => {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(await readFile(snapshot));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const entryUrl = `http://127.0.0.1:${server.address().port}/dense-overview.html`;
  try {
    for (const browserType of [chromium, firefox]) {
      const browser = await browserType.launch({
        headless: true,
        args: browserType === chromium ? ["--no-sandbox"] : [],
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        });
        try {
          await page.goto(`${entryUrl}#/explorer?source=all&a=light`, {
            waitUntil: "domcontentloaded",
          });
          await page.locator(".explorer-node").first().waitFor();
          const beforeSelection = await page.evaluate(() => {
            const center = document.querySelector(".explorer-center");
            const canvas = document.querySelector(".explorer-canvas");
            const intersect = (first, second) => ({
              left: Math.max(first.left, second.left),
              right: Math.min(first.right, second.right),
              top: Math.max(first.top, second.top),
              bottom: Math.min(first.bottom, second.bottom),
            });
            const clientBounds = (element) => {
              const rect = element.getBoundingClientRect();
              return {
                left: rect.left + element.clientLeft,
                right: rect.left + element.clientLeft + element.clientWidth,
                top: rect.top + element.clientTop,
                bottom: rect.top + element.clientTop + element.clientHeight,
              };
            };
            const viewport = {
              left: 0,
              right: innerWidth,
              top: 0,
              bottom: innerHeight,
            };
            const visibleAt = (node) => {
              const rect = node.getBoundingClientRect();
              const visible = intersect(
                intersect(viewport, clientBounds(center)),
                clientBounds(canvas),
              );
              return (
                visible.left < visible.right &&
                visible.top < visible.bottom &&
                rect.left >= visible.left &&
                rect.right <= visible.right &&
                rect.top >= visible.top &&
                rect.bottom <= visible.bottom
              );
            };
            const tileSummaries = [
              ...document.querySelectorAll(".explorer-tile small"),
            ];
            const canvasRect = canvas.getBoundingClientRect();
            const centerBounds = clientBounds(center);
            const canvasVisibleHeight = Math.max(
              0,
              Math.min(
                canvasRect.bottom,
                centerBounds.bottom,
                viewport.bottom,
              ) - Math.max(canvasRect.top, centerBounds.top, viewport.top),
            );
            const initiallyVisibleNodes = [
              ...document.querySelectorAll(".explorer-node"),
            ].filter(visibleAt);
            return {
              centerScrollHeight: center.scrollHeight,
              centerClientHeight: center.clientHeight,
              centerScrollTop: center.scrollTop,
              tileKinds: [...document.querySelectorAll(".explorer-tile small")]
                .map((tile) => tile.textContent.split(" · ").length)
                .sort((left, right) => right - left)[0],
              tileSummaryHeights: tileSummaries.map((tile) => ({
                height: tile.getBoundingClientRect().height,
                maxHeight: Number.parseFloat(getComputedStyle(tile).maxHeight),
                textLength: tile.textContent.length,
                titleContainsFullText: tile
                  .closest(".explorer-tile")
                  .title.includes(tile.textContent),
              })),
              canvasVisibleHeight,
              initiallyVisibleNodes: initiallyVisibleNodes.length,
            };
          });
          expect(beforeSelection.tileKinds).toBeGreaterThanOrEqual(19);
          expect(beforeSelection.tileSummaryHeights).toHaveLength(12);
          for (const summary of beforeSelection.tileSummaryHeights) {
            expect(summary.height).toBeLessThanOrEqual(summary.maxHeight + 1);
            expect(summary.textLength).toBeGreaterThan(0);
            expect(summary.titleContainsFullText).toBe(true);
          }
          expect(beforeSelection.canvasVisibleHeight).toBeGreaterThanOrEqual(
            200,
          );
          expect(beforeSelection.centerScrollHeight).toBeLessThanOrEqual(
            beforeSelection.centerClientHeight + 1,
          );
          expect(beforeSelection.centerScrollTop).toBe(0);
          expect(beforeSelection.initiallyVisibleNodes).toBeGreaterThan(0);
          const readFocusedNode = () =>
            page.evaluate(() => {
              const node = document.activeElement?.matches(".explorer-node")
                ? document.activeElement
                : null;
              const center = document.querySelector(".explorer-center");
              const canvas = document.querySelector(".explorer-canvas");
              const clientBounds = (element) => {
                const rect = element.getBoundingClientRect();
                return {
                  left: rect.left + element.clientLeft,
                  right: rect.left + element.clientLeft + element.clientWidth,
                  top: rect.top + element.clientTop,
                  bottom: rect.top + element.clientTop + element.clientHeight,
                };
              };
              const visible = [
                { left: 0, right: innerWidth, top: 0, bottom: innerHeight },
                clientBounds(center),
                clientBounds(canvas),
              ].reduce((area, next) => ({
                left: Math.max(area.left, next.left),
                right: Math.min(area.right, next.right),
                top: Math.max(area.top, next.top),
                bottom: Math.min(area.bottom, next.bottom),
              }));
              const rect = node?.getBoundingClientRect();
              return {
                id: node?.dataset.id ?? null,
                rect: rect && {
                  left: rect.left,
                  right: rect.right,
                  top: rect.top,
                  bottom: rect.bottom,
                },
                visible,
                ringOpacity: node
                  ? getComputedStyle(node.querySelector(".semantic-ring"))
                      .opacity
                  : null,
                strokeWidth: node
                  ? getComputedStyle(node.querySelector(".semantic-ring"))
                      .strokeWidth
                  : null,
                selected: Boolean(
                  document.querySelector(".explorer-node.is-selected"),
                ),
              };
            });
          await page.getByRole("combobox", { name: "Layout" }).focus();
          let focusedNode = null;
          for (let tab = 0; tab < 8 && !focusedNode?.id; tab += 1) {
            await page.keyboard.press("Tab");
            await page.evaluate(
              () =>
                new Promise((resolve) =>
                  requestAnimationFrame(() => requestAnimationFrame(resolve)),
                ),
            );
            focusedNode = await readFocusedNode();
          }
          expect(focusedNode.id).toBeTruthy();
          expect(focusedNode.rect.left).toBeGreaterThanOrEqual(
            focusedNode.visible.left,
          );
          expect(focusedNode.rect.right).toBeLessThanOrEqual(
            focusedNode.visible.right,
          );
          expect(focusedNode.rect.top).toBeGreaterThanOrEqual(
            focusedNode.visible.top,
          );
          expect(focusedNode.rect.bottom).toBeLessThanOrEqual(
            focusedNode.visible.bottom,
          );
          expect(focusedNode.ringOpacity).toBe("1");
          expect(Number.parseFloat(focusedNode.strokeWidth)).toBe(2);
          expect(focusedNode.selected).toBe(false);
          await page.keyboard.press("ArrowRight");
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              ),
          );
          const arrowFocusedNode = await readFocusedNode();
          expect(arrowFocusedNode.id).toBeTruthy();
          expect(arrowFocusedNode.id).not.toBe(focusedNode.id);
          expect(arrowFocusedNode.rect.left).toBeGreaterThanOrEqual(
            arrowFocusedNode.visible.left,
          );
          expect(arrowFocusedNode.rect.right).toBeLessThanOrEqual(
            arrowFocusedNode.visible.right,
          );
          expect(arrowFocusedNode.rect.top).toBeGreaterThanOrEqual(
            arrowFocusedNode.visible.top,
          );
          expect(arrowFocusedNode.rect.bottom).toBeLessThanOrEqual(
            arrowFocusedNode.visible.bottom,
          );
          expect(arrowFocusedNode.ringOpacity).toBe("1");
          expect(Number.parseFloat(arrowFocusedNode.strokeWidth)).toBe(2);
          expect(arrowFocusedNode.selected).toBe(false);
          expect(arrowFocusedNode.id).not.toBe(focusedNode.id);
          await page
            .locator(`.explorer-node[data-id="${arrowFocusedNode.id}"]`)
            .click();
          await playwrightExpect(
            page.locator(".explorer-detail .detail-id"),
          ).toHaveText(arrowFocusedNode.id);
          await playwrightExpect(
            page.locator(".explorer-detail .detail-body .doc-body"),
          ).toBeVisible();
          const selectedBounds = await page.evaluate(() => {
            const node = document.querySelector(".explorer-node.is-selected");
            const center = document.querySelector(".explorer-center");
            const canvas = document.querySelector(".explorer-canvas");
            const clientBounds = (element) => {
              const rect = element.getBoundingClientRect();
              return {
                left: rect.left + element.clientLeft,
                right: rect.left + element.clientLeft + element.clientWidth,
                top: rect.top + element.clientTop,
                bottom: rect.top + element.clientTop + element.clientHeight,
              };
            };
            const visible = [
              { left: 0, right: innerWidth, top: 0, bottom: innerHeight },
              clientBounds(center),
              clientBounds(canvas),
            ].reduce((area, next) => ({
              left: Math.max(area.left, next.left),
              right: Math.min(area.right, next.right),
              top: Math.max(area.top, next.top),
              bottom: Math.min(area.bottom, next.bottom),
            }));
            const rect = node.getBoundingClientRect();
            return {
              id: node.dataset.id,
              rect: {
                left: rect.left,
                right: rect.right,
                top: rect.top,
                bottom: rect.bottom,
              },
              visible,
              tabStops: document.querySelectorAll(
                '.explorer-node[tabindex="0"]',
              ).length,
            };
          });
          const evidenceDir = process.env.ARCSHAPE_ANCESTOR_SCROLL_EVIDENCE_DIR;
          if (evidenceDir) {
            await mkdir(evidenceDir, { recursive: true });
            await page.screenshot({
              path: join(evidenceDir, `${browserType.name()}-selected.png`),
            });
          }
          console.info(
            "[explorer-ancestor-scroll]",
            JSON.stringify({
              browser: browserType.name(),
              browserVersion: browser.version(),
              beforeSelection,
              selectedBounds,
              detailLoaded: true,
            }),
          );
          expect(selectedBounds.id).toBe(arrowFocusedNode.id);
          expect(selectedBounds.rect.left).toBeGreaterThanOrEqual(
            selectedBounds.visible.left,
          );
          expect(selectedBounds.rect.right).toBeLessThanOrEqual(
            selectedBounds.visible.right,
          );
          expect(selectedBounds.rect.top).toBeGreaterThanOrEqual(
            selectedBounds.visible.top,
          );
          expect(selectedBounds.rect.bottom).toBeLessThanOrEqual(
            selectedBounds.visible.bottom,
          );
          expect(selectedBounds.tabStops).toBe(1);
          await page
            .getByRole("combobox", { name: "Relationships" })
            .selectOption("all");
          await playwrightExpect(
            page.getByRole("combobox", { name: "Relationships" }),
          ).toHaveValue("all");
          expect(
            await page
              .locator(".explorer-center")
              .evaluate((center) => center.scrollTop),
          ).toBe(0);
          await openExplorerDisclosure(page, ".explorer-section-browser");
          await page.locator('[data-explorer-section="05"]').click();
          await playwrightExpect(
            page.locator('[data-explorer-section="05"]'),
          ).toHaveAttribute("aria-pressed", "true");
          expect(
            await page
              .locator(".explorer-center")
              .evaluate((center) => center.scrollTop),
          ).toBe(0);
          await playwrightExpect(
            page.locator(".explorer-detail .detail-id"),
          ).toHaveText(arrowFocusedNode.id);
        } finally {
          await page.close();
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await new Promise((resolveServer, rejectServer) =>
      server.close((error) => (error ? rejectServer(error) : resolveServer())),
    );
  }
}

async function makeFcoreRepository() {
  const root = await createCanonicalTempDirectory("arcshape-139-fcore-");
  tempRoots.push(root);
  const architecture = join(root, "docs/architecture");
  await mkdir(architecture, { recursive: true });
  await writeFile(
    join(architecture, "README.md"),
    "# F-CORE\n\nSynthetic architecture fixture.\n",
  );
  const sections = new Map();
  for (let index = 1; index <= 12; index += 1) {
    const number = String(index).padStart(2, "0");
    const slug = `${number}-section-${number}`;
    const directory = join(architecture, slug);
    const deepContent =
      number === "01"
        ? `${Array.from({ length: 60 }, (_, row) => `\nParagraph ${row + 1} keeps the deep anchor below the initial viewport.`).join("")}\n\n## Deep anchor\n\nThis heading exercises deferred section-route scrolling.\n`
        : "";
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, "README.md"),
      `---\ntitle: Section ${number}\narc42-section: "${number}"\ndescription: Synthetic section ${number}.\n---\n\n# Section ${number}\n${deepContent}`,
    );
    sections.set(number, directory);
  }
  const source = join(
    repository,
    "packages/cli/src/templates/architecture/examples/f-core/artifacts",
  );
  for (const name of await readdir(source)) {
    if (!name.endsWith(".md")) continue;
    let content = await readFile(join(source, name), "utf8");
    if (name === "IF-RESERVE.md")
      content = content.replace(
        "status: current",
        "status: current\ntags: [review-interface-tag]",
      );
    const number = /^arc42-section:\s*["']?(\d{2})/m.exec(content)?.[1];
    if (!number || !sections.has(number))
      throw new Error(`Missing section for F-CORE artifact ${name}`);
    const folder = join(sections.get(number), "f-core");
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, name), content);
  }
  await mkdir(join(root, "openspec"), { recursive: true });
  await writeFile(
    join(root, "openspec/private-consumer.md"),
    "consumer-body-secret\n",
  );
  return root;
}

async function addLargeFcoreNeighborhood(root, count = 150) {
  const directory = join(root, "docs/architecture/05-section-05/f-core");
  for (let index = 0; index < count; index += 1) {
    const suffix = String(index).padStart(3, "0");
    const id = `BLK-SCALE-${suffix}`;
    await writeFile(
      join(directory, `${id}.md`),
      `---\nid: ${id}\ntype: building-block\ntitle: Scale block ${suffix}\nsummary: Synthetic block for rendered neighborhood limits.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nresponsibility: Exercises graph bounds in a deterministic fixture.\npart-of: BLK-platform\nimplements-interfaces:\n  - IF-RESERVE\n---\n\n# Scale block ${suffix}\n\nSynthetic fixture only.\n`,
    );
  }
}

async function writeReaderFixture(
  root,
  relativePath,
  title,
  {
    sectionNumbers = Array.from({ length: 12 }, (_, index) =>
      String(index + 1).padStart(2, "0"),
    ),
    profile,
  } = {},
) {
  const docs = join(root, relativePath);
  await mkdir(docs, { recursive: true });
  await writeFile(join(docs, "README.md"), `# ${title}\n`);
  if (profile) {
    const configDirectory = join(root, ".arcshape");
    await mkdir(configDirectory, { recursive: true });
    await writeFile(
      join(configDirectory, "config.yaml"),
      `schema: arcshape/v1\nsection-profile: [${profile.map((section) => `"${section}"`).join(", ")}]\n`,
    );
  }
  for (const number of sectionNumbers) {
    const directory = join(docs, `${number}-section-${number}`);
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, "README.md"),
      `---\ntitle: Section ${number}\narc42-section: "${number}"\ndescription: Fixture section.\n---\n\n# Section ${number}\n`,
    );
  }
}

function buildSite(root, args, docsDir = "docs/architecture") {
  return execFileSync(
    process.execPath,
    [
      join(repository, "packages/cli/src/bin/arcshape.mjs"),
      "site",
      "build",
      "--docs",
      docsDir,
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
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 120_000,
    },
  );
}

async function exists(path) {
  try {
    await readFile(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function readSnapshotData(html) {
  const match =
    /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
      html,
    );
  if (!match)
    throw new Error("Generated snapshot publication data is missing.");
  return JSON.parse(match[1]);
}

function readSnapshotUnitBody(html, data, key) {
  const range = data.units?.[key];
  const bodyStore =
    /<noscript id="arcshape-snapshot-unit-bodies">([\s\S]*?)<\/noscript>/.exec(
      html,
    )?.[1];
  if (
    !range ||
    !bodyStore ||
    !Number.isSafeInteger(range.start) ||
    !Number.isSafeInteger(range.end) ||
    range.start < 0 ||
    range.end < range.start ||
    range.end > bodyStore.length
  )
    throw new Error(`Generated snapshot unit range ${key} is invalid.`);
  return bodyStore.slice(range.start, range.end);
}

function readSnapshotPublication(html) {
  return readSnapshotData(html).publication;
}

async function readPublishedUnitBody(folder, key) {
  const resource = await readFile(join(folder, "units", `${key}.js`), "utf8");
  const match =
    /^window\.arcshapePublicationUnits\.register\("[a-f0-9]{24}",(\{[\s\S]*\})\);\s*$/.exec(
      resource,
    );
  if (!match)
    throw new Error(`Generated publication unit ${key} is malformed.`);
  return JSON.parse(match[1]).html;
}

async function servePublicationRoutes(folder, snapshot) {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const prefix = "/preview/docs/";
    if (!url.pathname.startsWith(prefix)) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    let relativePath;
    try {
      relativePath = decodeURIComponent(url.pathname.slice(prefix.length));
    } catch {
      response.writeHead(400);
      response.end("Invalid path");
      return;
    }
    const snapshotRequest = relativePath === "snapshot.html";
    const root = resolve(snapshotRequest ? dirname(snapshot) : folder);
    const path = snapshotRequest
      ? resolve(snapshot)
      : resolve(root, relativePath || "index.html");
    if (path !== root && !path.startsWith(`${root}${sep}`)) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    try {
      const body = await readFile(path);
      const contentType =
        {
          ".css": "text/css",
          ".html": "text/html",
          ".js": "text/javascript",
          ".json": "application/json",
          ".png": "image/png",
          ".svg": "image/svg+xml",
          ".webp": "image/webp",
        }[extname(path)] ?? "application/octet-stream";
      response.writeHead(200, {
        "Content-Type": `${contentType}; charset=utf-8`,
      });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end("Not found");
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}/preview/docs/`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

async function verifyLegacyDiagramJourney(
  browser,
  entry,
  {
    expectedSectionBody,
    expectedArtifactBody,
    artifactId,
    hostileExecutionGlobals,
    openNativeViewer,
  },
) {
  const page = await browser.newPage();
  const pageErrors = [];
  const externalRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    if (
      /^https?:/.test(request.url()) &&
      !request.url().startsWith("http://127.0.0.1:")
    )
      externalRequests.push(request.url());
  });
  try {
    await page.goto(`${entry.url}#/`, { waitUntil: "domcontentloaded" });
    await page.locator(".section-card strong").first().waitFor();
    const sectionLink = page.locator('#arc42-nav a[data-route="#/section/01"]');
    await playwrightExpect(sectionLink).toBeVisible();
    await sectionLink.click();
    await playwrightExpect(
      page.locator("#content .doc-title"),
      `section route in ${entry.name}`,
    ).toHaveText("Section 01");
    const sectionBody = page.locator("#content article.doc > .doc-body");
    await playwrightExpect(sectionBody).toContainText(
      "This legacy route marker keeps the authored section searchable.",
    );
    const visibleSectionSentinel = sectionBody
      .locator("p")
      .filter({ hasText: safeHostileBodySentinel });
    await playwrightExpect(visibleSectionSentinel).toBeVisible();
    await expectHostileContentInert(sectionBody, hostileExecutionGlobals);
    await expectLegacySectionText(page, expectedSectionBody);
    await playwrightExpect(
      page.locator("#content .doc-body figure.native-diagram"),
    ).toBeVisible();
    await playwrightExpect(
      page.locator("#content .doc-body figure.diagram svg"),
    ).toBeVisible();

    if (entry.folderMode) {
      const nativeFrame = page.locator("#content iframe[data-native-frame]");
      await playwrightExpect(nativeFrame).toHaveCount(1);
      await page
        .frameLocator("#content iframe[data-native-frame]")
        .frameLocator("iframe")
        .locator(".diagram-container > svg")
        .waitFor();
      if (openNativeViewer) {
        const popupPromise = page.waitForEvent("popup");
        await page.locator("#content .native-open").click();
        const popup = await popupPromise;
        try {
          await popup
            .frameLocator("iframe")
            .locator(".diagram-container > svg")
            .waitFor();
        } finally {
          await popup.close();
        }
      }
    } else {
      await playwrightExpect(
        page.locator("#content .doc-body figure.native-diagram iframe"),
      ).toHaveCount(0);
      await playwrightExpect(
        page.locator("#content .doc-body figure.native-diagram img"),
      ).toBeVisible();
    }

    await page.locator("#ov-find").click();
    await page.locator("#find-input").fill("legacy route marker");
    const searchResult = page.locator('#find-results a[href="#/section/01"]');
    await playwrightExpect(searchResult).toBeVisible();
    await searchResult.click();
    await playwrightExpect(page.locator("#content .doc-title")).toHaveText(
      "Section 01",
    );
    await expectLegacySectionText(page, expectedSectionBody);

    await page.locator("#ov-find").click();
    await page.locator("#find-input").fill("Legacy context");
    const artifactResult = page.locator('#find-results a[href^="#/artifact/"]');
    await playwrightExpect(artifactResult).toBeVisible();
    await artifactResult.click();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText(artifactId);
    const artifactBody = page.locator(
      ".explorer-detail .detail-body .doc-body",
    );
    await playwrightExpect(artifactBody).toContainText(
      "This body belongs to the architecture source.",
    );
    const visibleArtifactSentinel = artifactBody
      .locator("p")
      .filter({ hasText: safeHostileBodySentinel });
    await playwrightExpect(visibleArtifactSentinel).toBeVisible();
    await expectHostileContentInert(artifactBody, hostileExecutionGlobals);
    await playwrightExpect(
      page.locator(".explorer-detail .explorer-actions a").filter({
        hasText: "Open source",
      }),
    ).toHaveCount(0);
    const [renderedArtifactMarkup, normalizedArtifactMarkup] =
      await artifactBody.evaluate((body, expected) => {
        const normalized = body.cloneNode(false);
        normalized.innerHTML = expected;
        return [body.innerHTML, normalized.innerHTML];
      }, expectedArtifactBody);
    expect(renderedArtifactMarkup).toBe(normalizedArtifactMarkup);
    await page.goBack();
    await playwrightExpect(page.locator("#content .doc-title")).toHaveText(
      "Section 01",
    );
    await expectLegacySectionText(page, expectedSectionBody);
    expect(pageErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
  } finally {
    await page.close();
  }
}

async function expectHostileContentInert(body, executionGlobals) {
  const observed = await body.evaluate(
    (element, globals) => ({
      activeScripts: [...element.querySelectorAll("script")].map(
        (script) => script.textContent,
      ),
      eventAttributes: [...element.querySelectorAll("*")].flatMap((node) =>
        [...node.attributes]
          .filter((attribute) => /^on/i.test(attribute.name))
          .map((attribute) => attribute.name),
      ),
      unsafeLinks: [...element.querySelectorAll("a[href]")]
        .map((link) => link.getAttribute("href"))
        .filter((href) => /^\s*javascript:/i.test(href ?? "")),
      executed: Object.fromEntries(
        globals.map((name) => [name, window[name] === true]),
      ),
    }),
    executionGlobals,
  );
  expect(observed.activeScripts).toEqual([]);
  expect(observed.eventAttributes).toEqual([]);
  expect(observed.unsafeLinks).toEqual([]);
  expect(observed.executed).toEqual(
    Object.fromEntries(executionGlobals.map((name) => [name, false])),
  );
}

async function expectLegacySectionText(page, expectedBody) {
  const actualText = await page
    .locator("#content article.doc > .doc-body")
    .evaluate((body) => {
      const textBody = body.cloneNode(true);
      textBody.querySelectorAll("figure").forEach((figure) => figure.remove());
      return textBody.textContent.replace(/\s+/g, " ").trim();
    });
  const expectedText = await page.evaluate((html) => {
    const expectedBody = document.createElement("div");
    expectedBody.innerHTML = html;
    expectedBody
      .querySelectorAll("figure")
      .forEach((figure) => figure.remove());
    return expectedBody.textContent.replace(/\s+/g, " ").trim();
  }, expectedBody);
  expect(actualText).toBe(expectedText);
}

async function verifyLegacyDiagramFallbacks(browser, baseUrl) {
  const folderContext = await browser.newContext({ javaScriptEnabled: false });
  try {
    const folderPage = await folderContext.newPage();
    await folderPage.goto(`${baseUrl}index.html`);
    const readSection = folderPage.getByRole("link", {
      name: "Read Section 01",
    });
    await playwrightExpect(readSection).toBeVisible();
    await readSection.click();
    await playwrightExpect(folderPage.locator("main article")).toContainText(
      "This legacy route marker keeps the authored section searchable.",
    );
    await playwrightExpect(
      folderPage.locator("main article figure.native-diagram img"),
    ).toBeVisible();
    await playwrightExpect(
      folderPage.locator("main article figure.diagram svg"),
    ).toBeVisible();
    const artifactPage = await folderContext.newPage();
    await artifactPage.goto(`${baseUrl}index.html`);
    const artifactNavigation = artifactPage.getByRole("navigation", {
      name: "Static artifacts",
    });
    await artifactNavigation.getByRole("link").click();
    await playwrightExpect(artifactPage.locator("main article")).toContainText(
      "This body belongs to the architecture source.",
    );
  } finally {
    await folderContext.close();
  }

  const snapshotContext = await browser.newContext({
    javaScriptEnabled: false,
  });
  try {
    const snapshotPage = await snapshotContext.newPage();
    await snapshotPage.goto(`${baseUrl}snapshot.html`);
    await snapshotPage.locator('a[href="#static-1"]').click();
    const section = snapshotPage.locator("#static-1");
    await playwrightExpect(section).toContainText(
      "This legacy route marker keeps the authored section searchable.",
    );
    await playwrightExpect(
      section.locator("figure.native-diagram img"),
    ).toBeVisible();
    await playwrightExpect(section.locator("figure.diagram svg")).toBeVisible();
    await snapshotPage
      .getByRole("link", { name: "Legacy context · arcshape:CTX-LEGACY" })
      .click();
    await playwrightExpect(
      snapshotPage.locator("#static-artifact-CTX-LEGACY"),
    ).toContainText("This body belongs to the architecture source.");
  } finally {
    await snapshotContext.close();
  }
}

async function writeProductReference(root, source, id, digest) {
  await writeFile(
    join(root, source),
    `---\nid: CTX-product\ntype: context-definition\ntitle: Product-linked context\nsummary: Architecture retains a product reference.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${id}\n---\nArchitecture-owned text.\n\n<!-- pdac:cite id="${id}" digest="${digest}" -->\n`,
  );
}

async function installProductObservationFixture(
  root,
  {
    id,
    digest,
    lifecycle = "current",
    citationStatus = "current",
    citationSource,
    mutatePath,
    missing = false,
  },
) {
  const packageRoot = join(root, "node_modules/@prodshape/cli");
  const bin = join(packageRoot, "dist/bin.js");
  const calls = join(packageRoot, "calls.jsonl");
  await mkdir(join(packageRoot, "dist"), { recursive: true });
  await writeFile(
    join(packageRoot, "package.json"),
    JSON.stringify({
      name: "@prodshape/cli",
      version: "0.26.0",
      engines: { node: ">=22.0.0" },
      bin: { prodshape: "dist/bin.js" },
    }),
  );
  const fixture = JSON.stringify({
    id,
    digest,
    lifecycle,
    citationStatus,
    citationSource,
    mutatePath,
    missing,
  });
  await writeFile(
    bin,
    `import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
const fixture = ${fixture};
const [operation, ...args] = process.argv.slice(2);
appendFileSync(${JSON.stringify(calls)}, JSON.stringify({ operation, args }) + "\\n");
if (operation === "inspect") {
  if (fixture.mutatePath) writeFileSync(fixture.mutatePath, readFileSync(fixture.mutatePath, "utf8") + "\\nProvider mutation.\\n");
  if (fixture.missing) { process.stderr.write("Unknown artifact ID: " + fixture.id); process.exitCode = 1; }
  else process.stdout.write(JSON.stringify({ id: fixture.id, type: "functional-requirement", title: "Synthetic provider metadata", status: fixture.lifecycle, digest: fixture.digest, path: "docs/product/model/requirements/fixture.md", outgoing: [], incoming: [] }));
} else if (operation === "citations") {
  process.stdout.write(JSON.stringify({ schema: "product-definition-as-code/citations/v1alpha1", citations: [{ id: fixture.id, digest: fixture.digest, status: fixture.citationStatus, source: fixture.citationSource ?? args[1] }], diagnostics: [] }));
} else process.exitCode = 2;
`,
  );
  return calls;
}

async function exerciseGeneratedViews(
  folder,
  snapshot,
  manifest,
  artifactId,
  browserName,
) {
  const sectionOne = manifest.units.find((unit) =>
    unit.source.endsWith("/01-section-01/README.md"),
  );
  if (!sectionOne) throw new Error("F-CORE section 01 unit is missing");
  let delayedUnitPath = null;
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const prefix = "/preview/docs/";
    if (!url.pathname.startsWith(prefix)) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    const relative = url.pathname.slice(prefix.length) || "index.html";
    const root = resolve(folder);
    const snapshotRequest = relative === "snapshot.html";
    if (delayedUnitPath && url.pathname === delayedUnitPath)
      await new Promise((resolve) => setTimeout(resolve, 350));
    const path = snapshotRequest ? resolve(snapshot) : resolve(root, relative);
    const allowedRoot = snapshotRequest ? dirname(resolve(snapshot)) : root;
    if (path !== allowedRoot && !path.startsWith(`${allowedRoot}${sep}`)) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    try {
      const body = await readFile(path);
      const type = path.endsWith(".js")
        ? "text/javascript"
        : path.endsWith(".json")
          ? "application/json"
          : "text/html";
      response.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end("Not found");
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${server.address().port}/preview/docs/`;
  try {
    delayedUnitPath = `/preview/docs/units/${sectionOne.key}.js`;
    const browserTypes = [chromium, firefox].filter(
      (browserType) => browserType.name() === browserName,
    );
    expect(browserTypes).toHaveLength(1);
    for (const browserType of browserTypes) {
      const browser = await browserType.launch({
        headless: true,
        args: browserType === chromium ? ["--no-sandbox"] : [],
      });
      try {
        await verifyReaderPage(
          browser,
          `${baseUrl}index.html`,
          artifactId,
          true,
          true,
        );
        const journeys = [
          {
            name: "folder-file",
            entryUrl: pathToFileURL(join(folder, "index.html")).href,
            snapshotMode: false,
            retrySourceUnit: false,
          },
          {
            name: "folder-static",
            entryUrl: `${baseUrl}index.html`,
            snapshotMode: false,
            retrySourceUnit: true,
          },
          {
            name: "snapshot-file",
            entryUrl: pathToFileURL(snapshot).href,
            snapshotMode: true,
            retrySourceUnit: false,
          },
          {
            name: "snapshot-static",
            entryUrl: `${baseUrl}snapshot.html`,
            snapshotMode: true,
            retrySourceUnit: false,
          },
        ];
        for (const journey of journeys) {
          await verifyExplorerInteractions(
            browser,
            journey.entryUrl,
            manifest,
            {
              ...journey,
              browserLabel: browserType.name(),
              captureScreenshots: journey.name === "folder-static",
              publicationDirectory: folder,
            },
          );
        }
        await verifyReaderPage(
          browser,
          `${pathToFileURL(join(folder, "index.html")).href}`,
          artifactId,
          true,
        );
        await verifyReaderPage(
          browser,
          pathToFileURL(snapshot).href,
          artifactId,
          false,
        );
        await verifyReaderPage(
          browser,
          `${baseUrl}snapshot.html`,
          artifactId,
          false,
        );
        await verifyAnchorAndStaleRoute(browser, baseUrl);
        const staticContext = await browser.newContext({
          javaScriptEnabled: false,
        });
        try {
          const staticPage = await staticContext.newPage();
          await staticPage.goto(`${baseUrl}index.html`);
          await playwrightExpect(
            staticPage.getByRole("link", { name: "Read Section 01" }),
          ).toBeVisible();
          await staticPage
            .getByRole("link", { name: "Read Section 01" })
            .click();
          await playwrightExpect(
            staticPage.locator("main article"),
          ).toContainText("Deep anchor");
          await staticPage
            .getByRole("link", { name: "Back to architecture overview" })
            .click();
          await playwrightExpect(
            staticPage.getByRole("link", { name: "Read Section 01" }),
          ).toBeVisible();
        } finally {
          await staticContext.close();
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    server.close();
    await once(server, "close");
  }
}

async function verifyExplorerInteractions(
  browser,
  entryUrl,
  manifest,
  {
    name: journeyName,
    snapshotMode,
    retrySourceUnit,
    captureScreenshots,
    browserLabel,
    publicationDirectory,
  },
) {
  const screenshot = (state) =>
    `/tmp/arcshape-140-${journeyName}-${browserLabel}-${state}.png`;
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  let unitRequests = 0;
  let unitFailures = retrySourceUnit ? 1 : 0;
  const requests = [];
  const responses = [];
  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];
  const highlightState = async () =>
    page.evaluate(() => {
      const leaders = [
        ...document.querySelectorAll(".explorer-edge-label-leader"),
      ];
      const origins = [
        ...document.querySelectorAll(".explorer-edge-label-origin"),
      ];
      const paths = [...document.querySelectorAll(".explorer-edge")];
      const matches = [...leaders, ...origins].map((item) => {
        const path = paths.find(
          (edge) =>
            edge.dataset.from === item.dataset.from &&
            edge.dataset.to === item.dataset.to &&
            edge.dataset.relation === item.dataset.relation,
        );
        return (
          Boolean(path) &&
          path.classList.contains("is-highlight") ===
            item.classList.contains("is-highlight")
        );
      });
      const selectedNode = document.querySelector(".explorer-node.is-selected");
      const selectedRect = selectedNode?.querySelector(".semantic-ring");
      return {
        allMatch: matches.every(Boolean),
        selectedFocus: selectedNode
          ? {
              focused: document.activeElement === selectedNode,
              stroke: getComputedStyle(selectedRect).stroke,
              strokeWidth: getComputedStyle(selectedRect).strokeWidth,
              opacity: getComputedStyle(selectedRect).opacity,
              accent: getComputedStyle(document.documentElement)
                .getPropertyValue("--accent")
                .trim(),
            }
          : null,
        previewIds: [
          ...document.querySelectorAll(".explorer-node.is-preview"),
        ].map((node) => node.dataset.id),
        highlightedPairs: paths
          .filter((path) => path.classList.contains("is-highlight"))
          .map((path) => [path.dataset.from, path.dataset.to]),
        highlighted: [...leaders, ...origins].filter((item) =>
          item.classList.contains("is-highlight"),
        ).length,
        plain: [...leaders, ...origins].filter(
          (item) => !item.classList.contains("is-highlight"),
        ).length,
      };
    });
  const explorerContrast = async () =>
    page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d");
      const rgb = (value) => {
        if (!CSS.supports("color", value))
          throw new Error(`Invalid paint: ${value}`);
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        const pixel = Array.from(context.getImageData(0, 0, 1, 1).data);
        if (pixel[3] !== 255) throw new Error(`Non-opaque paint: ${value}`);
        return pixel.slice(0, 3);
      };
      const luminance = (value) =>
        rgb(value)
          .map((channel) => channel / 255)
          .map((channel) =>
            channel <= 0.04045
              ? channel / 12.92
              : ((channel + 0.055) / 1.055) ** 2.4,
          )
          .reduce(
            (total, channel, index) =>
              total + channel * [0.2126, 0.7152, 0.0722][index],
            0,
          );
      const ratio = (foreground, background) => {
        const first = luminance(foreground);
        const second = luminance(background);
        return (
          (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
        );
      };
      const saturate = (color, amount) => {
        const [red, green, blue] = rgb(color);
        const gray = red * 0.213 + green * 0.715 + blue * 0.072;
        return [red, green, blue].map(
          (channel) => gray * (1 - amount) + channel * amount,
        );
      };
      const cssColor = (channels) => `rgb(${channels.join(" ")})`;
      const style = getComputedStyle(document.documentElement);
      const raise = style.getPropertyValue("--raise").trim();
      const accent = style.getPropertyValue("--accent").trim();
      const raised = rgb(raise);
      const accented = rgb(accent);
      const canvasPaint = [
        raise,
        cssColor(
          raised.map(
            (channel, index) => channel * 0.95 + accented[index] * 0.05,
          ),
        ),
      ];
      const paths = [...document.querySelectorAll(".explorer-edge")];
      const leaders = [
        ...document.querySelectorAll(".explorer-edge-label-leader"),
      ];
      const canvasRatios = (elements) =>
        elements.flatMap((element) =>
          canvasPaint.map((paint) =>
            ratio(getComputedStyle(element).stroke, paint),
          ),
        );
      const nodeLabels = [
        ...document.querySelectorAll(".explorer-node"),
      ].flatMap((node) => {
        const filter = getComputedStyle(node).filter;
        const amount = filter.startsWith("saturate(")
          ? Number.parseFloat(filter.slice(9))
          : 1;
        const fill = saturate(
          getComputedStyle(node.querySelector("rect")).fill,
          amount,
        );
        return [
          node.querySelector("text"),
          node.querySelector(".explorer-node-type"),
          node.querySelector(".explorer-node-status"),
        ]
          .filter(Boolean)
          .map((label) =>
            ratio(
              cssColor(saturate(getComputedStyle(label).fill, amount)),
              cssColor(fill),
            ),
          );
      });
      const selected = document.querySelector(".explorer-node:focus");
      const focusedRect = selected?.querySelector(".semantic-ring");
      const focusColor = focusedRect && getComputedStyle(focusedRect).stroke;
      const focusFill =
        selected && getComputedStyle(selected.querySelector("rect")).fill;
      const legendSwatches = [
        ...document.querySelectorAll(".explorer-legend i"),
      ];
      const tokens = getComputedStyle(document.documentElement);
      return {
        canvasPaint,
        edgeRatios: canvasRatios(paths),
        leaderRatios: canvasRatios(leaders),
        nodeTextRatios: nodeLabels,
        focusRatios: focusedRect
          ? [
              ratio(focusColor, focusFill),
              ...canvasPaint.map((paint) => ratio(focusColor, paint)),
            ]
          : [],
        focusOpacity: focusedRect && getComputedStyle(focusedRect).opacity,
        focusStrokeWidth:
          focusedRect && getComputedStyle(focusedRect).strokeWidth,
        focusMatchesAccent:
          focusedRect && rgb(focusColor).join(",") === rgb(accent).join(","),
        legendRatios: legendSwatches.flatMap((swatch) =>
          canvasPaint.map((paint) =>
            ratio(getComputedStyle(swatch).borderTopColor, paint),
          ),
        ),
        mutedMatches: leaders
          .filter((leader) => !leader.classList.contains("is-highlight"))
          .every(
            (leader) =>
              rgb(getComputedStyle(leader).stroke).join(",") ===
              rgb(tokens.getPropertyValue("--muted")).join(","),
          ),
        accentMatches: leaders
          .filter((leader) => leader.classList.contains("is-highlight"))
          .every(
            (leader) =>
              rgb(getComputedStyle(leader).stroke).join(",") ===
              rgb(tokens.getPropertyValue("--accent")).join(","),
          ),
        dimmedNodes: document.querySelectorAll(".explorer-node.is-dimmed")
          .length,
      };
    });
  const assertExplorerContrast = async (appearance) => {
    const measurements = await explorerContrast();
    expect(measurements.edgeRatios.length).toBeGreaterThan(8);
    expect(Math.min(...measurements.edgeRatios)).toBeGreaterThanOrEqual(3);
    expect(Math.min(...measurements.leaderRatios)).toBeGreaterThanOrEqual(3);
    expect(Math.min(...measurements.nodeTextRatios)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(Math.min(...measurements.focusRatios)).toBeGreaterThanOrEqual(3);
    expect(measurements.focusOpacity).toBe("1");
    expect(measurements.focusStrokeWidth).toBe("2px");
    expect(measurements.focusMatchesAccent).toBe(true);
    expect(Math.min(...measurements.legendRatios)).toBeGreaterThanOrEqual(3);
    expect(measurements.mutedMatches).toBe(true);
    expect(measurements.accentMatches).toBe(true);
    expect(measurements.dimmedNodes).toBeGreaterThan(0);
    console.info(
      "[explorer-rendered-contrast]",
      JSON.stringify({
        appearance,
        canvasPaint: measurements.canvasPaint,
        textMinimum: Math.min(...measurements.nodeTextRatios),
        edgeMinimum: Math.min(...measurements.edgeRatios),
        leaderMinimum: Math.min(...measurements.leaderRatios),
        focusMinimum: Math.min(...measurements.focusRatios),
        legendMinimum: Math.min(...measurements.legendRatios),
        focusStrokeWidth: measurements.focusStrokeWidth,
        dimmedNodes: measurements.dimmedNodes,
      }),
    );
    return measurements;
  };
  if (retrySourceUnit)
    await page.route("**/units/*.js", async (route) => {
      if (unitFailures > 0) {
        unitFailures -= 1;
        await route.fulfill({
          status: 503,
          body: "synthetic source-unit failure",
        });
      } else await route.continue();
    });
  page.on("request", (request) => {
    requests.push(request.url());
    if (/\/units\/[a-f0-9]{24}\.js$/.test(request.url())) unitRequests += 1;
    if (
      /^https?:/.test(request.url()) &&
      !request.url().startsWith("http://127.0.0.1:")
    )
      externalRequests.push(request.url());
  });
  page.on("response", (response) =>
    responses.push({ url: response.url(), status: response.status() }),
  );
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  try {
    await page.goto(`${entryUrl}#/explorer?source=all&a=light`, {
      waitUntil: "domcontentloaded",
    });
    const workspace = page.locator(".explorer-workspace");
    await workspace.waitFor();
    const desktopColumns = await workspace.evaluate((element) => {
      const style = getComputedStyle(element);
      const rail = element
        .querySelector(".explorer-rail")
        .getBoundingClientRect();
      const center = element
        .querySelector(".explorer-center")
        .getBoundingClientRect();
      const detail = element.querySelector(".explorer-detail");
      return {
        display: style.display,
        rail: rail.width,
        center: center.width,
        detail: detail ? detail.getBoundingClientRect().width : 0,
      };
    });
    expect(desktopColumns).toMatchObject({
      display: "grid",
      rail: 224,
      detail: 0,
    });
    expect(desktopColumns.center).toBeGreaterThan(300);
    await playwrightExpect(
      page.locator(".explorer-node").first(),
    ).toBeVisible();
    const initialGraph = await page.evaluate(() => {
      const visibleIds = [...document.querySelectorAll(".explorer-node")].map(
        (node) => node.dataset.id,
      );
      const nodeBoxes = [...document.querySelectorAll(".explorer-node")].map(
        (node) => node.getBoundingClientRect(),
      );
      const labels = [
        ...document.querySelectorAll(".explorer-edge-label:not(.is-hidden)"),
      ].map((label) => label.getBoundingClientRect());
      const visibleEdges = [...document.querySelectorAll(".explorer-edge")].map(
        (edge) => ({
          from: edge.dataset.from,
          relation: edge.dataset.relation,
          to: edge.dataset.to,
          kind: edge.dataset.kind,
          marker: edge.getAttribute("marker-end"),
        }),
      );
      const labelsOverlap = labels.some((box, index) =>
        labels
          .slice(index + 1)
          .some(
            (other) =>
              box.right > other.left + 1 &&
              box.left < other.right - 1 &&
              box.bottom > other.top + 1 &&
              box.top < other.bottom - 1,
          ),
      );
      const counts = document.querySelector(
        ".explorer-center > .explorer-count",
      );
      const initialAnchor =
        document.querySelector(".explorer-node.is-selected") ||
        document.querySelector('.explorer-node[tabindex="0"]');
      const firstNode = document.querySelector(".explorer-node");
      const screenScale = Math.abs(firstNode.getScreenCTM().a);
      const svg = document.querySelector(".explorer-svg");
      const canvas = document.querySelector(".explorer-canvas");
      const cameraLayer = document.querySelector(".explorer-camera-layer");
      const rectObject = (rect) => ({
        left: rect.left ?? rect.x,
        top: rect.top ?? rect.y,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      });
      return {
        visibleIds: visibleIds.sort(),
        visibleEdges,
        labelsOverlap,
        nodeBoxesOverlap: nodeBoxes.some((box, index) =>
          nodeBoxes
            .slice(index + 1)
            .some(
              (other) =>
                box.right > other.left + 1 &&
                box.left < other.right - 1 &&
                box.bottom > other.top + 1 &&
                box.top < other.bottom - 1,
            ),
        ),
        nodesWithinWorldBounds: [
          ...document.querySelectorAll(".explorer-node"),
        ].every((node) => {
          const box = node.getBBox();
          return (
            box.x >= -1 &&
            box.y >= -1 &&
            box.x + box.width <= Number(svg.dataset.worldWidth) + 1 &&
            box.y + box.height <= Number(svg.dataset.worldHeight) + 1
          );
        }),
        initialAnchorWithinView: (() => {
          if (!initialAnchor) return false;
          const box = initialAnchor.getBoundingClientRect();
          const viewport = canvas.getBoundingClientRect();
          const left = viewport.left + canvas.clientLeft;
          const top = viewport.top + canvas.clientTop;
          return (
            box.left >= left - 1 &&
            box.right <= left + canvas.clientWidth + 1 &&
            box.top >= top - 1 &&
            box.bottom <= top + canvas.clientHeight + 1
          );
        })(),
        metadataPixels: [
          ...document.querySelectorAll(".explorer-node"),
        ].flatMap((node) =>
          [
            node.querySelector("text"),
            node.querySelector(".explorer-node-type"),
            node.querySelector(".explorer-node-status"),
          ]
            .filter(Boolean)
            .map(
              (text) =>
                parseFloat(getComputedStyle(text).fontSize) * screenScale,
            ),
        ),
        geometry: {
          canvas: rectObject(canvas.getBoundingClientRect()),
          canvasClient: {
            width: canvas.clientWidth,
            height: canvas.clientHeight,
          },
          workspace: rectObject(
            document
              .querySelector(".explorer-workspace")
              .getBoundingClientRect(),
          ),
          svg: rectObject(svg.getBoundingClientRect()),
          svgViewBox: svg.getAttribute("viewBox"),
          worldBounds: {
            width: Number(svg.dataset.worldWidth),
            height: Number(svg.dataset.worldHeight),
          },
          graphWorldBox: rectObject(cameraLayer.getBBox()),
          screenScale,
          nodes: [...document.querySelectorAll(".explorer-node")].map(
            (node) => ({
              id: node.dataset.id,
              screen: rectObject(node.getBoundingClientRect()),
              world: rectObject(node.getBBox()),
            }),
          ),
          anchor: initialAnchor
            ? {
                id: initialAnchor.dataset.id,
                screen: rectObject(initialAnchor.getBoundingClientRect()),
              }
            : null,
        },
        counts: { ...counts.dataset },
        displayedRelationships: document.querySelectorAll(
          ".explorer-edge:not(.is-hidden)",
        ).length,
        visibleLabels: labels.length,
      };
    });
    const initialIds = [
      "arcshape:BLK-reservation",
      "arcshape:CONCEPT-idempotency",
      "arcshape:CONN-reservation",
      "arcshape:DEP-reservation",
      "arcshape:IF-RESERVE",
      "arcshape:VIEW-deployment",
      "arcshape:VIEW-runtime",
      "arcshape:VIEW-structure",
    ];
    expect(initialGraph.visibleIds).toEqual(initialIds);
    expect(initialGraph.labelsOverlap).toBe(false);
    expect(initialGraph.nodeBoxesOverlap).toBe(false);
    if (
      !initialGraph.nodesWithinWorldBounds ||
      !initialGraph.initialAnchorWithinView ||
      !initialGraph.metadataPixels.every((pixels) => pixels >= 12)
    ) {
      const screenshotDirectory =
        process.env.ARCSHAPE_EXPLORER_CAMERA_SCREENSHOTS;
      if (screenshotDirectory) {
        await mkdir(screenshotDirectory, { recursive: true });
        await page.screenshot({
          path: join(
            screenshotDirectory,
            `fcore-initial-${browserLabel}-${journeyName}.png`,
          ),
        });
      }
    }
    expect(initialGraph.nodesWithinWorldBounds).toBe(true);
    expect(initialGraph.initialAnchorWithinView).toBe(true);
    expect(
      initialGraph.metadataPixels.every((pixels) => pixels >= 12),
      JSON.stringify({
        metadataPixels: initialGraph.metadataPixels,
        screenScale: initialGraph.geometry.screenScale,
        canvas: initialGraph.geometry.canvas,
        worldBounds: initialGraph.geometry.worldBounds,
      }),
    ).toBe(true);
    await page.getByRole("button", { name: "Fit visible graph" }).click();
    await page.waitForFunction(() => {
      const canvas = document.querySelector(".explorer-canvas");
      if (!canvas) return false;
      const viewport = canvas.getBoundingClientRect();
      return [...document.querySelectorAll(".explorer-node")].every((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.left >= viewport.left + canvas.clientLeft - 1 &&
          rect.right <=
            viewport.left + canvas.clientLeft + canvas.clientWidth + 1 &&
          rect.top >= viewport.top + canvas.clientTop - 1 &&
          rect.bottom <=
            viewport.top + canvas.clientTop + canvas.clientHeight + 1
        );
      });
    });
    const explicitFitVisible = await page.evaluate(() => {
      const canvas = document.querySelector(".explorer-canvas");
      const viewport = canvas.getBoundingClientRect();
      return [...document.querySelectorAll(".explorer-node")].every((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.left >= viewport.left + canvas.clientLeft - 1 &&
          rect.right <=
            viewport.left + canvas.clientLeft + canvas.clientWidth + 1 &&
          rect.top >= viewport.top + canvas.clientTop - 1 &&
          rect.bottom <=
            viewport.top + canvas.clientTop + canvas.clientHeight + 1
        );
      });
    });
    expect(explicitFitVisible).toBe(true);
    expect(
      await page.getByRole("combobox", { name: "Relationships" }).inputValue(),
    ).toBe("focused");
    expect(
      await (
        await openDisplayOptions(page)
      )
        .getByRole("combobox", { name: "Labels" })
        .inputValue(),
    ).toBe("focus");
    expect(
      await page.getByRole("combobox", { name: "Layout" }).inputValue(),
    ).toBe("neighborhood");
    expect(Number(initialGraph.counts.visibleRelationships)).toBe(0);
    expect(Number(initialGraph.counts.visibleRelationships)).toBe(
      initialGraph.displayedRelationships,
    );
    expect(initialGraph.visibleLabels).toBe(0);
    const expectedInitialEdges = manifest.edges
      .filter(
        (edge) =>
          initialIds.includes(edge.from) && initialIds.includes(edge.to),
      )
      .map((edge) => [edge.from, edge.relation, edge.to])
      .sort((left, right) => left.join("\0").localeCompare(right.join("\0")));
    const actualInitialEdges = initialGraph.visibleEdges
      .map((edge) => [edge.from, edge.relation, edge.to])
      .sort((left, right) => left.join("\0").localeCompare(right.join("\0")));
    expect(actualInitialEdges).toEqual(expectedInitialEdges);
    expect(new Set(initialGraph.visibleEdges.map((edge) => edge.kind))).toEqual(
      new Set(["composition", "deployment", "reference", "runtime"]),
    );
    const kindsByRelation = {
      "part-of": "composition",
      contains: "composition",
      owner: "composition",
      interfaces: "composition",
      "implements-interfaces": "composition",
      "implemented-by": "composition",
      software: "deployment",
      target: "deployment",
      environment: "deployment",
      "deployment-assignments": "deployment",
      "deployed-software": "deployment",
      assignments: "deployment",
      source: "runtime",
      destination: "runtime",
      "destination.interface": "runtime",
      "source.interface": "runtime",
      connections: "runtime",
      "uses-interfaces": "runtime",
      "used-by-scenario": "runtime",
      relationship: "runtime",
      "uses-scenario": "runtime",
      "used-by-quality-scenario": "runtime",
    };
    expect(
      initialGraph.visibleEdges.map((edge) => [
        edge.relation,
        edge.kind,
        kindsByRelation[edge.relation] || "reference",
      ]),
    ).toEqual(
      initialGraph.visibleEdges.map((edge) => [
        edge.relation,
        kindsByRelation[edge.relation] || "reference",
        kindsByRelation[edge.relation] || "reference",
      ]),
    );
    expect(
      initialGraph.visibleEdges.every(
        (edge) => edge.marker === "url(#explorer-arrow)",
      ),
    ).toBe(true);
    expect(initialGraph.counts).toMatchObject({
      matchingArtifacts: "25",
      visibleArtifacts: "8",
      offViewArtifacts: "17",
      matchingRelationships: "88",
      offViewRelationships: "60",
      relationshipsInView: "28",
      filteredArtifacts: "0",
      filteredRelationships: "0",
    });
    const relationshipsControl = page.getByRole("combobox", {
      name: "Relationships",
    });
    const labelsControl = (await openDisplayOptions(page)).getByRole(
      "combobox",
      { name: "Labels" },
    );
    // Reopen and change in one task, before the queued native toggle can run.
    await page.evaluate(async () => {
      const disclosure = document.querySelector(".explorer-display-options");
      await new Promise((resolve) => {
        disclosure.addEventListener("toggle", resolve, { once: true });
        disclosure.open = false;
      });
      disclosure.open = true;
      const select = document.querySelector(
        'select[aria-label="Relationships"]',
      );
      select.value = "all";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await playwrightExpect(
      page.locator(".explorer-display-options"),
    ).toHaveAttribute("open", "");
    await labelsControl.selectOption("all");
    await expect
      .poll(() => page.locator(".explorer-edge.is-hidden").count())
      .toBe(0);
    await expect
      .poll(() => page.locator(".explorer-edge-label.is-hidden").count())
      .toBe(0);
    await expect
      .poll(() =>
        page
          .locator(".explorer-center > .explorer-count")
          .getAttribute("data-visible-relationships"),
      )
      .toBe("28");
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Relation family" })
      .selectOption("composition");
    const compositionCount = await page.locator(".explorer-edge").count();
    expect(compositionCount).toBeGreaterThan(0);
    expect(compositionCount).toBeLessThan(28);
    const compositionEdges = await page
      .locator(".explorer-edge")
      .evaluateAll((edges) =>
        edges
          .map((edge) => [
            edge.dataset.from,
            edge.dataset.relation,
            edge.dataset.to,
          ])
          .sort(),
      );
    const expectedCompositionEdges = manifest.edges
      .filter(
        (edge) =>
          initialIds.includes(edge.from) &&
          initialIds.includes(edge.to) &&
          [
            "part-of",
            "contains",
            "owner",
            "interfaces",
            "implements-interfaces",
            "implemented-by",
          ].includes(edge.relation),
      )
      .map((edge) => [edge.from, edge.relation, edge.to])
      .sort();
    expect(compositionEdges).toEqual(expectedCompositionEdges);
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Relationship source" })
      .selectOption("authored");
    const authoredCompositionEdges = await page
      .locator(".explorer-edge")
      .evaluateAll((edges) =>
        edges.map((edge) => ({
          identity: [edge.dataset.from, edge.dataset.relation, edge.dataset.to],
          title: edge.querySelector("title")?.textContent || "",
          authored: edge.dataset.authored,
          source: edge.dataset.source,
          field: edge.dataset.field,
          line: edge.dataset.line,
        })),
      );
    expect(
      authoredCompositionEdges.every(
        ({ title, authored, source, field, line }) =>
          authored === "true" &&
          title.includes(" · authored · ") &&
          source.length > 0 &&
          field.length > 0 &&
          title.endsWith(`${source} · ${field}${line ? `:${line}` : ""}`),
      ),
    ).toBe(true);
    expect(
      authoredCompositionEdges.map((edge) => edge.identity).sort(),
    ).toEqual(
      expectedCompositionEdges
        .filter(
          ([from, relation, to]) =>
            manifest.edges.find(
              (edge) =>
                edge.from === from &&
                edge.to === to &&
                edge.relation === relation,
            )?.authored,
        )
        .sort(),
    );
    await page.getByRole("combobox", { name: "Layout" }).selectOption("grid");
    await expect
      .poll(() => page.evaluate(() => location.hash))
      .toContain("layout=grid");
    await relationshipsControl.selectOption("none");
    await labelsControl.selectOption("hidden");
    await expect
      .poll(() => page.locator(".explorer-edge:not(.is-hidden)").count())
      .toBe(0);
    await page.getByRole("button", { name: "Reset view" }).click();
    await expect
      .poll(() => page.evaluate(() => location.hash))
      .toBe("#/explorer?a=light");
    await expect
      .poll(() =>
        page.getByRole("combobox", { name: "Relationships" }).inputValue(),
      )
      .toBe("focused");
    await expect.poll(() => page.locator(".explorer-node").count()).toBe(8);
    const includedStates = page.locator(".explorer-included");
    await playwrightExpect(includedStates).toContainText("25 typed artifacts");
    await playwrightExpect(includedStates).toContainText("current 23");
    await playwrightExpect(includedStates).toContainText("proposed 1");
    await playwrightExpect(includedStates).toContainText("superseded 1");
    expect(unitRequests).toBe(0);
    // Reset restores the authored-only default; this fixture exercises every
    // canonical tuple, including inverses, for the remaining graph checks.
    await openExplorerDisclosure(page, ".explorer-advanced-filters");
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Relationship source" })
      .selectOption("all");
    if (!snapshotMode) {
      const unknownUnitKey = "f".repeat(24);
      expect(manifest.resources).not.toHaveProperty(unknownUnitKey);
      const scriptsBeforeLookup = await page
        .locator("script[src*='units/']")
        .count();
      const lookup = await page.evaluate(async (key) => {
        try {
          await window.arcshapePublication.loadUnit(key);
          return { message: null };
        } catch (error) {
          return { message: error.message };
        }
      }, unknownUnitKey);
      expect(lookup.message).toBe("This source unit is not published.");
      expect(unitRequests).toBe(0);
      expect(await page.locator("script[src*='units/']").count()).toBe(
        scriptsBeforeLookup,
      );
      expect(
        requests.filter((request) =>
          request.includes(`/units/${unknownUnitKey}.js`),
        ),
      ).toHaveLength(0);
    }
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("1440-initial-overview"),
      });
    await page.locator(".explorer-node").first().focus();
    const contrast = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d");
      const rgb = (value) => {
        if (!CSS.supports("color", value))
          throw new Error(`Invalid paint: ${value}`);
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        const pixel = Array.from(context.getImageData(0, 0, 1, 1).data);
        if (pixel[3] !== 255) throw new Error(`Non-opaque paint: ${value}`);
        return pixel.slice(0, 3);
      };
      const luminance = (color) => {
        const [r, g, b] = rgb(color)
          .map((value) => value / 255)
          .map((value) =>
            value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
          );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (foreground, background) => {
        const a = luminance(foreground),
          b = luminance(background);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      };
      const node = document.querySelector(".explorer-node");
      const rect = node.querySelector("rect");
      const nodeFill = getComputedStyle(rect).fill;
      const screenScale = Math.abs(node.getScreenCTM().a);
      const tile = document.querySelector(".explorer-tile");
      const tileCount = tile.querySelector("small");
      const focus = getComputedStyle(
        node.querySelector(".semantic-ring"),
      ).stroke;
      return {
        nodeTitle: ratio(
          getComputedStyle(node.querySelector("text")).fill,
          nodeFill,
        ),
        nodeKind: ratio(
          getComputedStyle(node.querySelector(".explorer-node-type")).fill,
          nodeFill,
        ),
        nodeTitlePixels:
          parseFloat(getComputedStyle(node.querySelector("text")).fontSize) *
          screenScale,
        nodeKindPixels:
          parseFloat(
            getComputedStyle(node.querySelector(".explorer-node-type"))
              .fontSize,
          ) * screenScale,
        nodeStatusPixels:
          parseFloat(
            getComputedStyle(node.querySelector(".explorer-node-status"))
              .fontSize,
          ) * screenScale,
        sectionKinds: ratio(
          getComputedStyle(tileCount).color,
          getComputedStyle(tile).backgroundColor,
        ),
        focusOpacity: getComputedStyle(node.querySelector(".semantic-ring"))
          .opacity,
        focus: ratio(focus, nodeFill),
      };
    });
    expect(contrast.nodeTitle).toBeGreaterThanOrEqual(4.5);
    expect(contrast.nodeKind).toBeGreaterThanOrEqual(4.5);
    expect(contrast.sectionKinds).toBeGreaterThanOrEqual(4.5);
    expect(contrast.focusOpacity).toBe("1");
    expect(contrast.focus).toBeGreaterThanOrEqual(3);
    expect(contrast.nodeTitlePixels).toBeGreaterThanOrEqual(12);
    expect(contrast.nodeKindPixels).toBeGreaterThanOrEqual(12);
    expect(contrast.nodeStatusPixels).toBeGreaterThanOrEqual(12);

    const firstNode = page.locator(".explorer-node").first();
    await firstNode.hover();
    await playwrightExpect(firstNode).toHaveClass(/is-preview/);
    expect(unitRequests).toBe(0);
    await page
      .locator(".explorer-field input")
      .fill("no-such-architecture-record");
    await playwrightExpect(page.locator(".explorer-empty")).toContainText(
      "No artifacts match",
    );
    await expect
      .poll(() =>
        page
          .locator(".explorer-center > .explorer-count")
          .getAttribute("data-filtered-artifacts"),
      )
      .toBe("25");
    await page.locator(".explorer-field input").fill("reserve resource");
    await playwrightExpect(page.locator(".explorer-empty")).toContainText(
      "No artifacts match",
    );
    await page.locator(".explorer-field input").fill("review-interface-tag");
    await playwrightExpect(page.locator(".explorer-node")).toHaveCount(1);
    await page.locator(".explorer-field input").fill("");
    const setExplorerFilter = async (group, value, checked) => {
      await openExplorerDisclosure(page, ".explorer-advanced-filters");
      const input = page.locator(`${group} input[value="${value}"]`);
      if ((await input.isChecked()) !== checked)
        await input.setChecked(checked);
    };
    await setExplorerFilter("#explorer-status-filter", "superseded", false);
    const kindValues = await page
      .locator("#explorer-kind-filter input")
      .evaluateAll((inputs) => inputs.map((input) => input.value));
    for (const kind of kindValues)
      if (kind !== "architecture-decision")
        await setExplorerFilter("#explorer-kind-filter", kind, false);
    await expect
      .poll(() =>
        page
          .locator(".explorer-center > .explorer-count")
          .getAttribute("data-matching-artifacts"),
      )
      .toBe("2");
    await setExplorerFilter("#explorer-kind-filter", "building-block", true);
    await expect
      .poll(() =>
        page
          .locator(".explorer-center > .explorer-count")
          .getAttribute("data-matching-artifacts"),
      )
      .toBe("4");
    await setExplorerFilter("#explorer-status-filter", "current", false);
    await expect
      .poll(() =>
        page
          .locator(".explorer-center > .explorer-count")
          .getAttribute("data-matching-artifacts"),
      )
      .toBe("1");
    await openExplorerDisclosure(page, ".explorer-section-browser");
    await page.locator('[data-explorer-section="09"]').click();
    await expect
      .poll(() =>
        page
          .locator(".explorer-center > .explorer-count")
          .getAttribute("data-matching-artifacts"),
      )
      .toBe("1");
    await page.locator('[data-explorer-section="09"]').click();
    await setExplorerFilter("#explorer-status-filter", "current", true);
    await setExplorerFilter("#explorer-status-filter", "superseded", true);
    for (const kind of kindValues)
      await setExplorerFilter("#explorer-kind-filter", kind, true);
    const stableInitialIds = await page
      .locator(".explorer-node")
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort());
    expect(stableInitialIds).toEqual(initialIds);
    expect(unitRequests).toBe(0);
    await page.getByRole("button", { name: "Fit visible graph" }).click();
    await page.locator('.explorer-node[data-id="arcshape:IF-RESERVE"]').click();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toContainText("arcshape:IF-RESERVE");
    await playwrightExpect(
      page.locator(".explorer-detail .explorer-citation-observation"),
    ).toContainText("stale 1");
    const selectedNodeInitiallyVisible = await page
      .locator('.explorer-node[data-id="arcshape:IF-RESERVE"]')
      .evaluate((node) => {
        const canvas = document.querySelector(".explorer-canvas");
        const nodeBounds = node.getBoundingClientRect();
        const canvasBounds = canvas.getBoundingClientRect();
        const left = canvasBounds.left + canvas.clientLeft;
        const top = canvasBounds.top + canvas.clientTop;
        return (
          nodeBounds.left >= left - 1 &&
          nodeBounds.right <= left + canvas.clientWidth + 1 &&
          nodeBounds.top >= top - 1 &&
          nodeBounds.bottom <= top + canvas.clientHeight + 1
        );
      });
    expect(selectedNodeInitiallyVisible).toBe(true);
    if (retrySourceUnit) {
      await playwrightExpect(
        page.locator(".explorer-detail .detail-body"),
      ).toContainText("This source unit could not be loaded");
      expect(unitRequests).toBe(1);
    } else {
      await playwrightExpect(
        page.locator(".explorer-detail .detail-body .doc-body"),
      ).toBeVisible();
      await playwrightExpect(
        page.locator(".explorer-detail .detail-body .doc-body"),
      ).toContainText("Accepts a reservation request");
      if (snapshotMode) expect(unitRequests).toBe(0);
    }
    const staleRelationCount = await page.evaluate(
      () =>
        window.arcshapePublication.manifest.edges.filter(
          (edge) =>
            edge.from === "arcshape:IF-RESERVE" ||
            edge.to === "arcshape:IF-RESERVE",
        ).length,
    );
    await expect
      .poll(() => page.locator(".explorer-relation-list a").count())
      .toBe(staleRelationCount);
    await page.mouse.move(0, 0);
    await expect
      .poll(() => page.locator(".explorer-edge.is-highlight").count())
      .toBeGreaterThan(0);
    if (retrySourceUnit) {
      await page.getByRole("button", { name: "Retry source" }).click();
      await playwrightExpect(
        page.locator(".explorer-detail .detail-body .doc-body"),
      ).toBeVisible();
      expect(unitRequests).toBe(2);
    }

    const relationshipsSelect = page.getByRole("combobox", {
      name: "Relationships",
    });
    const labelsSelect = (await openDisplayOptions(page)).getByRole(
      "combobox",
      { name: "Labels" },
    );
    const previousRelationships = await relationshipsSelect.inputValue();
    const previousLabels = await labelsSelect.inputValue();
    const previousStatuses = await page
      .locator("#explorer-status-filter input")
      .evaluateAll((inputs) =>
        inputs.map((input) => ({ value: input.value, checked: input.checked })),
      );
    await setExplorerFilter("#explorer-status-filter", "current", true);
    for (const status of previousStatuses) {
      if (status.value !== "current")
        await setExplorerFilter("#explorer-status-filter", status.value, false);
    }
    await relationshipsSelect.selectOption("all");
    await labelsSelect.selectOption("all");
    const settleExplorerLayout = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
    const selectedNeighborhoodGeometry = () =>
      page.evaluate(() => {
        const workspace = document.querySelector(".explorer-workspace");
        const center = document.querySelector(".explorer-center");
        const canvas = document.querySelector(".explorer-canvas");
        const intersect = (first, second) => ({
          left: Math.max(first.left, second.left),
          right: Math.min(first.right, second.right),
          top: Math.max(first.top, second.top),
          bottom: Math.min(first.bottom, second.bottom),
        });
        const clientBounds = (element) => {
          const rect = element.getBoundingClientRect();
          return {
            left: rect.left + element.clientLeft,
            right: rect.left + element.clientLeft + element.clientWidth,
            top: rect.top + element.clientTop,
            bottom: rect.top + element.clientTop + element.clientHeight,
          };
        };
        const visibleBounds = [
          { left: 0, right: innerWidth, top: 0, bottom: innerHeight },
          clientBounds(center),
          clientBounds(canvas),
        ].reduce(intersect);
        const rectangles = [
          ...document.querySelectorAll(".explorer-node rect"),
        ].map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            id: node.closest(".explorer-node")?.dataset.id ?? null,
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
          };
        });
        const overlaps = (first, second) =>
          first.left < second.right &&
          first.right > second.left &&
          first.top < second.bottom &&
          first.bottom > second.top;
        const nodeOverlapCount = rectangles.reduce(
          (count, rect, index) =>
            count +
            rectangles.slice(index + 1).filter((other) => overlaps(rect, other))
              .length,
          0,
        );
        const visibleLabels = [
          ...document.querySelectorAll(".explorer-edge-label:not(.is-hidden)"),
        ].filter((label) => {
          const style = getComputedStyle(label);
          return style.display !== "none" && style.visibility !== "hidden";
        });
        const labelPaintedBounds = (label) => {
          const rect = label.getBoundingClientRect();
          const stroke = parseFloat(getComputedStyle(label).strokeWidth) || 0;
          const matrix = label.getScreenCTM();
          const strokeX = matrix
            ? (stroke / 2) * Math.hypot(matrix.a, matrix.c)
            : stroke / 2;
          const strokeY = matrix
            ? (stroke / 2) * Math.hypot(matrix.b, matrix.d)
            : stroke / 2;
          return {
            left: rect.left - strokeX,
            right: rect.right + strokeX,
            top: rect.top - strokeY,
            bottom: rect.bottom + strokeY,
          };
        };
        const labelNodeOverlapCount = visibleLabels.reduce((count, label) => {
          const paintedBounds = labelPaintedBounds(label);
          return (
            count +
            rectangles.filter((node) => overlaps(paintedBounds, node)).length
          );
        }, 0);
        const labelNodeOverlaps = visibleLabels.flatMap((label) => {
          const paintedBounds = labelPaintedBounds(label);
          return rectangles
            .filter((node) => overlaps(paintedBounds, node))
            .map((node) => ({
              label: label.textContent,
              labelId: label.dataset.edgeId ?? null,
              labelBounds: paintedBounds,
              nodeId: node.id,
              nodeBounds: node,
            }));
        });
        return {
          nodeCount: rectangles.length,
          selectedId:
            document.querySelector(".explorer-node.is-selected")?.dataset.id ??
            null,
          allNodesInsideVisibleBounds: rectangles.every(
            (rect) =>
              rect.left >= visibleBounds.left &&
              rect.right <= visibleBounds.right &&
              rect.top >= visibleBounds.top &&
              rect.bottom <= visibleBounds.bottom,
          ),
          nodeOverlapCount,
          visibleEdgeCount: document.querySelectorAll(
            ".explorer-edge:not(.is-hidden)",
          ).length,
          visibleLabelCount: visibleLabels.length,
          labelNodeOverlapCount,
          diagnostic: {
            canvas: clientBounds(canvas),
            workspace: clientBounds(workspace),
            viewport: { width: innerWidth, height: innerHeight },
            svgViewBox: document
              .querySelector(".explorer-svg")
              .getAttribute("viewBox"),
            cameraTransform: document
              .querySelector(".explorer-camera-layer")
              .getAttribute("transform"),
            nodes: rectangles,
            labelNodeOverlaps,
          },
        };
      });
    const assertSelectedNeighborhoodGeometry = async (viewport) => {
      // The selected route preserves the reader's existing camera framing.
      // Fit the now-selected neighborhood explicitly before asserting its full
      // viewport containment.
      await page.getByRole("button", { name: "Fit visible graph" }).click();
      await settleExplorerLayout();
      const geometry = await selectedNeighborhoodGeometry();
      expect(
        geometry.nodeCount,
        `${viewport} selected node count`,
      ).toBeGreaterThan(1);
      expect(
        geometry.nodeCount,
        `${viewport} selected node count`,
      ).toBeLessThanOrEqual(9);
      expect(geometry.selectedId, `${viewport} selected node`).toBe(
        "arcshape:IF-RESERVE",
      );
      if (
        !geometry.allNodesInsideVisibleBounds ||
        geometry.labelNodeOverlapCount > 0
      ) {
        const screenshotDirectory =
          process.env.ARCSHAPE_EXPLORER_CAMERA_SCREENSHOTS;
        if (screenshotDirectory) {
          await mkdir(screenshotDirectory, { recursive: true });
          await page.screenshot({
            path: join(
              screenshotDirectory,
              `fcore-selected-geometry-failure-${browserLabel}-${viewport}.png`,
            ),
          });
        }
      }
      expect(
        geometry.allNodesInsideVisibleBounds,
        `${viewport} node clipping: ${JSON.stringify(geometry.diagnostic)}`,
      ).toBe(true);
      expect(geometry.nodeOverlapCount, `${viewport} node overlap`).toBe(0);
      expect(
        geometry.visibleLabelCount,
        `${viewport} visible labels`,
      ).toBeGreaterThan(0);
      expect(geometry.visibleLabelCount, `${viewport} edge labels`).toBe(
        geometry.visibleEdgeCount,
      );
      expect(
        geometry.labelNodeOverlapCount,
        `${viewport} label-node overlap: ${JSON.stringify(geometry.diagnostic)}`,
      ).toBe(0);
    };
    try {
      await assertSelectedNeighborhoodGeometry("1440x900");
      await page.setViewportSize({ width: 1920, height: 1080 });
      await assertSelectedNeighborhoodGeometry("1920x1080");
    } finally {
      await page.setViewportSize({ width: 1440, height: 900 });
      await relationshipsSelect.selectOption(previousRelationships);
      await labelsSelect.selectOption(previousLabels);
      for (const status of previousStatuses)
        await setExplorerFilter(
          "#explorer-status-filter",
          status.value,
          status.checked,
        );
      await settleExplorerLayout();
    }
    const keyboardNode = page.locator(".explorer-node").first();
    const selectedId = await keyboardNode.getAttribute("data-id");
    await keyboardNode.focus();
    await page.keyboard.press("ArrowRight");
    const arrowFocusedId = await page.evaluate(() =>
      document.activeElement?.getAttribute("data-id"),
    );
    expect(arrowFocusedId).not.toBe(selectedId);
    await page.keyboard.press("Enter");
    await playwrightExpect(
      page.locator(".explorer-detail .detail-title"),
    ).toBeVisible();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toContainText(arrowFocusedId);
    const selectedColumns = await workspace.evaluate((element) => {
      const bounds = (selector) =>
        element.querySelector(selector).getBoundingClientRect();
      const rail = bounds(".explorer-rail");
      const center = bounds(".explorer-center");
      const detail = bounds(".explorer-detail");
      return {
        rail: rail.width,
        center: center.width,
        detail: detail.width,
        ordered:
          rail.right <= center.left + 1 && center.right <= detail.left + 1,
      };
    });
    expect(selectedColumns).toMatchObject({
      rail: 224,
      detail: 360,
      ordered: true,
    });
    expect(selectedColumns.center).toBeGreaterThan(300);
    await playwrightExpect(
      page.locator(".explorer-detail .detail-body .doc-body"),
    ).toBeVisible();
    if (retrySourceUnit) expect(unitRequests).toBeGreaterThanOrEqual(2);
    else if (snapshotMode) expect(unitRequests).toBe(0);
    const relationCount = await page.evaluate(
      (id) =>
        window.arcshapePublication.manifest.edges.filter(
          (edge) => edge.from === id || edge.to === id,
        ).length,
      arrowFocusedId,
    );
    await expect
      .poll(() => page.locator(".explorer-relation-list a").count())
      .toBe(relationCount);
    await page.mouse.move(0, 0);
    await expect
      .poll(() => page.locator(".explorer-edge.is-highlight").count())
      .toBeGreaterThan(0);
    await page.goBack();
    await playwrightExpect(page.locator(".explorer-workspace")).toBeVisible();
    await page.goForward();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toContainText(arrowFocusedId);

    await page
      .locator(".explorer-field input")
      .fill("outside-active-filter-check");
    await playwrightExpect(
      page.getByRole("button", { name: "Clear filters and reveal" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Clear filters and reveal" })
      .click();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-body .doc-body"),
    ).toBeVisible();

    for (const filterId of ["explorer-status-0", "explorer-kind-0"]) {
      const filter = page.locator(`#${filterId}`);
      const wasChecked = await filter.isChecked();
      await filter.focus();
      await page.keyboard.press("Space");
      await playwrightExpect(page.locator(`#${filterId}`)).toBeFocused();
      await expect
        .poll(() => page.locator(`#${filterId}`).isChecked())
        .toBe(!wasChecked);
      await page.keyboard.press("Space");
      await playwrightExpect(page.locator(`#${filterId}`)).toBeFocused();
      await expect
        .poll(() => page.locator(`#${filterId}`).isChecked())
        .toBe(wasChecked);
    }

    await page.locator(".explorer-field input").fill("arcshape");
    await page.evaluate(() => {
      location.hash = "#/explorer?q=arcshape&source=all&a=light";
    });
    await expect
      .poll(() => page.locator(".explorer-node").count())
      .toBe(initialIds.length);
    const branchId = await page.evaluate(() => {
      const { nodes, edges } = window.arcshapePublication.manifest;
      return nodes.find((node) => {
        const neighbors = new Set(
          edges
            .filter((edge) => edge.from === node.id || edge.to === node.id)
            .map((edge) => (edge.from === node.id ? edge.to : edge.from)),
        );
        return neighbors.size >= 2;
      })?.id;
    });
    expect(branchId).toBeTruthy();
    await page.evaluate((id) => {
      location.hash =
        window.arcshapePublication.artifactRoute(id) +
        "?q=arcshape&source=all&a=light";
    }, branchId);
    await expect
      .poll(() => page.locator(".explorer-node").count())
      .toBeGreaterThanOrEqual(3);
    const branchOrder = await page
      .locator(".explorer-node")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-id")),
      );
    expect(branchOrder[0]).toBe(branchId);
    expect(new Set(branchOrder).size).toBe(branchOrder.length);
    const branchNeighbors = await page.evaluate((id) => {
      const { edges } = window.arcshapePublication.manifest;
      return new Set(
        edges
          .filter((edge) => edge.from === id || edge.to === id)
          .map((edge) => (edge.from === id ? edge.to : edge.from)),
      ).size;
    }, branchId);
    expect(branchNeighbors).toBeGreaterThanOrEqual(2);
    await page.locator(`.explorer-node[data-id="${branchId}"]`).focus();
    for (const expectedId of branchOrder.slice(1).concat(branchId)) {
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() =>
          page.evaluate(() => document.activeElement?.getAttribute("data-id")),
        )
        .toBe(expectedId);
    }
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("data-id")),
      )
      .toBe(branchOrder.at(-1));
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("data-id")),
      )
      .toBe(branchOrder[0]);
    await page.keyboard.press("ArrowUp");
    await expect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("data-id")),
      )
      .toBe(branchOrder.at(-1));
    await page.locator(`.explorer-node[data-id="${branchId}"]`).focus();
    const graphRoute = await page.evaluate(() => location.hash);
    await page.keyboard.press("/");
    await playwrightExpect(page.locator("#find")).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => location.hash))
      .toBe(graphRoute);
    await page.keyboard.press("?");
    await playwrightExpect(page.locator("#keys")).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => location.hash))
      .toBe(graphRoute);
    await page.locator(`.explorer-node[data-id="${branchId}"]`).focus();
    await page.keyboard.press("Enter");
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toContainText(branchId);
    await expect
      .poll(() => page.evaluate(() => location.hash))
      .toContain("q=arcshape");
    await page.goBack();
    await playwrightExpect(page.locator(".explorer-workspace")).toBeVisible();
    await playwrightExpect(page.locator(".explorer-field input")).toHaveValue(
      "arcshape",
    );
    await page.goForward();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toContainText(branchId);
    await playwrightExpect(page.locator(".explorer-field input")).toHaveValue(
      "arcshape",
    );
    await page.locator(`.explorer-node[data-id="${branchId}"]`).focus();
    await page.keyboard.press("Escape");
    await playwrightExpect(page.locator(".explorer-detail")).toHaveCount(0);
    await playwrightExpect(
      page.locator(".explorer-map-guidance"),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("data-id")),
      )
      .toBe(branchId);
    await playwrightExpect(
      page.locator(`.explorer-node[data-id="${branchId}"]`),
    ).toHaveAttribute("tabindex", "0");
    await playwrightExpect(
      page.locator('.explorer-node[tabindex="0"]'),
    ).toHaveCount(1);
    await expect
      .poll(() =>
        page
          .locator(`.explorer-node[data-id="${branchId}"]`)
          .evaluate((node) => {
            const rect = node.getBoundingClientRect();
            const canvas = node
              .closest(".explorer-canvas")
              .getBoundingClientRect();
            return (
              rect.left >= canvas.left &&
              rect.right <= canvas.right &&
              rect.top >= canvas.top &&
              rect.bottom <= canvas.bottom
            );
          }),
      )
      .toBe(true);
    await page.locator('.explorer-node[tabindex="0"]').focus();
    await page.keyboard.press("Shift+Tab");
    await expect
      .poll(() =>
        page.evaluate(() => !!document.activeElement?.closest(".explorer-svg")),
      )
      .toBe(false);
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe(
      "BODY",
    );

    const searchInput = page.locator(".explorer-field input");
    await searchInput.fill("arcshape");
    await searchInput.evaluate((input) => input.setSelectionRange(4, 4));
    await page.keyboard.press("ArrowLeft");
    await playwrightExpect(searchInput).toBeFocused();
    expect(await searchInput.evaluate((input) => input.selectionStart)).toBe(3);
    await page.keyboard.press("ArrowRight");
    expect(await searchInput.evaluate((input) => input.selectionStart)).toBe(4);
    await searchInput.pressSequentially("/?");
    await playwrightExpect(searchInput).toHaveValue("arcs/?hape");
    await playwrightExpect(page.locator("#find")).toBeHidden();
    await playwrightExpect(page.locator("#keys")).toBeHidden();
    await page.locator(".explorer-field input").fill("");

    const bodyRequestsBeforeGraphCheck = unitRequests;
    await page.evaluate((id) => {
      location.hash =
        window.arcshapePublication.artifactRoute(id) + "?source=all&a=light";
    }, "arcshape:ADR-0000");
    await playwrightExpect(
      page.locator('.explorer-node[data-id="arcshape:ADR-0000"]'),
    ).toHaveClass(/is-selected/);
    const graphEvidence = await page.evaluate(() => {
      const visibleIds = new Set(
        [...document.querySelectorAll(".explorer-node")].map((node) =>
          node.getAttribute("data-id"),
        ),
      );
      const expected = window.arcshapePublication.manifest.edges
        .filter((edge) => visibleIds.has(edge.from) && visibleIds.has(edge.to))
        .map((edge) => `${edge.from}\u0000${edge.relation}\u0000${edge.to}`)
        .sort();
      const paths = [...document.querySelectorAll(".explorer-edge")];
      const labels = [...document.querySelectorAll(".explorer-edge-label")];
      const visibleLabels = labels.filter(
        (label) => !label.classList.contains("is-hidden"),
      );
      const leaders = [
        ...document.querySelectorAll(".explorer-edge-label-leader"),
      ];
      const origins = [
        ...document.querySelectorAll(".explorer-edge-label-origin"),
      ];
      const actual = paths
        .map(
          (path) =>
            `${path.dataset.from}\u0000${path.dataset.relation}\u0000${path.dataset.to}`,
        )
        .sort();
      const labelRelations = labels
        .map(
          (label) =>
            `${label.dataset.from}\u0000${label.dataset.relation}\u0000${label.dataset.to}`,
        )
        .sort();
      const leaderRelations = leaders
        .map(
          (leader) =>
            `${leader.dataset.from}\u0000${leader.dataset.relation}\u0000${leader.dataset.to}`,
        )
        .sort();
      const captionAnchors = visibleLabels.map((label) => {
        const key = `${label.dataset.from}\u0000${label.dataset.relation}\u0000${label.dataset.to}`;
        const matchingEdges = paths.filter(
          (path) =>
            !path.classList.contains("is-hidden") &&
            `${path.dataset.from}\u0000${path.dataset.relation}\u0000${path.dataset.to}` ===
              key,
        );
        const leader = leaders.find(
          (item) =>
            `${item.dataset.from}\u0000${item.dataset.relation}\u0000${item.dataset.to}` ===
            key,
        );
        const origin = origins.find(
          (item) =>
            `${item.dataset.from}\u0000${item.dataset.relation}\u0000${item.dataset.to}` ===
            key,
        );
        const box = label.getBBox();
        const anchor = leader
          ? leader.getPointAtLength(0)
          : { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        let nearest = Infinity;
        matchingEdges.forEach((edge) => {
          for (let sample = 0; sample <= 80; sample += 1) {
            const point = edge.getPointAtLength(
              (edge.getTotalLength() * sample) / 80,
            );
            nearest = Math.min(
              nearest,
              Math.hypot(anchor.x - point.x, anchor.y - point.y),
            );
          }
        });
        return {
          key,
          nearest,
          hasLeader: !!leader,
          hasOrigin: !!origin,
          matchingPathCount: matchingEdges.length,
          label: { x: box.x, y: box.y, width: box.width, height: box.height },
        };
      });
      const labelBoxes = labels.map((label) => label.getBoundingClientRect());
      const labelsOverlap = labelBoxes.some((box, index) =>
        labelBoxes
          .slice(index + 1)
          .some(
            (other) =>
              box.right > other.left + 1 &&
              box.left < other.right - 1 &&
              box.bottom > other.top + 1 &&
              box.top < other.bottom - 1,
          ),
      );
      const boundaries = paths.map((path) => {
        const start = path.getPointAtLength(0);
        const end = path.getPointAtLength(path.getTotalLength());
        const extent = (point, id) => {
          const rect = document
            .querySelector(`.explorer-node[data-id="${CSS.escape(id)}"] rect`)
            .getBBox();
          return Math.max(
            Math.abs(point.x - (rect.x + rect.width / 2)) / (rect.width / 2),
            Math.abs(point.y - (rect.y + rect.height / 2)) / (rect.height / 2),
          );
        };
        return {
          source: extent(start, path.dataset.from),
          target: extent(end, path.dataset.to),
          marker: path.getAttribute("marker-end"),
        };
      });
      return {
        expected,
        actual,
        labelRelations,
        leaderRelations,
        captionAnchors,
        visibleLabelCount: visibleLabels.length,
        labelsOverlap,
        boundaries,
      };
    });
    expect(graphEvidence.expected.length).toBeGreaterThan(8);
    expect(graphEvidence.actual).toEqual(graphEvidence.expected);
    expect(graphEvidence.labelRelations).toEqual(graphEvidence.expected);
    expect(graphEvidence.leaderRelations.length).toBeLessThanOrEqual(
      graphEvidence.expected.length,
    );
    expect(graphEvidence.captionAnchors).toHaveLength(
      graphEvidence.visibleLabelCount,
    );
    expect(
      graphEvidence.captionAnchors.every(
        ({ nearest, hasLeader, hasOrigin }) =>
          nearest < 1.5 && hasLeader === hasOrigin,
      ),
      JSON.stringify(graphEvidence.captionAnchors),
    ).toBe(true);
    expect(graphEvidence.labelsOverlap).toBe(false);
    expect(
      graphEvidence.boundaries.every(
        ({ source, target, marker }) =>
          source >= 0.99 &&
          source <= 1.05 &&
          target > 1.06 &&
          target < 1.25 &&
          marker === "url(#explorer-arrow)",
      ),
      JSON.stringify(graphEvidence.boundaries),
    ).toBe(true);
    expect(unitRequests).toBe(bodyRequestsBeforeGraphCheck);
    const oneHopCount = await page.locator(".explorer-node").count();
    await page
      .getByRole("button", {
        name: /Expand (neighborhood|around selected artifact)/,
      })
      .click();
    await playwrightExpect(
      page.getByRole("button", { name: "Show one hop" }),
    ).toBeVisible();
    await expect
      .poll(() => page.locator(".explorer-node").count())
      .toBeGreaterThan(oneHopCount);
    expect(await page.locator(".explorer-node").count()).toBeLessThanOrEqual(
      120,
    );
    expect(await page.locator(".explorer-edge").count()).toBeLessThanOrEqual(
      300,
    );
    await page.getByRole("button", { name: "Show one hop" }).click();
    await expect
      .poll(() => page.locator(".explorer-node").count())
      .toBe(oneHopCount);
    expect(unitRequests).toBe(bodyRequestsBeforeGraphCheck);
    await page.evaluate(() => {
      location.hash = "#/explorer?source=all&a=light";
    });
    await expect
      .poll(() => page.locator(".explorer-node").count())
      .toBe(initialIds.length);
    await page.getByRole("button", { name: "Fit visible graph" }).click();
    const dimTargetId = await page.evaluate(() => {
      const { nodes, edges } = window.arcshapePublication.manifest;
      const visibleIds = new Set(
        [...document.querySelectorAll(".explorer-node")].map(
          (node) => node.dataset.id,
        ),
      );
      return nodes.find((node) => {
        const neighbors = new Set(
          edges
            .filter((edge) => edge.from === node.id || edge.to === node.id)
            .map((edge) => (edge.from === node.id ? edge.to : edge.from)),
        );
        const visibleNeighborCount = [...neighbors].filter((id) =>
          visibleIds.has(id),
        ).length;
        return (
          visibleIds.has(node.id) && visibleNeighborCount < visibleIds.size - 1
        );
      })?.id;
    });
    expect(dimTargetId).toBeTruthy();
    const dimTarget = page.locator(`.explorer-node[data-id="${dimTargetId}"]`);
    await dimTarget.hover();
    await playwrightExpect(dimTarget).toHaveClass(/is-preview/);
    await dimTarget.focus();
    const lightContrast = await assertExplorerContrast("light");
    const selectedHighlight = await highlightState();
    expect(selectedHighlight.allMatch).toBe(true);
    expect(selectedHighlight.highlighted).toBeGreaterThan(0);
    expect(selectedHighlight.plain).toBeGreaterThan(0);
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("1440-light-dimmed"),
      });
    await page.evaluate((id) => {
      location.hash =
        window.arcshapePublication.artifactRoute(id) + "?source=all&a=light";
    }, "arcshape:ADR-0000");
    await playwrightExpect(
      page.locator('.explorer-node[data-id="arcshape:ADR-0000"]'),
    ).toHaveClass(/is-selected/);
    await playwrightExpect(
      page.locator('.explorer-node[data-id="arcshape:ADR-0000"]'),
    ).toHaveAttribute("aria-current", "true");
    await playwrightExpect(
      page.locator(".explorer-detail .explorer-eyebrow"),
    ).toHaveText("Selected artifact");
    await page.getByRole("button", { name: "Fit visible graph" }).click();
    await page.locator('.explorer-node[data-id="arcshape:ADR-0000"]').focus();
    await page.locator('.explorer-node[data-id="arcshape:IF-RESERVE"]').hover();
    const hoverHighlight = await highlightState();
    expect(hoverHighlight.allMatch).toBe(true);
    expect(hoverHighlight.highlighted).toBeGreaterThan(0);
    expect(hoverHighlight.previewIds).toEqual(["arcshape:IF-RESERVE"]);
    expect(hoverHighlight.selectedFocus).toMatchObject({
      focused: true,
      strokeWidth: "3px",
      opacity: "1",
    });
    expect(
      hoverHighlight.highlightedPairs.every((pair) =>
        pair.includes("arcshape:IF-RESERVE"),
      ),
    ).toBe(true);
    await page.locator('.explorer-node[data-id="arcshape:IF-RESERVE"]').focus();
    await page.keyboard.press("ArrowRight");
    const keyboardFocusedId = await page.evaluate(() =>
      document.activeElement?.getAttribute("data-id"),
    );
    expect(keyboardFocusedId).toBeTruthy();
    expect(keyboardFocusedId).not.toBe("arcshape:IF-RESERVE");
    const keyboardHighlight = await highlightState();
    expect(keyboardHighlight.allMatch).toBe(true);
    expect(keyboardHighlight.highlighted).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Fit visible graph" }).click();
    const selectedA = page.locator(
      '.explorer-node[data-id="arcshape:ADR-0000"]',
    );
    const previewB = page.locator(
      '.explorer-node[data-id="arcshape:IF-RESERVE"]',
    );
    const selectionBeforePreview = await page.evaluate(() => ({
      ids: [...document.querySelectorAll(".explorer-node")]
        .map((node) => node.dataset.id)
        .sort(),
      edges: [...document.querySelectorAll(".explorer-edge")]
        .map(
          (edge) =>
            `${edge.dataset.from}|${edge.dataset.relation}|${edge.dataset.to}`,
        )
        .sort(),
      route: location.hash,
      detailId: document.querySelector(".explorer-detail .detail-id")
        ?.textContent,
    }));
    await previewB.hover();
    await playwrightExpect(previewB).toHaveClass(/is-preview/);
    const hoveredSelection = await page.evaluate(() => {
      const selected = document.querySelector(".explorer-node.is-selected");
      const rect = selected.querySelector(".semantic-ring");
      const style = getComputedStyle(rect);
      const accentProbe = document.createElement("span");
      accentProbe.style.color = "var(--accent)";
      document.body.append(accentProbe);
      const accent = getComputedStyle(accentProbe).color;
      accentProbe.remove();
      return {
        selectedId: selected.dataset.id,
        selectedCurrent: selected.getAttribute("aria-current"),
        selectedFocused: selected.matches(":focus"),
        selectedStroke: style.stroke,
        selectedWidth: style.strokeWidth,
        selectedOpacity: style.opacity,
        selectedFilter: style.filter,
        accent,
        previewIds: [
          ...document.querySelectorAll(".explorer-node.is-preview"),
        ].map((node) => node.dataset.id),
        previewCurrent: document
          .querySelector(".explorer-node.is-preview")
          ?.getAttribute("aria-current"),
        ids: [...document.querySelectorAll(".explorer-node")]
          .map((node) => node.dataset.id)
          .sort(),
        edges: [...document.querySelectorAll(".explorer-edge")]
          .map(
            (edge) =>
              `${edge.dataset.from}|${edge.dataset.relation}|${edge.dataset.to}`,
          )
          .sort(),
        route: location.hash,
        detailId: document.querySelector(".explorer-detail .detail-id")
          ?.textContent,
      };
    });
    expect(hoveredSelection).toMatchObject({
      selectedId: "arcshape:ADR-0000",
      selectedCurrent: "true",
      selectedFocused: false,
      selectedWidth: "3px",
      selectedOpacity: "1",
      selectedFilter: "none",
      previewIds: ["arcshape:IF-RESERVE"],
      previewCurrent: null,
      ids: selectionBeforePreview.ids,
      edges: selectionBeforePreview.edges,
      route: selectionBeforePreview.route,
      detailId: selectionBeforePreview.detailId,
    });
    expect(hoveredSelection.selectedStroke).toBe(hoveredSelection.accent);
    await page.mouse.move(0, 0);
    await playwrightExpect(page.locator(".explorer-svg")).not.toHaveClass(
      /has-preview/,
    );
    await playwrightExpect(selectedA).toHaveAttribute("aria-current", "true");
    const restoredSelection = await selectedA
      .locator(".semantic-ring")
      .evaluate((rect) => ({
        stroke: getComputedStyle(rect).stroke,
        width: getComputedStyle(rect).strokeWidth,
        opacity: getComputedStyle(rect).opacity,
        focused: rect.closest(".explorer-node").matches(":focus"),
      }));
    expect(restoredSelection.opacity).toBe("1");
    expect(restoredSelection.width).toBe("3px");
    expect(restoredSelection.focused).toBe(false);
    expect(restoredSelection.stroke).toBe(hoveredSelection.accent);

    await selectedA.focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.dataset.id))
      .not.toBe("arcshape:ADR-0000");
    const focusedPreview = await page.evaluate(() => ({
      selectedId: document.querySelector(".explorer-node.is-selected")?.dataset
        .id,
      selectedCurrent: document
        .querySelector(".explorer-node.is-selected")
        ?.getAttribute("aria-current"),
      previewId: document.querySelector(".explorer-node.is-preview")?.dataset
        .id,
      detailId: document.querySelector(".explorer-detail .detail-id")
        ?.textContent,
      route: location.hash,
    }));
    expect(focusedPreview.selectedId).toBe("arcshape:ADR-0000");
    expect(focusedPreview.selectedCurrent).toBe("true");
    expect(focusedPreview.previewId).toBeTruthy();
    expect(focusedPreview.previewId).not.toBe(focusedPreview.selectedId);
    expect(focusedPreview.detailId).toBe(selectionBeforePreview.detailId);
    expect(focusedPreview.route).toBe(selectionBeforePreview.route);
    expect(unitRequests).toBe(bodyRequestsBeforeGraphCheck);
    await page.evaluate(() => {
      location.hash =
        window.arcshapePublication.artifactRoute("arcshape:BLK-reservation") +
        "?source=all&a=light";
    });
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText("arcshape:BLK-reservation");
    await playwrightExpect(
      page.locator(".explorer-detail .detail-body .doc-body"),
    ).toContainText("Creates reservations and returns the stable result");
    const bodyRequestsAfterSelection = unitRequests;
    await page
      .getByRole("combobox", { name: "Relationships" })
      .selectOption("all");
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Labels" })
      .selectOption("all");
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Relation family" })
      .selectOption("composition");
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Relationship source" })
      .selectOption("authored");
    const selectedCanvasVisibility = await page.evaluate(() => {
      const selected = document.querySelector(".explorer-node.is-selected");
      const canvas = document.querySelector(".explorer-canvas");
      const node = selected.getBoundingClientRect();
      const bounds = canvas.getBoundingClientRect();
      const top = bounds.top + canvas.clientTop;
      const left = bounds.left + canvas.clientLeft;
      return {
        id: selected.dataset.id,
        nodeWithinCanvas:
          node.top >= top &&
          node.bottom <= top + canvas.clientHeight &&
          node.left >= left &&
          node.right <= left + canvas.clientWidth,
        nodeWithinViewport:
          node.top >= 0 &&
          node.bottom <= window.innerHeight &&
          node.left >= 0 &&
          node.right <= window.innerWidth,
        toolbarRemainsFocused:
          document.activeElement?.getAttribute("aria-label") ===
          "Relationship source",
      };
    });
    expect(selectedCanvasVisibility).toEqual({
      id: "arcshape:BLK-reservation",
      nodeWithinCanvas: true,
      nodeWithinViewport: true,
      toolbarRemainsFocused: true,
    });
    await page.mouse.move(0, 0);
    const countBeforeHover = await page.evaluate(() => {
      const count = document.querySelector(
        ".explorer-center > .explorer-count",
      );
      const records = [];
      const observer = new MutationObserver((mutations) =>
        records.push(
          ...mutations.map(({ type, attributeName }) => ({
            type,
            attributeName,
          })),
        ),
      );
      observer.observe(count, {
        attributes: true,
        attributeFilter: [
          "data-visible-relationships",
          "data-hidden-by-display",
        ],
        childList: true,
        characterData: true,
        subtree: true,
      });
      const probe = { count, observer, records, pointerEntered: false };
      document.querySelector(".explorer-node.is-selected").addEventListener(
        "pointerenter",
        () => {
          probe.pointerEntered = true;
        },
        { once: true },
      );
      window.explorerCountMutationProbe = probe;
      return {
        text: count.textContent,
        visibleRelationships: count.dataset.visibleRelationships,
        hiddenByDisplay: count.dataset.hiddenByDisplay,
      };
    });
    const countHoverBounds = await page
      .locator(".explorer-node.is-selected")
      .boundingBox();
    expect(countHoverBounds).not.toBeNull();
    const countHoverPoint = {
      x: countHoverBounds.x + countHoverBounds.width / 2,
      y: countHoverBounds.y + countHoverBounds.height / 2,
    };
    expect(
      await page.evaluate(
        ({ x, y }) =>
          document.elementFromPoint(x, y)?.closest(".explorer-node")?.dataset
            .id,
        countHoverPoint,
      ),
    ).toBe("arcshape:BLK-reservation");
    await page.mouse.move(countHoverPoint.x, countHoverPoint.y);
    const countAfterHover = await page.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => resolve()));
      const probe = window.explorerCountMutationProbe;
      probe.records.push(
        ...probe.observer
          .takeRecords()
          .map(({ type, attributeName }) => ({ type, attributeName })),
      );
      probe.observer.disconnect();
      delete window.explorerCountMutationProbe;
      return {
        text: probe.count.textContent,
        visibleRelationships: probe.count.dataset.visibleRelationships,
        hiddenByDisplay: probe.count.dataset.hiddenByDisplay,
        mutations: probe.records,
        pointerEntered: probe.pointerEntered,
      };
    });
    expect(countAfterHover).toEqual({
      ...countBeforeHover,
      mutations: [],
      pointerEntered: true,
    });
    expect(unitRequests).toBe(bodyRequestsAfterSelection);
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("1440-selected-visible-after-toolbar"),
      });

    // The handoff-specific contract runs once per browser in folder-static.
    // Across both cases, the eight original journeys and checks stay intact.
    if (journeyName === "folder-static") {
      const handoffStartedAt = Date.now();
      // Observe the state marker while moving between two non-selected graph
      // nodes. A clear-and-reapply would mutate the SVG class twice even though
      // the final preview and selected state looked correct.
      await page.getByRole("button", { name: "Fit visible graph" }).click();
      await page.getByRole("combobox", { name: "Layout" }).focus();
      await page.mouse.move(0, 0);
      const pointerHandoff = await page.evaluate(() => {
        const canvas = document.querySelector(".explorer-canvas");
        const selectedId = document.querySelector(".explorer-node.is-selected")
          ?.dataset.id;
        const candidates = [...document.querySelectorAll(".explorer-node")]
          .filter((node) => node.dataset.id !== selectedId)
          .map((node) => {
            const rect = node.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            const canvasRect = canvas.getBoundingClientRect();
            const insideCanvas =
              x >= canvasRect.left + canvas.clientLeft &&
              x <= canvasRect.left + canvas.clientLeft + canvas.clientWidth &&
              y >= canvasRect.top + canvas.clientTop &&
              y <= canvasRect.top + canvas.clientTop + canvas.clientHeight;
            const hit = document
              .elementFromPoint(x, y)
              ?.closest(".explorer-node");
            return {
              id: node.dataset.id,
              x,
              y,
              visible:
                insideCanvas &&
                x >= 0 &&
                x <= window.innerWidth &&
                y >= 0 &&
                y <= window.innerHeight &&
                hit === node,
            };
          })
          .filter((candidate) => candidate.visible);
        return { selectedId, points: candidates.slice(0, 2) };
      });
      expect(pointerHandoff.selectedId).toBeTruthy();
      expect(pointerHandoff.points).toHaveLength(2);
      expect(pointerHandoff.points[0].id).not.toBe(pointerHandoff.selectedId);
      expect(pointerHandoff.points[1].id).not.toBe(pointerHandoff.selectedId);
      await page.mouse.move(
        pointerHandoff.points[0].x,
        pointerHandoff.points[0].y,
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const pointerPreviewState = await page.evaluate(() => {
        const svg = document.querySelector(".explorer-svg");
        const records = [];
        const observer = new MutationObserver((mutations) => {
          records.push(...mutations.map(({ attributeName }) => attributeName));
        });
        observer.observe(svg, { attributes: true, attributeFilter: ["class"] });
        window.graphHandoffProbe = { svg, observer, records };
        return {
          hasPreview: svg.classList.contains("has-preview"),
          selectedId: document.querySelector(".explorer-node.is-selected")
            ?.dataset.id,
          previewIds: [
            ...document.querySelectorAll(".explorer-node.is-preview"),
          ].map((node) => node.dataset.id),
        };
      });
      expect(pointerPreviewState.hasPreview).toBe(true);
      expect(pointerPreviewState.selectedId).toBe(pointerHandoff.selectedId);
      expect(pointerPreviewState.previewIds).toEqual([
        pointerHandoff.points[0].id,
      ]);
      await page.mouse.move(
        pointerHandoff.points[1].x,
        pointerHandoff.points[1].y,
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const pointerHandoffState = await page.evaluate(() => {
        const probe = window.graphHandoffProbe;
        probe.records.push(
          ...probe.observer
            .takeRecords()
            .map(({ attributeName }) => attributeName),
        );
        probe.observer.disconnect();
        delete window.graphHandoffProbe;
        const svg = probe.svg;
        const selectedId = document.querySelector(".explorer-node.is-selected")
          ?.dataset.id;
        const previewNode = document.querySelector(".explorer-node.is-preview");
        const previewId = previewNode?.dataset.id;
        const adjacent = new Set([previewId]);
        const edges = [
          ...svg.querySelectorAll(".explorer-edge:not(.is-hidden)"),
        ];
        for (const edge of edges) {
          if (
            edge.dataset.from === previewId ||
            edge.dataset.to === previewId
          ) {
            adjacent.add(edge.dataset.from);
            adjacent.add(edge.dataset.to);
          }
        }
        const count = document.querySelector(
          ".explorer-center > .explorer-count",
        );
        return {
          mutations: probe.records,
          hasPreview: svg.classList.contains("has-preview"),
          selectedId,
          previewId,
          relatedIds: [...svg.querySelectorAll(".explorer-node.is-related")]
            .map((node) => node.dataset.id)
            .sort(),
          expectedRelatedIds: [...adjacent]
            .filter((id) => id !== previewId)
            .sort(),
          highlightedPairs: edges
            .filter((edge) => edge.classList.contains("is-highlight"))
            .map((edge) => [edge.dataset.from, edge.dataset.to]),
          visibleRelationships: count.dataset.visibleRelationships,
          displayedRelationships: edges.length,
        };
      });
      expect(pointerHandoffState.mutations).toEqual([]);
      expect(pointerHandoffState).toMatchObject({
        hasPreview: true,
        selectedId: pointerHandoff.selectedId,
        previewId: pointerHandoff.points[1].id,
        visibleRelationships: String(
          pointerHandoffState.displayedRelationships,
        ),
      });
      expect(pointerHandoffState.relatedIds).toEqual(
        pointerHandoffState.expectedRelatedIds,
      );
      expect(
        pointerHandoffState.highlightedPairs.every((pair) =>
          pair.includes(pointerHandoff.points[1].id),
        ),
      ).toBe(true);

      const layoutBounds = await page
        .getByRole("combobox", { name: "Layout" })
        .boundingBox();
      expect(layoutBounds).not.toBeNull();
      await page.mouse.move(
        layoutBounds.x + layoutBounds.width / 2,
        layoutBounds.y + layoutBounds.height / 2,
      );
      const pointerExitState = await page.evaluate(() => ({
        hasPreview: document
          .querySelector(".explorer-svg")
          .classList.contains("has-preview"),
        selectedId: document.querySelector(".explorer-node.is-selected")
          ?.dataset.id,
        previewIds: [
          ...document.querySelectorAll(".explorer-node.is-preview"),
        ].map((node) => node.dataset.id),
      }));
      expect(pointerExitState).toEqual({
        hasPreview: false,
        selectedId: pointerHandoff.selectedId,
        previewIds: [pointerHandoff.selectedId],
      });

      // Expose all already-rendered relationships for the stationary-pointer
      // oracle without changing the graph's node set or selected scope.
      const focusedModeNodeIds = await page
        .locator(".explorer-node")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort());
      const focusedModeNodeCount = focusedModeNodeIds.length;
      await page
        .getByRole("combobox", { name: "Relationships" })
        .selectOption("all");
      await settleExplorerLayout();
      const allRelationshipsNodeIds = await page
        .locator(".explorer-node")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort());
      expect(allRelationshipsNodeIds).toEqual(focusedModeNodeIds);
      expect(allRelationshipsNodeIds).toHaveLength(focusedModeNodeCount);
      await page.evaluate(() => {
        const canvas = document.querySelector(".explorer-canvas");
        window.graphFocusCanvasStyle = canvas.getAttribute("style");
        canvas.style.maxHeight = "300px";
        canvas.style.minHeight = "0";
      });
      await page.getByRole("button", { name: "Zoom in" }).click();
      await page.getByRole("button", { name: "Zoom in" }).click();
      await page.getByRole("button", { name: "Zoom in" }).click();
      await page.getByRole("button", { name: "Zoom in" }).click();
      await page.getByRole("button", { name: "Zoom in" }).click();
      await page.getByRole("button", { name: "Zoom in" }).click();
      await page.getByRole("button", { name: "Zoom in" }).click();
      await closeDisplayOptions(page);
      await page.getByRole("combobox", { name: "Layout" }).focus();
      let activeGraphId = null;
      for (let tab = 0; tab < 10 && !activeGraphId; tab += 1) {
        await page.keyboard.press("Tab");
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        activeGraphId = await page.evaluate(() => {
          const active = document.activeElement;
          return active?.matches(".explorer-node") ? active.dataset.id : null;
        });
      }
      expect(activeGraphId).toBeTruthy();
      const readOffscreenFocusPair = () =>
        page.evaluate((selectedId) => {
          const nodes = [...document.querySelectorAll(".explorer-node")];
          const source = document.activeElement;
          if (!source?.matches(".explorer-node")) return null;
          const sourceIndex = nodes.indexOf(source);
          const destination = nodes[(sourceIndex + 1) % nodes.length];
          const canvas = document.querySelector(".explorer-canvas");
          if (
            !destination ||
            source.dataset.id === selectedId ||
            destination.dataset.id === selectedId
          )
            return null;
          const canvasRect = canvas.getBoundingClientRect();
          const bounds = destination.getBoundingClientRect();
          const top = canvasRect.top + canvas.clientTop;
          const outsideCanvas =
            bounds.top < top || bounds.bottom > top + canvas.clientHeight;
          const hasIncidentEdge = [
            ...document.querySelectorAll(".explorer-edge:not(.is-hidden)"),
          ].some(
            (edge) =>
              edge.dataset.from === destination.dataset.id ||
              edge.dataset.to === destination.dataset.id,
          );
          const sourceBounds = source.getBoundingClientRect();
          const pairHeight =
            Math.max(bounds.bottom, sourceBounds.bottom) -
            Math.min(bounds.top, sourceBounds.top);
          // Both nodes must not fit together: returning focus then revealing
          // the destination again must cause a real camera movement.
          if (
            !outsideCanvas ||
            !hasIncidentEdge ||
            pairHeight <= canvas.clientHeight
          )
            return null;
          return {
            sourceId: source.dataset.id,
            destinationId: destination.dataset.id,
            nodeCount: nodes.length,
          };
        }, pointerHandoff.selectedId);
      let focusPair = await readOffscreenFocusPair();
      const nodeCount = await page.locator(".explorer-node").count();
      for (let zoomAttempt = 0; !focusPair && zoomAttempt < 7; zoomAttempt++) {
        for (
          let focusStep = 0;
          !focusPair && focusStep < nodeCount;
          focusStep++
        ) {
          await page.keyboard.press("ArrowRight");
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              ),
          );
          activeGraphId = await page.evaluate(() =>
            document.activeElement?.matches(".explorer-node")
              ? document.activeElement.dataset.id
              : null,
          );
          focusPair = await readOffscreenFocusPair();
        }
        if (!focusPair && zoomAttempt < 6) {
          await page.getByRole("button", { name: "Zoom in" }).click();
          await page
            .locator(`.explorer-node[data-id="${activeGraphId}"]`)
            .press("ArrowRight");
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              ),
          );
          activeGraphId = await page.evaluate(
            () => document.activeElement?.dataset.id,
          );
          focusPair = await readOffscreenFocusPair();
        }
      }
      expect(focusPair).not.toBeNull();
      expect(activeGraphId).toBe(focusPair.sourceId);
      // Look ahead with real keyboard input to find a node that will scroll
      // beneath a stationary pointer when the same focus transition repeats.
      await page.mouse.move(
        layoutBounds.x + layoutBounds.width / 2,
        layoutBounds.y + layoutBounds.height / 2,
      );
      await page.keyboard.press("ArrowRight");
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const revealedPoints = await page.evaluate(
        ({ destinationId, selectedId }) =>
          [...document.querySelectorAll(".explorer-node")]
            .filter(
              (node) =>
                node.dataset.id !== destinationId &&
                node.dataset.id !== selectedId,
            )
            .flatMap((node) => {
              const bounds = node.getBoundingClientRect();
              const hasVisibleIncidentEdge = [
                ...document.querySelectorAll(".explorer-edge:not(.is-hidden)"),
              ].some(
                (edge) =>
                  edge.dataset.from === node.dataset.id ||
                  edge.dataset.to === node.dataset.id,
              );
              // A minimal reveal can move a box less than half its width.
              // Sample its interior rather than assuming its centre crosses an edge.
              return [0.1, 0.5, 0.9].flatMap((fx) =>
                [0.1, 0.5, 0.9].map((fy) => {
                  const x = bounds.left + bounds.width * fx;
                  const y = bounds.top + bounds.height * fy;
                  return {
                    id: node.dataset.id,
                    x,
                    y,
                    hasVisibleIncidentEdge,
                    hit: document
                      .elementFromPoint(x, y)
                      ?.closest(".explorer-node")?.dataset.id,
                  };
                }),
              );
            })
            .filter((point) => point.hit === point.id),
        {
          destinationId: focusPair.destinationId,
          selectedId: pointerHandoff.selectedId,
        },
      );
      await page.keyboard.press("ArrowLeft");
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const calibration = await page.evaluate(
        (points) => ({
          focusedId: document.activeElement?.dataset.id,
          points: points.map((point) => ({
            ...point,
            beforeId: document
              .elementFromPoint(point.x, point.y)
              ?.closest(".explorer-node")?.dataset.id,
          })),
        }),
        revealedPoints,
      );
      expect(calibration.focusedId).toBe(focusPair.sourceId);
      const stationaryPoint = calibration.points.find(
        (point) => point.beforeId !== point.id,
      );
      const stationaryPointDiagnostics = stationaryPoint
        ? []
        : await page.evaluate(() => {
            const canvas = document.querySelector(".explorer-canvas");
            const canvasRect = canvas.getBoundingClientRect();
            const edges = [
              ...document.querySelectorAll(".explorer-edge:not(.is-hidden)"),
            ];
            return [...document.querySelectorAll(".explorer-node")].map(
              (node) => {
                const bounds = node.getBoundingClientRect();
                const x = bounds.left + bounds.width / 2;
                const y = bounds.top + bounds.height / 2;
                return {
                  id: node.dataset.id,
                  bounds: {
                    left: bounds.left,
                    top: bounds.top,
                    right: bounds.right,
                    bottom: bounds.bottom,
                  },
                  hit: document
                    .elementFromPoint(x, y)
                    ?.closest(".explorer-node")?.dataset.id,
                  incidentVisibleEdge: edges.some(
                    (edge) =>
                      edge.dataset.from === node.dataset.id ||
                      edge.dataset.to === node.dataset.id,
                  ),
                  withinCanvas:
                    x >= canvasRect.left &&
                    x <= canvasRect.right &&
                    y >= canvasRect.top &&
                    y <= canvasRect.bottom,
                };
              },
            );
          });
      expect(
        stationaryPoint,
        JSON.stringify({ focusPair, calibration, stationaryPointDiagnostics }),
      ).toBeTruthy();
      await page.mouse.move(stationaryPoint.x, stationaryPoint.y);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const scrollBefore = await page.evaluate(() => {
        const canvas = document.querySelector(".explorer-canvas");
        return {
          top: canvas.scrollTop,
          left: canvas.scrollLeft,
          transform: document
            .querySelector(".explorer-camera-layer")
            .getAttribute("transform"),
        };
      });
      await page.evaluate((pointer) => {
        const svg = document.querySelector(".explorer-svg");
        const records = [];
        const observer = new MutationObserver((mutations) => {
          records.push(...mutations.map(({ attributeName }) => attributeName));
        });
        observer.observe(svg, { attributes: true, attributeFilter: ["class"] });
        window.graphHandoffProbe = { svg, observer, records };
        const pointerEvents = [];
        const recordPointerEnter = (event) => {
          const node = event.target.closest?.(".explorer-node");
          if (node)
            pointerEvents.push({
              type: event.type,
              id: node.dataset.id,
              trusted: event.isTrusted,
              x: event.clientX,
              y: event.clientY,
            });
        };
        const recordPointerMove = (event) => {
          const node = event.target.closest?.(".explorer-node");
          if (node)
            pointerEvents.push({
              type: event.type,
              id: node.dataset.id,
              trusted: event.isTrusted,
              x: event.clientX,
              y: event.clientY,
            });
        };
        svg.addEventListener("pointerenter", recordPointerEnter, true);
        svg.addEventListener("pointermove", recordPointerMove, true);
        window.graphFocusPriorityProbe = {
          svg,
          pointerEvents,
          recordPointerEnter,
          recordPointerMove,
          pointer,
        };
      }, stationaryPoint);
      await page.keyboard.press("ArrowRight");
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const focusHandoffState = await page.evaluate(() => {
        const probe = window.graphHandoffProbe;
        probe.records.push(
          ...probe.observer
            .takeRecords()
            .map(({ attributeName }) => attributeName),
        );
        probe.observer.disconnect();
        delete window.graphHandoffProbe;
        const svg = probe.svg;
        const focused = document.activeElement;
        const previewId = document.querySelector(".explorer-node.is-preview")
          ?.dataset.id;
        const selectedId = document.querySelector(".explorer-node.is-selected")
          ?.dataset.id;
        const edges = [
          ...svg.querySelectorAll(".explorer-edge:not(.is-hidden)"),
        ];
        const adjacent = new Set([previewId]);
        for (const edge of edges) {
          if (
            edge.dataset.from === previewId ||
            edge.dataset.to === previewId
          ) {
            adjacent.add(edge.dataset.from);
            adjacent.add(edge.dataset.to);
          }
        }
        const count = document.querySelector(
          ".explorer-center > .explorer-count",
        );
        const focusProbe = window.graphFocusPriorityProbe;
        return {
          mutations: probe.records,
          hasPreview: svg.classList.contains("has-preview"),
          focusedId: focused?.matches(".explorer-node")
            ? focused.dataset.id
            : null,
          selectedId,
          previewId,
          relatedIds: [...svg.querySelectorAll(".explorer-node.is-related")]
            .map((node) => node.dataset.id)
            .sort(),
          expectedRelatedIds: [...adjacent]
            .filter((id) => id !== previewId)
            .sort(),
          pointerEvents: focusProbe.pointerEvents,
          stationaryPointer: focusProbe.pointer,
          scrollAfter: {
            top: document.querySelector(".explorer-canvas").scrollTop,
            left: document.querySelector(".explorer-canvas").scrollLeft,
          },
          cameraTransform: document
            .querySelector(".explorer-camera-layer")
            .getAttribute("transform"),
          pointerTargetId: document
            .elementFromPoint(focusProbe.pointer.x, focusProbe.pointer.y)
            ?.closest(".explorer-node")?.dataset.id,
          pointerTargetHasVisibleIncidentEdge: edges.some(
            (edge) =>
              edge.dataset.from ===
                document
                  .elementFromPoint(focusProbe.pointer.x, focusProbe.pointer.y)
                  ?.closest(".explorer-node")?.dataset.id ||
              edge.dataset.to ===
                document
                  .elementFromPoint(focusProbe.pointer.x, focusProbe.pointer.y)
                  ?.closest(".explorer-node")?.dataset.id,
          ),
          visibleRelationships: count.dataset.visibleRelationships,
          displayedRelationships: edges.length,
          highlightedPairs: edges
            .filter((edge) => edge.classList.contains("is-highlight"))
            .map((edge) => [edge.dataset.from, edge.dataset.to].join(" -> "))
            .sort(),
          expectedHighlightedPairs: edges
            .filter(
              (edge) =>
                edge.dataset.from === focused?.dataset.id ||
                edge.dataset.to === focused?.dataset.id,
            )
            .map((edge) => [edge.dataset.from, edge.dataset.to].join(" -> "))
            .sort(),
        };
      });
      console.info(
        "[explorer-focus-priority-diagnostic]",
        JSON.stringify({
          journey: journeyName,
          browser: browserLabel,
          focusPair,
          stationaryPoint,
          scrollBefore,
          focusHandoffState,
        }),
      );
      if (captureScreenshots)
        await page.screenshot({ path: screenshot("keyboard-priority") });
      expect(focusHandoffState.mutations).toEqual([]);
      expect(focusHandoffState).toMatchObject({
        hasPreview: true,
        selectedId: pointerHandoff.selectedId,
        visibleRelationships: String(focusHandoffState.displayedRelationships),
      });
      expect(focusHandoffState.focusedId).toBeTruthy();
      expect(focusHandoffState.focusedId).toBe(focusPair.destinationId);
      expect(focusHandoffState.focusedId).not.toBe(pointerHandoff.selectedId);
      const focusDiagnostic = JSON.stringify({
        focusPair,
        stationaryPoint,
        scrollBefore,
        focusHandoffState,
      });
      expect(focusHandoffState.cameraTransform, focusDiagnostic).not.toBe(
        scrollBefore.transform,
      );
      expect(focusHandoffState.scrollAfter).toEqual({
        top: scrollBefore.top,
        left: scrollBefore.left,
      });
      expect(focusHandoffState.previewId, focusDiagnostic).toBe(
        focusHandoffState.focusedId,
      );
      expect(focusHandoffState.relatedIds).toEqual(
        focusHandoffState.expectedRelatedIds,
      );
      expect(focusHandoffState.highlightedPairs).toEqual(
        focusHandoffState.expectedHighlightedPairs,
      );
      expect(focusHandoffState.highlightedPairs.length).toBeGreaterThan(0);
      const scrollBoundaryEnters = focusHandoffState.pointerEvents.filter(
        (event) => event.type === "pointerenter",
      );
      expect(scrollBoundaryEnters.some((event) => event.trusted)).toBe(true);
      expect(
        scrollBoundaryEnters.some(
          (event) => event.trusted && event.id !== focusHandoffState.focusedId,
        ),
      ).toBe(true);
      expect(
        focusHandoffState.pointerEvents.filter(
          (event) => event.type === "pointermove",
        ),
      ).toEqual([]);
      expect(focusHandoffState.pointerTargetId).toBe(stationaryPoint.id);
      expect(focusHandoffState.pointerTargetId).not.toBe(
        focusHandoffState.focusedId,
      );
      expect(focusHandoffState.pointerTargetHasVisibleIncidentEdge).toBe(false);

      const hoverTargetId = focusHandoffState.pointerTargetId;
      const pointerTargetBounds = await page.evaluate((pointerTargetId) => {
        const node = [...document.querySelectorAll(".explorer-node")].find(
          (item) => item.dataset.id === pointerTargetId,
        );
        const bounds = node.getBoundingClientRect();
        return {
          x: bounds.left + bounds.width * 0.7,
          y: bounds.top + bounds.height * 0.65,
          inside: document
            .elementFromPoint(
              bounds.left + bounds.width * 0.7,
              bounds.top + bounds.height * 0.65,
            )
            ?.closest(".explorer-node")?.dataset.id,
        };
      }, hoverTargetId);
      expect(pointerTargetBounds.inside).toBe(hoverTargetId);
      const pointerEventCountBeforeMotion =
        focusHandoffState.pointerEvents.length;
      await page.mouse.move(pointerTargetBounds.x, pointerTargetBounds.y);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const pointerMotionState = await page.evaluate(
        ({ pointerEventCountBeforeMotion, pointerTargetId }) => {
          const probe = window.graphFocusPriorityProbe;
          const events = probe.pointerEvents.slice(
            pointerEventCountBeforeMotion,
          );
          const svg = document.querySelector(".explorer-svg");
          const focusedId = document.activeElement?.matches(".explorer-node")
            ? document.activeElement.dataset.id
            : null;
          const previewId = svg.querySelector(".explorer-node.is-preview")
            ?.dataset.id;
          const edges = [
            ...svg.querySelectorAll(".explorer-edge:not(.is-hidden)"),
          ];
          const adjacent = new Set([previewId]);
          for (const edge of edges) {
            if (
              edge.dataset.from === previewId ||
              edge.dataset.to === previewId
            ) {
              adjacent.add(edge.dataset.from);
              adjacent.add(edge.dataset.to);
            }
          }
          return {
            events,
            focusedId,
            previewId,
            relatedIds: [...svg.querySelectorAll(".explorer-node.is-related")]
              .map((node) => node.dataset.id)
              .sort(),
            expectedRelatedIds: [...adjacent]
              .filter((id) => id !== previewId)
              .sort(),
            highlightedPairs: edges
              .filter((edge) => edge.classList.contains("is-highlight"))
              .map((edge) => [edge.dataset.from, edge.dataset.to].join(" -> "))
              .sort(),
            expectedHighlightedPairs: edges
              .filter(
                (edge) =>
                  edge.dataset.from === pointerTargetId ||
                  edge.dataset.to === pointerTargetId,
              )
              .map((edge) => [edge.dataset.from, edge.dataset.to].join(" -> "))
              .sort(),
            pointerTargetId,
          };
        },
        {
          pointerEventCountBeforeMotion,
          pointerTargetId: hoverTargetId,
        },
      );
      expect(pointerMotionState.focusedId).toBe(focusHandoffState.focusedId);
      expect(pointerMotionState.previewId).toBe(hoverTargetId);
      expect(
        pointerMotionState.events.some(
          (event) =>
            event.type === "pointermove" &&
            event.trusted &&
            event.id === hoverTargetId,
        ),
      ).toBe(true);
      expect(
        pointerMotionState.events.some(
          (event) =>
            event.type === "pointerenter" && event.id === hoverTargetId,
        ),
      ).toBe(false);
      expect(pointerMotionState.relatedIds).toEqual(
        pointerMotionState.expectedRelatedIds,
      );
      expect(pointerMotionState.highlightedPairs).toEqual(
        pointerMotionState.expectedHighlightedPairs,
      );
      expect(pointerMotionState.highlightedPairs).toEqual([]);
      const nextPointerPoint = revealedPoints.find(
        (point) => point.id !== stationaryPoint.id,
      );
      expect(nextPointerPoint).toBeTruthy();
      await page.mouse.move(nextPointerPoint.x, nextPointerPoint.y);
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      expect(
        await page.evaluate(
          () => document.querySelector(".explorer-node.is-preview")?.dataset.id,
        ),
      ).toBe(nextPointerPoint.id);
      await page.evaluate(() => {
        const probe = window.graphFocusPriorityProbe;
        probe.svg.removeEventListener(
          "pointerenter",
          probe.recordPointerEnter,
          true,
        );
        probe.svg.removeEventListener(
          "pointermove",
          probe.recordPointerMove,
          true,
        );
        delete window.graphFocusPriorityProbe;
      });

      const focusedFallback = await page
        .getByRole("combobox", {
          name: "Layout",
        })
        .boundingBox();
      expect(focusedFallback).not.toBeNull();
      await page.mouse.move(
        focusedFallback.x + focusedFallback.width / 2,
        focusedFallback.y + focusedFallback.height / 2,
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const focusedExitPreview = await page.evaluate(
        () => document.querySelector(".explorer-node.is-preview")?.dataset.id,
      );
      expect(focusedExitPreview).toBe(focusHandoffState.focusedId);
      await page.keyboard.press("Tab");
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      const focusExitState = await page.evaluate(() => ({
        graphFocused:
          document.activeElement?.matches(".explorer-node") ?? false,
        hasPreview: document
          .querySelector(".explorer-svg")
          .classList.contains("has-preview"),
        selectedId: document.querySelector(".explorer-node.is-selected")
          ?.dataset.id,
        previewIds: [
          ...document.querySelectorAll(".explorer-node.is-preview"),
        ].map((node) => node.dataset.id),
      }));
      expect(focusExitState).toEqual({
        graphFocused: false,
        hasPreview: false,
        selectedId: pointerHandoff.selectedId,
        previewIds: [pointerHandoff.selectedId],
      });
      await page.evaluate(() => {
        const canvas = document.querySelector(".explorer-canvas");
        const style = window.graphFocusCanvasStyle;
        if (style === null) canvas.removeAttribute("style");
        else canvas.setAttribute("style", style);
        delete window.graphFocusCanvasStyle;
      });
      console.info(
        "[explorer-direct-handoff-diagnostic]",
        JSON.stringify({
          journey: journeyName,
          browser: browserLabel,
          elapsedMs: Date.now() - handoffStartedAt,
        }),
      );
    }

    await page.evaluate(() => {
      location.hash =
        window.arcshapePublication.artifactRoute("arcshape:ADR-0000") +
        "?a=light";
    });
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText("arcshape:ADR-0000");
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("1440-light-selected"),
      });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page
      .getByRole("combobox", { name: "Appearance", exact: true })
      .selectOption("dark");
    await playwrightExpect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
    await page.evaluate(() => {
      location.hash = "#/explorer?source=all&a=dark";
    });
    await expect
      .poll(() => page.locator(".explorer-node").count())
      .toBe(initialIds.length);
    await page.getByRole("button", { name: "Fit visible graph" }).click();
    await dimTarget.hover();
    await dimTarget.focus();
    const darkContrast = await assertExplorerContrast("dark");
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("1920-dark-dimmed"),
      });
    await page.evaluate((id) => {
      location.hash =
        window.arcshapePublication.artifactRoute(id) + "?source=all&a=dark";
    }, "arcshape:ADR-0000");
    await playwrightExpect(
      page.locator('.explorer-node[data-id="arcshape:ADR-0000"]'),
    ).toHaveClass(/is-selected/);
    await page.locator('.explorer-node[data-id="arcshape:ADR-0000"]').focus();
    const darkHighlight = await highlightState();
    expect(darkHighlight.allMatch).toBe(true);
    await playwrightExpect(
      page.locator(".explorer-detail .detail-title"),
    ).toBeVisible();
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("1920-dark-selected"),
      });

    await page
      .getByRole("combobox", { name: "Relationships" })
      .selectOption("all");
    await (
      await openDisplayOptions(page)
    )
      .getByRole("combobox", { name: "Labels" })
      .selectOption("all");
    await expect
      .poll(() => page.locator(".explorer-edge-label.is-hidden").count())
      .toBe(0);
    const selectedNode = page.locator(".explorer-node.is-selected");
    const selectedIdBeforeModes = await selectedNode.getAttribute("data-id");
    const edgeKindsBeforeModes = await page
      .locator(".explorer-edge")
      .evaluateAll((edges) =>
        [...new Set(edges.map((edge) => edge.dataset.kind))].sort(),
      );
    await selectedNode.focus();
    await page.keyboard.press("ArrowRight");
    // Choose a preview with a caption leader so forced-color checks cover both
    // highlighted and ordinary leaders with the current compact layout.
    const leaderEndpoint = await page.evaluate(() => {
      const selectedId = document.querySelector(".explorer-node.is-selected")
        ?.dataset.id;
      const leader = document.querySelector(".explorer-edge-label-leader");
      return [leader?.dataset.from, leader?.dataset.to].find(
        (id) => id && id !== selectedId,
      );
    });
    expect(leaderEndpoint).toBeTruthy();
    await page.locator(`.explorer-node[data-id="${leaderEndpoint}"]`).focus();
    await page.emulateMedia({ forcedColors: "active" });
    const forcedColors = await page.evaluate(() => {
      const selected = document.querySelector(".explorer-node.is-selected");
      const rect = selected?.querySelector(".semantic-ring");
      const keyword = (value) => {
        const probe = document.createElement("span");
        probe.style.color = value;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      };
      const edges = [...document.querySelectorAll(".explorer-edge")];
      const normalEdge = edges.find(
        (edge) => !edge.classList.contains("is-highlight"),
      );
      const highlightedEdge = edges.find((edge) =>
        edge.classList.contains("is-highlight"),
      );
      const labels = [...document.querySelectorAll(".explorer-edge-label")];
      const normalLeader = document.querySelector(
        ".explorer-edge-label-leader:not(.is-highlight)",
      );
      const highlightedLeader = document.querySelector(
        ".explorer-edge-label-leader.is-highlight",
      );
      const normalLocatorOrigin = document.querySelector(
        ".explorer-edge-label-origin:not(.is-highlight)",
      );
      const highlightedLocatorOrigin = document.querySelector(
        ".explorer-edge-label-origin.is-highlight",
      );
      const relationCount = window.arcshapePublication.manifest.edges.filter(
        (edge) =>
          edge.from === selected?.dataset.id ||
          edge.to === selected?.dataset.id,
      ).length;
      const edgeTypeStyles = Object.fromEntries(
        ["composition", "runtime", "deployment", "reference"].map((kind) => [
          kind,
          edges.find((edge) => edge.dataset.kind === kind)
            ? getComputedStyle(edges.find((edge) => edge.dataset.kind === kind))
                .strokeDasharray
            : null,
        ]),
      );
      const legendTypeStyles = Object.fromEntries(
        [...document.querySelectorAll(".explorer-legend i")].map((item) => [
          item.dataset.kind,
          getComputedStyle(item).borderTopStyle,
        ]),
      );
      return {
        active: matchMedia("(forced-colors: active)").matches,
        selectedId: selected?.dataset.id,
        selectedCurrent: selected?.getAttribute("aria-current"),
        previewId: document.querySelector(".explorer-node.is-preview")?.dataset
          .id,
        selectedKind: selected?.dataset.kind,
        selectedStroke: rect && getComputedStyle(rect).stroke,
        highlightColor: keyword("Highlight"),
        filter: rect && getComputedStyle(rect).filter,
        strokeWidth: rect && getComputedStyle(rect).strokeWidth,
        ringOpacity: rect && getComputedStyle(rect).opacity,
        edgeCount: edges.length,
        edgeStroke: normalEdge && getComputedStyle(normalEdge).stroke,
        highlightedEdgeStroke:
          highlightedEdge && getComputedStyle(highlightedEdge).stroke,
        canvasText: keyword("CanvasText"),
        highlightColorValue: keyword("Highlight"),
        leaderStroke: normalLeader && getComputedStyle(normalLeader).stroke,
        highlightedLeaderStroke:
          highlightedLeader && getComputedStyle(highlightedLeader).stroke,
        locatorOriginStroke:
          normalLocatorOrigin && getComputedStyle(normalLocatorOrigin).stroke,
        highlightedLocatorOriginStroke:
          highlightedLocatorOrigin &&
          getComputedStyle(highlightedLocatorOrigin).stroke,
        locatorOriginCount: document.querySelectorAll(
          ".explorer-edge-label-origin",
        ).length,
        labelFill: labels[0] && getComputedStyle(labels[0]).fill,
        canvasColor: keyword("Canvas"),
        visibleLabels: labels.filter(
          (label) => getComputedStyle(label).display !== "none",
        ).length,
        labelCount: labels.length,
        labelsMatchRelations: labels.every(
          (label) => label.textContent.trim() === label.dataset.relation,
        ),
        relationCount,
        visibleRelationCount: document.querySelectorAll(
          ".explorer-relation-list a",
        ).length,
        directionCount: document.querySelectorAll(
          ".explorer-relation-list .direction",
        ).length,
        edgeKinds: [...new Set(edges.map((edge) => edge.dataset.kind))].sort(),
        legendCount: document.querySelectorAll(".explorer-legend i").length,
        legendKinds: [...document.querySelectorAll(".explorer-legend i")]
          .map((item) => item.dataset.kind)
          .sort(),
        edgeTypeStyles,
        legendTypeStyles,
      };
    });
    if (forcedColors.active) {
      expect(forcedColors.selectedId).toBe(selectedIdBeforeModes);
      expect(forcedColors.selectedCurrent).toBe("true");
      expect(forcedColors.previewId).toBeTruthy();
      expect(forcedColors.previewId).not.toBe(forcedColors.selectedId);
      expect(forcedColors.selectedKind).toBeTruthy();
      expect(forcedColors.selectedStroke).toBe(forcedColors.highlightColor);
      expect(forcedColors.filter).toBe("none");
      expect(forcedColors.ringOpacity).toBe("1");
      expect(forcedColors.strokeWidth).toBe("3px");
      expect(forcedColors.edgeStroke).toBe(forcedColors.canvasText);
      expect(forcedColors.highlightedEdgeStroke).toBe(
        forcedColors.highlightColorValue,
      );
      expect(forcedColors.leaderStroke).toBe(forcedColors.canvasText);
      expect(forcedColors.highlightedLeaderStroke).toBe(
        forcedColors.highlightColorValue,
      );
      if (forcedColors.locatorOriginCount)
        expect(forcedColors.locatorOriginStroke).toBe(forcedColors.canvasText);
      if (forcedColors.highlightedLocatorOriginStroke)
        expect(forcedColors.highlightedLocatorOriginStroke).toBe(
          forcedColors.highlightColorValue,
        );
      expect(forcedColors.labelFill).toBe(forcedColors.canvasText);
      expect(forcedColors.visibleLabels).toBe(forcedColors.labelCount);
      expect(forcedColors.labelsMatchRelations).toBe(true);
      expect(forcedColors.visibleRelationCount).toBe(
        forcedColors.relationCount,
      );
      expect(forcedColors.directionCount).toBe(forcedColors.relationCount);
      expect(forcedColors.edgeKinds).toEqual(edgeKindsBeforeModes);
      expect(forcedColors.legendCount).toBe(5);
      expect(forcedColors.legendKinds).toEqual([
        "composition",
        "deployment",
        "label-locator",
        "reference",
        "runtime",
      ]);
      expect(
        Object.values(forcedColors.edgeTypeStyles).some(
          (strokeDasharray) => strokeDasharray !== null,
        ),
      ).toBe(true);
      expect(forcedColors.legendTypeStyles.composition).toBe("solid");
      expect(forcedColors.legendTypeStyles.runtime).toBe("dashed");
      expect(forcedColors.legendTypeStyles.deployment).toBe("dotted");
      expect(forcedColors.legendTypeStyles["label-locator"]).toBe("solid");
      if (captureScreenshots)
        await page.screenshot({
          path: screenshot("forced-colors"),
        });
    } else {
      console.info(
        `[explorer-forced-colors] ${browserLabel}: unverified; browser did not activate forced-colors emulation`,
      );
    }

    await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
    const reducedMotion = await page.evaluate(() => {
      const selected = document.querySelector(".explorer-node.is-selected");
      const durations = [...document.querySelectorAll("*")].flatMap(
        (element) => {
          const style = getComputedStyle(element);
          return [
            ...style.transitionDuration.split(","),
            ...style.animationDuration.split(","),
          ].map((value) => {
            const amount = Number.parseFloat(value);
            return value.trim().endsWith("ms") ? amount : amount * 1000;
          });
        },
      );
      const selectedId = selected?.dataset.id;
      return {
        active: matchMedia("(prefers-reduced-motion: reduce)").matches,
        forcedColors: matchMedia("(forced-colors: active)").matches,
        selectedId,
        selected: Boolean(selected),
        edgeCount: document.querySelectorAll(".explorer-edge").length,
        labelCount: document.querySelectorAll(".explorer-edge-label").length,
        relationCount: window.arcshapePublication.manifest.edges.filter(
          (edge) => edge.from === selectedId || edge.to === selectedId,
        ).length,
        visibleRelationCount: document.querySelectorAll(
          ".explorer-relation-list a",
        ).length,
        directionCount: document.querySelectorAll(
          ".explorer-relation-list .direction",
        ).length,
        edgeKinds: [
          ...new Set(
            [...document.querySelectorAll(".explorer-edge")].map(
              (edge) => edge.dataset.kind,
            ),
          ),
        ].sort(),
        legendCount: document.querySelectorAll(".explorer-legend i").length,
        legendKinds: [...document.querySelectorAll(".explorer-legend i")]
          .map((item) => item.dataset.kind)
          .sort(),
        longestMotionMs: Math.max(0, ...durations),
      };
    });
    expect(reducedMotion.active).toBe(true);
    expect(reducedMotion.forcedColors).toBe(false);
    expect(reducedMotion.selectedId).toBe(selectedIdBeforeModes);
    expect(reducedMotion.selected).toBe(true);
    expect(reducedMotion.edgeCount).toBeGreaterThan(0);
    expect(reducedMotion.labelCount).toBeGreaterThan(0);
    expect(reducedMotion.visibleRelationCount).toBe(
      reducedMotion.relationCount,
    );
    expect(reducedMotion.directionCount).toBe(reducedMotion.relationCount);
    expect(reducedMotion.edgeKinds).toEqual(edgeKindsBeforeModes);
    expect(reducedMotion.legendCount).toBe(5);
    expect(reducedMotion.legendKinds).toEqual([
      "composition",
      "deployment",
      "label-locator",
      "reference",
      "runtime",
    ]);
    expect(reducedMotion.longestMotionMs).toBeLessThanOrEqual(0.001);
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("reduced-motion"),
      });
    const darkLabelColor = await page
      .locator(".explorer-node.is-selected text")
      .first()
      .evaluate((label) => getComputedStyle(label).fill);
    await page
      .getByRole("combobox", { name: "Appearance", exact: true })
      .selectOption("light");
    await playwrightExpect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "light",
    );
    const reducedMotionInteraction = await page.evaluate(() => {
      const selected = document.querySelector(".explorer-node.is-selected");
      return {
        selectedId: selected?.dataset.id,
        labelColor: getComputedStyle(selected?.querySelector("text")).fill,
        relationCount: document.querySelectorAll(".explorer-relation-list a")
          .length,
        directionCount: document.querySelectorAll(
          ".explorer-relation-list .direction",
        ).length,
        edgeCount: document.querySelectorAll(".explorer-edge").length,
        motionReduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      };
    });
    expect(reducedMotionInteraction.selectedId).toBe(selectedIdBeforeModes);
    expect(reducedMotionInteraction.labelColor).not.toBe(darkLabelColor);
    expect(reducedMotionInteraction.relationCount).toBe(
      reducedMotion.relationCount,
    );
    expect(reducedMotionInteraction.directionCount).toBe(
      reducedMotion.relationCount,
    );
    expect(reducedMotionInteraction.edgeCount).toBe(reducedMotion.edgeCount);
    expect(reducedMotionInteraction.motionReduced).toBe(true);
    await page
      .getByRole("combobox", { name: "Appearance", exact: true })
      .selectOption("dark");
    await playwrightExpect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
    console.info(
      `[explorer-special-rendered-states] ${browserLabel} ` +
        JSON.stringify({
          forcedColors: forcedColors.active
            ? {
                selectedStroke: forcedColors.selectedStroke,
                edgeStroke: forcedColors.edgeStroke,
                highlightedStroke: forcedColors.highlightedEdgeStroke,
                visibleLabels: forcedColors.visibleLabels,
                relationCount: forcedColors.visibleRelationCount,
                directionCount: forcedColors.directionCount,
              }
            : "unverified: unsupported emulation",
          reducedMotion: {
            longestMotionMs: reducedMotion.longestMotionMs,
            selectedId: reducedMotion.selectedId,
            visibleRelations: reducedMotion.visibleRelationCount,
            directionCount: reducedMotion.directionCount,
            appearanceToggleRetainedSelection: true,
          },
          contrast: {
            lightText: Math.min(...lightContrast.nodeTextRatios),
            lightEdge: Math.min(...lightContrast.edgeRatios),
            darkText: Math.min(...darkContrast.nodeTextRatios),
            darkEdge: Math.min(...darkContrast.edgeRatios),
          },
        }),
    );
    await page.emulateMedia({
      forcedColors: "none",
      reducedMotion: "no-preference",
    });

    const previousRelationState = await page.evaluate(() => ({
      id: document.querySelector(".explorer-node.is-selected")?.dataset.id,
      search: document.querySelector(".explorer-field input")?.value ?? "",
      checks: [...document.querySelectorAll('input[type="checkbox"]')].map(
        (input) => ({ id: input.id, checked: input.checked }),
      ),
      appearance: document.documentElement.dataset.appearance,
    }));
    expect(previousRelationState.id).toBeTruthy();
    const relationLink = page
      .locator(".explorer-relation-list a[data-explorer-link]")
      .first();
    await playwrightExpect(relationLink).toBeVisible();
    const relationTargetId =
      await relationLink.getAttribute("data-explorer-link");
    expect(relationTargetId).toBeTruthy();
    expect(relationTargetId).not.toBe(previousRelationState.id);
    const relationNode = manifest.nodes.find(
      ({ id }) => id === relationTargetId,
    );
    expect(relationNode).toBeDefined();
    const relationUnit = manifest.units.find(
      ({ source }) => source === relationNode.source,
    );
    expect(relationUnit).toBeDefined();
    const relationResource = await readFile(
      join(publicationDirectory, manifest.resources[relationUnit.key]),
      "utf8",
    );
    const relationPayload = JSON.parse(
      relationResource
        .slice(relationResource.indexOf(",") + 1)
        .trim()
        .replace(/\);\s*$/, ""),
    );
    expect(relationPayload.key).toBe(relationUnit.key);
    expect(relationPayload.digest).toBe(relationUnit.digest);
    await relationLink.click();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText(relationTargetId);
    await playwrightExpect(
      page.locator(".explorer-detail .detail-title"),
    ).toHaveText(relationNode.title);
    await expect
      .poll(() =>
        page
          .locator(".explorer-detail .detail-body .doc-body")
          .evaluate((body) => body.innerHTML),
      )
      .toBe(relationPayload.html);
    await page.goBack();
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText(previousRelationState.id);
    await expect
      .poll(() =>
        page.evaluate(() => ({
          id: document.querySelector(".explorer-node.is-selected")?.dataset.id,
          search: document.querySelector(".explorer-field input")?.value ?? "",
          checks: [...document.querySelectorAll('input[type="checkbox"]')].map(
            (input) => ({ id: input.id, checked: input.checked }),
          ),
          appearance: document.documentElement.dataset.appearance,
        })),
      )
      .toEqual(previousRelationState);

    const hashBeforeOriginClose = await page.evaluate(() => location.hash);
    await page.evaluate(() => {
      location.hash =
        window.arcshapePublication.artifactRoute("arcshape:IF-RESERVE") +
        "?a=dark";
    });
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText("arcshape:IF-RESERVE");
    await page.getByRole("button", { name: "Close details" }).click();
    await playwrightExpect
      .poll(() =>
        page.evaluate(() => document.activeElement?.getAttribute("data-id")),
      )
      .toBe("arcshape:IF-RESERVE");
    await playwrightExpect(
      page.locator('.explorer-node[data-id="arcshape:IF-RESERVE"]'),
    ).toHaveAttribute("tabindex", "0");
    await page.evaluate((hash) => {
      location.hash = hash;
    }, hashBeforeOriginClose);
    await playwrightExpect(
      page.locator(".explorer-detail .detail-id"),
    ).toHaveText(previousRelationState.id);

    await page.setViewportSize({ width: 768, height: 1024 });
    const mediumWidth = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      detail: document.querySelector(".explorer-detail").getBoundingClientRect()
        .width,
    }));
    expect(mediumWidth.page).toBeLessThanOrEqual(mediumWidth.viewport);
    expect(mediumWidth.detail).toBeGreaterThan(500);
    if (captureScreenshots)
      await page.screenshot({
        path: screenshot("768-dark-selected"),
      });
    if (captureScreenshots)
      await page.locator(".explorer-detail").screenshot({
        path: screenshot("768-dark-detail"),
      });
    await page.setViewportSize({ width: 360, height: 800 });
    const mobileWidth = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      workspace: getComputedStyle(document.querySelector(".explorer-workspace"))
        .display,
    }));
    expect(mobileWidth.page).toBeLessThanOrEqual(mobileWidth.viewport);
    expect(mobileWidth.workspace).toBe("flex");
    await playwrightExpect(page.locator(".explorer-detail")).toBeVisible();
    {
      const touchPage = await browser.newPage({
        viewport: { width: 360, height: 800 },
        hasTouch: true,
      });
      const touchRequests = [];
      const touchResponses = [];
      const touchConsoleErrors = [];
      const touchPageErrors = [];
      const touchExternalRequests = [];
      try {
        touchPage.on("request", (request) => {
          touchRequests.push(request.url());
          if (
            /^https?:/.test(request.url()) &&
            !request.url().startsWith("http://127.0.0.1:")
          )
            touchExternalRequests.push(request.url());
        });
        touchPage.on("response", (response) =>
          touchResponses.push({
            url: response.url(),
            status: response.status(),
          }),
        );
        touchPage.on("console", (message) => {
          if (message.type() === "error")
            touchConsoleErrors.push(message.text());
        });
        touchPage.on("pageerror", (error) =>
          touchPageErrors.push(error.message),
        );
        await touchPage.addInitScript(() => {
          window.lastExplorerPointerType = null;
          document.addEventListener(
            "pointerdown",
            (event) => {
              window.lastExplorerPointerType = event.pointerType;
            },
            true,
          );
        });
        await touchPage.goto(`${entryUrl}#/explorer?a=dark`, {
          waitUntil: "domcontentloaded",
        });
        const touchNodeLocator = touchPage.locator(".explorer-node").first();
        await playwrightExpect(touchNodeLocator).toBeVisible();
        const initialTouchNodeCount = await touchPage
          .locator(".explorer-node")
          .count();
        const touchTarget = await touchNodeLocator.getAttribute("data-id");
        const touchNode = manifest.nodes.find(({ id }) => id === touchTarget);
        expect(touchNode).toBeDefined();
        await touchNodeLocator.evaluate((node) => {
          node.scrollIntoView({ block: "center", inline: "center" });
          for (
            let ancestor = node.parentElement;
            ancestor;
            ancestor = ancestor.parentElement
          ) {
            const style = getComputedStyle(ancestor);
            const canScrollY =
              /(auto|scroll)/.test(style.overflowY) &&
              ancestor.scrollHeight > ancestor.clientHeight;
            const canScrollX =
              /(auto|scroll)/.test(style.overflowX) &&
              ancestor.scrollWidth > ancestor.clientWidth;
            if (!canScrollY && !canScrollX) continue;
            const nodeRect = node.getBoundingClientRect();
            const ancestorRect = ancestor.getBoundingClientRect();
            if (canScrollY && nodeRect.top < ancestorRect.top) {
              ancestor.scrollTop -= ancestorRect.top - nodeRect.top + 2;
            } else if (canScrollY && nodeRect.bottom > ancestorRect.bottom) {
              ancestor.scrollTop += nodeRect.bottom - ancestorRect.bottom + 2;
            }
            if (canScrollX && nodeRect.left < ancestorRect.left)
              ancestor.scrollLeft -= ancestorRect.left - nodeRect.left + 2;
            else if (canScrollX && nodeRect.right > ancestorRect.right)
              ancestor.scrollLeft += nodeRect.right - ancestorRect.right + 2;
          }
        });
        const touchNodeViewport = await touchNodeLocator.evaluate((node) => {
          const rect = node.getBoundingClientRect();
          return {
            top: rect.top,
            bottom: rect.bottom,
            left: rect.left,
            right: rect.right,
            width: window.innerWidth,
            height: window.innerHeight,
          };
        });
        expect(touchNodeViewport.top).toBeGreaterThanOrEqual(0);
        expect(touchNodeViewport.bottom).toBeLessThanOrEqual(
          touchNodeViewport.height,
        );
        expect(touchNodeViewport.left).toBeGreaterThanOrEqual(0);
        expect(touchNodeViewport.right).toBeLessThanOrEqual(
          touchNodeViewport.width,
        );
        const touchCenter = {
          x: (touchNodeViewport.left + touchNodeViewport.right) / 2,
          y: (touchNodeViewport.top + touchNodeViewport.bottom) / 2,
        };
        expect(
          await touchNodeLocator.evaluate((node, point) => {
            const target = document
              .elementFromPoint(point.x, point.y)
              ?.closest(".explorer-node");
            return target?.getAttribute("data-id") === node.dataset.id;
          }, touchCenter),
        ).toBe(true);
        const touchUnit = manifest.units.find(
          ({ source }) => source === touchNode.source,
        );
        expect(touchUnit).toBeDefined();
        const touchResourcePath = join(
          publicationDirectory,
          manifest.resources[touchUnit.key],
        );
        const touchResource = await readFile(touchResourcePath, "utf8");
        const touchPayload = JSON.parse(
          touchResource
            .slice(touchResource.indexOf(",") + 1)
            .trim()
            .replace(/\);\s*$/, ""),
        );
        await touchPage.evaluate(() => {
          window.lastExplorerPointerType = null;
        });
        await touchPage.touchscreen.tap(touchCenter.x, touchCenter.y);
        await expect
          .poll(() => touchPage.evaluate(() => window.lastExplorerPointerType))
          .toBe("touch");
        await playwrightExpect(
          touchPage.locator(".explorer-detail .detail-id"),
        ).toHaveText(touchTarget);
        await playwrightExpect(
          touchPage.locator(`.explorer-node[data-id="${touchTarget}"]`),
        ).toHaveClass(/is-selected/);
        await playwrightExpect(
          touchPage.locator(".explorer-detail .detail-title"),
        ).toHaveText(touchNode.title);
        const selectedBody = touchPage.locator(
          ".explorer-detail .detail-body .doc-body",
        );
        await expect
          .poll(() => selectedBody.evaluate((body) => body.innerHTML))
          .toBe(touchPayload.html);
        const detailViewport = await touchPage
          .locator(".explorer-detail .detail-title")
          .evaluate((element) => {
            const rect = element.getBoundingClientRect();
            const headerBottom = document
              .querySelector("header.site")
              .getBoundingClientRect().bottom;
            return {
              top: rect.top,
              bottom: rect.bottom,
              height: window.innerHeight,
              headerBottom,
            };
          });
        expect(detailViewport.top).toBeGreaterThanOrEqual(
          detailViewport.headerBottom,
        );
        expect(detailViewport.top).toBeLessThan(detailViewport.height);
        expect(detailViewport.bottom).toBeGreaterThan(0);
        if (captureScreenshots)
          await touchPage.screenshot({
            path: screenshot("360-dark-touch-selected"),
          });
        await touchPage.getByRole("button", { name: "Close details" }).tap();
        await expect
          .poll(() => touchPage.evaluate(() => window.lastExplorerPointerType))
          .toBe("touch");
        await playwrightExpect(
          touchPage.locator(".explorer-detail"),
        ).toHaveCount(0);
        await playwrightExpect(
          touchPage.locator(".explorer-map-guidance"),
        ).toBeVisible();
        await expect
          .poll(() =>
            touchPage.evaluate(() =>
              document.activeElement?.getAttribute("data-id"),
            ),
          )
          .toBe(touchTarget);
        await playwrightExpect(touchPage.locator(".explorer-node")).toHaveCount(
          initialTouchNodeCount,
        );
        if (captureScreenshots)
          await touchPage.screenshot({
            path: screenshot("360-dark-touch-center"),
          });
        const touchCspMeta = await touchPage
          .locator('meta[http-equiv="Content-Security-Policy"]')
          .getAttribute("content");
        expect(touchCspMeta).toContain("script-src");
        expect(touchExternalRequests).toEqual([]);
        expect(touchPageErrors).toEqual([]);
        expect(
          touchConsoleErrors.filter((message) =>
            /Content Security Policy|\bCSP\b/i.test(message),
          ),
        ).toEqual([]);
        console.info(
          "[explorer-touch-observation]",
          JSON.stringify({
            journey: journeyName,
            browser: browserLabel,
            browserVersion: browser.version(),
            requests: touchRequests.length,
            responses: touchResponses.map(({ status }) => status),
            consoleErrors: touchConsoleErrors,
            pageErrors: touchPageErrors,
            cspMeta: touchCspMeta,
            externalRequests: touchExternalRequests.length,
          }),
        );
      } finally {
        await touchPage.close();
      }
    }
    const cspMeta = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute("content");
    expect(cspMeta).toContain("script-src");
    expect(externalRequests).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(
      consoleErrors.filter((message) =>
        /Content Security Policy|\bCSP\b/i.test(message),
      ),
    ).toEqual([]);
    const expectedRetryConsoleErrors = retrySourceUnit
      ? consoleErrors.filter((message) =>
          /503|synthetic source-unit failure/i.test(message),
        )
      : [];
    console.info(
      "[explorer-6.2-journey]",
      JSON.stringify({
        journey: journeyName,
        transport: entryUrl.startsWith("file:") ? "file" : "static-http",
        browser: browserLabel,
        browserVersion: browser.version(),
        nodeVersion: process.version,
        manifest: {
          schema: manifest.schema,
          nodes: manifest.nodes.length,
          edges: manifest.edges.length,
          units: manifest.units.length,
        },
        viewports: ["1440x900", "1920x1080", "768x1024", "360x800"],
        touch: "hasTouch context and real tap interaction",
        requests: requests.length,
        unitRequests,
        responses: responses.map(({ status }) => status),
        cspMeta,
        externalRequests: externalRequests.length,
        consoleErrors,
        expectedRetryConsoleErrors,
        pageErrors,
        timingTargets: "unchanged; not measured by this interaction matrix",
      }),
    );
  } finally {
    await page.close();
  }
}

async function verifyAnchorAndStaleRoute(browser, baseUrl) {
  const page = await browser.newPage();
  try {
    await page.goto(`${baseUrl}index.html#/`, {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".section-card strong").first().waitFor();
    const sectionOneRequest = page.waitForRequest((request) =>
      /\/units\/[a-f0-9]{24}\.js$/.test(request.url()),
    );
    await page.evaluate(() => {
      location.hash = "#/section/01/deep-anchor";
    });
    await sectionOneRequest;
    await page.evaluate(() => {
      location.hash = "#/section/02";
    });
    await playwrightExpect(page.locator("#content .doc-title")).toHaveText(
      "Section 02",
    );
    await page.waitForTimeout(450);
    await playwrightExpect(page.locator("#content .doc-title")).toHaveText(
      "Section 02",
    );
    expect(await page.locator("#main").evaluate((main) => main.scrollTop)).toBe(
      0,
    );

    await page.evaluate(() => {
      location.hash = "#/section/01/deep-anchor";
    });
    await page.locator("#deep-anchor").waitFor();
    await expect
      .poll(() => page.locator("#main").evaluate((main) => main.scrollTop))
      .toBeGreaterThan(20);
  } finally {
    await page.close();
  }
}

function canonicalPublicationEdge(edge) {
  if (edge.relation === "source") return [edge.from, "source.element", edge.to];
  if (edge.relation === "destination")
    return [edge.from, "destination.element", edge.to];
  if (edge.relation === "relationship")
    return [edge.from, `steps[${edge.index}].relationship`, edge.to];
  return [edge.from, edge.relation, edge.to];
}

function sortRows(rows) {
  return rows.map((row) => JSON.stringify(row)).sort();
}

async function verifyReaderPage(
  browser,
  entry,
  artifactId,
  folderMode,
  expectUnitRequest = false,
) {
  const page = await browser.newPage();
  const errors = [];
  const externalRequests = [];
  const unitRequests = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (/\/units\/[a-f0-9]{24}\.js$/.test(request.url()))
      unitRequests.push(request.url());
    if (
      /^https?:/.test(request.url()) &&
      !request.url().startsWith("http://127.0.0.1:")
    )
      externalRequests.push(request.url());
  });
  await page.goto(`${entry}#/`, { waitUntil: "domcontentloaded" });
  await page.locator(".section-card strong").first().waitFor();
  const initialUnits = await page.evaluate(
    () =>
      performance
        .getEntriesByType("resource")
        .filter((entry) => /\/units\/[a-f0-9]{24}\.js$/.test(entry.name))
        .length,
  );
  if (folderMode) expect(initialUnits).toBe(0);
  await page.evaluate(() => {
    location.hash = "#/section/01/deep-anchor";
  });
  await page.locator("#deep-anchor").waitFor();
  await expect
    .poll(() => page.locator("#main").evaluate((main) => main.scrollTop))
    .toBeGreaterThan(20);
  const route = `#/artifact/${encodeURIComponent(artifactId)}`;
  await page.evaluate((hash) => {
    location.hash = hash;
  }, route);
  await page
    .locator(".doc-body")
    .getByText(/Creates reservations and returns the stable result for retries/)
    .waitFor();
  if (expectUnitRequest) expect(unitRequests.length).toBeGreaterThan(0);
  const publicationApi = await page.evaluate(
    (id) => ({
      schema: window.arcshapePublication.manifest.schema,
      parsed: window.arcshapePublication.parseArtifactRoute(
        window.arcshapePublication.artifactRoute(id),
      ),
    }),
    artifactId,
  );
  expect(publicationApi).toEqual({
    schema: "arcshape/publication-v1",
    parsed: artifactId,
  });
  const unitsBeforeExplorer = await page.evaluate(
    () =>
      performance
        .getEntriesByType("resource")
        .filter((resource) => /\/units\/[a-f0-9]{24}\.js$/.test(resource.name))
        .length,
  );
  await page.goto(`${entry}#/explorer`, { waitUntil: "domcontentloaded" });
  await page.locator(".explorer-node").first().waitFor();
  const explorerUnitsAfterRoute = await page.evaluate(
    () =>
      performance
        .getEntriesByType("resource")
        .filter((resource) => /\/units\/[a-f0-9]{24}\.js$/.test(resource.name))
        .length,
  );
  expect(explorerUnitsAfterRoute).toBe(unitsBeforeExplorer);
  expect(externalRequests).toEqual([]);
  expect(
    errors.filter((message) =>
      /Content Security Policy|CSP|script/i.test(message),
    ),
  ).toEqual([]);
  await page.close();
}

async function generatedFileContents(root) {
  const values = [];
  async function collect(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await collect(path);
      else if (entry.isFile()) values.push(await readFile(path, "utf8"));
    }
  }
  await collect(root);
  return values;
}

async function readFileInventory(root) {
  const files = new Map();
  async function collect(directory, prefix = "") {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await collect(path, relativePath);
      else if (entry.isFile()) files.set(relativePath, await readFile(path));
      else throw new Error(`Unexpected file inventory entry: ${path}`);
    }
  }
  await collect(root);
  return files;
}
