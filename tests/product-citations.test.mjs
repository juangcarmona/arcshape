import { createHash } from "node:crypto";
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  readlink,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import { dirname, join, relative, resolve } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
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
import { compileArchitectureGraph } from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { runArchitectureQuery } from "../packages/cli/src/architecture-artifacts/queries.mjs";
import {
  expandProductContext,
  readProductProviderPermission,
  resolveProductMetadata,
  sameRepositoryRelativePath,
  verifyProductProviderCitations,
} from "../packages/cli/src/product-provider-v1.mjs";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const productShapeCliPath = require.resolve("@prodshape/cli/dist/bin.js");
const temporaryDirectories = [];

describe("repository-relative provider path matching", () => {
  it("normalizes equivalent Win32 path separators without folding names", () => {
    expect(
      sameRepositoryRelativePath(
        "docs/architecture/decisions/adr-09.md",
        "docs\\architecture\\decisions\\adr-09.md",
        path.win32,
      ),
    ).toBe(true);
    expect(
      sameRepositoryRelativePath(
        "Docs\\Architecture\\ADR.md",
        "docs\\architecture\\ADR.md",
        path.win32,
      ),
    ).toBe(false);
  });

  it("rejects different consumers, absolute paths and paths outside the repository", () => {
    expect(
      sameRepositoryRelativePath(
        "docs\\architecture\\a.md",
        "docs\\architecture\\b.md",
        path.win32,
      ),
    ).toBe(false);
    expect(
      sameRepositoryRelativePath(
        "docs\\architecture\\adr.md",
        "docs\\architecture\\adr.md-archive",
        path.win32,
      ),
    ).toBe(false);
    expect(
      sameRepositoryRelativePath("C:\\repo\\a.md", "a.md", path.win32),
    ).toBe(false);
    expect(
      sameRepositoryRelativePath("..\\outside.md", "outside.md", path.win32),
    ).toBe(false);
  });

  it("keeps backslashes literal on POSIX and preserves encoded filename characters", () => {
    expect(
      sameRepositoryRelativePath("docs\\adr.md", "docs/adr.md", path.posix),
    ).toBe(false);
    expect(
      sameRepositoryRelativePath(
        "docs/ADR%20one.md",
        "docs/ADR%20one.md",
        path.posix,
      ),
    ).toBe(true);
    expect(
      sameRepositoryRelativePath(
        "docs/ADR%20one.md",
        "docs/ADR one.md",
        path.posix,
      ),
    ).toBe(false);
  });
});

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("ProductShape citation validation", () => {
  it("reads provider permission through the guarded repository reader", async () => {
    const root = await makeRepository(false);
    const relativeRoot = relative(process.cwd(), root);

    await expect(readProductProviderPermission(root)).resolves.toBe(true);
    await expect(readProductProviderPermission(relativeRoot)).resolves.toBe(
      true,
    );

    const missingRoot = await makeRepository(false, { permission: false });
    await expect(readProductProviderPermission(missingRoot)).resolves.toBe(
      false,
    );
  });

  it.runIf(process.platform !== "win32")(
    "fails closed for an external permission symlink without invoking ProductShape",
    async () => {
      const root = await makeRepository(true);
      const outside = await mkdtemp(
        join(tmpdir(), "arcshape-permission-outside-"),
      );
      temporaryDirectories.push(outside);
      const target = join(outside, "config.yaml");
      const config = join(root, ".arcshape", "config.yaml");
      await writeFile(
        target,
        "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
      );
      const cliPath = await writeInvocationRecordingProviderFixture(root);
      const providerMarker = join(
        dirname(dirname(cliPath)),
        "provider-invoked.txt",
      );

      await expect(
        resolveProductMetadata({
          root,
          id: "FR-ARC42-DOCUMENTATION",
          cliPath,
        }),
      ).resolves.toMatchObject({
        availability: "available",
        cause: "invalid-schema",
      });
      await expect(readFile(providerMarker, "utf8")).resolves.toBe("invoked\n");
      await rm(providerMarker);

      await rm(config);
      await symlink(target, config);

      await expect(readProductProviderPermission(root)).resolves.toBe(false);
      await expect(
        resolveProductMetadata({
          root,
          id: "FR-ARC42-DOCUMENTATION",
          cliPath,
        }),
      ).resolves.toMatchObject({
        availability: "disabled",
        cause: "provider-disabled",
      });
      await expect(readFile(providerMarker, "utf8")).rejects.toMatchObject({
        code: "ENOENT",
      });
    },
  );

  it.runIf(process.platform !== "win32")(
    "returns disabled promptly when the permission path is a FIFO",
    async () => {
      const root = await makeRepository(false, { permission: false });
      const config = join(root, ".arcshape", "config.yaml");
      await mkdir(join(root, ".arcshape"), { recursive: true });
      execFileSync("mkfifo", [config]);
      const moduleUrl = new URL(
        "../packages/cli/src/product-provider-v1.mjs",
        import.meta.url,
      ).href;
      const script = `import { readProductProviderPermission } from ${JSON.stringify(moduleUrl)}; console.log(await readProductProviderPermission(${JSON.stringify(root)}));`;
      const result = spawnSync(
        process.execPath,
        ["--input-type=module", "-e", script],
        { encoding: "utf8", timeout: 1_500, killSignal: "SIGKILL" },
      );

      expect(result.error).toBeUndefined();
      expect(result.status).toBe(0);
      expect(result.stdout.trim()).toBe("false");
    },
  );

  it("treats an explicit provider check with no live references as not applicable", async () => {
    const root = await makeRepository(false);

    const { result, exitCode } = await runValidate(
      ["--citations", "--format", "json"],
      { cwd: root },
    );

    expect(exitCode).toBe(0);
    expect(result).toMatchObject({
      valid: true,
      checks: {
        productCitations: {
          status: "not-applicable",
          required: false,
          coverage: { liveConsumers: 0, typedBindings: 0 },
        },
      },
    });
    expect(result).not.toHaveProperty("productCitations");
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

  it("serializes current and proposal provider reports without circular references", async () => {
    const root = await makeRepository(true);
    const productId = "FR-ARC42-DOCUMENTATION";
    const marker = await emitPublicCitation(root, productId);
    const artifact = (id, status, title) =>
      [
        "---",
        `id: ${id}`,
        "type: context-definition",
        `title: ${title}`,
        "summary: Product-linked architecture context for validation output.",
        'arc42-section: "01"',
        `status: ${status}`,
        "category: capability",
        "product-ref:",
        "  provider: productshape",
        `  id: ${productId}`,
        "---",
        "Architecture-owned context remains distinct from product meaning.",
        marker,
        "",
      ].join("\n");
    const currentConsumer =
      "docs/architecture/01-introduction-and-goals/CTX-CURRENT-PRODUCT.md";
    const proposalConsumer = "docs/proposals/CTX-PROPOSED-PRODUCT.md";
    await mkdir(dirname(join(root, currentConsumer)), { recursive: true });
    await mkdir(dirname(join(root, proposalConsumer)), { recursive: true });
    await writeFile(
      join(root, currentConsumer),
      artifact("CTX-CURRENT-PRODUCT", "current", "Current product context"),
    );
    await writeFile(
      join(root, proposalConsumer),
      artifact("CTX-PROPOSED-PRODUCT", "proposed", "Proposed product context"),
    );

    const output = { stdout: "", stderr: "" };
    const validation = await runValidate(
      [
        "--strict",
        "--proposal",
        "docs/proposals",
        "--citations",
        "--format",
        "json",
      ],
      {
        cwd: root,
        productShapeCliPath,
        stdout: { write: (chunk) => (output.stdout += chunk) },
        stderr: { write: (chunk) => (output.stderr += chunk) },
      },
    );

    expect(validation.exitCode, output.stderr).toBe(0);
    const report = JSON.parse(output.stdout);
    expect(report).toMatchObject({
      valid: true,
      checks: {
        proposal: { status: "verified", required: true },
        productCitations: { status: "verified", required: true },
      },
      provenance: {
        proposal: {
          directory: "docs/proposals",
          overlayFingerprint: expect.stringMatching(/^[a-f0-9]{64}$/),
        },
      },
    });

    const consumerReports = report.checks.productCitations.coverage.consumers;
    for (const consumer of [currentConsumer, proposalConsumer]) {
      const currentReport = consumerReports.find(
        ({ consumer: source }) => source === consumer,
      );
      expect(currentReport).toMatchObject({
        status: "verified",
        provider: {
          availability: "available",
          packageVersion: "0.26.0",
        },
      });
      expect(currentReport.citations).toContainEqual(
        expect.objectContaining({
          id: productId,
          status: "current",
          source: consumer,
        }),
      );
    }

    const proposalConsumers = report.productCitations.proposalConsumers;
    for (const consumer of [currentConsumer, proposalConsumer]) {
      const currentReport = proposalConsumers.find(
        ({ consumer: source }) => source === consumer,
      );
      expect(currentReport.result.status).toBe("verified");
      expect(currentReport.result.citations).toContainEqual(
        expect.objectContaining({ id: productId, status: "current" }),
      );
    }
  }, 30_000);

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

  it.each([
    ["compatibility", [], 0, "warning"],
    ["strict", ["--strict"], 1, "error"],
  ])(
    "reports a stale ProductShape pin through runValidate in %s mode and both output formats",
    async (mode, modeArgs, expectedExit, severity) => {
      const root = await makeRepository(true);
      await writeCitation(root, "FR-ARC42-DOCUMENTATION", "0".repeat(64));

      for (const format of ["json", "text"]) {
        const expectedStream =
          format === "json" || expectedExit === 0 ? "stdout" : "stderr";
        const output = { stdout: "", stderr: "" };
        const result = await runValidate(
          [...modeArgs, "--citations", "--format", format],
          {
            cwd: root,
            productShapeCliPath,
            stdout: { write: (chunk) => (output.stdout += chunk) },
            stderr: { write: (chunk) => (output.stderr += chunk) },
          },
        );

        expect(result.exitCode, `${mode}/${format}`).toBe(expectedExit);
        expect(result.result.valid, `${mode}/${format}`).toBe(
          expectedExit === 0,
        );
        expect(result.result.checks.productCitations).toMatchObject({
          status: "stale",
          required: true,
          diagnostics: [
            expect.objectContaining({ severity, code: "PRODUCT061" }),
          ],
        });
        expect(result.result.productCitations.summary).toMatchObject({
          total: 1,
          stale: 1,
        });
        if (format === "json") {
          const rendered = JSON.parse(output[expectedStream]);
          expect(rendered).toMatchObject({
            valid: expectedExit === 0,
            mode,
            checks: {
              productCitations: {
                status: "stale",
                required: true,
              },
            },
          });
        } else {
          expect(output[expectedStream]).toContain(
            `${expectedExit === 0 ? "Valid" : "Invalid"} arc42 documentation`,
          );
          expect(output[expectedStream]).toContain(
            "stale            productCitations",
          );
          expect(output[expectedStream]).toContain(`${severity} PRODUCT061`);
        }
        expect(output[expectedStream]).not.toMatch(
          /verified\s+productCitations|"productCitations"\s*:\s*\{\s*"status"\s*:\s*"verified"/,
        );
      }
    },
    process.platform === "win32" ? 120_000 : 30_000,
  );

  it("requires the absent optional verifier for live PDaC citations", async () => {
    const root = await makeRepository(true);
    await writeCitation(root, "FR-ARC42-DOCUMENTATION");

    const { result, exitCode } = await runValidate(
      ["--citations", "--format", "json"],
      { cwd: root },
    );

    expect(exitCode).toBe(1);
    expect(result.checks.productCitations).toMatchObject({
      status: "unavailable",
      required: true,
    });
    expect(result.productCitations).toMatchObject({
      status: "unavailable",
      provider: { availability: "absent", cause: "provider-absent" },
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
    const expandedJson = JSON.stringify(expanded);
    const expandedBytes = Buffer.byteLength(expandedJson);
    expect(expanded.coverage.bytes).toBe(expandedBytes);
    expect(expandedBytes).toBeLessThanOrEqual(64_000);
    expect(expanded.process).not.toHaveProperty("stdout");
    expect(
      expandedJson.split(JSON.stringify(expanded.content.body)).length - 1,
    ).toBe(1);
    expect(
      expanded.content.related.every((item) => !Object.hasOwn(item, "body")),
    ).toBe(true);

    const probe = await expandProductContext({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
      maxEnvelopeBytes: 4_537,
    });
    if (expandedBytes > 4_537) {
      expect(probe).toMatchObject({
        availability: "available",
        cause: "envelope-overflow",
        coverage: {
          minimumEnvelopeBytes: expandedBytes,
          maxEnvelopeBytes: 4_537,
        },
      });
      expect(probe).not.toHaveProperty("content");
      expect(probe.process).not.toHaveProperty("stdout");
    } else {
      const probeJson = JSON.stringify(probe);
      expect(Buffer.byteLength(probeJson)).toBe(probe.coverage.bytes);
      expect(probe.coverage.bytes).toBeLessThanOrEqual(4_537);
      expect(
        probeJson.split(JSON.stringify(probe.content.body)).length - 1,
      ).toBe(1);
    }

    const tooSmall = await expandProductContext({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
      maxEnvelopeBytes: expandedBytes - 1,
    });
    expect(tooSmall).toMatchObject({
      availability: "available",
      cause: "envelope-overflow",
      coverage: { minimumEnvelopeBytes: expandedBytes },
    });
  }, 15_000);

  it("publishes selected product context through the public 0.26.0 CLI at the native query boundary", async () => {
    const root = await makeRepository(true);
    const id = "FR-ARC42-DOCUMENTATION";
    const source = "docs/architecture/01-introduction/CTX-product-boundary.md";
    const architecturePath = join(root, source);
    const providerLink = join(root, "node_modules/@prodshape/cli");
    const productPackageRoot = dirname(dirname(productShapeCliPath));
    let output = "";
    let error = "";
    try {
      await mkdir(dirname(architecturePath), { recursive: true });
      await mkdir(dirname(providerLink), { recursive: true });
      await symlink(productPackageRoot, providerLink, "junction");
      const marker = await emitPublicCitation(root, id);
      await writeFile(
        architecturePath,
        `---\nid: CTX-PRODUCT-BOUNDARY\ntype: context-definition\ntitle: Product boundary\nsummary: Architecture context bound to the public product baseline.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${id}\n---\nArchitecture retains its own implementation allocation.\n\n${marker}\n`,
      );

      const result = await runArchitectureQuery(
        [
          "context",
          "--id",
          "CTX-PRODUCT-BOUNDARY",
          "--include-product",
          "--format",
          "json",
        ],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        },
      );
      expect(result.exitCode, error).toBe(0);
      const report = JSON.parse(output);
      expect(report.productProvider).toMatchObject({
        state: "available",
        packageVersion: "0.26.0",
        operations: expect.arrayContaining([
          expect.objectContaining({
            operation: "context",
            packageVersion: "0.26.0",
            process: expect.objectContaining({ exitCode: 0 }),
          }),
          expect.objectContaining({
            operation: "citations",
            packageVersion: "0.26.0",
            process: expect.objectContaining({ exitCode: 0 }),
          }),
        ]),
      });
      expect(report.coverage).toMatchObject({
        reviewComplete: true,
        requiredProductBindings: [
          expect.objectContaining({
            qualifiedId: `productshape:${id}`,
            state: "current-by-pin",
          }),
        ],
      });
      const productBodies = report.items.flatMap((item) =>
        (item.productBindings ?? [])
          .map((binding) => binding.productContent?.body)
          .filter(Boolean),
      );
      expect(productBodies).toHaveLength(1);
      expect(productBodies[0]).toContain("ArcShape must help maintainers");
      expect(
        JSON.stringify(report).match(/ArcShape must help maintainers/g),
      ).toHaveLength(1);
      expect(report.requiredProductBindings[0].state).toBe("current-by-pin");
      expect(report.coverage.requiredProductBindings[0].state).toBe(
        "current-by-pin",
      );
      expect(Buffer.byteLength(output, "utf8")).toBeLessThanOrEqual(16 * 1024);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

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
    expect(result.process).not.toHaveProperty("stdout");
    expect(
      JSON.stringify(result).split(JSON.stringify(result.report)).length - 1,
    ).toBe(1);
  }, 15_000);

  it("preserves the public unknown-ID result when the configured model is empty", async () => {
    const root = await makeRepository(false);
    const configuredRoot = join(root, ".product");
    await mkdir(configuredRoot, { recursive: true });
    await cp(
      join(packageRoot, ".product", "config.yaml"),
      join(configuredRoot, "config.yaml"),
    );
    await expect(readdir(join(root, "docs", "product"))).rejects.toMatchObject({
      code: "ENOENT",
    });

    const packageMetadata = JSON.parse(
      await readFile(
        join(dirname(dirname(productShapeCliPath)), "package.json"),
        "utf8",
      ),
    );
    expect(packageMetadata.version).toBe("0.26.0");
    const result = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: productShapeCliPath,
    });
    expect(result).toMatchObject({
      availability: "available",
      packageVersion: "0.26.0",
      referenceState: "missing",
      cause: "unknown-id",
      message:
        "ProductShape baseline does not contain 'FR-ARC42-DOCUMENTATION'.",
      process: {
        exitCode: 1,
        cause: "process-failure",
        message: "error: Unknown artifact ID 'FR-ARC42-DOCUMENTATION'",
      },
      coverage: { checked: 1, empty: false },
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
    expect(outcome.process).not.toHaveProperty("stdout");
    expect(
      JSON.stringify(outcome).split(JSON.stringify(outcome.report)).length - 1,
    ).toBe(1);
  });

  it("bounds process diagnostics without returning captured provider output", async () => {
    const root = await makeRepository(true);
    const cliPath = await writeProviderFixture(root, "{}", 9);
    await writeFile(
      cliPath,
      `process.stdout.write(JSON.stringify({id:'FR-ARC42-DOCUMENTATION',type:'requirement',title:'Documentation',status:'current',path:'docs/product/model/requirement.md',digest:'sha256:${"0".repeat(64)}',outgoing:[],incoming:[]}));\nprocess.stderr.write('diagnostic'.repeat(1000));\nprocess.exitCode = 9;\n`,
    );

    const outcome = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath,
    });

    expect(outcome).toMatchObject({
      availability: "available",
      cause: "process-failure",
    });
    expect(outcome.process).not.toHaveProperty("stdout");
    expect(Buffer.byteLength(outcome.process.stderr)).toBeLessThanOrEqual(
      2_048,
    );
    expect(Buffer.byteLength(outcome.process.message)).toBeLessThanOrEqual(
      2_048,
    );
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

  it("preserves provider diagnostics through a directory alias to its public bin", async () => {
    const root = await makeRepository(true);
    const bin = await writeProviderFixture(root, "not-json", 0);
    const packageRoot = dirname(dirname(bin));
    const aliasRoot = join(root, "provider-package-alias");
    await symlink(packageRoot, aliasRoot, "junction");

    const outcome = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
      cliPath: join(aliasRoot, "dist", "bin.js"),
    });

    expect(outcome).toMatchObject({
      availability: "available",
      cause: "invalid-json",
    });
  });

  it("rejects alternate and missing explicit bins", async () => {
    const root = await makeRepository(true);
    const bin = await writeProviderFixture(root, "{}", 0);
    const alternateBin = join(dirname(bin), "alternate.js");
    await writeFile(alternateBin, "process.exitCode = 0;\n");

    for (const cliPath of [alternateBin, join(dirname(bin), "missing.js")]) {
      const outcome = await resolveProductMetadata({
        root,
        id: "FR-ARC42-DOCUMENTATION",
        cliPath,
      });

      expect(outcome).toMatchObject({
        availability: "unsupported",
        cause: "custom-bin-mismatch",
      });
    }
  });

  it("reports a missing package-declared bin as unavailable", async () => {
    const root = await makeRepository(false);
    const packageRoot = join(root, "node_modules", "@prodshape", "cli");
    await mkdir(packageRoot, { recursive: true });
    await writeFile(
      join(packageRoot, "package.json"),
      JSON.stringify({
        name: "@prodshape/cli",
        version: "0.26.0",
        engines: { node: ">=22.0.0" },
        bin: { prodshape: "dist/bin.js" },
      }),
    );

    const outcome = await resolveProductMetadata({
      root,
      id: "FR-ARC42-DOCUMENTATION",
    });

    expect(outcome).toMatchObject({
      availability: "unavailable",
      cause: "public-bin-unreadable",
    });
  });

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

  it("supports the explicit repository-root consumer through the API and compatibility wrapper", async () => {
    const root = await makeRepository(true);
    await writeCitation(root, "FR-ARC42-DOCUMENTATION");

    const direct = await assertReadOnly(root, () =>
      verifyProductProviderCitations({
        root,
        consumer: ".",
        cliPath: productShapeCliPath,
      }),
    );
    const wrapped = await assertReadOnly(root, () =>
      verifyProductCitations({
        repositoryRoot: root,
        docsDir: root,
        productShapeCliPath,
      }),
    );

    const directProcess = direct.process;
    const directFailureMetadata = {
      availability: direct.availability,
      referenceState: direct.referenceState ?? null,
      cause: direct.cause ?? null,
      process: directProcess
        ? {
            cause: directProcess.cause ?? null,
            exitCode: directProcess.exitCode ?? null,
            signal: directProcess.signal ?? null,
            timeoutMs: directProcess.timeoutMs ?? null,
          }
        : null,
    };
    expect(
      direct,
      `Provider result metadata: ${JSON.stringify(directFailureMetadata)}`,
    ).toMatchObject({
      availability: "available",
      referenceState: "current",
      report: { targets: ["."] },
    });
    expect(wrapped).toMatchObject({
      status: "verified",
      citations: [expect.objectContaining({ id: "FR-ARC42-DOCUMENTATION" })],
    });
    for (const consumer of [
      "",
      "./docs",
      "docs/./architecture",
      "docs/../architecture",
      "docs//architecture",
      "docs\\architecture",
      resolve(root, "docs/architecture"),
    ]) {
      expect(
        await verifyProductProviderCitations({
          root,
          consumer,
          cliPath: productShapeCliPath,
        }),
      ).toMatchObject({ cause: "invalid-request" });
    }
  }, 20_000);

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
    const parent = await mkdtemp(
      join(tmpdir(), "arcshape product provider $(literal) "),
    );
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
    const graph = await compileArchitectureGraph(root);
    expect(graph.diagnostics).toEqual([]);
    const typed = graph.graph.nodes.filter(({ localId }) =>
      references.some(({ localId: id }) => id === localId),
    );
    expect(
      typed
        .map(({ localId, type }) => [localId, type])
        .sort(([left], [right]) => left.localeCompare(right)),
    ).toEqual([
      ["CON-PROVIDER-PERMISSION", "constraint"],
      ["CTX-PRODUCT-BOUNDARY", "context-definition"],
      ["PART-PRODUCT-PROVIDER", "participant"],
      ["QA-BOUNDED-PROVIDER-READ", "quality-scenario"],
      ["SH-PROVIDER-ADAPTER", "stakeholder"],
    ]);
    expect(
      typed.find(({ localId }) => localId === "CTX-PRODUCT-BOUNDARY").metadata[
        "product-ref"
      ],
    ).toEqual({
      provider: "productshape",
      id: "TERM-ARCHITECTURE-DOCUMENTATION",
    });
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
    const typedPaths = [
      ...references.map(({ file }) => file),
      "docs/architecture/05-building-block-view/provider-adapter.md",
      "docs/architecture/05-building-block-view/product-correspondence.md",
    ];
    for (const relativePath of typedPaths) {
      const target = join(standalone, relativePath);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, await readFile(join(root, relativePath), "utf8"));
    }
    const nativeBefore = await compileArchitectureGraph(standalone);
    expect(nativeBefore.diagnostics).toEqual([]);
    const nativeIdsBefore = nativeBefore.graph.nodes
      .map(({ localId }) => localId)
      .sort();
    const retainedPath = join(
      standalone,
      "docs",
      "architecture",
      "05-building-block-view",
      "product-correspondence.md",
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
    expect(retained).toContain("predefined fixture links");
    expect(retained).not.toContain("product definition copy");
    const nativeAfter = await compileArchitectureGraph(standalone);
    expect(nativeAfter.diagnostics).toEqual([]);
    expect(
      nativeAfter.graph.nodes.map(({ localId }) => localId).sort(),
    ).toEqual(nativeIdsBefore);
    expect(
      nativeAfter.graph.nodes.filter(({ localId }) =>
        references.some(({ localId: id }) => id === localId),
      ),
    ).toHaveLength(5);
    for (const node of nativeAfter.graph.nodes.filter(({ localId }) =>
      references.some(({ localId: id }) => id === localId),
    )) {
      expect(node.bodyByteRange).toBeTruthy();
      expect(node.metadata).not.toHaveProperty("body");
      const body = await readFile(join(standalone, node.source), "utf8");
      expect(body).toContain("pdac:cite id=");
      expect(body).toBe(await readFile(join(root, node.source), "utf8"));
    }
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

async function writeInvocationRecordingProviderFixture(root) {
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
    `import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const marker = join(dirname(dirname(fileURLToPath(import.meta.url))), "provider-invoked.txt");
writeFileSync(marker, "invoked\\n");
process.stdout.write("{}");
`,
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
  const mappings = [
    [
      "CTX-PRODUCT-BOUNDARY",
      "TERM-ARCHITECTURE-DOCUMENTATION",
      "context-definition",
      "03-context-and-scope",
      "Documentation product boundary",
      "A local context with an explicit reference to product-owned terminology.",
      [
        "category: capability",
        "product-ref:",
        "  provider: productshape",
        "  id: TERM-ARCHITECTURE-DOCUMENTATION",
      ],
      "This context preserves the architecture boundary while linking to product-owned terminology.",
    ],
    [
      "CON-PROVIDER-PERMISSION",
      "CON-STANDALONE-ARCHITECTURE",
      "constraint",
      "02-constraints",
      "Explicit provider access constraint",
      "The adapter is read-only and requires an explicit selected consumer request.",
      [
        'statement: "Provider calls require an explicit request and cannot change native architecture results."',
      ],
      "This architecture constraint retains local permission and failure behavior.",
    ],
    [
      "SH-PROVIDER-ADAPTER",
      "FR-PRODUCT-DEFINITION-LINKS",
      "stakeholder",
      "05-building-block-view",
      "Provider integration stakeholder",
      "The stakeholder needs independently traceable architecture and product references.",
      ["concerns: [BLK-PROVIDER-ADAPTER]"],
      "This stakeholder concern belongs to the architecture integration context.",
    ],
    [
      "PART-PRODUCT-PROVIDER",
      "ACT-REPOSITORY-MAINTAINER",
      "participant",
      "03-context-and-scope",
      "Product definition provider",
      "The product provider remains an external system at the architecture boundary.",
      [
        "category: external-system",
        'boundary: "Public CLI invocation within the explicitly selected repository."',
      ],
      "This participant describes only the architecture-side provider boundary.",
    ],
    [
      "QA-BOUNDED-PROVIDER-READ",
      "QR-ARCHITECTURE-QUERY-LATENCY",
      "quality-scenario",
      "10-quality-requirements",
      "Bounded optional provider read",
      "A selected provider read remains independently bounded by time and output.",
      [
        'stimulus: "A consumer explicitly requests one provider operation."',
        'response: "ArcShape returns within finite process and output limits."',
        "concerns:",
        "  - CTX-PRODUCT-BOUNDARY",
        "  - CON-PROVIDER-PERMISSION",
      ],
      "This local scenario covers the adapter's own bounded operation contract.",
    ],
  ];
  const artifacts = [];
  for (const [
    localId,
    productId,
    type,
    section,
    title,
    summary,
    familyFields,
    body,
  ] of mappings) {
    const marker = await emitPublicCitation(root, productId);
    const file = `docs/architecture/${section}/${localId.toLowerCase()}.md`;
    const target = join(root, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(
      target,
      [
        "---",
        `id: ${localId}`,
        `type: ${type}`,
        `title: ${JSON.stringify(title)}`,
        `summary: ${JSON.stringify(summary)}`,
        `arc42-section: "${section.slice(0, 2)}"`,
        "status: current",
        ...familyFields,
        "---",
        "",
        `# ${title}`,
        "",
        body,
        "",
        marker,
        "",
      ].join("\n"),
    );
    artifacts.push({ localId, id: productId, file });
  }
  const table = artifacts
    .map(
      ({ localId, id, file }) => `| \`${localId}\` | \`${id}\` | \`${file}\` |`,
    )
    .join("\n");
  await writeFile(
    join(
      root,
      "docs/architecture/05-building-block-view/product-correspondence.md",
    ),
    `# Synthetic product correspondence\n\nThese predefined fixture links exercise distinct architecture artifacts and product citations. They are not evidence that a real adopter has reviewed or approved the correspondence, and they contain no copied product bodies.\n\n| Architecture artifact | Product identity | Typed source |\n| --- | --- | --- |\n${table}\n`,
  );
  await writeFile(
    join(root, "docs/architecture/05-building-block-view/provider-adapter.md"),
    `---\nid: BLK-PROVIDER-ADAPTER\ntype: building-block\ntitle: Optional ProductShape adapter\nsummary: Owns bounded invocation and projection of public provider results.\narc42-section: "05"\nstatus: current\nresponsibility: The architecture component owns bounded invocation and result projection.\n---\n\nThe local allocation stays meaningful if the external provider disappears.\n`,
  );
  return artifacts;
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
      const stat = await lstat(fullPath, { bigint: true });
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
            .update(await readInventoryFile(fullPath, stat))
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

async function readInventoryFile(path, pathStat) {
  const flags =
    fsConstants.O_RDONLY |
    (fsConstants.O_NOFOLLOW ?? 0) |
    (fsConstants.O_NONBLOCK ?? 0);
  const handle = await open(path, flags);
  try {
    const before = await handle.stat({ bigint: true });
    assertSameInventoryFile(path, pathStat, before);

    const pathBeforeRead = await lstat(path, { bigint: true });
    assertSameInventoryFile(path, pathStat, pathBeforeRead);
    const bytes = await handle.readFile();

    const after = await handle.stat({ bigint: true });
    const pathAfterRead = await lstat(path, { bigint: true });
    assertSameInventoryFile(path, before, after);
    assertSameInventoryFile(path, before, pathAfterRead);
    if (BigInt(bytes.length) !== after.size)
      throw new Error(`File changed while inventorying '${path}'.`);

    return bytes;
  } finally {
    await handle.close();
  }
}

function assertSameInventoryFile(path, expected, actual) {
  const sameFile =
    !actual.isSymbolicLink() &&
    actual.isFile() &&
    expected.dev === actual.dev &&
    expected.ino === actual.ino;
  const sameVersion =
    expected.size === actual.size &&
    expected.mtimeNs === actual.mtimeNs &&
    expected.ctimeNs === actual.ctimeNs;
  if (!sameFile || !sameVersion)
    throw new Error(`File changed while inventorying '${path}'.`);
}
