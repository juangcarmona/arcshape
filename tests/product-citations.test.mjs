import { createHash, randomUUID } from "node:crypto";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

const spawnFailure = vi.hoisted(() => ({ root: null }));
vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    spawn(command, args, options) {
      if (options?.cwd === spawnFailure.root)
        throw new Error("Synthetic process creation failure.");
      return actual.spawn(command, args, options);
    },
  };
});
import { verifyProductCitations } from "../packages/cli/src/bin/product-citations.mjs";
import { runValidate } from "../packages/cli/src/bin/validate.mjs";
import {
  expandProductContext,
  resolveProductMetadata,
  verifyProductProviderCitations,
} from "../packages/cli/src/product-provider-v1.mjs";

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

describe("ProductShape citation validation", () => {
  it("reports an explicitly requested absent ProductShape provider", async () => {
    const root = await makeRepository(false);

    const { result, exitCode } = await runValidate(
      ["--citations", "--format", "json"],
      { cwd: root },
    );

    expect(exitCode).toBe(1);
    expect(result.productCitations).toMatchObject({
      status: "unavailable",
      provider: { availability: "absent", cause: "provider-absent" },
      summary: { total: 0 },
    });
  });

  it("verifies a current citation against the approved model artifact", async () => {
    const root = await makeRepository(true);
    await writeCitation(root, "FR-ARC42-DOCUMENTATION");

    const { result, exitCode } = await runValidate(
      ["--citations", "--format", "json"],
      { cwd: root, productShapeCliPath },
    );

    expect(exitCode).toBe(0);
    expect(result.productCitations).toMatchObject({
      status: "verified",
      summary: { total: 1, current: 1, errors: 0 },
    });
    expect(result.productCitations.citations[0]).toMatchObject({
      id: "FR-ARC42-DOCUMENTATION",
      status: "current",
    });
  });

  it.each([
    [
      "stale",
      "FR-ARC42-DOCUMENTATION",
      "0".repeat(64),
      "PRODUCT061",
      0,
      "stale",
    ],
    [
      "unresolved",
      "FR-NOT-IN-MODEL",
      "0".repeat(64),
      "PRODUCT060",
      1,
      "invalid",
    ],
  ])(
    "surfaces %s citations",
    async (_label, id, digest, code, expectedExit, status) => {
      const root = await makeRepository(true);
      await writeCitation(root, id, digest);

      const { result, exitCode } = await runValidate(
        ["--citations", "--format", "json"],
        { cwd: root, productShapeCliPath },
      );

      expect(exitCode).toBe(expectedExit);
      expect(result.productCitations.status).toBe(status);
      expect(result.valid).toBe(expectedExit === 0);
      expect(
        result.productCitations.diagnostics.map((item) => item.code),
      ).toContain(code);
    },
    15_000,
  );

  it("reports when a model exists but the optional verifier is not installed", async () => {
    const root = await makeRepository(true);
    await writeCitation(root, "FR-ARC42-DOCUMENTATION");

    const { result, exitCode } = await runValidate(
      ["--citations", "--format", "json"],
      { cwd: root },
    );

    expect(exitCode).toBe(1);
    expect(result.productCitations).toMatchObject({
      status: "unavailable",
    });
    expect(result.productCitations.reason).toContain("@prodshape/cli");
  }, 15_000);

  it("keeps explicit provider requests disabled without the project permission", async () => {
    const root = await makeRepository(true, { permission: false });
    const result = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: "/does/not/run",
    });
    expect(result).toMatchObject({
      schema: "arcshape/product-provider-v1",
      availability: "disabled",
      cause: "provider-disabled",
    });
  });

  it("resolves configured non-default roots and bounded selected content through public operations", async () => {
    const root = await makeRepository(true);
    const metadata = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
    });
    expect(metadata).toMatchObject({
      availability: "available",
      packageVersion: "0.26.0",
      reference: {
        id: "FR-ARC42-DOCUMENTATION",
        source:
          "custom/product/model/requirements/functional/fr-arc42-documentation.md",
      },
    });
    expect(metadata.reference).not.toHaveProperty("body");

    const expanded = await expandProductContext({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
      maxEnvelopeBytes: 64_000,
    });
    expect(expanded).toMatchObject({
      availability: "available",
      content: { id: "FR-ARC42-DOCUMENTATION" },
    });
    expect(expanded.content.body).toContain("ArcShape must help maintainers");
    expect(expanded.coverage.bytes).toBe(
      Buffer.byteLength(JSON.stringify(expanded.content)),
    );
    expect(expanded.coverage.bytes).toBeLessThanOrEqual(64_000);
    expect(
      expanded.content.related.every((item) => !Object.hasOwn(item, "body")),
    ).toBe(true);
  }, 15_000);

  it("classifies unknown IDs as missing and stale-only exit-zero reports as stale", async () => {
    const root = await makeRepository(true);
    const missing = await resolveProductMetadata({
      root,
      id: "FR-NOT-IN-MODEL",
      cliPath: productShapeCliPath,
    });
    expect(missing).toMatchObject({
      availability: "available",
      referenceState: "missing",
      cause: "unknown-id",
    });

    await writeCitation(root, "FR-ARC42-DOCUMENTATION", "0".repeat(64));
    const result = await verifyProductProviderCitations({
      root,
      consumer: "docs/architecture",
      cliPath: productShapeCliPath,
    });
    expect(result).toMatchObject({
      availability: "available",
      referenceState: "stale",
      report: { citations: [{ status: "stale" }] },
    });
  }, 15_000);

  it("retains mixed provider statuses and diagnostics from a nonzero report", async () => {
    const root = await makeRepository(true);
    const report = {
      schema: "product-definition-as-code/citations/v1alpha1",
      targets: ["docs/architecture"],
      citations: [
        ...["current", "stale", "tampered", "unresolved"].map(
          (status, index) => ({
            id: `FR-MIXED-${index}`,
            digest: `sha256:${"0".repeat(64)}`,
            status,
          }),
        ),
      ],
      diagnostics: [
        {
          severity: "error",
          code: "PRODUCT-TEST-DIAGNOSTIC",
          message: "Preserved from the public report.",
          file: "docs/architecture/README.md",
          line: 9,
        },
      ],
      summary: { total: 4, current: 1, stale: 1, tampered: 1, unresolved: 1 },
    };
    const cliPath = await writeProviderFixture(root, JSON.stringify(report), 1);
    const outcome = await verifyProductProviderCitations({
      root,
      consumer: "docs/architecture",
      cliPath,
    });
    expect(outcome).toMatchObject({
      availability: "available",
      referenceState: "tampered",
      cause: "process-failure",
      report,
      process: { exitCode: 1, cause: "process-failure" },
      coverage: {
        checked: 4,
        counts: { current: 1, stale: 1, tampered: 1, unresolved: 1 },
      },
    });
  });

  it("keeps a stale report but surfaces its nonzero process failure to legacy callers", async () => {
    const root = await makeRepository(true);
    const report = {
      schema: "product-definition-as-code/citations/v1alpha1",
      targets: ["docs/architecture"],
      citations: [
        {
          id: "FR-ARC42-DOCUMENTATION",
          digest: `sha256:${"0".repeat(64)}`,
          status: "stale",
        },
      ],
      diagnostics: [],
      summary: { total: 1, stale: 1 },
    };
    const cliPath = await writeProviderFixture(root, JSON.stringify(report), 1);

    const outcome = await verifyProductProviderCitations({
      root,
      consumer: "docs/architecture",
      cliPath,
    });
    const legacy = await verifyProductCitations({
      repositoryRoot: root,
      docsDir: join(root, "docs/architecture"),
      productShapeCliPath: cliPath,
    });

    expect(outcome).toMatchObject({
      referenceState: "stale",
      cause: "process-failure",
      report,
    });
    expect(legacy).toMatchObject({
      status: "unavailable",
      provider: { referenceState: "stale", cause: "process-failure" },
    });
  });

  it("bounds combined subprocess output and rejects non-positive caller limits", async () => {
    const root = await makeRepository(true);
    const overflow = await assertReadOnly(root, () =>
      resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
        maxOutputBytes: 1,
      }),
    );
    expect(overflow).toMatchObject({
      availability: "available",
      cause: "output-overflow",
    });
    const invalidLimit = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
      timeoutMs: Infinity,
    });
    expect(invalidLimit).toMatchObject({
      availability: "available",
      cause: "invalid-limits",
    });
    const timedOut = await assertReadOnly(root, () =>
      resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
        timeoutMs: 1,
      }),
    );
    expect(timedOut).toMatchObject({
      availability: "available",
      cause: "timeout",
    });
  }, 15_000);

  it.skipIf(process.platform === "win32")(
    "settles a timeout even when a descendant inherits the provider output pipe",
    async () => {
      const root = await makeRepository(true);
      const cliPath = await writeProviderFixture(root, "", 0);
      await writeFile(
        cliPath,
        `import { spawn } from "node:child_process";
spawn(process.execPath, ["-e", 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)'], { stdio: "inherit" });
process.on("SIGTERM", () => {});
process.stdout.write("ready\\n");
setInterval(() => {}, 1000);
`,
      );
      const started = Date.now();

      const outcome = await resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath,
        timeoutMs: 200,
      });

      expect(outcome).toMatchObject({
        availability: "available",
        cause: "timeout",
      });
      expect(Date.now() - started).toBeLessThan(2_000);
    },
  );

  it("reports a spawn failure as distinct from a process exit", async () => {
    const root = await makeRepository(true);
    spawnFailure.root = root;
    try {
      const outcome = await resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
      });
      expect(outcome).toMatchObject({
        availability: "available",
        cause: "spawn-failure",
        process: { message: "Synthetic process creation failure." },
      });
    } finally {
      spawnFailure.root = null;
    }
  });

  it.each([
    ["invalid JSON", "not-json", 0, "invalid-json", "metadata"],
    ["invalid metadata shape", "{}", 0, "invalid-schema", "metadata"],
    ["process failure", "", 9, "process-failure", "metadata"],
    [
      "unsupported citation schema",
      JSON.stringify({ schema: "product-definition-as-code/citations/v2" }),
      0,
      "unsupported-schema",
      "citations",
    ],
  ])(
    "preserves the %s cause from a qualified public-bin fixture",
    async (_label, stdout, exitCode, cause, operation) => {
      const root = await makeRepository(true);
      const cliPath = await writeProviderFixture(root, stdout, exitCode);
      const outcome =
        operation === "citations"
          ? await verifyProductProviderCitations({
              root,
              consumer: "docs/architecture",
              cliPath,
            })
          : await resolveProductMetadata({
              root,
              id: "FR-ARC42-DOCUMENTATION",
              cliPath,
            });
      expect(outcome).toMatchObject({
        availability:
          cause === "unsupported-schema" ? "unsupported" : "available",
        cause,
      });
    },
  );

  it("reports unsupported installed versions before invoking any bin", async () => {
    const root = await makeRepository(false);
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape", "config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    const packageRoot = join(root, "node_modules", "@prodshape", "cli");
    await mkdir(packageRoot, { recursive: true });
    await writeFile(
      join(packageRoot, "package.json"),
      JSON.stringify({
        name: "@prodshape/cli",
        version: "0.26.1",
        bin: { prodshape: "dist/bin.js" },
      }),
    );
    const outcome = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
    });
    expect(outcome).toMatchObject({
      availability: "unsupported",
      cause: "unsupported-version",
      packageVersion: "0.26.1",
    });
  });

  it("reports zero checked citations as empty coverage", async () => {
    const root = await makeRepository(true);
    const outcome = await verifyProductProviderCitations({
      root,
      consumer: "docs/architecture",
      cliPath: productShapeCliPath,
    });
    expect(outcome).toMatchObject({
      availability: "available",
      referenceState: "current",
      coverage: { checked: 0, empty: true },
    });
  }, 15_000);

  it("qualifies a valid draft overlay while public reads preserve baseline provenance and all filesystem paths", async () => {
    const root = await makeRepository(true);
    await createDraftOverlay(root);
    const validation = spawnSync(
      process.execPath,
      [
        productShapeCliPath,
        "change",
        "validate",
        "CHG-PROVIDER-FIXTURE",
        "--format",
        "json",
      ],
      { cwd: root, encoding: "utf8" },
    );
    expect(
      validation.status,
      `${validation.stderr}\n${validation.stdout}`,
    ).toBe(0);
    expect(JSON.parse(validation.stdout).summary.errors).toBe(0);

    const metadata = await assertReadOnly(root, () =>
      resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
      }),
    );
    expect(metadata.reference.source).toBe(
      "custom/product/model/requirements/functional/fr-arc42-documentation.md",
    );
    expect(metadata.reference.digest).toBe(
      "sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7",
    );

    const draftId = await assertReadOnly(root, () =>
      resolveProductMetadata({
        root,
        id: "FR-PROVIDER-DRAFT-ONLY",
        cliPath: productShapeCliPath,
      }),
    );
    expect(draftId).toMatchObject({
      availability: "available",
      referenceState: "missing",
      cause: "unknown-id",
    });
    const expanded = await assertReadOnly(root, () =>
      expandProductContext({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
      }),
    );
    expect(expanded.content.title).toBe(
      "Create and Maintain Markdown arc42 Architecture Documentation",
    );

    const citations = await assertReadOnly(root, () =>
      verifyProductProviderCitations({
        root,
        consumer: "docs/architecture",
        cliPath: productShapeCliPath,
      }),
    );
    expect(citations.referenceState).toBe("current");

    const overflow = await assertReadOnly(root, () =>
      resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
        maxOutputBytes: 1,
      }),
    );
    expect(overflow.cause).toBe("output-overflow");
    const timeout = await assertReadOnly(root, () =>
      resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath: productShapeCliPath,
        timeoutMs: 1,
      }),
    );
    expect(timeout.cause).toBe("timeout");
  }, 30_000);

  it("passes paths with spaces and shell metacharacters as literal Node arguments", async () => {
    const parent = join(
      tmpdir(),
      `arcshape product provider $(literal) ${randomUUID()}`,
    );
    await mkdir(parent, { recursive: true });
    temporaryDirectories.push(parent);
    const root = await makeRepository(true, { parent });
    const result = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
    });
    expect(result).toMatchObject({
      availability: "available",
      reference: { id: "FR-ARC42-DOCUMENTATION" },
    });
  }, 15_000);

  it("does not run provider checks from default native validation even when installed and permitted", async () => {
    const root = await makeRepository(true);
    const { result } = await runValidate(["--format", "json"], {
      cwd: root,
      productShapeCliPath: "/does/not/run",
    });
    expect(result).not.toHaveProperty("productCitations");
  });

  it("emits reviewed CTX, CON, SH, PART and QA references while retaining native allocation and navigation", async () => {
    const root = await makeRepository(true);
    const navigationPath = join(
      root,
      "docs",
      "architecture",
      "05-building-block-view",
      "README.md",
    );
    const navigationBefore = await readFile(navigationPath, "utf8");
    const references = await emitReviewedCorrespondence(root);
    const result = await verifyProductProviderCitations({
      root,
      consumer: "docs/architecture",
      cliPath: productShapeCliPath,
    });
    expect(result.referenceState).toBe("current");
    expect(result.coverage.checked).toBe(5);
    expect(result.report.citations.map(({ id }) => id).sort()).toEqual(
      references.map(({ id }) => id).sort(),
    );
    expect(await readFile(navigationPath, "utf8")).toBe(navigationBefore);
    const allocation = await readFile(
      join(
        root,
        "docs",
        "architecture",
        "05-building-block-view",
        "provider-adapter.md",
      ),
      "utf8",
    );
    expect(allocation).toContain("BLK-PROVIDER-ADAPTER");
    expect(allocation).toContain("owns bounded invocation");

    const standalone = await makeRepository(false, { permission: true });
    const retainedPath = join(
      standalone,
      "docs",
      "architecture",
      "05-building-block-view",
      "product-correspondence.md",
    );
    await writeFile(
      retainedPath,
      await readFile(
        join(
          root,
          "docs",
          "architecture",
          "05-building-block-view",
          "product-correspondence.md",
        ),
      ),
    );
    const retained = await readFile(retainedPath, "utf8");
    const unavailable = await verifyProductProviderCitations({
      root: standalone,
      consumer: "docs/architecture",
    });
    expect(unavailable).toMatchObject({
      availability: "absent",
      cause: "provider-absent",
    });
    expect(await readFile(retainedPath, "utf8")).toBe(retained);
    expect(retained).toContain("pdac:cite id=");
    expect(retained).not.toContain("## Product definition copy");
  }, 30_000);
});

