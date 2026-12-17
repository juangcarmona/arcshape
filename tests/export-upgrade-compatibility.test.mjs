import { afterEach, describe, expect, it, vi } from "vitest";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { runSync } from "../packages/cli/src/bin/sync.mjs";
import { runUpgrade } from "../packages/cli/src/bin/upgrade.mjs";

const originalCwd = process.cwd();
const originalEmail = process.env.CONFLUENCE_EMAIL;
const originalToken = process.env.CONFLUENCE_API_TOKEN;
const roots = [];

afterEach(async () => {
  process.chdir(originalCwd);
  vi.unstubAllGlobals();
  if (originalEmail === undefined) delete process.env.CONFLUENCE_EMAIL;
  else process.env.CONFLUENCE_EMAIL = originalEmail;
  if (originalToken === undefined) delete process.env.CONFLUENCE_API_TOKEN;
  else process.env.CONFLUENCE_API_TOKEN = originalToken;
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("architecture exports after the supported upgrade", () => {
  it("preserves ADR, Mermaid and navigation mappings in Obsidian", async () => {
    const fixture = await prepareUpgradedExportFixture("obsidian");
    process.chdir(fixture.root);

    let started = performance.now();
    await mkdir(fixture.vault);
    const vaultSetupMs = performance.now() - started;
    started = performance.now();
    const obsidian = await withSilentStdout(() =>
      runSync([
        "obsidian",
        "--vault",
        fixture.vault,
        "--path",
        "Architecture/UpgradeFixture",
      ]),
    );
    const exportMs = performance.now() - started;
    expect(obsidian.exitCode).toBe(0);
    expect(obsidian.result.created.length).toBeGreaterThan(0);
    const vaultRoot = join(fixture.vault, "Architecture/UpgradeFixture");
    expect(await readFile(join(vaultRoot, fixture.adrPath))).toEqual(
      fixture.adrBytes,
    );
    expect(await readFile(join(vaultRoot, fixture.diagramPath))).toEqual(
      fixture.diagramBytes,
    );
    const introduction = await readFile(
      join(vaultRoot, "01-introduction-and-goals/README.md"),
      "utf8",
    );
    expect(introduction).toContain(
      "../08-crosscutting-concepts/diagram-gallery.md#diagram-source",
    );
    expect(introduction).toContain(
      "../09-architecture-decisions/ADR-0042-preserved.md#decision-record",
    );
    expect(
      await readFile(join(vaultRoot, "_arcshape-provenance.md"), "utf8"),
    ).toContain("does not implement qualified ArcShape Explorer routes");

    const inventoryMs = await expectFixtureInventories(
      fixture,
      "after Obsidian export",
    );
    reportPhaseTimings("Obsidian", {
      ...fixture.phaseMs,
      vaultSetup: vaultSetupMs,
      export: exportMs,
      inventoryAfterExport: inventoryMs,
    });
  }, 30_000);

  it("preserves authored links and heading fragments in single-page Confluence", async () => {
    const fixture = await prepareUpgradedExportFixture("confluence-single");
    process.chdir(fixture.root);
    const confluencePages = new Map([
      [
        "single",
        {
          id: "single",
          title: "Single-page architecture",
          spaceId: "space",
          status: "current",
          version: { number: 1 },
          body: { storage: { value: "<p></p>" } },
        },
      ],
    ]);
    stubConfluenceApi(confluencePages);
    process.env.CONFLUENCE_EMAIL = "fixture@example.invalid";
    process.env.CONFLUENCE_API_TOKEN = "local-only-token";

    const exportStarted = performance.now();
    const result = await withSilentStdout(() =>
      runSync([
        "confluence",
        "--base-url",
        "https://example.atlassian.net/wiki",
        "--page-id",
        "single",
      ]),
    );
    const exportMs = performance.now() - exportStarted;
    expect(result.exitCode).toBe(0);
    const html = confluencePages.get("single").body.storage.value;
    expect(html).toContain(
      '<a href="../09-architecture-decisions/ADR-0042-preserved.md#decision-record">Decision heading</a>',
    );
    expect(html).toContain(
      '<a href="../08-crosscutting-concepts/diagram-gallery.md#diagram-source">Diagram source</a>',
    );
    expect(html).toContain(
      "Single-page Confluence preserves authored file-relative links and heading fragments",
    );
    expect(html).toContain(
      "External exports do not implement qualified ArcShape Explorer artifact routes",
    );

    const inventoryMs = await expectFixtureInventories(
      fixture,
      "after single-page Confluence export",
    );
    reportPhaseTimings("single-page Confluence", {
      ...fixture.phaseMs,
      export: exportMs,
      inventoryAfterExport: inventoryMs,
    });
  }, 30_000);

  it("preserves included-directory navigation and encoded paths in Confluence", async () => {
    const fixture = await prepareUpgradedExportFixture("confluence-multi");
    process.chdir(fixture.root);
    const confluencePages = new Map();
    stubConfluenceApi(confluencePages);
    process.env.CONFLUENCE_EMAIL = "fixture@example.invalid";
    process.env.CONFLUENCE_API_TOKEN = "local-only-token";

    const exportStarted = performance.now();
    const result = await withSilentStdout(() =>
      runSync([
        "confluence",
        "--base-url",
        "https://example.atlassian.net/wiki",
        "--space-id",
        "space",
        "--parent-id",
        "parent",
        "--title-prefix",
        "Upgrade fixture",
        "--include",
        "docs/extra",
      ]),
    );
    const exportMs = performance.now() - exportStarted;
    expect(result.exitCode).toBe(0);
    expect(
      result.outcomes.some(
        (outcome) => outcome.source === `docs/architecture/${fixture.adrPath}`,
      ),
    ).toBe(true);
    expect(
      result.outcomes.some(
        (outcome) =>
          outcome.source === `docs/architecture/${fixture.diagramPath}`,
      ),
    ).toBe(true);
    const includedSourceOutcome = result.outcomes.find(
      (outcome) => outcome.source === "docs/extra/a#b/starting-note.md",
    );
    const hashTargetOutcome = result.outcomes.find(
      (outcome) => outcome.source === "docs/extra/a#b/target.md",
    );
    const percentSourceOutcome = result.outcomes.find(
      (outcome) => outcome.source === "docs/extra/literal%2F/starting-note.md",
    );
    const percentTargetOutcome = result.outcomes.find(
      (outcome) => outcome.source === "docs/extra/literal%2F/target.md",
    );
    expect(includedSourceOutcome?.pageId).toBeTruthy();
    expect(hashTargetOutcome?.pageId).toBeTruthy();
    expect(percentSourceOutcome?.pageId).toBeTruthy();
    expect(percentTargetOutcome?.pageId).toBeTruthy();
    const includedHtml = confluencePages.get(includedSourceOutcome.pageId).body
      .storage.value;
    expect(includedHtml).toContain(
      `<a href="https://example.atlassian.net/wiki/pages/viewpage.action?pageId=${hashTargetOutcome.pageId}#hash-heading">Relative to hash target</a>`,
    );
    expect(includedHtml).toContain(
      `<a href="https://example.atlassian.net/wiki/pages/viewpage.action?pageId=${percentTargetOutcome.pageId}#root-heading">Root-relative to percent target</a>`,
    );
    const percentHtml = confluencePages.get(percentSourceOutcome.pageId).body
      .storage.value;
    expect(percentHtml).toContain(
      `<a href="https://example.atlassian.net/wiki/pages/viewpage.action?pageId=${percentTargetOutcome.pageId}#percent-heading">Relative to percent target</a>`,
    );
    const adrOutcome = result.outcomes.find(
      (outcome) => outcome.source === `docs/architecture/${fixture.adrPath}`,
    );
    const diagramOutcome = result.outcomes.find(
      (outcome) =>
        outcome.source === `docs/architecture/${fixture.diagramPath}`,
    );
    const introductionOutcome = result.outcomes.find(
      (outcome) =>
        outcome.source ===
        "docs/architecture/01-introduction-and-goals/README.md",
    );
    expect(adrOutcome?.pageId).toBeTruthy();
    expect(diagramOutcome?.pageId).toBeTruthy();
    const introductionHtml = confluencePages.get(introductionOutcome.pageId)
      .body.storage.value;
    expect(introductionHtml).toContain(
      `<a href="https://example.atlassian.net/wiki/pages/viewpage.action?pageId=${adrOutcome.pageId}#decision-record">Decision heading</a>`,
    );
    expect(introductionHtml).toContain(
      `<a href="https://example.atlassian.net/wiki/pages/viewpage.action?pageId=${diagramOutcome.pageId}#diagram-source">Diagram source</a>`,
    );
    const pageBodies = [...confluencePages.values()].map(
      (page) => page.body.storage.value,
    );
    expect(pageBodies.some((body) => body.includes("ADR-0042-preserved"))).toBe(
      true,
    );
    expect(pageBodies.some((body) => body.includes("Proposed"))).toBe(true);
    expect(pageBodies.some((body) => body.includes("Fixture Mermaid"))).toBe(
      true,
    );
    expect(
      pageBodies.some((body) =>
        body.includes(
          "External exports do not implement qualified ArcShape Explorer artifact routes",
        ),
      ),
    ).toBe(true);
    expect(
      pageBodies.some((body) =>
        body.includes(
          "Native and Mermaid source documents remain readable references",
        ),
      ),
    ).toBe(true);
    expect(
      pageBodies.some((body) =>
        body.includes(
          "Confluence link fragments are preserved from Markdown; heading-anchor conventions and remote fragment resolution are not verified.",
        ),
      ),
    ).toBe(true);
    expect(
      pageBodies.some((body) => body.includes("ArcShape source provenance")),
    ).toBe(true);

    const inventoryMs = await expectFixtureInventories(
      fixture,
      "after included-directory Confluence export",
    );
    reportPhaseTimings("included-directory Confluence", {
      ...fixture.phaseMs,
      export: exportMs,
      inventoryAfterExport: inventoryMs,
    });
  }, 30_000);
});

async function prepareUpgradedExportFixture(caseName) {
  const phaseMs = {};
  let started = performance.now();
  const root = await mkdtemp(
    join(tmpdir(), `arcshape-141-upgrade-export-${caseName}-`),
  );
  roots.push(root);
  await seedUpgradeFixture(root);
  const architecture = join(root, "docs/architecture");
  const supplementaryDirectory = join(root, "docs/extra");
  await seedIncludedLinks(supplementaryDirectory);
  const originalConfig = "schema: arcshape/v1\n# adopter comment\n";
  const configPath = join(root, ".arcshape/config.yaml");
  await mkdir(join(root, ".arcshape"), { recursive: true });
  await writeFile(configPath, originalConfig);
  phaseMs.setup = performance.now() - started;

  started = performance.now();
  const before = await markdownInventory(architecture);
  const supplementaryBefore = await markdownInventory(supplementaryDirectory);
  phaseMs.inventoryBefore = performance.now() - started;

  started = performance.now();
  const planReport = await runUpgrade(
    ["--dry-run", "--section-profile", "01,05,08,09", "--format", "json"],
    { cwd: root, emit: false },
  );
  phaseMs.dryRun = performance.now() - started;
  expect(planReport).toMatchObject({ exitCode: 0, status: "ready" });
  expect(planReport.plan.operations.map(({ id }) => id)).toEqual([
    "append-section-profile/v1",
  ]);
  expect(await readFile(configPath, "utf8")).toBe(originalConfig);

  started = performance.now();
  await expectInventory(architecture, before, "after dry-run");
  await expectInventory(
    supplementaryDirectory,
    supplementaryBefore,
    "included files after dry-run",
  );
  phaseMs.inventoryAfterDryRun = performance.now() - started;

  const planPath = join(root, "profile-upgrade.json");
  await writeFile(planPath, `${JSON.stringify(planReport.plan)}\n`);
  started = performance.now();
  const applied = await runUpgrade(["--apply", planPath], {
    cwd: root,
    emit: false,
  });
  phaseMs.apply = performance.now() - started;
  expect(applied).toMatchObject({ exitCode: 0, status: "applied" });
  expect(await readFile(configPath, "utf8")).toBe(
    `${originalConfig}section-profile: ["01","05","08","09"]\n`,
  );

  started = performance.now();
  await expectInventory(architecture, before, "after upgrade apply");
  await expectInventory(
    supplementaryDirectory,
    supplementaryBefore,
    "included files after upgrade apply",
  );
  phaseMs.inventoryAfterApply = performance.now() - started;

  const adrPath = "09-architecture-decisions/ADR-0042-preserved.md";
  const diagramPath = "08-crosscutting-concepts/diagram-gallery.md";
  const adrBytes = before.get(adrPath);
  const diagramBytes = before.get(diagramPath);
  expect(adrBytes.toString("utf8")).toContain("Status: Proposed");
  expect(diagramBytes.toString("utf8")).toContain("Fixture Mermaid");
  expect(before.get("README.md").toString("utf8")).toContain(
    "09-architecture-decisions/ADR-0042-preserved.md",
  );
  expect(
    before.get("01-introduction-and-goals/README.md").toString("utf8"),
  ).toContain("../08-crosscutting-concepts/diagram-gallery.md");

  return {
    root,
    architecture,
    supplementaryDirectory,
    before,
    supplementaryBefore,
    adrPath,
    diagramPath,
    adrBytes,
    diagramBytes,
    vault: join(root, "vault"),
    phaseMs,
  };
}

async function expectFixtureInventories(fixture, label) {
  const started = performance.now();
  await expectInventory(fixture.architecture, fixture.before, label);
  await expectInventory(
    fixture.supplementaryDirectory,
    fixture.supplementaryBefore,
    `${label}: included files`,
  );
  return performance.now() - started;
}

async function withSilentStdout(action) {
  const stdout = vi
    .spyOn(process.stdout, "write")
    .mockImplementation(() => true);
  try {
    return await action();
  } finally {
    stdout.mockRestore();
  }
}

function stubConfluenceApi(pages) {
  vi.stubGlobal("fetch", async (input, init = {}) => {
    const url = new URL(input);
    expect(url.origin).toBe("https://example.atlassian.net");
    const method = init.method ?? "GET";
    if (url.pathname.endsWith("/api/v2/pages/parent"))
      return json({
        id: "parent",
        title: "Architecture",
        spaceId: "space",
        version: { number: 1 },
      });
    if (url.pathname.endsWith("/api/v2/pages") && method === "POST") {
      const body = JSON.parse(init.body);
      const id = String(pages.size + 1);
      const page = {
        id,
        title: body.title,
        spaceId: body.spaceId,
        status: "current",
        version: { number: 1 },
        body: { storage: { value: body.body.value } },
      };
      pages.set(id, page);
      return json({ id });
    }
    const page = pages.get(url.pathname.split("/").at(-1));
    if (page && method === "PUT") {
      const body = JSON.parse(init.body);
      page.body.storage.value = body.body.value;
      page.version.number = body.version.number;
      return json(page);
    }
    return page ? json(page) : json({ message: "missing" }, 404);
  });
}

function reportPhaseTimings(caseName, timings) {
  const formatted = Object.entries(timings)
    .map(([phase, milliseconds]) => `${phase}=${milliseconds.toFixed(1)}ms`)
    .join(" ");
  process.stderr.write(`[export-upgrade:${caseName}] ${formatted}\n`);
}

async function seedUpgradeFixture(root) {
  const docs = join(root, "docs/architecture");
  await mkdir(docs, { recursive: true });
  await writeFile(
    join(docs, "README.md"),
    "# Upgrade fixture\n\n[Decision](09-architecture-decisions/ADR-0042-preserved.md)\n\n[Diagram](08-crosscutting-concepts/diagram-gallery.md)\n",
  );
  const names = [
    "introduction-and-goals",
    "constraints",
    "context-and-scope",
    "solution-strategy",
    "building-block-view",
    "runtime-view",
    "deployment-view",
    "crosscutting-concepts",
    "architecture-decisions",
    "quality-requirements",
    "risks-and-technical-debt",
    "glossary",
  ];
  await Promise.all(
    names.map(async (name, index) => {
      const number = String(index + 1).padStart(2, "0");
      const title = name.replaceAll("-", " ");
      const directory = join(docs, `${number}-${name}`);
      await mkdir(directory, { recursive: true });
      await writeFile(
        join(directory, "README.md"),
        `---\ntitle: ${title}\narc42-section: "${number}"\ndescription: Upgrade compatibility fixture.\n---\n\n# ${title}\n\nFixture section ${number}.\n`,
      );
    }),
  );
  await writeFile(
    join(docs, "01-introduction-and-goals/README.md"),
    `---\ntitle: introduction and goals\narc42-section: "01"\ndescription: Upgrade compatibility fixture.\n---\n\n# Introduction and goals\n\n[Decision heading](../09-architecture-decisions/ADR-0042-preserved.md#decision-record)\n\n[Diagram source](../08-crosscutting-concepts/diagram-gallery.md#diagram-source)\n`,
  );
  await writeFile(
    join(docs, "08-crosscutting-concepts/diagram-gallery.md"),
    "# Diagram gallery\n\n```mermaid\nflowchart LR\n  A[Fixture Mermaid] --> B[Published]\n```\n",
  );
  await writeFile(
    join(docs, "09-architecture-decisions/ADR-0042-preserved.md"),
    "# ADR 0042: Preserve the route\n\nStatus: Proposed\n\nThe authored decision remains unchanged.\n",
  );
}

async function seedIncludedLinks(directory) {
  const hashDirectory = join(directory, "a#b");
  const percentDirectory = join(directory, "literal%2F");
  await Promise.all([
    mkdir(hashDirectory, { recursive: true }),
    mkdir(percentDirectory, { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(hashDirectory, "starting-note.md"),
      "# Hash path\n\n[Relative to hash target](target.md#hash-heading)\n\n[Root-relative to percent target](/docs/extra/literal%252F/target.md#root-heading)\n",
    ),
    writeFile(join(hashDirectory, "target.md"), "# Hash target\n"),
    writeFile(
      join(percentDirectory, "starting-note.md"),
      "# Percent path\n\n[Relative to percent target](target.md#percent-heading)\n",
    ),
    writeFile(join(percentDirectory, "target.md"), "# Percent target\n"),
  ]);
}

async function markdownInventory(root) {
  const files = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = files
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => {
      const parent = relative(root, entry.parentPath);
      return parent ? `${parent}/${entry.name}` : entry.name;
    })
    .sort();
  return new Map(
    await Promise.all(
      paths.map(async (path) => [path, await readFile(join(root, path))]),
    ),
  );
}

async function expectInventory(root, expected, label) {
  const actual = await markdownInventory(root);
  expect([...actual.keys()], label).toEqual([...expected.keys()]);
  for (const [path, bytes] of expected)
    expect(actual.get(path), `${label}: ${path}`).toEqual(bytes);
}

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}
