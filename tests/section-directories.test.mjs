import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, posix, resolve, sep, win32 } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isOutsideRoot,
  loadDocs,
} from "../packages/cli/src/arc42-site/loadDocs.mjs";
import { loadProjectScope } from "../packages/cli/src/architecture-artifacts/graph.mjs";
import {
  buildNavigationTree,
  humanizeSegment,
} from "../packages/cli/src/arc42-site/shell.mjs";
import { runValidate } from "../packages/cli/src/bin/validate.mjs";

const loadProjectScopeCalls = vi.hoisted(() => vi.fn());
vi.mock(
  "../packages/cli/src/architecture-artifacts/graph.mjs",
  async (importOriginal) => {
    const graph = await importOriginal();
    return {
      ...graph,
      loadProjectScope: async (...args) => {
        loadProjectScopeCalls(...args);
        return graph.loadProjectScope(...args);
      },
    };
  },
);

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const productShapeCliPath = require.resolve("@prodshape/cli/dist/bin.js");
const temporaryDirectories = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("architecture section directories", () => {
  it("checks normalized and native Windows paths with their own separators", () => {
    const requestedPath = win32
      .relative("C:\\work\\project", "C:\\work\\outside\\architecture")
      .split(win32.sep)
      .join("/");
    const physicalPath = win32.relative(
      "C:\\work\\project",
      "C:\\work\\outside\\architecture",
    );

    expect(isOutsideRoot(requestedPath, posix)).toBe(true);
    expect(isOutsideRoot(physicalPath, win32)).toBe(true);
    expect(isOutsideRoot("docs/architecture", posix)).toBe(false);
  });

  it("loads all twelve canonical sections and supporting documents", async () => {
    const fixture = await makeFixture({ supporting: true });
    const docs = await loadDocs(fixture.docsDir);

    expect(docs.sections).toHaveLength(12);
    expect(docs.sections.map(({ number }) => number)).toEqual(
      Array.from({ length: 12 }, (_, index) =>
        String(index + 1).padStart(2, "0"),
      ),
    );
    expect(docs.sections[0].file).toBe("01-introduction-and-goals/README.md");
    expect(docs.sections[0].supporting).toMatchObject([
      {
        file: "01-introduction-and-goals/supporting-document.md",
        relativeFile: "supporting-document.md",
        route: "#/section/01/supporting-document",
        title: "Supporting architecture material",
      },
    ]);
    expect(docs.sections[8].supporting).toMatchObject([
      {
        file: "09-architecture-decisions/platform/ADR-0001-use-sqlite.md",
        route: "#/section/09/platform/ADR-0001-use-sqlite",
        title: "ADR-0001: Use SQLite for local session state",
      },
    ]);
  });

  it("loads the canonical project scope only once when it already selects the reader root", async () => {
    const fixture = await makeFixture();
    loadProjectScopeCalls.mockClear();

    await loadDocs(fixture.docsDir, { root: fixture.root });

    expect(loadProjectScopeCalls).toHaveBeenCalledTimes(1);
    expect(loadProjectScopeCalls).toHaveBeenCalledWith(fixture.root, {
      readerDocsDir: fixture.docsDir,
    });
  });

  it("keeps canonical reader paths relative to a symlinked project root", async () => {
    const fixture = await makeFixture();
    const aliasContainer = await mkdtemp(
      join(tmpdir(), "arcshape-reader-alias-"),
    );
    temporaryDirectories.push(aliasContainer);
    const aliasParent = join(aliasContainer, "parent");
    await symlink(
      dirname(fixture.root),
      aliasParent,
      process.platform === "win32" ? "junction" : "dir",
    );
    const aliasRoot = join(aliasParent, fixture.root.split(sep).at(-1));
    const aliasDocs = join(aliasRoot, "docs", "architecture");
    loadProjectScopeCalls.mockClear();

    const docs = await loadDocs(aliasDocs, { root: fixture.root });

    expect(docs.sections).toHaveLength(12);
    expect(loadProjectScopeCalls).toHaveBeenCalledTimes(1);

    const aliasRootDocs = await loadDocs(aliasDocs, { root: aliasRoot });
    expect(aliasRootDocs.sections).toHaveLength(12);

    const customDocs = join(aliasRoot, "custom-architecture");
    await cp(fixture.docsDir, customDocs, { recursive: true });
    const selectedCustomDocs = await loadDocs(customDocs, {
      root: fixture.root,
    });
    expect(selectedCustomDocs.sections).toHaveLength(12);

    const scope = await loadProjectScope(fixture.root);
    loadProjectScopeCalls.mockClear();
    const scopedDocs = await loadDocs(aliasDocs, {
      root: fixture.root,
      scope,
    });
    expect(scopedDocs.sections).toHaveLength(12);
    expect(loadProjectScopeCalls).not.toHaveBeenCalled();
    await expect(
      loadDocs(customDocs, { root: fixture.root, scope }),
    ).rejects.toThrow("no README.md found");
  });

  it("retains the configured logical role for a symlinked architecture root", async () => {
    const fixture = await makeFixture();
    const architectureTarget = join(fixture.root, "architecture-target");
    await cp(fixture.docsDir, architectureTarget, { recursive: true });
    await rm(fixture.docsDir, { recursive: true });
    await symlink(
      architectureTarget,
      fixture.docsDir,
      process.platform === "win32" ? "junction" : "dir",
    );
    await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
    await writeFile(
      join(fixture.root, ".arcshape", "config.yaml"),
      "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [openspec]\n",
    );

    const docs = await loadDocs(fixture.docsDir, { root: fixture.root });

    expect(docs.sections).toHaveLength(12);
    expect(docs.readme.title).toBe("Architecture Documentation");
  });

  // Multiple full-root loads need cross-platform CI headroom; this is not an SLO sample.
  it("loads an explicit example reader root as the selected source scope", async () => {
    const docsDir = join(packageRoot, "examples", "starwars-deathstar", "en");
    loadProjectScopeCalls.mockClear();

    const docs = await loadDocs(docsDir, { root: packageRoot });

    expect(loadProjectScopeCalls).toHaveBeenCalledTimes(1);
    expect(loadProjectScopeCalls).toHaveBeenLastCalledWith(packageRoot, {
      readerDocsDir: docsDir,
    });
    expect(docs.sections).toHaveLength(12);
    expect(docs.readme.title).toBe("Death Star architecture overview");
  }, 20_000);

  it("indexes a typed supporting artifact under its canonical section", async () => {
    const fixture = await makeFixture();
    const artifactPath = join(
      fixture.docsDir,
      "01-introduction-and-goals",
      "system-context.md",
    );
    await writeFile(
      artifactPath,
      '---\nid: system-context\ntype: context-definition\ntitle: System context\nsummary: System context summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: System boundary\n---\n# System context\n',
    );
    const docs = await loadDocs(fixture.docsDir);
    expect(docs.sections[0].supporting).toContainEqual(
      expect.objectContaining({
        file: "01-introduction-and-goals/system-context.md",
        section: "01",
        artifact: expect.objectContaining({ id: "system-context" }),
      }),
    );
  });

  it("keeps legacy ADR id frontmatter as supporting prose", async () => {
    const fixture = await makeFixture();
    const adrPath = join(
      fixture.docsDir,
      "09-architecture-decisions",
      "ADR-0001-legacy.md",
    );
    await writeFile(
      adrPath,
      '---\nid: ADR-0001\ntitle: Legacy decision\nstatus: Accepted\ndate: "2026-10-21"\n---\n# Legacy decision\n',
    );
    const docs = await loadDocs(fixture.docsDir);
    expect(docs.sections[8].supporting).toContainEqual(
      expect.objectContaining({
        file: "09-architecture-decisions/ADR-0001-legacy.md",
        body: "# Legacy decision\n",
      }),
    );
  });

  it("honors graph exclusions when loading supporting prose and proposal folders", async () => {
    const fixture = await makeFixture();
    const section = join(fixture.docsDir, "01-introduction-and-goals");
    await mkdir(join(fixture.docsDir, "proposals"), { recursive: true });
    await writeFile(join(fixture.docsDir, "proposals", "draft.md"), "Draft");
    await writeFile(join(section, "private.md"), "Private supporting text");
    await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
    await writeFile(
      join(fixture.root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nexclusions:\n  - docs/architecture/01-introduction-and-goals/private.md\n",
    );

    const docs = await loadDocs(fixture.docsDir);
    expect(docs.sections[0].supporting.map(({ file }) => file)).not.toContain(
      "01-introduction-and-goals/private.md",
    );
  });

  it("uses configured inventory for custom-root readers and lifecycle selection", async () => {
    const fixture = await makeFixture();
    const customDocs = join(fixture.root, "nested", "content", "architecture");
    await cp(fixture.docsDir, customDocs, { recursive: true });
    const section = join(customDocs, "01-introduction-and-goals");
    await writeFile(join(section, "private.md"), "Private content");
    await writeFile(
      join(section, "current.md"),
      '---\nid: custom-current\ntype: context-definition\ntitle: Current\nsummary: Current\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Current\n---\nCurrent body\n',
    );
    await writeFile(
      join(section, "proposal.md"),
      '---\nid: custom-proposal\ntype: context-definition\ntitle: Proposal\nsummary: Proposal\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: Proposal\n---\nProposal body\n',
    );
    await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
    await writeFile(
      join(fixture.root, ".arcshape/config.yaml"),
      [
        "schema: arcshape/v1",
        "architecture-roots: [nested/content/architecture]",
        "consumer-roots: [nested/content]",
        "exclusions:",
        "  - nested/content/architecture/01-introduction-and-goals/private.md",
        "",
      ].join("\n"),
    );

    const current = await loadDocs(customDocs, { root: fixture.root });
    expect(current.sections[0].supporting.map(({ file }) => file)).toContain(
      "01-introduction-and-goals/current.md",
    );
    expect(
      current.sections[0].supporting.map(({ file }) => file),
    ).not.toContain("01-introduction-and-goals/private.md");
    expect(
      current.sections[0].supporting.map(({ file }) => file),
    ).not.toContain("01-introduction-and-goals/proposal.md");

    const proposed = await loadDocs(customDocs, {
      root: fixture.root,
      statuses: ["proposed"],
    });
    expect(proposed.sections[0].supporting.map(({ file }) => file)).toContain(
      "01-introduction-and-goals/proposal.md",
    );
    expect(
      proposed.sections[0].supporting.map(({ file }) => file),
    ).not.toContain("01-introduction-and-goals/current.md");
  });

  it("does not publish a typed unit discovered only through a consumer root", async () => {
    const fixture = await makeFixture();
    const typedPath = join(
      fixture.docsDir,
      "01-introduction-and-goals",
      "consumer-only.md",
    );
    await writeFile(
      typedPath,
      '---\nid: consumer-only\ntype: context-definition\ntitle: Consumer only\nsummary: Consumer only\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Not architecture input\n---\nConsumer body\n',
    );
    await mkdir(join(fixture.root, "design"), { recursive: true });
    await writeFile(join(fixture.root, "design", "note.md"), "Design scope\n");
    await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
    await writeFile(
      join(fixture.root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\narchitecture-roots: [design]\nconsumer-roots: [docs]\n",
    );

    const { compileArchitectureGraph } =
      await import("../packages/cli/src/architecture-artifacts/graph.mjs");
    const graph = await compileArchitectureGraph(fixture.root);
    expect(graph.diagnostics).toEqual([]);
    expect(graph.graph.nodes.map(({ localId }) => localId)).not.toContain(
      "consumer-only",
    );
    expect(graph.graph.inventory).toContainEqual(
      expect.objectContaining({
        path: "docs/architecture/01-introduction-and-goals/consumer-only.md",
        roles: ["consumer"],
      }),
    );

    await expect(
      loadDocs(fixture.docsDir, { root: fixture.root }),
    ).rejects.toThrow("no README.md found");
  });

  it("reports typed artifacts outside supported reader layouts", async () => {
    const fixture = await makeFixture();
    const unsupported = join(fixture.docsDir, "appendix", "typed-source.md");
    await mkdir(dirname(unsupported), { recursive: true });
    await writeFile(
      unsupported,
      '---\nid: unsupported\ntype: context-definition\ntitle: Unsupported\nsummary: Unsupported\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Unsupported\n---\n',
    );

    await expect(loadDocs(fixture.docsDir)).rejects.toThrow(
      "docs/architecture/appendix/typed-source.md: typed source is in the shared inventory but is not supported by this reader layout",
    );
  });

  it("builds a deterministic hierarchy from supporting-document paths", () => {
    const tree = buildNavigationTree([
      { relativeFile: "api/10-overview.md", title: "Overview" },
      { relativeFile: "api/README.md", title: "API" },
      { relativeFile: "api/sql/2-query.md", title: "Query" },
      { relativeFile: "api/sql/README.md", title: "SQL" },
      { relativeFile: "api/adr/1-decision.md", title: "Decision" },
      { relativeFile: "flat.md", title: "Flat page" },
    ]);

    expect(humanizeSegment("api-reference")).toBe("API Reference");
    expect(
      tree.map((node) =>
        node.kind === "page" ? node.document.title : node.label,
      ),
    ).toEqual(["Flat page", "API"]);
    expect(tree[1]).toMatchObject({
      kind: "folder",
      label: "API",
      page: { title: "API" },
    });
    expect(
      tree[1].children.map((node) =>
        node.kind === "page" ? node.document.title : node.label,
      ),
    ).toEqual(["Overview", "ADR", "SQL"]);
    expect(tree[1].children[2]).toMatchObject({
      kind: "folder",
      label: "SQL",
      page: { title: "SQL" },
      children: [{ kind: "page", document: { title: "Query" } }],
    });
  });

  it("validates canonical links and citations, including supporting Markdown", async () => {
    const fixture = await makeFixture({ supporting: true, model: true });
    const result = await runValidate(
      ["--docs", fixture.docsDir, "--links", "--citations", "--format", "json"],
      { cwd: fixture.root, productShapeCliPath },
    );

    expect(result.exitCode).toBe(0);
    expect(result.result).toMatchObject({
      valid: true,
      sections: 12,
      productCitations: {
        status: "verified",
        summary: { total: 1, current: 1, errors: 0 },
      },
    });
  }, 15_000);

  it.each([
    [
      "missing section",
      async (docsDir) =>
        rm(join(docsDir, "01-introduction-and-goals"), { recursive: true }),
      "required arc42 section 01 is missing",
    ],
    [
      "duplicate section",
      async (docsDir) =>
        cp(
          join(docsDir, "01-introduction-and-goals"),
          join(docsDir, "01-duplicate"),
          { recursive: true },
        ),
      "duplicate section number 01",
    ],
    [
      "invalid section frontmatter",
      async (docsDir) =>
        writeFile(
          join(docsDir, "02-constraints/README.md"),
          '---\ntitle: Constraints\narc42-section: "02"\n---\n# Constraints\n',
        ),
      '02-constraints/README.md: missing required frontmatter key "description"',
    ],
    [
      "supporting section frontmatter",
      async (docsDir) =>
        writeFile(
          join(docsDir, "01-introduction-and-goals/supporting.md"),
          '---\narc42-section: "02"\n---\n# Misplaced section\n',
        ),
      "01-introduction-and-goals/supporting.md: supporting documents cannot carry arc42-section",
    ],
    [
      "invalid section directory",
      async (docsDir) =>
        cp(
          join(docsDir, "01-introduction-and-goals"),
          join(docsDir, "01-Invalid_Name"),
          { recursive: true },
        ),
      "01-Invalid_Name: invalid section directory name",
    ],
    [
      "invalid root Markdown",
      async (docsDir) =>
        writeFile(join(docsDir, "notes.md"), "# Unowned notes\n"),
      "notes.md: unexpected root-level Markdown file",
    ],
  ])("reports %s deterministically", async (_label, mutate, expected) => {
    const fixture = await makeFixture();
    await mutate(fixture.docsDir);
    const result = await runValidate(
      ["--docs", fixture.docsDir, "--format", "json"],
      {
        cwd: fixture.root,
      },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.valid).toBe(false);
    expect(result.result.diagnostics.join("\n")).toContain(expected);
  });

  it("rejects arc42-section frontmatter on the navigation README", async () => {
    const fixture = await makeFixture();
    await writeFile(
      join(fixture.docsDir, "README.md"),
      '---\narc42-section: "01"\n---\n# Navigation\n',
    );
    const result = await runValidate(
      ["--docs", fixture.docsDir, "--format", "json"],
      {
        cwd: fixture.root,
      },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.diagnostics.join("\n")).toContain(
      "README.md: README must not carry arc42-section",
    );
  });

  it("keeps the legacy flat layout valid during migration", async () => {
    const fixture = await makeFixture({ layout: "legacy" });
    const result = await runValidate(
      ["--docs", fixture.docsDir, "--links", "--citations", "--format", "json"],
      { cwd: fixture.root },
    );

    expect(result.exitCode).toBe(0);
    expect(result.result).toMatchObject({ valid: true, sections: 12 });
  });

  it("builds stable supporting-document routes and source links", async () => {
    const fixture = await makeFixture({ supporting: true });
    const output = join(fixture.root, "reader", "index.html");
    const { spawnSync } = await import("node:child_process");
    const result = spawnSync(
      process.execPath,
      [
        join(packageRoot, "packages/cli/src/bin/arcshape.mjs"),
        "site",
        "build",
        "--docs",
        fixture.docsDir,
        "--out",
        output,
        "--source-ref",
        "fixture",
      ],
      { cwd: fixture.root, encoding: "utf8" },
    );

    expect(result.status, result.stderr || result.stdout).toBe(0);
    const html = await readFile(output, "utf8");
    for (const number of Array.from({ length: 12 }, (_, index) =>
      String(index + 1).padStart(2, "0"),
    ))
      expect(html).toContain(`href="#/section/${number}"`);
    expect(html).toContain("#/section/01/supporting-document");
    expect(html).toContain("#/section/09/platform/ADR-0001-use-sqlite");
    expect(html).toContain("ADR-0001: Use SQLite for local session state");
    expect(html).not.toContain("status: Proposed");
    expect(html).toContain("Supporting architecture material");
    expect(html).toContain('data-folder-path="platform"');
    expect(html).toContain(
      'data-relative-file="platform/ADR-0001-use-sqlite.md"',
    );
    expect(html).toContain('"breadcrumbs":[{"label":"Platform"}');
  }, 60_000);
});

async function makeFixture({
  layout = "canonical",
  supporting = false,
  model = false,
} = {}) {
  const root = await mkdtemp(join(tmpdir(), "arcshape-section-directories-"));
  temporaryDirectories.push(root);
  const docsDir = join(root, "docs", "architecture");
  await cp(join(packageRoot, "packages/cli/assets/architecture"), docsDir, {
    recursive: true,
  });
  await mkdir(join(root, "docs", "adr"), { recursive: true });
  await writeFile(join(root, "docs", "adr", "README.md"), "# ADRs\n");

  if (layout === "legacy") {
    for (const entry of await readdir(docsDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || !/^\d{2}-/.test(entry.name)) continue;
      const source = join(docsDir, entry.name, "README.md");
      const content = (await readFile(source, "utf8")).replaceAll(
        "../../adr/README.md",
        "../adr/README.md",
      );
      await writeFile(join(docsDir, `${entry.name}.md`), content);
      await rm(join(docsDir, entry.name), { recursive: true });
    }
    const readme = await readFile(join(docsDir, "README.md"), "utf8");
    await writeFile(
      join(docsDir, "README.md"),
      readme.replaceAll(/(\d{2}-[^)]+)\/README\.md/g, "$1.md"),
    );
  }

  if (supporting) {
    const sectionDir = join(docsDir, "01-introduction-and-goals");
    const support = join(sectionDir, "supporting-document.md");
    const artifact =
      "docs/product/model/requirements/functional/fr-arc42-documentation.md";
    await writeFile(
      support,
      `# Supporting architecture material\n\n[Constraints](../02-constraints/README.md)\n\n<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:DIGEST" -->\n`,
    );
    const sectionReadme = join(sectionDir, "README.md");
    await writeFile(
      sectionReadme,
      `${await readFile(sectionReadme, "utf8")}\n[Supporting material](supporting-document.md)\n`,
    );
    if (model) {
      await cp(
        join(packageRoot, "docs/product/model"),
        join(root, "docs/product/model"),
        { recursive: true },
      );
      await cp(join(packageRoot, ".product"), join(root, ".product"), {
        recursive: true,
      });
      const digest = createHash("sha256")
        .update(await readFile(join(root, artifact)))
        .digest("hex");
      await writeFile(
        support,
        (await readFile(support, "utf8")).replace("DIGEST", digest),
      );
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape", "config.yaml"),
        "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
      );
    }

    const adrDirectory = join(docsDir, "09-architecture-decisions", "platform");
    await mkdir(adrDirectory, { recursive: true });
    await writeFile(
      join(adrDirectory, "ADR-0001-use-sqlite.md"),
      '---\ntitle: "ADR-0001: Use SQLite for local session state"\nstatus: Proposed\n---\n# ADR-0001: Use SQLite for local session state\n',
    );
    const decisionsReadme = join(
      docsDir,
      "09-architecture-decisions",
      "README.md",
    );
    await writeFile(
      decisionsReadme,
      `${await readFile(decisionsReadme, "utf8")}\n[ADR-0001](platform/ADR-0001-use-sqlite.md)\n`,
    );
  }
  return { root, docsDir };
}