async function makeRepository(withModel, { permission = true, parent } = {}) {
  const root = parent
    ? join(parent, "repo")
    : await mkdtemp(join(tmpdir(), "arcshape-citations-test-"));
  await mkdir(root, { recursive: true });
  if (!parent) temporaryDirectories.push(root);
  const architectureDir = join(root, "docs", "architecture");
  await cp(
    join(packageRoot, "packages/cli/assets/architecture"),
    architectureDir,
    {
      recursive: true,
    },
  );

  if (withModel) {
    await cp(
      join(packageRoot, "docs", "product", "model"),
      join(root, "custom", "product", "model"),
      { recursive: true },
    );
    await cp(join(packageRoot, ".product"), join(root, ".product"), {
      recursive: true,
    });
    const productConfig = await readFile(
      join(root, ".product", "config.yaml"),
      "utf8",
    );
    await writeFile(
      join(root, ".product", "config.yaml"),
      productConfig.replace(
        "product-root: docs/product",
        "product-root: custom/product",
      ),
    );
  }
  if (permission) {
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape", "config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
  }
  return root;
}

async function writeProviderFixture(root, stdout, exitCode) {
  const packageRoot = join(root, "node_modules", "@prodshape", "cli");
  const bin = join(packageRoot, "dist", "bin.js");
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
  await writeFile(
    bin,
    `process.stdout.write(${JSON.stringify(stdout)}); process.exitCode = ${exitCode};\n`,
  );
  return bin;
}

