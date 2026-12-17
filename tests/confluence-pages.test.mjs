import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFailed,
  vi,
} from "vitest";
import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { syncConfluencePages } from "../packages/cli/src/bin/confluence-pages.mjs";

const originalCwd = process.cwd();
const originalEmail = process.env.CONFLUENCE_EMAIL;
const originalToken = process.env.CONFLUENCE_API_TOKEN;
let root;
let pages;
let pageCounter;
let writeSpy;
let confluenceDiagnostic;
let pendingConfluenceCase;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "arcshape-confluence-"));
  await mkdir(join(root, "docs"), { recursive: true });
  await installMinimalArchitectureFixture();
  process.chdir(root);
  process.env.CONFLUENCE_EMAIL = "docs@example.com";
  process.env.CONFLUENCE_API_TOKEN = "not-a-real-token";
  pages = new Map();
  pageCounter = 0;
  writeSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => {
    return true;
  });
  vi.stubGlobal("fetch", async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method ?? "GET";
    if (confluenceDiagnostic) {
      confluenceDiagnostic.requests[method] =
        (confluenceDiagnostic.requests[method] ?? 0) + 1;
    }
    if (url.pathname.endsWith("/api/v2/pages/parent"))
      return json({
        id: "parent",
        title: "Architecture",
        spaceId: "space",
        version: { number: 1 },
      });
    if (url.pathname.endsWith("/api/v2/pages") && method === "POST") {
      const body = JSON.parse(init.body);
      const id = String(++pageCounter);
      pages.set(id, {
        id,
        title: body.title,
        spaceId: body.spaceId,
        status: "current",
        version: { number: 1 },
        body: { storage: { value: body.body.value } },
      });
      return json({ id });
    }
    const id = url.pathname.split("/").at(-1);
    const page = pages.get(id);
    if (!page) return json({ message: "missing" }, 404);
    if (method === "PUT") {
      const body = JSON.parse(init.body);
      page.body.storage.value = body.body.value;
      page.version.number = body.version.number;
      return json(page);
    }
    return json(page);
  });
});

afterEach(async () => {
  const diagnostic = confluenceDiagnostic;
  const pendingCase = pendingConfluenceCase;
  const phaseAtCleanup = diagnostic?.currentPhase ?? null;
  const phaseElapsedAtCleanupMs = diagnostic?.phaseStartedAt
    ? Math.round(performance.now() - diagnostic.phaseStartedAt)
    : null;
  const failureSnapshot = diagnostic
    ? {
        completedPhases: diagnostic.completedPhases.map((phase) => ({
          ...phase,
        })),
        failedPhase: diagnostic.failedPhase,
        failedPhaseElapsedMs: diagnostic.failedPhaseElapsedMs,
        lastCompletedPhase: diagnostic.lastCompletedPhase,
        requests: { ...diagnostic.requests },
      }
    : null;
  const failureReport = diagnostic
    ? {
        test: diagnostic.test,
        completedPhases: failureSnapshot.completedPhases,
        phaseAtFailure:
          phaseAtCleanup ??
          failureSnapshot.failedPhase ??
          failureSnapshot.lastCompletedPhase,
        phaseElapsedAtFailureMs:
          phaseElapsedAtCleanupMs ??
          failureSnapshot.failedPhaseElapsedMs ??
          null,
        lastCompletedPhase: failureSnapshot.lastCompletedPhase,
        requests: failureSnapshot.requests,
        drain: {
          status: pendingCase ? "pending" : "none",
          elapsedMs: null,
        },
      }
    : null;
  if (diagnostic) diagnostic.failureReport = failureReport;
  const drainStartedAt = performance.now();
  if (pendingCase) {
    try {
      await pendingCase;
      failureReport.drain.status = "settled";
    } catch {
      failureReport.drain.status = "rejected";
    }
    failureReport.drain.elapsedMs = Math.round(
      performance.now() - drainStartedAt,
    );
  }
  try {
    process.chdir(originalCwd);
    writeSpy.mockRestore();
    vi.unstubAllGlobals();
    if (originalEmail === undefined) delete process.env.CONFLUENCE_EMAIL;
    else process.env.CONFLUENCE_EMAIL = originalEmail;
    if (originalToken === undefined) delete process.env.CONFLUENCE_API_TOKEN;
    else process.env.CONFLUENCE_API_TOKEN = originalToken;
    await rm(root, { recursive: true, force: true });
  } finally {
    confluenceDiagnostic = null;
    pendingConfluenceCase = null;
  }
});

