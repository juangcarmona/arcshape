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
  it("preserves ADR, Mermaid and navigation mappings after applying the real profile upgrade", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-141-upgrade-export-"));
    roots.push(root);
    await seedUpgradeFixture(root);

    const architecture = join(root, "docs/architecture");
    const before = await markdownInventory(architecture);
    const supplementaryDirectory = join(root, "docs/extra");
    await seedIncludedLinks(supplementaryDirectory);
    const supplementaryBefore = await markdownInventory(supplementaryDirectory);
    const originalConfig = "schema: arcshape/v1\n# adopter comment\n";
    const configPath = join(root, ".arcshape/config.yaml");
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(configPath, originalConfig);

    const planReport = await runUpgrade(
      ["--dry-run", "--section-profile", "01,05,08,09", "--format", "json"],
      { cwd: root, emit: false },
    );
    expect(planReport).toMatchObject({ exitCode: 0, status: "ready" });
    expect(planReport.plan.operations.map(({ id }) => id)).toEqual([
      "append-section-profile/v1",
    ]);
    expect(await readFile(configPath, "utf8")).toBe(originalConfig);
    await expectInventory(architecture, before, "after dry-run");

    const planPath = join(root, "profile-upgrade.json");
    await writeFile(planPath, `${JSON.stringify(planReport.plan)}\n`);
    const applied = await runUpgrade(["--apply", planPath], {
      cwd: root,
      emit: false,
    });
    expect(applied).toMatchObject({ exitCode: 0, status: "applied" });
    expect(await readFile(configPath, "utf8")).toBe(
      `${originalConfig}section-profile: ["01","05","08","09"]\n`,
    );
    await expectInventory(architecture, before, "after upgrade apply");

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

    process.chdir(root);
    const stdout = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    try {
      const vault = join(root, "vault");
      await mkdir(vault);
      const obsidian = await runSync([
        "obsidian",
        "--vault",
        vault,
        "--path",
        "Architecture/UpgradeFixture",
      ]);
      expect(obsidian.exitCode).toBe(0);
      expect(obsidian.result.created.length).toBeGreaterThan(0);
      const vaultRoot = join(vault, "Architecture/UpgradeFixture");
      expect(await readFile(join(vaultRoot, adrPath))).toEqual(adrBytes);
      expect(await readFile(join(vaultRoot, diagramPath))).toEqual(
        diagramBytes,
      );
      expect(
        await readFile(
          join(vaultRoot, "01-introduction-and-goals/README.md"),
          "utf8",
        ),
      ).toContain(
        "../08-crosscutting-concepts/diagram-gallery.md#diagram-source",
      );
      expect(
        await readFile(
          join(vaultRoot, "01-introduction-and-goals/README.md"),
          "utf8",
        ),
      ).toContain(
        "../09-architecture-decisions/ADR-0042-preserved.md#decision-record",
      );
      expect(
        await readFile(join(vaultRoot, "_arcshape-provenance.md"), "utf8"),
      ).toContain("does not implement qualified ArcShape Explorer routes");

      const confluencePages = new Map();
      confluencePages.set("single", {
        id: "single",
        title: "Single-page architecture",
        spaceId: "space",
        status: "current",
        version: { number: 1 },
        body: { storage: { value: "<p></p>" } },
      });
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
          const id = String(confluencePages.size + 1);
          const page = {
            id,
            title: body.title,
            spaceId: body.spaceId,
            status: "current",
            version: { number: 1 },
            body: { storage: { value: body.body.value } },
          };
          confluencePages.set(id, page);
          return json({ id });
        }
        const page = confluencePages.get(url.pathname.split("/").at(-1));
        if (page && method === "PUT") {
          const body = JSON.parse(init.body);
          page.body.storage.value = body.body.value;
          page.version.number = body.version.number;
          return json(page);
        }
        return page ? json(page) : json({ message: "missing" }, 404);
      });
      process.env.CONFLUENCE_EMAIL = "fixture@example.invalid";
      process.env.CONFLUENCE_API_TOKEN = "local-only-token";
      const singlePage = await runSync([
        "confluence",
        "--base-url",
        "https://example.atlassian.net/wiki",
        "--page-id",
        "single",
      ]);
      expect(singlePage.exitCode).toBe(0);
      const singleHtml = confluencePages.get("single").body.storage.value;
      expect(singleHtml).toContain(
        '<a href="../09-architecture-decisions/ADR-0042-preserved.md#decision-record">Decision heading</a>',
      );
      expect(singleHtml).toContain(
        '<a href="../08-crosscutting-concepts/diagram-gallery.md#diagram-source">Diagram source</a>',
      );
      expect(singleHtml).toContain(
        "Single-page Confluence preserves authored file-relative links and heading fragments",
      );
      expect(singleHtml).toContain(
        "External exports do not implement qualified ArcShape Explorer artifact routes",
      );

      const confluence = await runSync([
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
      ]);
      expect(confluence.exitCode).toBe(0);
      expect(
        confluence.outcomes.some(
          (outcome) => outcome.source === `docs/architecture/${adrPath}`,
        ),
      ).toBe(true);
      expect(
        confluence.outcomes.some(
          (outcome) => outcome.source === `docs/architecture/${diagramPath}`,
        ),
      ).toBe(true);
      const includedSourceOutcome = confluence.outcomes.find(
        (outcome) => outcome.source === "docs/extra/a#b/starting-note.md",
      );
      const hashTargetOutcome = confluence.outcomes.find(
        (outcome) => outcome.source === "docs/extra/a#b/target.md",
      );
      const percentSourceOutcome = confluence.outcomes.find(
        (outcome) =>
          outcome.source === "docs/extra/literal%2F/starting-note.md",
      );
      const percentTargetOutcome = confluence.outcomes.find(
        (outcome) => outcome.source === "docs/extra/literal%2F/target.md",
      );
      expect(includedSourceOutcome?.pageId).toBeTruthy();
      expect(hashTargetOutcome?.pageId).toBeTruthy();
      expect(percentSourceOutcome?.pageId).toBeTruthy();
      expect(percentTargetOutcome?.pageId).toBeTruthy();
      const includedHtml = confluencePages.get(includedSourceOutcome.pageId)
        .body.storage.value;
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
      const adrOutcome = confluence.outcomes.find(
        (outcome) => outcome.source === `docs/architecture/${adrPath}`,
      );
      const diagramOutcome = confluence.outcomes.find(
        (outcome) => outcome.source === `docs/architecture/${diagramPath}`,
      );
      const introductionOutcome = confluence.outcomes.find(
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
      expect(
        pageBodies.some((body) => body.includes("ADR-0042-preserved")),
      ).toBe(true);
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
      await expectInventory(architecture, before, "after both exports");
      await expectInventory(
        supplementaryDirectory,
        supplementaryBefore,
        "after included-directory export",
      );
    } finally {
      stdout.mockRestore();
    }
  }, 30_000);
});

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