async function createDraftOverlay(root) {
  await writeFile(join(root, ".gitignore"), ".provider-ignored/\n");
  await mkdir(join(root, ".provider-ignored"), { recursive: true });
  await writeFile(
    join(root, ".provider-ignored", "ignored.txt"),
    "inventory includes ignored bytes\n",
  );
  await mkdir(join(root, ".hidden-fixture"), { recursive: true });
  await writeFile(
    join(root, ".hidden-fixture", "hidden.txt"),
    "inventory includes hidden bytes\n",
  );
  try {
    await symlink(
      "model",
      join(root, "custom", "product", ".model-link"),
      "junction",
    );
  } catch (error) {
    if (!new Set(["EPERM", "EACCES", "ENOTSUP"]).has(error.code)) throw error;
  }
  const changeRoot = join(
    root,
    "custom",
    "product",
    "changes",
    "active",
    "chg-provider-fixture",
  );
  const original = join(
    root,
    "custom",
    "product",
    "model",
    "requirements",
    "functional",
    "fr-arc42-documentation.md",
  );
  const proposed = join(
    changeRoot,
    "proposed",
    "requirements",
    "functional",
    "fr-arc42-documentation.md",
  );
  await mkdir(join(changeRoot, "proposed", "requirements", "functional"), {
    recursive: true,
  });
  let replacement = await readFile(original, "utf8");
  replacement = replacement
    .replace("status: active", "status: draft")
    .replace(
      "Create and Maintain Markdown arc42 Architecture Documentation",
      "Draft replacement that is never baseline authority",
    );
  await writeFile(proposed, replacement);
  await writeFile(
    join(
      changeRoot,
      "proposed",
      "requirements",
      "functional",
      "fr-provider-draft-only.md",
    ),
    `---
id: FR-PROVIDER-DRAFT-ONLY
type: functional-requirement
title: Draft-only provider fixture
status: draft
derived-from:
  - UC-LINK-PRODUCT-DEFINITION
verification:
  - scenario: This identity exists only in a proposed overlay.
uses-terms:
  - TERM-APPROVED-PRODUCT-DEFINITION
---

## Requirement

This draft meaning must never resolve as baseline truth.

## Rationale

The fixture proves overlay exclusion.
`,
  );
  await writeFile(
    join(changeRoot, "change.md"),
    `---
id: CHG-PROVIDER-FIXTURE
type: product-change
title: Provider fixture baseline exclusion
status: draft
base-revision: '00937e2'
operations:
  add:
    - FR-PROVIDER-DRAFT-ONLY
  modify:
    - FR-ARC42-DOCUMENTATION
  remove: []
---

## Problem

A synthetic draft overlays a baseline artifact and introduces a draft-only identity.

## Intended Product Outcome

The public read operations continue to use only the configured accepted baseline.

## Rationale

This fixture demonstrates authority boundaries and does not attest human approval.

## Affected Product Areas

Optional ProductShape provider reads.

## Open Questions

None.

## Product Acceptance

The draft overlay remains unavailable through baseline reads.

## Out of Scope

Approval, applying the change, or accepting a new product baseline.
`,
  );
}

