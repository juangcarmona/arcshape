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
import { performance } from "node:perf_hooks";
import { dirname, join, posix, resolve, sep, win32 } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, onTestFailed, vi } from "vitest";
import {
  isOutsideRoot,
  loadDocs,
} from "../packages/cli/src/arc42-site/loadDocs.mjs";
import {
  compileArchitectureGraph,
  loadProjectScope,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";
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
let sectionDirectoryDiagnostic = null;

afterEach(async () => {
  const diagnostic = sectionDirectoryDiagnostic;
  const cleanupStartedAt = performance.now();
  if (diagnostic) {
    diagnostic.failureReport = {
      test: diagnostic.test,
      completedPhases: [...diagnostic.completedPhases],
      phaseAtFailure: diagnostic.phaseAtFailure,
      phaseElapsedAtFailureMs:
        diagnostic.phaseElapsedAtFailureMs ??
        (diagnostic.phaseStartedAt === null
          ? null
          : Math.round(cleanupStartedAt - diagnostic.phaseStartedAt)),
    };
  }
  let cleanupFailed = false;
  try {
    await Promise.all(
      temporaryDirectories
        .splice(0)
        .map((directory) => rm(directory, { recursive: true, force: true })),
    );
  } catch (error) {
    cleanupFailed = true;
    throw error;
  } finally {
    if (diagnostic) {
      diagnostic.failureReport.fixtureCleanupMs = Math.round(
        performance.now() - cleanupStartedAt,
      );
      diagnostic.failureReport.fixtureCleanupFailed = cleanupFailed;
    }
    sectionDirectoryDiagnostic = null;
  }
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

  it("returns the validation report without output for API callers", async () => {
    const fixture = await makeFixture();
    const result = await runValidate([], {
      cwd: fixture.root,
      emit: false,
    });

    expect(result.exitCode).toBe(0);
    expect(result.result.schemaVersion).toBe("arcshape/validation-v1");
    expect(result.result.checks.sourceSnapshot.status).toBe("verified");
  });

  it.each([
    ["unknown option", ["--unknown"], "Unknown validate option: --unknown"],
    [
      "unsupported format",
      ["--format", "yaml"],
      "--format must be text or json",
    ],
    ["missing option value", ["--proposal"], "--proposal requires a value"],
  ])("returns invocation exit code 2 for %s", async (_case, args, message) => {
    const fixture = await makeFixture();
    const result = await runValidate(args, {
      cwd: fixture.root,
      emit: false,
    });

    expect(result.exitCode, _case).toBe(2);
    expect(result.result).toMatchObject({
      valid: false,
      diagnostics: [message],
    });
  });

  it("maps an absolute symlink reader back to canonical typed bindings", async () => {
    const fixture = await makeFixture();
    const aliasRoot = await mkdtemp(join(tmpdir(), "arcshape-reader-alias-"));
    temporaryDirectories.push(aliasRoot);
    const aliasDocs = join(aliasRoot, "docs", "architecture");
    await mkdir(dirname(aliasDocs), { recursive: true });
    await symlink(fixture.docsDir, aliasDocs, "dir");
    await writeFile(
      join(fixture.docsDir, "01-introduction-and-goals", "bound.md"),
      [
        "---",
        "id: CTX-ALIAS-BOUND",
        "type: context-definition",
        "title: Alias bound context",
        "summary: A binding under an aliased reader path.",
        'arc42-section: "01"',
        "status: current",
        "category: purpose",
        "product-ref:",
        "  provider: productshape",
        "  id: FR-ALIAS-BOUND",
        "---",
        "",
      ].join("\n"),
    );

    const result = await runValidate(["--strict", "--docs", aliasDocs], {
      cwd: fixture.root,
      emit: false,
    });

    expect(result.exitCode).toBe(1);
    expect(result.result.checks.graph).toMatchObject({ status: "verified" });
    expect(result.result.checks.productCitations).toMatchObject({
      status: "not-requested",
      required: true,
      coverage: { typedBindings: 1 },
    });
  });

  it("validates links from the canonical reader root reached through an alias", async () => {
    const fixture = await makeFixture();
    const aliasRoot = await mkdtemp(join(tmpdir(), "arcshape-link-alias-"));
    temporaryDirectories.push(aliasRoot);
    const aliasDocs = join(aliasRoot, "docs", "architecture");
    await mkdir(dirname(aliasDocs), { recursive: true });
    await symlink(fixture.docsDir, aliasDocs, "dir");

    const args = ["--strict", "--links", "--docs", aliasDocs];
    const valid = await runValidate(args, { cwd: fixture.root, emit: false });
    expect(valid.exitCode, JSON.stringify(valid.result.checks.links)).toBe(0);
    expect(valid.result.checks.links.status).toBe("verified");

    const readmePath = join(fixture.docsDir, "README.md");
    await writeFile(
      readmePath,
      `${await readFile(readmePath, "utf8")}\n[Outside](../../../../outside.md)\n`,
    );
    const escaped = await runValidate(args, {
      cwd: fixture.root,
      emit: false,
    });
    expect(escaped.exitCode).toBe(1);
    expect(escaped.result.checks.links.status).toBe("invalid");
    expect(escaped.result.checks.links.diagnostics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "LINK_INVALID",
          message: expect.stringContaining("link escapes the repository"),
        }),
      ]),
    );
  });

  it("preserves the declared section profile while reporting unlisted reader sections", async () => {
    const fixture = await makeFixture();
    await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
    await writeFile(
      join(fixture.root, ".arcshape", "config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01"]\n',
    );

    const result = await runValidate([], { cwd: fixture.root, emit: false });

    expect(result.exitCode).toBe(0);
    expect(result.result.coverage.sections).toMatchObject({
      profileSource: "declared",
      expectedSections: ["01"],
      observedSections: Array.from({ length: 12 }, (_, index) =>
        String(index + 1).padStart(2, "0"),
      ),
      missingSections: [],
      unlistedSections: [
        "02",
        "03",
        "04",
        "05",
        "06",
        "07",
        "08",
        "09",
        "10",
        "11",
        "12",
      ],
    });
  });

  it("loads a declared partial profile without requiring legacy sections", async () => {
    const fixture = await makeFixture();
    const sectionsRoot = fixture.docsDir;
    for (const entry of await readdir(sectionsRoot, { withFileTypes: true })) {
      if (
        entry.isDirectory() &&
        /^\d{2}-/.test(entry.name) &&
        entry.name !== "01-introduction-and-goals"
      )
        await rm(join(sectionsRoot, entry.name), {
          recursive: true,
          force: true,
        });
    }
    await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
    await writeFile(
      join(fixture.root, ".arcshape", "config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01"]\n',
    );
    const result = await runValidate([], { cwd: fixture.root, emit: false });

    expect(result.exitCode, JSON.stringify(result.result.checks)).toBe(0);
    expect(result.result.sections).toBe(1);
    expect(result.result.coverage.sections).toMatchObject({
      profileSource: "declared",
      expectedSections: ["01"],
      observedSections: ["01"],
      missingSections: [],
      unlistedSections: [],
    });
    expect(result.result.coverage.typedArtifacts.nodes).toBe(0);
  });

  it("keeps validator checks truthful with an empty configured architecture source and corrupt cache", async () => {
    const fixture = await makeFixture();
    await mkdir(join(fixture.root, "design"), { recursive: true });
    await writeFile(join(fixture.root, "design", "README.md"), "# Design\n");
    await mkdir(join(fixture.root, ".arcshape", "cache"), {
      recursive: true,
    });
    await writeFile(
      join(fixture.root, ".arcshape", "config.yaml"),
      "schema: arcshape/v1\narchitecture-roots: [design]\nconsumer-roots: [design]\n",
    );
    await writeFile(
      join(fixture.root, ".arcshape", "cache", "index-v2.json"),
      "{corrupt cache",
    );

    const result = await runValidate(["--strict"], {
      cwd: fixture.root,
      emit: false,
    });

    expect(result.exitCode).toBe(1);
    expect(result.result.checks).toMatchObject({
      graph: { status: "verified", coverage: { nodes: 0, edges: 0 } },
      structure: { status: "invalid" },
      nativeCitations: {
        status: "unavailable",
        required: true,
        diagnostics: [
          expect.objectContaining({ code: "CITATION_SCOPE_UNAVAILABLE" }),
        ],
      },
      sourceSnapshot: { status: "verified" },
    });
    expect(result.result.coverage.typedArtifacts).toEqual({
      nodes: 0,
      edges: 0,
    });
  });

  it("reports a stale expected proposal base through runValidate", async () => {
    const fixture = await makeFixture();
    await writeGraphArtifact(
      fixture.root,
      "docs/architecture/01-introduction-and-goals/base.md",
      "CTX-PROPOSAL-BASE",
      "context-definition",
      "01",
      ["category: purpose", "definition: Existing proposal base."],
    );
    const base = await compileArchitectureGraph(fixture.root);
    const baseNode = base.graph.nodes.find(
      ({ id }) => id === "arcshape:CTX-PROPOSAL-BASE",
    );
    const proposalDirectory = join(fixture.root, "docs", "proposals");
    await mkdir(proposalDirectory, { recursive: true });
    await writeFile(
      join(proposalDirectory, "addition.md"),
      nativeArtifact("CTX-PROPOSAL-BASE", "Proposal replacement", "proposed", [
        "replaces:",
        `  id: ${baseNode.id}`,
        `  hash: ${baseNode.sourceDigest}`,
      ]),
    );

    const result = await runValidate(
      [
        "--proposal",
        "docs/proposals",
        "--expect-base",
        `${baseNode.id}=sha256-v1:${"0".repeat(64)}`,
        "--format",
        "json",
      ],
      { cwd: fixture.root, emit: false },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.checks.proposal).toMatchObject({
      status: "invalid",
      required: true,
      diagnostics: [expect.objectContaining({ code: "PROPOSAL_BASE_STALE" })],
    });
  });

  it("reports a proposed interface with an invalid owner kind through runValidate", async () => {
    const fixture = await makeFixture();
    await writeGraphArtifact(
      fixture.root,
      "docs/architecture/01-introduction-and-goals/wrong-owner.md",
      "CTX-WRONG-OWNER",
      "context-definition",
      "01",
      [
        "category: purpose",
        "definition: A context definition cannot own an interface.",
      ],
    );
    const proposalDirectory = join(fixture.root, "docs", "proposals");
    await mkdir(proposalDirectory, { recursive: true });
    await writeFile(
      join(proposalDirectory, "invalid-interface.md"),
      [
        "---",
        "id: IF-INVALID-OWNER",
        "type: interface",
        "title: Invalid owner interface",
        "summary: Interface proposal whose owner has the wrong kind.",
        'arc42-section: "06"',
        "status: proposed",
        "owner: CTX-WRONG-OWNER",
        "interface-contract: A bounded interface contract.",
        "---",
        "",
      ].join("\n"),
    );

    const result = await runValidate(
      ["--proposal", "docs/proposals", "--format", "json"],
      { cwd: fixture.root, emit: false },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.checks.proposal).toMatchObject({
      status: "invalid",
      diagnostics: [
        expect.objectContaining({
          code: "RELATIONSHIP_TARGET_KIND_INVALID",
          file: "docs/proposals/invalid-interface.md",
          field: "owner",
        }),
      ],
    });
  });

  it("reports a cited target removed by a guarded proposal through runValidate", async () => {
    const fixture = await makeFixture();
    const section = join(fixture.docsDir, "01-introduction-and-goals");
    const targetPath = join(section, "removable-target.md");
    await writeFile(
      targetPath,
      nativeArtifact("CTX-REMOVABLE-TARGET", "Removable target"),
    );
    const digest = computeArchitectureDigestV1(await readFile(targetPath));
    await writeFile(
      join(section, "citing-consumer.md"),
      `# Citing consumer\n\n<!-- arcshape:cite id="CTX-REMOVABLE-TARGET" hash="${digest}" -->\n`,
    );
    const base = await compileArchitectureGraph(fixture.root);
    const target = base.graph.nodes.find(
      ({ id }) => id === "arcshape:CTX-REMOVABLE-TARGET",
    );

    const result = await runValidate(
      [
        "--strict",
        "--remove",
        target.id,
        "--expect-base",
        `${target.id}=${target.sourceDigest}`,
      ],
      { cwd: fixture.root, emit: false },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.checks.proposal).toMatchObject({ status: "verified" });
    expect(result.result.checks.proposalCitations).toMatchObject({
      status: "invalid",
      diagnostics: [expect.objectContaining({ code: "TARGET_MISSING" })],
    });
  });

  it.each([
    ["strict, no marker", ["--strict"], false],
    ["strict, marker", ["--strict"], true],
    ["compatibility with citations, no marker", ["--citations"], false],
    ["compatibility with citations, marker", ["--citations"], true],
  ])(
    "fails native validation for invalid UTF-8 consumers in %s",
    async (_cell, args, withMarker) => {
      const fixture = await makeFixture();
      const readme = join(
        fixture.docsDir,
        "01-introduction-and-goals",
        "README.md",
      );
      const original = await readFile(readme);
      const marker = Buffer.from(
        withMarker
          ? '\n<!-- arcshape:cite id="CTX-INVALID" hash="sha256-v1:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" -->\n'
          : "\nNo citation marker here.\n",
      );
      await writeFile(
        readme,
        Buffer.concat([original, marker, Buffer.from([0xff])]),
      );

      const result = await runValidate(args, {
        cwd: fixture.root,
        emit: false,
      });

      expect(result.exitCode).toBe(1);
      expect(result.result.valid).toBe(false);
      expect(result.result.checks.nativeCitations).toMatchObject({
        status: "invalid",
        required: true,
      });
      expect(result.result.checks.nativeCitations.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "CONSUMER_ENCODING_INVALID" }),
        ]),
      );
    },
  );

  it.each([
    [
      "duplicate identity",
      async (root) => {
        const first = "docs/architecture/01-introduction-and-goals/first.md";
        const second = "docs/architecture/02-constraints/second.md";
        await writeGraphArtifact(
          root,
          first,
          "CTX-DUPLICATE",
          "context-definition",
          "01",
          ["category: purpose", "definition: The first duplicate identity."],
        );
        await writeGraphArtifact(
          root,
          second,
          "CTX-DUPLICATE",
          "context-definition",
          "02",
          ["category: purpose", "definition: The second duplicate identity."],
        );
        return ["ARTIFACT_ID_DUPLICATE", second, "id"];
      },
    ],
    [
      "relation endpoint kind",
      async (root) => {
        await writeGraphArtifact(
          root,
          "docs/architecture/01-introduction-and-goals/target.md",
          "CTX-RELATION-TARGET",
          "context-definition",
          "01",
          ["category: purpose", "definition: Not a building block."],
        );
        const source = "docs/architecture/05-building-block-view/child.md";
        await writeGraphArtifact(
          root,
          source,
          "BLK-CHILD",
          "building-block",
          "05",
          [
            "responsibility: Owns a child component.",
            "part-of: CTX-RELATION-TARGET",
          ],
        );
        return ["RELATIONSHIP_TARGET_KIND_INVALID", source, "part-of"];
      },
    ],
    [
      "relation cardinality",
      async (root) => {
        const source = "docs/architecture/06-runtime-view/scenario.md";
        await writeGraphArtifact(
          root,
          source,
          "RUN-EMPTY-INTERFACES",
          "runtime-scenario",
          "06",
          ["uses-interfaces: []"],
        );
        return ["ARTIFACT_FIELD_INVALID", source, "uses-interfaces"];
      },
    ],
    [
      "composition cycle",
      async (root) => {
        const source = "docs/architecture/05-building-block-view/a.md";
        await writeGraphArtifact(
          root,
          source,
          "BLK-A",
          "building-block",
          "05",
          ["responsibility: Owns component A.", "part-of: BLK-B"],
        );
        await writeGraphArtifact(
          root,
          "docs/architecture/05-building-block-view/b.md",
          "BLK-B",
          "building-block",
          "05",
          ["responsibility: Owns component B.", "part-of: BLK-A"],
        );
        return ["COMPOSITION_CYCLE", source, "part-of"];
      },
    ],
    [
      "unsupported contract version",
      async (root) => {
        const source =
          "docs/architecture/01-introduction-and-goals/unsupported.md";
        await writeGraphArtifact(
          root,
          source,
          "CTX-UNSUPPORTED",
          "context-definition",
          "01",
          [
            "category: purpose",
            "definition: Uses an unsupported contract.",
            "schema: arcshape/v9",
          ],
        );
        return ["ARTIFACT_VERSION_UNSUPPORTED", source, "schema"];
      },
    ],
  ])(
    "surfaces located graph errors and fails both policy modes for %s",
    async (_case, setup) => {
      const fixture = await makeFixture();
      const [code, file, field] = await setup(fixture.root);

      for (const [mode, args] of [
        ["compatibility", []],
        ["strict", ["--strict"]],
      ]) {
        const result = await runValidate(args, {
          cwd: fixture.root,
          emit: false,
        });

        expect(result.exitCode, mode).toBe(1);
        expect(result.result.checks.graph.status, mode).toBe("invalid");
        expect(result.result.checks.graph.diagnostics, mode).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              code,
              severity: "error",
              file,
              field,
            }),
          ]),
        );
      }
    },
  );

  it.each([
    ["strict, no marker", ["--strict"], false],
    ["strict, marker", ["--strict"], true],
    ["compatibility with citations, no marker", ["--citations"], false],
    ["compatibility with citations, marker", ["--citations"], true],
  ])(
    "fails proposal citation validation for invalid UTF-8 consumers in %s",
    async (_cell, modeArgs, withMarker) => {
      const fixture = await makeFixture();
      const proposalDirectory = join(fixture.root, "docs", "proposals");
      await mkdir(proposalDirectory, { recursive: true });
      const marker = withMarker
        ? '\n<!-- arcshape:cite id="CTX-INVALID" hash="sha256-v1:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" -->\n'
        : "\nNo citation marker here.\n";
      await writeFile(
        join(proposalDirectory, "invalid.md"),
        Buffer.concat([
          Buffer.from(
            nativeArtifact(
              "CTX-INVALID-PROPOSAL",
              "Invalid UTF-8 proposal",
              "proposed",
            ) + marker,
          ),
          Buffer.from([0xff]),
        ]),
      );

      const result = await runValidate(
        [...modeArgs, "--proposal", "docs/proposals"],
        { cwd: fixture.root, emit: false },
      );

      expect(result.exitCode).toBe(1);
      expect(result.result.checks.nativeCitations).toMatchObject({
        status: "invalid",
        required: true,
      });
      expect(result.result.checks.proposalCitations).toMatchObject({
        status: "invalid",
        required: true,
      });
      expect(result.result.checks.proposalCitations.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "SOURCE_ENCODING_INVALID" }),
        ]),
      );
    },
  );

  it.each([
    ["compatibility, no flags", [], "skipped", "skipped"],
    ["compatibility, links", ["--links"], "verified", "skipped"],
    ["compatibility, citations", ["--citations"], "skipped", "empty"],
    [
      "compatibility, links and citations",
      ["--links", "--citations"],
      "verified",
      "empty",
    ],
    ["strict, no flags", ["--strict"], "verified", "empty"],
    ["strict, links", ["--strict", "--links"], "verified", "empty"],
    ["strict, citations", ["--strict", "--citations"], "verified", "empty"],
    [
      "strict, links and citations",
      ["--strict", "--links", "--citations"],
      "verified",
      "empty",
    ],
  ])(
    "applies the published validation check matrix for %s",
    async (_cell, args, expectedLinks, expectedNative) => {
      const fixture = await makeFixture();
      const result = await runValidate(args, {
        cwd: fixture.root,
        emit: false,
      });

      expect(result.exitCode).toBe(0);
      expect(result.result.checks).toMatchObject({
        graph: { status: "verified" },
        structure: { status: "verified" },
        links: { status: expectedLinks },
        nativeCitations: { status: expectedNative },
        productCitations: { status: "not-applicable" },
      });
    },
    15_000,
  );

  it.each([
    ["current", "verified"],
    ["stale", "stale"],
    ["missing", "invalid"],
    ["malformed", "invalid"],
    ["unsupported", "invalid"],
  ])(
    "maps native %s citations in every applicable policy cell",
    async (state, expectedStatus) => {
      const fixture = await makeFixture();
      const target = join(
        fixture.docsDir,
        "01-introduction-and-goals",
        "citation-target.md",
      );
      await writeFile(
        target,
        [
          "---",
          "id: CTX-CITATION-TARGET",
          "type: context-definition",
          "title: Citation target",
          "summary: A target for native citation status tests.",
          'arc42-section: "01"',
          "status: current",
          "category: purpose",
          "definition: The fixture provides a stable local citation target.",
          "---",
          "",
        ].join("\n"),
      );
      const graph = await compileArchitectureGraph(fixture.root);
      const targetNode = graph.graph.nodes.find(
        ({ id }) => id === "arcshape:CTX-CITATION-TARGET",
      );
      expect(targetNode).toBeDefined();
      const validHash = computeArchitectureDigestV1(await readFile(target));
      const hash =
        state === "stale" ? `sha256-v1:${"0".repeat(64)}` : validHash;
      const marker =
        state === "malformed"
          ? '<!-- arcshape:cite id="CTX-CITATION-TARGET" -->'
          : state === "missing"
            ? `<!-- arcshape:cite id="CTX-NOT-PRESENT" hash="${hash}" -->`
            : state === "unsupported"
              ? `<!-- arcshape:cite id="CTX-CITATION-TARGET" hash="sha256-v99:${"a".repeat(64)}" -->`
              : `<!-- arcshape:cite id="CTX-CITATION-TARGET" hash="${hash}" -->`;
      const readme = join(
        fixture.docsDir,
        "01-introduction-and-goals",
        "README.md",
      );
      await writeFile(readme, `${await readFile(readme, "utf8")}\n${marker}\n`);

      const applicableCells = [
        [
          "compatibility citations",
          ["--citations"],
          state === "stale" ? 0 : state === "current" ? 0 : 1,
        ],
        [
          "compatibility links+citation",
          ["--links", "--citations"],
          state === "stale" ? 0 : state === "current" ? 0 : 1,
        ],
        ["strict default", ["--strict"], state === "current" ? 0 : 1],
        ["strict links", ["--strict", "--links"], state === "current" ? 0 : 1],
        [
          "strict citations",
          ["--strict", "--citations"],
          state === "current" ? 0 : 1,
        ],
        [
          "strict all flags",
          ["--strict", "--links", "--citations"],
          state === "current" ? 0 : 1,
        ],
      ];
      for (const [cell, args, expectedExit] of applicableCells) {
        const result = await runValidate(args, {
          cwd: fixture.root,
          emit: false,
        });
        expect(result.exitCode, cell).toBe(expectedExit);
        expect(result.result.checks.nativeCitations.status).toBe(
          expectedStatus,
        );
        expect(
          result.result.checks.nativeCitations.coverage.counts,
        ).toMatchObject({
          current: state === "current" ? 1 : 0,
          stale: state === "stale" ? 1 : 0,
          missing: state === "missing" ? 1 : 0,
          malformed: state === "malformed" ? 1 : 0,
          unsupported: state === "unsupported" ? 1 : 0,
        });
      }
    },
    20_000,
  );

  it.each([
    ["strict", ["--strict"]],
    ["strict with links", ["--strict", "--links"]],
    ["compatibility with citations", ["--citations"]],
    ["compatibility with links and citations", ["--links", "--citations"]],
  ])(
    "reports native citation coverage as unavailable outside configured source roots in %s mode",
    async (_mode, args) => {
      const fixture = await makeFixture();
      await mkdir(join(fixture.root, "design"), { recursive: true });
      await writeFile(join(fixture.root, "design", "README.md"), "# Design\n");
      await mkdir(join(fixture.root, ".arcshape"), { recursive: true });
      await writeFile(
        join(fixture.root, ".arcshape", "config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [design]\nconsumer-roots: [design]\n",
      );

      const result = await runValidate(args, {
        cwd: fixture.root,
        emit: false,
      });

      expect(result.exitCode).toBe(1);
      expect(result.result.checks.nativeCitations).toMatchObject({
        status: "unavailable",
        required: true,
        diagnostics: [
          expect.objectContaining({ code: "CITATION_SCOPE_UNAVAILABLE" }),
        ],
      });
    },
    20_000,
  );

  it.each([
    ["compatibility citations", ["--citations"]],
    ["compatibility links and citations", ["--links", "--citations"]],
    ["strict citations", ["--strict", "--citations"]],
    ["strict links and citations", ["--strict", "--links", "--citations"]],
  ])(
    "evaluates a clean native replacement with unchanged consumers in %s mode",
    async (_mode, modeArgs) => {
      const fixture = await makeFixture();
      const section = join(fixture.docsDir, "01-introduction-and-goals");
      const targetPath = join(section, "native-target.md");
      await writeFile(
        targetPath,
        nativeArtifact("CTX-NATIVE-TARGET", "Native target"),
      );
      const targetDigest = computeArchitectureDigestV1(
        await readFile(targetPath),
      );
      const targetPin = `<!-- arcshape:cite id="CTX-NATIVE-TARGET" hash="${targetDigest}" -->`;
      const replacedPath = join(section, "replaceable-native-consumer.md");
      await writeFile(
        replacedPath,
        `${nativeArtifact("CTX-NATIVE-REPLACEABLE", "Replaceable native consumer")}\n<!-- arcshape:cite id="CTX-NATIVE-TARGET" hash="sha256-v1:${"0".repeat(64)}" -->\n`,
      );
      await writeFile(
        join(section, "unchanged-native-consumer.md"),
        `# Unchanged native consumer\n\n${targetPin}\n`,
      );
      const base = await compileArchitectureGraph(fixture.root);
      const replaced = base.graph.nodes.find(
        ({ id }) => id === "arcshape:CTX-NATIVE-REPLACEABLE",
      );
      const proposalDirectory = join(fixture.root, "docs", "proposals");
      await mkdir(proposalDirectory, { recursive: true });
      await writeFile(
        join(proposalDirectory, "replacement.md"),
        nativeArtifact(
          "CTX-NATIVE-REPLACEABLE",
          "Clean native replacement",
          "proposed",
          [
            "replaces:",
            `  id: ${replaced.id}`,
            `  hash: ${replaced.sourceDigest}`,
          ],
        ),
      );

      const result = await runValidate(
        [
          ...modeArgs,
          "--proposal",
          "docs/proposals",
          "--expect-base",
          `${replaced.id}=${replaced.sourceDigest}`,
        ],
        { cwd: fixture.root, emit: false },
      );

      expect(result.exitCode).toBe(0);
      expect(result.result.checks.nativeCitations).toMatchObject({
        status: "verified",
        required: true,
        coverage: {
          counts: { current: 1, stale: 0 },
          baseObservation: {
            asOf: "base-filesystem-snapshot",
            counts: { stale: 1 },
          },
        },
      });
      expect(result.result.checks.proposalCitations.status).toBe("verified");
    },
    20_000,
  );

  it.each([
    ["compatibility citations", ["--citations"]],
    ["compatibility links and citations", ["--links", "--citations"]],
    ["strict citations", ["--strict", "--citations"]],
    ["strict links and citations", ["--strict", "--links", "--citations"]],
  ])(
    "does not gate on a stale native source removed by a guarded proposal in %s mode",
    async (_mode, modeArgs) => {
      const fixture = await makeFixture();
      const section = join(fixture.docsDir, "01-introduction-and-goals");
      const targetPath = join(section, "native-target.md");
      await writeFile(
        targetPath,
        nativeArtifact("CTX-NATIVE-TARGET", "Native target"),
      );
      const targetDigest = computeArchitectureDigestV1(
        await readFile(targetPath),
      );
      const removablePath = join(section, "removable-native-consumer.md");
      await writeFile(
        removablePath,
        `${nativeArtifact("CTX-NATIVE-REMOVE", "Removable native consumer")}\n<!-- arcshape:cite id="CTX-NATIVE-TARGET" hash="sha256-v1:${"0".repeat(64)}" -->\n`,
      );
      await writeFile(
        join(section, "unchanged-native-consumer.md"),
        `# Unchanged native consumer\n\n<!-- arcshape:cite id="CTX-NATIVE-TARGET" hash="${targetDigest}" -->\n`,
      );
      const base = await compileArchitectureGraph(fixture.root);
      const removable = base.graph.nodes.find(
        ({ id }) => id === "arcshape:CTX-NATIVE-REMOVE",
      );

      const result = await runValidate(
        [
          ...modeArgs,
          "--remove",
          removable.id,
          "--expect-base",
          `${removable.id}=${removable.sourceDigest}`,
        ],
        { cwd: fixture.root, emit: false },
      );

      expect(result.exitCode).toBe(0);
      expect(result.result.checks.nativeCitations).toMatchObject({
        status: "verified",
        required: true,
        coverage: { counts: { current: 1, stale: 0 } },
      });
      expect(
        result.result.checks.nativeCitations.coverage.consumers,
      ).not.toContain(
        "docs/architecture/01-introduction-and-goals/removable-native-consumer.md",
      );
      expect(result.result.coverage.nativeCitations).toEqual(
        result.result.checks.nativeCitations.coverage,
      );
      expect(result.result.coverage.nativeCitations).toMatchObject({
        counts: { current: 1, stale: 0 },
      });
      expect(result.result.provenance.nativeCitations).toBe(
        "arcshape/citations-v1",
      );
    },
    20_000,
  );

  it.each([
    ["compatibility citations", ["--citations"]],
    ["compatibility links and citations", ["--links", "--citations"]],
    ["strict citations", ["--strict", "--citations"]],
    ["strict links and citations", ["--strict", "--links", "--citations"]],
  ])(
    "fails on a malformed native marker in an added proposal in %s mode",
    async (_mode, modeArgs) => {
      const fixture = await makeFixture();
      const proposalDirectory = join(fixture.root, "docs", "proposals");
      await mkdir(proposalDirectory, { recursive: true });
      await writeFile(
        join(proposalDirectory, "addition.md"),
        `${nativeArtifact("CTX-NATIVE-ADDITION", "Native proposal addition", "proposed")}\n<!-- arcshape:cite id="CTX-NATIVE-TARGET" -->\n`,
      );

      const result = await runValidate(
        [...modeArgs, "--proposal", "docs/proposals"],
        { cwd: fixture.root, emit: false },
      );

      expect(result.exitCode).toBe(1);
      expect(result.result.checks.nativeCitations).toMatchObject({
        status: "invalid",
        required: true,
        coverage: { counts: { malformed: 1 } },
      });
    },
    20_000,
  );

  it("applies removals without requiring a proposal directory", async () => {
    const fixture = await makeFixture();
    const result = await runValidate(
      ["--remove", "missing-architecture-unit"],
      { cwd: fixture.root, emit: false },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.checks.proposal.status).toBe("invalid");
    expect(result.result.checks.proposal.diagnostics[0].code).toMatch(
      /PROPOSAL/,
    );
  });

  it("treats a new proposal ProductShape marker as not requested in strict mode", async () => {
    const fixture = await makeFixture();
    const proposalDirectory = join(fixture.root, "docs/proposals");
    await mkdir(proposalDirectory, { recursive: true });
    await writeFile(
      join(proposalDirectory, "private-proposal.md"),
      '---\nid: proposal-unit\ntype: context-definition\ntitle: Proposal\nsummary: Proposal summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: A proposed definition\n---\n<!-- pdac:cite id="FR-PROPOSAL" digest="sha256:0000000000000000000000000000000000000000000000000000000000000000" -->\n',
    );

    const result = await runValidate(
      ["--strict", "--proposal", "docs/proposals"],
      { cwd: fixture.root, emit: false },
    );

    expect(result.exitCode).toBe(1);
    expect(result.result.checks.productCitations.status).toBe("not-requested");
    expect(result.result.checks.productCitations.diagnostics[0].code).toBe(
      "PRODUCT_CITATIONS_REQUIRED_NOT_REQUESTED",
    );

    const requested = await runValidate(
      ["--strict", "--citations", "--proposal", "docs/proposals"],
      {
        cwd: fixture.root,
        emit: false,
        productShapeCliPath,
      },
    );
    expect(requested.exitCode).toBe(1);
    expect(requested.result.checks.productCitations.status).toBe("unavailable");
    expect(
      requested.result.checks.productCitations.diagnostics.map(
        ({ code }) => code,
      ),
    ).toEqual([]);
    expect(requested.result.productCitations.provider).toMatchObject({
      schema: "arcshape/product-provider-v1",
      availability: "disabled",
      cause: "provider-disabled",
    });
  }, 15_000);

  it("does not gate on a ProductShape marker removed from the virtual source set", async () => {
    const fixture = await makeFixture();
    const sourcePath = join(
      fixture.docsDir,
      "01-introduction-and-goals",
      "product-unit.md",
    );
    await writeFile(
      sourcePath,
      '---\nid: product-unit\ntype: context-definition\ntitle: Product unit\nsummary: Product unit summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: A removable definition\n---\n<!-- pdac:cite id="FR-REMOVED" digest="sha256:0000000000000000000000000000000000000000000000000000000000000000" -->\n',
    );
    const graph = await compileArchitectureGraph(fixture.root);
    const digest = graph.graph.nodes.find(
      ({ id }) => id === "arcshape:product-unit",
    ).sourceDigest;

    const result = await runValidate(
      [
        "--strict",
        "--remove",
        "arcshape:product-unit",
        "--expect-base",
        `arcshape:product-unit=${digest}`,
      ],
      { cwd: fixture.root, emit: false },
    );

    expect(result.exitCode).toBe(0);
    expect(result.result.checks.proposal.status).toBe("verified");
    expect(result.result.checks.productCitations.status).toBe("not-applicable");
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
    const diagnostic = {
      test: "indexes a typed supporting artifact under its canonical section",
      completedPhases: [],
      phaseAtFailure: null,
      phaseStartedAt: null,
      phaseElapsedAtFailureMs: null,
    };
    sectionDirectoryDiagnostic = diagnostic;
    onTestFailed(() => {
      console.error(
        `[section-directory-diagnostic] ${JSON.stringify(diagnostic.failureReport)}`,
      );
    });
    const runPhase = async (name, action) => {
      diagnostic.phaseAtFailure = name;
      diagnostic.phaseStartedAt = performance.now();
      try {
        const result = await action();
        diagnostic.phaseAtFailure = null;
        diagnostic.phaseElapsedAtFailureMs = null;
        return result;
      } catch (error) {
        diagnostic.phaseElapsedAtFailureMs = Math.round(
          performance.now() - diagnostic.phaseStartedAt,
        );
        throw error;
      } finally {
        diagnostic.completedPhases.push({
          phase: name,
          elapsedMs: Math.round(performance.now() - diagnostic.phaseStartedAt),
        });
        diagnostic.phaseStartedAt = null;
      }
    };

    const fixture = await runPhase("fixture-setup", () => makeFixture());
    const artifactPath = join(
      fixture.docsDir,
      "01-introduction-and-goals",
      "system-context.md",
    );
    await runPhase("artifact-write", () =>
      writeFile(
        artifactPath,
        '---\nid: system-context\ntype: context-definition\ntitle: System context\nsummary: System context summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: System boundary\n---\n# System context\n',
      ),
    );
    const docs = await runPhase("load-docs", () => loadDocs(fixture.docsDir));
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

  it.each([
    {
      lifecycle: "current",
      included: "current.md",
      excluded: "proposal.md",
    },
    {
      lifecycle: "proposed",
      included: "proposal.md",
      excluded: "current.md",
    },
  ])(
    "uses configured inventory for custom-root readers ($lifecycle lifecycle)",
    async ({ lifecycle, included, excluded }) => {
      const fixture = await makeFixture();
      const customDocs = join(
        fixture.root,
        "nested",
        "content",
        "architecture",
      );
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

      const docs = await loadDocs(customDocs, {
        root: fixture.root,
        ...(lifecycle === "proposed" ? { statuses: ["proposed"] } : {}),
      });
      const supportingFiles = docs.sections[0].supporting.map(
        ({ file }) => file,
      );
      expect(supportingFiles).toContain(
        `01-introduction-and-goals/${included}`,
      );
      expect(supportingFiles).not.toContain(
        `01-introduction-and-goals/${excluded}`,
      );
      expect(supportingFiles).not.toContain(
        "01-introduction-and-goals/private.md",
      );
    },
  );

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

function nativeArtifact(id, title, status = "current", extraFields = []) {
  return [
    "---",
    `id: ${id}`,
    "type: context-definition",
    `title: ${title}`,
    `summary: ${title} fixture for native citation validation.`,
    'arc42-section: "01"',
    `status: ${status}`,
    "category: purpose",
    `definition: ${title} keeps the test artifact structurally valid.`,
    ...extraFields,
    "---",
    "",
  ].join("\n");
}

async function writeGraphArtifact(
  root,
  relativePath,
  id,
  type,
  section,
  fields,
) {
  const file = join(root, relativePath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(
    file,
    [
      "---",
      `id: ${id}`,
      `type: ${type}`,
      `title: ${id}`,
      `summary: ${id} integration fixture.`,
      `arc42-section: "${section}"`,
      "status: current",
      ...fields,
      "---",
      "",
    ].join("\n"),
  );
}