describe("multi-page Confluence sync", () => {
  it("previews the complete index and section-page set without writing pages", () => {
    const diagnostic = beginConfluenceDiagnostic("full-coverage preview");
    onTestFailed(() => {
      if (diagnostic.failureReport) {
        console.error(
          `[confluence-pages-diagnostic] ${JSON.stringify(diagnostic.failureReport)}`,
        );
      }
    });
    return trackConfluenceCase(async () => {
      await runConfluencePhase("fixture", installArchitectureCoverageFixture);
      const options = {
        baseUrl: "https://example.atlassian.net/wiki",
        spaceId: "space",
        parentId: "parent",
        titlePrefix: "ArcShape",
        include: ["docs/architecture/09-architecture-decisions"],
      };

      const preview = await runConfluencePhase("preview", () =>
        syncConfluencePages({ ...options, dryRun: true }),
      );
      expect(preview.exitCode).toBe(0);
      const adrCount = (
        await readdir(
          join(root, "docs/architecture/09-architecture-decisions"),
          {
            recursive: true,
          },
        )
      ).filter((file) => /(?:^|[/\\])ADR-\d{4}[^/\\]*\.md$/.test(file)).length;
      // Index, twelve sections, the real ADR collection, gallery and artifact-contract page.
      const expectedPages = 1 + 12 + adrCount + 2;
      expect(preview.outcomes).toHaveLength(expectedPages);
      expect(
        preview.outcomes.some(
          (outcome) =>
            outcome.source ===
            "docs/architecture/08-crosscutting-concepts/artifact-contract.md",
        ),
      ).toBe(true);
      expect(
        preview.outcomes.some(
          (outcome) =>
            outcome.source ===
            "docs/architecture/08-crosscutting-concepts/diagram-gallery.md",
        ),
      ).toBe(true);
      expect(
        preview.outcomes.some(
          (outcome) =>
            outcome.source ===
            "docs/architecture/09-architecture-decisions/ADR-0001-colocate-adrs-with-architecture-section-09.md",
        ),
      ).toBe(true);
      expect(
        preview.outcomes.every((outcome) => outcome.action === "create"),
      ).toBe(true);
      expect(pages.size).toBe(0);
    });
  }, 20_000); // Multi-page functional fixture on slower Windows runners.

  it("creates all pages and recognizes a repeat sync", () => {
    const diagnostic = beginConfluenceDiagnostic(
      "full-coverage publish and repeat",
    );
    onTestFailed(() => {
      if (diagnostic.failureReport) {
        console.error(
          `[confluence-pages-diagnostic] ${JSON.stringify(diagnostic.failureReport)}`,
        );
      }
    });
    return trackConfluenceCase(async () => {
      await runConfluencePhase("fixture", installArchitectureCoverageFixture);
      const options = {
        baseUrl: "https://example.atlassian.net/wiki",
        spaceId: "space",
        parentId: "parent",
        titlePrefix: "ArcShape",
        include: ["docs/architecture/09-architecture-decisions"],
      };

      const adrCount = (
        await readdir(
          join(root, "docs/architecture/09-architecture-decisions"),
          {
            recursive: true,
          },
        )
      ).filter((file) => /(?:^|[/\\])ADR-\d{4}[^/\\]*\.md$/.test(file)).length;
      // Index, twelve sections, the real ADR collection, gallery and artifact-contract page.
      const expectedPages = 1 + 12 + adrCount + 2;
      const created = await runConfluencePhase("create", () =>
        syncConfluencePages(options),
      );
      expect(created.exitCode).toBe(0);
      expect(
        created.outcomes.filter((outcome) => outcome.action === "created"),
      ).toHaveLength(expectedPages);
      expect(pages.size).toBe(expectedPages);
      const index = [...pages.values()].find(
        (page) => page.title === "ArcShape — Architecture Documentation",
      );
      expect(index.body.storage.value).toContain(
        "/wiki/pages/viewpage.action?pageId=",
      );
      expect(index.body.storage.value).toContain("ArcShape source provenance");

      const manifest = JSON.parse(
        await readFile(
          join(root, ".arcshape/confluence-sync/space-parent.json"),
          "utf8",
        ),
      );
      expect(Object.keys(manifest.pages)).toHaveLength(expectedPages);
      const repeated = await runConfluencePhase("repeat", () =>
        syncConfluencePages({ ...options, dryRun: true }),
      );
      expect(repeated.exitCode).toBe(0);
      expect(
        repeated.outcomes.every((outcome) => outcome.action === "unchanged"),
      ).toBe(true);
    });
  }, 20_000); // Multi-page functional fixture on slower Windows runners.

  it("reports a conflict when a managed page changes remotely", async () => {
    const options = {
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
    };
    await syncConfluencePages(options);
    const managed = pages.get("1");
    managed.body.storage.value = "<p>edited on Confluence</p>";

    const result = await syncConfluencePages({ ...options, dryRun: true });
    expect(result.exitCode).toBe(1);
    expect(result.outcomes[0].action).toBe("conflict");
  }, 30_000);

  it("stops after a source changes during the first remote create and records the created page", async () => {
    const source = join(
      root,
      "docs/architecture/01-introduction-and-goals/README.md",
    );
    const baseFetch = global.fetch;
    let changed = false;
    vi.stubGlobal("fetch", async (input, init = {}) => {
      const response = await baseFetch(input, init);
      if (!changed && init.method === "POST") {
        changed = true;
        await writeFile(
          source,
          `${await readFile(source, "utf8")}\nConcurrent source edit.\n`,
        );
      }
      return response;
    });
    const result = await syncConfluencePages({
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
    });
    expect(result.exitCode).toBe(1);
    expect(pages.size).toBe(1);
    expect(result.outcomes[0]).toMatchObject({
      action: "created",
      pageId: "1",
      stop: true,
    });
    const manifest = JSON.parse(
      await readFile(
        join(root, ".arcshape/confluence-sync/space-parent.json"),
        "utf8",
      ),
    );
    expect(Object.keys(manifest.pages)).toEqual([
      "docs/architecture/01-introduction-and-goals/README.md",
    ]);
  }, 30_000);

  it("retains first-pass pages when a source changes during forward-link resolution", async () => {
    await mkdir(join(root, "docs/extra"), { recursive: true });
    const source = join(root, "docs/extra/forward-source.md");
    const original = "# Forward link source\n\n[Target](forward-target.md)\n";
    await writeFile(source, original);
    await writeFile(
      join(root, "docs/extra/forward-target.md"),
      "# Forward link target\n",
    );
    const baseFetch = global.fetch;
    let targetReads = 0;
    let changed = false;
    let completedPageCount = 0;
    let writesAfterEdit = 0;
    vi.stubGlobal("fetch", async (input, init = {}) => {
      const url = new URL(input);
      const method = init.method ?? "GET";
      if (changed && (method === "POST" || method === "PUT"))
        writesAfterEdit += 1;

      const target = [...pages.values()].find((page) =>
        page.title.includes("Forward link source"),
      );
      const isTargetRead =
        method === "GET" &&
        target &&
        url.pathname.endsWith(`/api/v2/pages/${target.id}`);
      const response = await baseFetch(input, init);
      if (isTargetRead) {
        targetReads += 1;
        if (targetReads === 2) {
          changed = true;
          completedPageCount = pages.size;
          await writeFile(source, `${original}\nConcurrent source edit.\n`);
        }
      }
      return response;
    });

    const result = await syncConfluencePages({
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
      include: ["docs/extra"],
    });

    const targetOutcome = result.outcomes.find(
      (outcome) => outcome.source === "docs/extra/forward-source.md",
    );
    expect(targetReads).toBe(2);
    expect(result.exitCode).toBe(1);
    expect(completedPageCount).toBeGreaterThan(1);
    expect(writesAfterEdit).toBe(0);
    expect(pages.size).toBe(completedPageCount);
    expect(
      result.outcomes.filter((outcome) => outcome.action === "created"),
    ).toHaveLength(completedPageCount);
    expect(targetOutcome).toMatchObject({
      action: "created",
      pageId: [...pages.values()].find((page) =>
        page.title.includes("Forward link source"),
      ).id,
      stop: true,
      followUp: {
        action: "error",
        stop: true,
        reason:
          "canonical sources changed before this page could be synchronized",
      },
    });
  }, 30_000);

  it("does not update a managed page when its source changes during the awaited GET", async () => {
    const source = "docs/architecture/01-introduction-and-goals/README.md";
    const sourcePath = join(root, source);
    const original = await readFile(sourcePath);
    const previousBody = "<p>Previously published content</p>";
    const checksum = (value) =>
      `sha256:${createHash("sha256").update(value).digest("hex")}`;
    pages.set("101", {
      id: "101",
      title: "ArcShape — Introduction and goals",
      spaceId: "space",
      status: "current",
      version: { number: 2 },
      body: { storage: { value: previousBody } },
    });
    await mkdir(join(root, ".arcshape/confluence-sync"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/confluence-sync/space-parent.json"),
      `${JSON.stringify(
        {
          version: 1,
          spaceId: "space",
          parentId: "parent",
          pages: {
            [source]: {
              pageId: "101",
              title: "ArcShape — Introduction and goals",
              digest: checksum(previousBody),
              sourceDigest: checksum("older canonical source"),
            },
          },
        },
        null,
        2,
      )}\n`,
    );
    const baseFetch = global.fetch;
    let changed = false;
    let putCount = 0;
    vi.stubGlobal("fetch", async (input, init = {}) => {
      const response = await baseFetch(input, init);
      const url = new URL(input);
      if (init.method === "PUT") putCount += 1;
      if (!changed && url.pathname.endsWith("/api/v2/pages/101")) {
        changed = true;
        await writeFile(sourcePath, `${original}\nConcurrent source edit.\n`);
      }
      return response;
    });
    const result = await syncConfluencePages({
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
    });
    expect(result.exitCode).toBe(1);
    expect(result.outcomes[0]).toMatchObject({
      action: "error",
      pageId: "101",
      stop: true,
    });
    expect(putCount).toBe(0);
    expect(pages.get("101").body.storage.value).toBe(previousBody);
  }, 20_000);

  it("exports explicit supplementary Markdown through the shared safe projection", async () => {
    await mkdir(join(root, "docs/extra"), { recursive: true });
    await writeFile(
      join(root, "docs/extra/technical-note.md"),
      "# Extra note\n\n<script>alert(1)</script>\n",
    );
    const result = await syncConfluencePages({
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
      include: ["docs/extra/technical-note.md"],
    });
    expect(result.exitCode).toBe(0);
    const page = [...pages.values()].find((item) =>
      item.title.includes("Extra note"),
    );
    expect(page).toBeTruthy();
    expect(page.body.storage.value).toContain("ArcShape source provenance");
    expect(page.body.storage.value).toContain("docs/extra/technical-note.md");
    expect(page.body.storage.value).not.toContain("<script");
  }, 30_000);

  it("reports an excluded explicit include before accessing or writing a destination", async () => {
    await mkdir(join(root, ".arcshape/cache"), { recursive: true });
    await writeFile(join(root, ".arcshape/cache/private.md"), "# Private\n");
    const result = await syncConfluencePages({
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      include: [".arcshape/cache"],
    });
    expect(result.exitCode).toBe(1);
    expect(result.outcomes[0].reason).toContain("blocked");
    expect(pages.size).toBe(0);
  }, 30_000);

  it("previews and publishes a repository update to a managed page", async () => {
    const options = {
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
    };
    await syncConfluencePages(options);
    const source = join(
      root,
      "docs/architecture/01-introduction-and-goals/README.md",
    );
    const original = await readFile(source, "utf8");
    await writeFile(source, `${original}\nReviewed update.\n`);

    const preview = await syncConfluencePages({ ...options, dryRun: true });
    expect(preview.exitCode).toBe(0);
    expect(
      preview.outcomes.find(
        (outcome) =>
          outcome.source ===
          "docs/architecture/01-introduction-and-goals/README.md",
      ).action,
    ).toBe("update");

    const updated = await syncConfluencePages(options);
    expect(updated.exitCode).toBe(0);
    expect(updated.outcomes[0].action).toBe("updated");
    expect(pages.get("1").version.number).toBe(2);
    const repeated = await syncConfluencePages({ ...options, dryRun: true });
    expect(repeated.outcomes[0].action).toBe("unchanged");
  }, 20_000); // Multi-operation functional fixture on slower Windows runners.

  it("fails truthfully when credentials or destination permissions are missing", async () => {
    const options = {
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
    };
    delete process.env.CONFLUENCE_EMAIL;
    await expect(syncConfluencePages(options)).rejects.toThrow(
      "set both CONFLUENCE_EMAIL and CONFLUENCE_API_TOKEN",
    );
    process.env.CONFLUENCE_EMAIL = "docs@example.com";

    vi.stubGlobal(
      "fetch",
      async () => new Response("forbidden", { status: 403 }),
    );
    await expect(syncConfluencePages(options)).rejects.toThrow(
      "Confluence page lookup failed: HTTP 403",
    );
  });

  it("reports a failed create without claiming a successful sync", async () => {
    const options = {
      baseUrl: "https://example.atlassian.net/wiki",
      spaceId: "space",
      parentId: "parent",
      titlePrefix: "ArcShape",
    };
    vi.stubGlobal("fetch", async (input, init = {}) => {
      const url = new URL(input);
      if (url.pathname.endsWith("/api/v2/pages/parent"))
        return json({
          id: "parent",
          title: "Architecture",
          spaceId: "space",
          version: { number: 1 },
        });
      if (url.pathname.endsWith("/api/v2/pages") && init.method === "POST")
        return new Response("forbidden", { status: 403 });
      throw new Error(`unexpected request: ${url}`);
    });

    const result = await syncConfluencePages(options);
    expect(result.exitCode).toBe(1);
    expect(result.outcomes[0].action).toBe("error");
    expect(result.outcomes[0].reason).toContain("HTTP 403");
    expect(pages.size).toBe(0);
  });
});

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function beginConfluenceDiagnostic(test) {
  const diagnostic = {
    test,
    currentPhase: null,
    phaseStartedAt: null,
    failedPhase: null,
    failedPhaseElapsedMs: null,
    completedPhases: [],
    lastCompletedPhase: null,
    requests: { GET: 0, POST: 0, PUT: 0 },
    failureReport: null,
  };
  confluenceDiagnostic = diagnostic;
  return diagnostic;
}

function runConfluencePhase(phase, action) {
  const diagnostic = confluenceDiagnostic;
  if (!diagnostic) return action();
  diagnostic.currentPhase = phase;
  diagnostic.phaseStartedAt = performance.now();
  try {
    const result = action();
    return Promise.resolve(result).then(
      (value) => {
        diagnostic.completedPhases.push({
          phase,
          elapsedMs: Math.round(performance.now() - diagnostic.phaseStartedAt),
        });
        diagnostic.lastCompletedPhase = phase;
        diagnostic.currentPhase = null;
        diagnostic.phaseStartedAt = null;
        return value;
      },
      (error) => {
        diagnostic.failedPhase = phase;
        diagnostic.failedPhaseElapsedMs = Math.round(
          performance.now() - diagnostic.phaseStartedAt,
        );
        diagnostic.currentPhase = null;
        diagnostic.phaseStartedAt = null;
        throw error;
      },
    );
  } catch (error) {
    diagnostic.failedPhase = phase;
    diagnostic.failedPhaseElapsedMs = Math.round(
      performance.now() - diagnostic.phaseStartedAt,
    );
    diagnostic.currentPhase = null;
    diagnostic.phaseStartedAt = null;
    throw error;
  }
}

function trackConfluenceCase(action) {
  const casePromise = Promise.resolve().then(action);
  pendingConfluenceCase = casePromise;
  return casePromise.finally(() => {
    if (pendingConfluenceCase === casePromise) pendingConfluenceCase = null;
  });
}

async function installMinimalArchitectureFixture() {
  const docs = join(root, "docs/architecture");
  const section = join(docs, "01-introduction-and-goals");
  await Promise.all([
    mkdir(section, { recursive: true }),
    mkdir(join(root, ".arcshape"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(docs, "README.md"),
      "# Architecture\n\nA focused architecture fixture.\n",
    ),
    writeFile(
      join(section, "README.md"),
      '---\ntitle: Introduction and Goals\narc42-section: "01"\ndescription: Focused sync fixture\n---\n\n# Introduction and Goals\n\nBaseline architecture content.\n',
    ),
    writeFile(
      join(root, ".arcshape/config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01"]\n',
    ),
  ]);
}

async function installArchitectureCoverageFixture() {
  await rm(join(root, "docs/architecture"), { recursive: true, force: true });
  await rm(join(root, ".arcshape"), { recursive: true, force: true });
  const docs = join(root, "docs/architecture");
  const sectionTitles = [
    "Introduction and Goals",
    "Constraints",
    "Context and Scope",
    "Solution Strategy",
    "Building Block View",
    "Runtime View",
    "Deployment View",
    "Crosscutting Concepts",
    "Architecture Decisions",
    "Quality Requirements",
    "Risks and Technical Debt",
    "Glossary",
  ];
  await mkdir(docs, { recursive: true });
  await writeFile(
    join(docs, "README.md"),
    "# ArcShape Architecture\n\nCompact canonical section fixture.\n",
  );
  await Promise.all(
    sectionTitles.map(async (title, index) => {
      const number = String(index + 1).padStart(2, "0");
      const slug = title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
      const section = join(docs, `${number}-${slug}`);
      await mkdir(section, { recursive: true });
      await writeFile(
        join(section, "README.md"),
        `---\ntitle: ${title}\narc42-section: "${number}"\ndescription: Canonical sync integration fixture\n---\n\n# ${title}\n\nFixture content for section ${number}.\n`,
      );
    }),
  );

  const copyArchitectureFile = async (relativePath) => {
    const destination = join(docs, relativePath);
    await mkdir(dirname(destination), { recursive: true });
    await cp(join(originalCwd, "docs/architecture", relativePath), destination);
  };
  await Promise.all([
    copyArchitectureFile(
      "09-architecture-decisions/ADR-0001-colocate-adrs-with-architecture-section-09.md",
    ),
    copyArchitectureFile("08-crosscutting-concepts/diagram-gallery.md"),
    copyArchitectureFile("08-crosscutting-concepts/artifact-contract.md"),
  ]);
}