async function emitReviewedCorrespondence(root) {
  const directory = join(
    root,
    "docs",
    "architecture",
    "05-building-block-view",
  );
  const mappings = [
    [
      "CTX-PRODUCT-BOUNDARY",
      "TERM-ARCHITECTURE-DOCUMENTATION",
      "The product term supplies meaning; the local context keeps its architecture identity.",
    ],
    [
      "CON-PROVIDER-PERMISSION",
      "CON-STANDALONE-ARCHITECTURE",
      "The product constraint informs standalone behavior; this local constraint retains the provider permission boundary.",
    ],
    [
      "SH-PROVIDER-ADAPTER",
      "FR-PRODUCT-DEFINITION-LINKS",
      "The product requirement informs integration; this local solution approach allocates process ownership.",
    ],
    [
      "PART-PRODUCT-PROVIDER",
      "ACT-REPOSITORY-MAINTAINER",
      "The product actor is cited as an external participant source; the architecture participant remains distinct.",
    ],
    [
      "QA-BOUNDED-PROVIDER-READ",
      "QR-ARCHITECTURE-QUERY-LATENCY",
      "The product quality requirement is cited while this local quality scenario states its adapter boundary.",
    ],
  ];
  const sections = [];
  for (const [localId, id, note] of mappings) {
    const marker = await emitPublicCitation(root, id);
    sections.push(`### ${localId} → ${id}\n\n${note}\n\n${marker}`);
  }
  await writeFile(
    join(directory, "product-correspondence.md"),
    `# Reviewed synthetic correspondence\n\nThis test mapping is maintainer-reviewed fixture data. It does not declare approval, automatic semantic identity, or a duplicate product definition.\n\n${sections.join("\n\n")}\n`,
  );
  await writeFile(
    join(directory, "provider-adapter.md"),
    `---\nid: BLK-PROVIDER-ADAPTER\ntype: building-block\ntitle: Optional ProductShape adapter\nsummary: Owns bounded invocation and projection of public provider results.\narc42-section: "05"\nstatus: current\nresponsibility: The architecture component owns bounded invocation and result projection.\n---\n\nThe local allocation stays meaningful if the external provider disappears.\n`,
  );
  return mappings.map(([localId, id]) => ({ localId, id }));
}

async function emitPublicCitation(root, id) {
  const inspect = spawnSync(
    process.execPath,
    [productShapeCliPath, "inspect", id, "--format", "json"],
    { cwd: root, encoding: "utf8" },
  );
  if (inspect.status !== 0)
    throw new Error(inspect.stderr || `Could not inspect ${id}.`);
  const digest = JSON.parse(inspect.stdout).digest;
  const cite = spawnSync(
    process.execPath,
    [productShapeCliPath, "cite", "--id", id, "--digest", digest],
    { cwd: root, encoding: "utf8" },
  );
  if (cite.status !== 0)
    throw new Error(cite.stderr || `Could not cite ${id}.`);
  return cite.stdout.trim();
}

async function filesystemInventory(root) {
  const inventory = [];
  async function visit(relativePath = "") {
    const absolutePath = join(root, relativePath);
    for (const name of (await readdir(absolutePath)).sort()) {
      const childPath = relativePath ? join(relativePath, name) : name;
      const fullPath = join(root, childPath);
      const stat = await lstat(fullPath);
      if (stat.isSymbolicLink())
        inventory.push([childPath, "symlink", await readlink(fullPath)]);
      else if (stat.isDirectory()) {
        inventory.push([childPath, "directory"]);
        await visit(childPath);
      } else if (stat.isFile())
        inventory.push([
          childPath,
          "file",
          createHash("sha256")
            .update(await readFile(fullPath))
            .digest("hex"),
        ]);
      else inventory.push([childPath, "other"]);
    }
  }
  await visit();
  return inventory;
}

async function assertReadOnly(root, operation) {
  const before = await filesystemInventory(root);
  const result = await operation();
  expect(await filesystemInventory(root)).toEqual(before);
  return result;
}

async function writeCitation(root, id, suppliedDigest) {
  const artifactPath = join(
    root,
    "custom",
    "product",
    "model",
    "requirements",
    "functional",
    "fr-arc42-documentation.md",
  );
  const artifact = await readFile(artifactPath);
  const digest =
    suppliedDigest ?? createHash("sha256").update(artifact).digest("hex");
  const readmePath = join(root, "docs", "architecture", "README.md");
  const readme = await readFile(readmePath, "utf8");
  await writeFile(
    readmePath,
    `${readme}\n<!-- pdac:cite id="${id}" digest="sha256:${digest}" -->\n`,
  );
}
