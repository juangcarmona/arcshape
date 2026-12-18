import { afterEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import {
  cp,
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";
import {
  appendVerifiedSourceBytes,
  createVerifiedSourceByteCollector,
  createVerifiedSourceCapture,
} from "../packages/cli/src/architecture-artifacts/verified-source-capture.mjs";
import { loadHistoricalArchitectureGraph } from "../packages/cli/src/architecture-artifacts/history.mjs";
import {
  compileArchitectureGraph,
  loadFreshArchitectureGraph,
  runArchitectureIndex,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import {
  runArchitectureQuery,
  runArchitectureQueryForCLI,
} from "../packages/cli/src/architecture-artifacts/queries.mjs";
import { runArchitectureGraphQueryTransaction } from "../packages/cli/src/architecture-artifacts/graph-core.mjs";
import { runValidate } from "../packages/cli/src/bin/validate.mjs";
import {
  RELATIONSHIPS,
  RELATIONSHIP_FILTERS,
} from "../packages/cli/src/architecture-artifacts/registry.mjs";

const example = resolve(
  "packages/cli/src/templates/architecture/examples/f-core",
);
// The full deterministic graph setup can take longer on Windows CI; this is not a query SLO.
const globalRuleGraphFixtureTimeout =
  process.platform === "win32" ? 60_000 : 30_000;
const productMetadataFixtureTimeout =
  process.platform === "win32" ? 20_000 : 5_000;
const actualProductProviderFixtureTimeout =
  process.platform === "win32" ? 30_000 : 20_000;
const require = createRequire(import.meta.url);
const productShapeBin = require.resolve("@prodshape/cli/dist/bin.js");
const productShapePackageRoot = dirname(dirname(productShapeBin));
const arcshapeBin = resolve("packages/cli/src/bin/arcshape.mjs");
const realpathForSourceObservation =
  process.platform === "win32" ? fs.realpathSync.native : fs.realpathSync;
function sourceObservationPathDiagnostic(expectedPath, observedPaths) {
  const observed = [...new Set(observedPaths)].slice(0, 8);
  return `expected opened source ${expectedPath}; observed candidate paths: ${observed.join(", ") || "(none)"}`;
}
// This integration invokes the real query producer repeatedly over a fixture graph.
// Repeated graph-query fixtures exceed the short unit-test budget on Windows
// and macOS CI; Linux keeps its existing bound. This is not a query SLO.
const canonicalDecisionBindingsIntegrationTimeoutMs =
  process.platform === "win32" || process.platform === "darwin"
    ? 20_000
    : 5_000;
const impactIntegrationTest = (title, run) =>
  it(title, run, canonicalDecisionBindingsIntegrationTimeoutMs);
const sourceInventoryIntegrationTest = (title, run) =>
  it(title, run, canonicalDecisionBindingsIntegrationTimeoutMs);
const hiddenSourceStateTitle =
  "leaves hidden, ignored, untracked, index, cache, ignore, and checkpoint state unchanged";
const staleIndexArtifactTitle =
  "A03 AC5 discovers a new untracked artifact from stale index state without writing";
const atomicReplacementCases = (
  process.platform === "win32" ? ["file"] : ["file", "directory"]
).flatMap((kind) => [false, true].map((repeated) => ({ kind, repeated })));

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-query-"));
  try {
    await mkdir(join(root, "docs/architecture/f-core"), { recursive: true });
    await cp(
      join(example, "artifacts"),
      join(root, "docs/architecture/f-core/artifacts"),
      { recursive: true },
    );
    return root;
  } catch (error) {
    await rm(root, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

async function fileSnapshot(root, directory = "") {
  const path = join(root, directory);
  let entries;
  try {
    entries = await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = join(directory, entry.name);
    if (entry.isDirectory())
      files.push(...(await fileSnapshot(root, relative)));
    else
      files.push([
        relative,
        (await readFile(join(root, relative))).toString("base64"),
      ]);
  }
  return files;
}

async function query(root, args) {
  let output = "";
  let error = "";
  const result = await runArchitectureQuery(args, {
    root,
    stdout: { write: (value) => (output += value) },
    stderr: { write: (value) => (error += value) },
  });
  return { ...result, output, error };
}

function expectCurrentImpactPaths(report) {
  expect(
    report.candidates.some((candidate) =>
      candidate.paths?.some(
        (path) =>
          path.state === "current" &&
          path.steps.some(
            (step) =>
              step.to === "arcshape:IF-RESERVE" &&
              step.source.startsWith("docs/architecture/f-core/artifacts/"),
          ),
      ),
    ),
  ).toBe(true);
}

async function installProductProviderFixture(root, options = {}) {
  const providerRoot = join(root, "node_modules/@prodshape/cli");
  const bin = join(providerRoot, "dist/bin.js");
  const calls = join(root, ".provider-calls.ndjson");
  await mkdir(join(providerRoot, "dist"), { recursive: true });
  await mkdir(join(root, ".arcshape"), { recursive: true });
  await writeFile(
    join(root, ".arcshape/config.yaml"),
    "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
  );
  await writeFile(
    join(providerRoot, "package.json"),
    JSON.stringify({
      name: "@prodshape/cli",
      version: "0.26.0",
      type: "module",
      engines: { node: ">=22.0.0" },
      bin: { prodshape: "dist/bin.js" },
    }),
  );
  await writeFile(
    join(root, ".provider-fixture.json"),
    JSON.stringify({
      body: options.body ?? "Selected ProductShape body.",
      mutateSource: options.mutateSource,
      mutateOnce: options.mutateOnce,
      mutateOn: options.mutateOn ?? "context",
      contextFailure: options.contextFailure,
      unknownContext: options.unknownContext,
      citationExitCode: options.citationExitCode,
      citationDiagnostics: options.citationDiagnostics ?? [],
      citationSource: options.citationSource,
    }),
  );
  await writeFile(
    bin,
    `import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
const root = process.cwd();
const args = process.argv.slice(2);
const [operation] = args;
appendFileSync(join(root, ".provider-calls.ndjson"), JSON.stringify(args) + "\\n");
const fixture = JSON.parse(readFileSync(join(root, ".provider-fixture.json"), "utf8"));
if (operation === fixture.mutateOn && fixture.mutateSource && (!fixture.mutateOnce || !existsSync(join(root, ".provider-mutated-once")))) {
  const path = join(root, fixture.mutateSource);
  writeFileSync(path, readFileSync(path, "utf8") + "\\nConcurrent provider-time edit.\\n");
  if (fixture.mutateOnce) writeFileSync(join(root, ".provider-mutated-once"), "done\\n");
}
if (operation === "inspect") {
  process.stdout.write(JSON.stringify({ id: args[1], type: "constraint", title: "Provider metadata", status: "active", digest: "sha256:${"a".repeat(64)}", path: "custom/product/model/CON-PRODUCT.md", outgoing: [], incoming: [] }));
} else if (operation === "context") {
  if (fixture.unknownContext) {
    process.stderr.write("Unknown artifact ID " + args[1]);
    process.exitCode = 1;
  } else if (fixture.contextFailure) {
    process.stderr.write("Provider context failed");
    process.exitCode = 1;
  } else {
    process.stdout.write(JSON.stringify({ schema: "product-definition-as-code/context/v1alpha1", requested: [{ id: args[1], type: "constraint", title: "Provider metadata", status: "active", digest: "sha256:${"a".repeat(64)}", file: "custom/product/model/CON-PRODUCT.md", body: fixture.body }], related: [] }));
  }
} else if (operation === "citations") {
  const consumer = args[2];
  const source = readFileSync(consumer, "utf8");
  const citations = [...source.matchAll(/pdac:cite id="([^"]+)" digest="([^"]+)"/g)].map((match) => ({ id: match[1], digest: match[2], status: match[2] === "sha256:${"a".repeat(64)}" ? "current" : "stale", source: fixture.citationSource ?? relative(root, consumer), line: 1 }));
  process.stdout.write(JSON.stringify({ schema: "product-definition-as-code/citations/v1alpha1", citations, diagnostics: fixture.citationDiagnostics }));
  if (fixture.citationExitCode) process.exitCode = fixture.citationExitCode;
} else {
  process.stderr.write("unsupported fixture operation");
  process.exitCode = 2;
}
`,
  );
  return { calls, bin };
}

describe("bounded architecture queries", () => {
  let pendingWindowsDecisionContextCase;
  afterEach(async () => {
    const currentCase = pendingWindowsDecisionContextCase;
    if (currentCase) await currentCase.catch(() => {});
    if (pendingWindowsDecisionContextCase === currentCase)
      pendingWindowsDecisionContextCase = null;
  });

  const windowsDecisionContextTest = (title, run) =>
    it(
      title,
      async () => {
        const casePromise = run();
        pendingWindowsDecisionContextCase = casePromise;
        try {
          await casePromise;
        } finally {
          if (pendingWindowsDecisionContextCase === casePromise)
            pendingWindowsDecisionContextCase = null;
        }
      },
      process.platform === "win32" ? 20_000 : 5_000,
    );

  it("selects the canonical deployment context through typed relations", async () => {
    const root = await fixture();
    try {
      const manifest = JSON.parse(
        await readFile(join(example, "expected-relations.json"), "utf8"),
      );
      const authoredDeploymentEdges = manifest.authoredEdges.filter(
        ([from]) => from === "DEP-reservation",
      );
      expect(authoredDeploymentEdges).toEqual([
        ["DEP-reservation", "software", "BLK-reservation"],
        ["DEP-reservation", "target", "NODE-app"],
        ["DEP-reservation", "environment", "ENV-production"],
      ]);

      const relationFilters = [
        ...new Set([
          ...authoredDeploymentEdges.map(([, relation]) => relation),
          ...authoredDeploymentEdges.map(
            ([, relation]) => RELATIONSHIPS[relation].inverse,
          ),
        ]),
      ];
      expect(relationFilters).toEqual([
        "software",
        "target",
        "environment",
        "deployment-assignments",
        "deployed-software",
        "assignments",
      ]);
      expect(
        relationFilters.every((relation) =>
          RELATIONSHIP_FILTERS.includes(relation),
        ),
      ).toBe(true);

      const deploymentSource =
        "docs/architecture/f-core/artifacts/DEP-reservation.md";
      const deploymentText = await readFile(
        join(root, deploymentSource),
        "utf8",
      );
      const deploymentLines = deploymentText.split("\n");
      const expectedEdges = authoredDeploymentEdges.flatMap(
        ([from, relation, to]) => {
          const field = relation;
          const line =
            deploymentLines.findIndex((entry) =>
              entry.startsWith(`${field}: `),
            ) + 1;
          const authored = {
            from: `arcshape:${from}`,
            to: `arcshape:${to}`,
            relation,
            source: deploymentSource,
            field,
            authored: true,
            line,
          };
          const inverse = {
            ...authored,
            from: authored.to,
            to: authored.from,
            relation: RELATIONSHIPS[relation].inverse,
            authored: false,
          };
          return [authored, inverse];
        },
      );

      const result = await query(root, [
        "context",
        "--id",
        "DEP-reservation",
        "--format",
        "json",
        "--direction",
        "both",
        "--depth",
        "1",
        ...[
          "deployment",
          "deployment-environment",
          "infrastructure-node",
          "building-block",
        ].flatMap((type) => ["--type", type]),
        ...relationFilters.flatMap((relation) => ["--relation", relation]),
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const data = JSON.parse(result.output);
      const expectedIds = [
        "arcshape:BLK-reservation",
        "arcshape:DEP-reservation",
        "arcshape:ENV-production",
        "arcshape:NODE-app",
      ];
      expect(data.items.map(({ id }) => id)).toEqual(expectedIds);
      expect(data.items.map(({ id, source }) => ({ id, source }))).toEqual([
        {
          id: "arcshape:BLK-reservation",
          source: "docs/architecture/f-core/artifacts/BLK-reservation.md",
        },
        {
          id: "arcshape:DEP-reservation",
          source: deploymentSource,
        },
        {
          id: "arcshape:ENV-production",
          source: "docs/architecture/f-core/artifacts/ENV-production.md",
        },
        {
          id: "arcshape:NODE-app",
          source: "docs/architecture/f-core/artifacts/NODE-app.md",
        },
      ]);
      expect(data.edges).toEqual(
        expectedEdges.sort((left, right) =>
          `${left.from}\0${left.relation}\0${left.to}`.localeCompare(
            `${right.from}\0${right.relation}\0${right.to}`,
          ),
        ),
      );
      expect(data.items.map(({ type }) => type)).toEqual([
        "building-block",
        "deployment",
        "deployment-environment",
        "infrastructure-node",
      ]);
      expect(
        data.items.some(({ id }) => id === "arcshape:CONCEPT-analytics"),
      ).toBe(false);
      expect(data.items.map(({ body }) => body).join("\n")).not.toContain(
        "An unrelated synthetic concept included to exercise selective context.",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  windowsDecisionContextTest(
    "reports complete, bounded, and changed evidence in decision context",
    async () => {
      const root = await fixture();
      const artifacts = join(root, "docs/architecture/f-core/artifacts");
      const selectedFiles = [
        "IF-RESERVE.md",
        "BLK-reservation.md",
        "ADR-0002.md",
      ];
      const evidencePath = "src/example.mjs";
      const evidenceFile = join(root, evidencePath);
      const initialEvidence = Buffer.from(
        'export const example = "qualification fixture only";\n',
      );
      const changedEvidence = Buffer.from(
        'export const example = "ordinary updated source";\n',
      );
      const pinnedDigest = `sha256:${createHash("sha256")
        .update(initialEvidence)
        .digest("hex")}`;
      const evidenceDeclaration = `evidence:\n  - path: ${evidencePath}\n    digest: ${pinnedDigest}\n`;
      const interfaceFile = join(artifacts, "IF-RESERVE.md");
      const blockFile = join(artifacts, "BLK-reservation.md");
      const decisionFile = join(artifacts, "ADR-0002.md");
      try {
        for (const entry of await readdir(artifacts))
          if (!selectedFiles.includes(entry))
            await rm(join(artifacts, entry), { recursive: true, force: true });
        await mkdir(join(root, "src"), { recursive: true });
        await writeFile(evidenceFile, initialEvidence);

        const interfaceSource = (await readFile(interfaceFile, "utf8"))
          .replace("owner: BLK-platform\n", "owner: BLK-reservation\n")
          .replace(
            "status: current\n",
            `status: current\n${evidenceDeclaration}`,
          );
        expect(interfaceSource).not.toBe(await readFile(interfaceFile, "utf8"));
        await writeFile(interfaceFile, interfaceSource);

        const blockSource = (await readFile(blockFile, "utf8")).replace(
          "part-of: BLK-platform\n",
          "",
        );
        await writeFile(blockFile, blockSource);

        const originalDecision = await readFile(decisionFile, "utf8");
        const longDecisionSource = originalDecision
          .replace("  - BLK-reservation\n  - IF-RESERVE\n", "  - IF-RESERVE\n")
          .replace("supersedes:\n  - ADR-0000\n", "")
          .replace(
            "status: current\n",
            `status: current\n${evidenceDeclaration}`,
          )
          .replace(
            /This decision \[supersedes ADR-0000\].*record-loss exposure\./,
            "This is a synthetic qualification fixture, not evidence of human approval or runtime behavior.",
          )
          .concat(`\n\nQualification detail: ${"a".repeat(5000)}\n`);
        expect(longDecisionSource).not.toBe(originalDecision);
        await writeFile(decisionFile, longDecisionSource);

        const authoredBytes = new Map(
          await Promise.all(
            selectedFiles.map(async (file) => [
              file,
              await readFile(join(artifacts, file)),
            ]),
          ),
        );
        let expectedRoot = await fileSnapshot(root);
        const assertRootUnchanged = async () =>
          expect(await fileSnapshot(root)).toEqual(expectedRoot);
        const assertAuthoredBytesUnchanged = async (
          expected = authoredBytes,
        ) => {
          for (const [file, bytes] of expected)
            expect(await readFile(join(artifacts, file))).toEqual(bytes);
        };
        const runContext = async (maxBytes) => {
          const args = [
            "context",
            "--id",
            "IF-RESERVE",
            "--purpose",
            "decision",
            "--format",
            "json",
            ...(maxBytes ? ["--max-bytes", String(maxBytes)] : []),
          ];
          return query(root, args);
        };

        const complete = await runContext();
        expect(complete.exitCode, complete.error).toBe(0);
        const completeData = JSON.parse(complete.output);
        expect(Buffer.byteLength(complete.output, "utf8")).toBeLessThanOrEqual(
          16_384,
        );
        expect(completeData.items.map(({ id }) => id)).toEqual([
          "arcshape:ADR-0002",
          "arcshape:BLK-reservation",
          "arcshape:IF-RESERVE",
        ]);
        expect(completeData.items.every(({ body }) => body.length > 0)).toBe(
          true,
        );
        expect(completeData.items[0].body).toContain("Qualification detail:");
        expect(completeData.omissions.count).toBe(0);
        expect(completeData.coverage).toMatchObject({
          reviewComplete: true,
          unknownApplicabilityCount: 0,
          unclassifiedSourcesCount: 0,
          filteredRequiredCount: 0,
        });
        expect(completeData.requiredProductBindings).toBeUndefined();
        expect(completeData.coverage.requiredProductBindings).toBeUndefined();
        expect(completeData.productProvider.state).toBe("not-requested");
        expect(
          completeData.items.flatMap(({ evidence = [] }) => evidence),
        ).toContainEqual({
          path: evidencePath,
          state: "current-by-pin",
          expected: pinnedDigest,
          actual: pinnedDigest,
        });
        expect(
          completeData.items.find(({ id }) => id === "arcshape:ADR-0002")
            .evidence,
        ).toContainEqual({
          path: evidencePath,
          state: "current-by-pin",
          expected: pinnedDigest,
          actual: pinnedDigest,
        });
        expect(
          completeData.items.find(({ id }) => id === "arcshape:IF-RESERVE")
            .evidence,
        ).toContainEqual({
          path: evidencePath,
          state: "current-by-pin",
          expected: pinnedDigest,
          actual: pinnedDigest,
        });
        await assertAuthoredBytesUnchanged();
        await assertRootUnchanged();

        const bounded = await runContext(4096);
        expect(bounded.exitCode, bounded.error).toBe(0);
        expect(Buffer.byteLength(bounded.output, "utf8")).toBeLessThanOrEqual(
          4096,
        );
        const boundedData = JSON.parse(bounded.output);
        expect(boundedData.diagnostics ?? []).not.toContainEqual(
          expect.objectContaining({ code: "BUDGET_TOO_SMALL" }),
        );
        expect(boundedData.items.map(({ id }) => id)).toEqual([
          "arcshape:BLK-reservation",
          "arcshape:IF-RESERVE",
        ]);
        expect(boundedData.omissions.count).toBe(1);
        expect(boundedData.omissions.reason).toBe(
          "whole-unit-too-large-or-budget",
        );
        expect(boundedData.coverage.reviewComplete).toBe(false);
        await assertAuthoredBytesUnchanged();
        await assertRootUnchanged();

        const originalSnapshot = completeData.snapshot;
        await writeFile(evidenceFile, changedEvidence);
        expectedRoot = await fileSnapshot(root);
        const changed = await runContext();
        expect(changed.exitCode, changed.error).toBe(0);
        const changedData = JSON.parse(changed.output);
        const changedDigest = `sha256:${createHash("sha256")
          .update(changedEvidence)
          .digest("hex")}`;
        expect(changedData.snapshot).toBe(originalSnapshot);
        expect(changedData.sourceSnapshotFreshness).toBe(
          "verified-before-emission",
        );
        expect(changedData.coverage.reviewComplete).toBe(false);
        for (const id of ["arcshape:ADR-0002", "arcshape:IF-RESERVE"])
          expect(
            changedData.items.find((item) => item.id === id).evidence,
          ).toContainEqual({
            path: evidencePath,
            state: "changed",
            expected: pinnedDigest,
            actual: changedDigest,
          });
        expect(await readFile(evidenceFile)).toEqual(changedEvidence);
        await assertAuthoredBytesUnchanged();
        await assertRootUnchanged();

        await writeFile(evidenceFile, initialEvidence);
        const unpinnedSource = longDecisionSource.replace(
          `    digest: ${pinnedDigest}\n`,
          "",
        );
        expect(unpinnedSource).not.toBe(longDecisionSource);
        await writeFile(decisionFile, unpinnedSource);
        const unpinnedBytes = new Map(authoredBytes);
        unpinnedBytes.set("ADR-0002.md", Buffer.from(unpinnedSource));
        expectedRoot = await fileSnapshot(root);
        const unpinned = await runContext();
        expect(unpinned.exitCode, unpinned.error).toBe(0);
        const unpinnedData = JSON.parse(unpinned.output);
        expect(unpinnedData.coverage.reviewComplete).toBe(false);
        expect(
          unpinnedData.items.find(({ id }) => id === "arcshape:ADR-0002")
            .evidence,
        ).toContainEqual({
          path: evidencePath,
          state: "unverified",
          actual: pinnedDigest,
        });
        expect(
          unpinnedData.items.find(({ id }) => id === "arcshape:IF-RESERVE")
            .evidence,
        ).toContainEqual({
          path: evidencePath,
          state: "current-by-pin",
          expected: pinnedDigest,
          actual: pinnedDigest,
        });
        await assertAuthoredBytesUnchanged(unpinnedBytes);
        expect(await readFile(evidenceFile)).toEqual(initialEvidence);
        await assertRootUnchanged();
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  windowsDecisionContextTest(
    "keeps proposal impact on the existing verified query path",
    async () => {
      const root = await fixture();
      try {
        const sourcePath = join(
          root,
          "docs/architecture/f-core/artifacts/ADR-0002.md",
        );
        const source = await readFile(sourcePath, "utf8");
        const digest = computeArchitectureDigestV1(Buffer.from(source));
        const proposalPath = join(root, "proposal.md");
        await writeFile(
          proposalPath,
          source
            .replace(
              "status: current\n",
              `status: current\nreplaces:\n  id: arcshape:ADR-0002\n  hash: ${digest}\n`,
            )
            .replace(
              "Persist retry identity with reservation outcomes",
              "Proposed retry identity for transaction gate",
            ),
        );

        let output = "";
        let error = "";
        const result = await runArchitectureQueryForCLI(
          [
            "impact",
            "--id",
            "IF-RESERVE",
            "--proposal",
            proposalPath,
            "--expect-base",
            `arcshape:ADR-0002=${digest}`,
            "--format",
            "json",
          ],
          {
            root,
            stdout: { write: (value) => (output += value) },
            stderr: { write: (value) => (error += value) },
          },
        );
        expect(result.exitCode, `${error}\n${output}`).toBe(0);
        expect(JSON.parse(output).states.proposed.state).toBe("available");
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  it("keeps CLI sync inventory output equal to the async library query", async () => {
    const root = await fixture();
    const inventoryFile = join(
      root,
      "docs/architecture/f-core/artifacts/ADR-0000.md",
    );
    // Count the opened file independently of aliases or platform path spelling.
    const inventoryIdentity = fs.statSync(inventoryFile);
    const originalOpenSync = fs.openSync;
    let syncInventoryReads = 0;
    fs.openSync = (path, ...args) => {
      const descriptor = originalOpenSync(path, ...args);
      const opened = fs.fstatSync(descriptor);
      if (
        opened.dev === inventoryIdentity.dev &&
        opened.ino === inventoryIdentity.ino
      )
        syncInventoryReads++;
      return descriptor;
    };
    syncBuiltinESMExports();
    try {
      const args = ["artifacts", "list", "--format", "json"];
      const library = await query(root, args);
      expect(syncInventoryReads).toBe(0);
      let output = "";
      let error = "";
      const cli = await runArchitectureQueryForCLI(args, {
        root,
        stdout: { write: (value) => (output += value) },
        stderr: { write: (value) => (error += value) },
      });
      expect({ ...cli, output, error }).toEqual(library);
      // One captured inventory supplies the query, and one full inventory
      // confirms it after result construction.
      expect(syncInventoryReads).toBe(2);
    } finally {
      fs.openSync = originalOpenSync;
      syncBuiltinESMExports();
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps private inventory and graph identical to the verified loader", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(join(root, "readers"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [readers]\nexclusions: [readers/ignored/**]\n",
      );
      await writeFile(join(root, "readers/consumer.md"), "Consumer bytes.\r\n");
      expect((await runArchitectureIndex([], { root })).exitCode).toBe(0);
      const cachePath = join(root, ".arcshape/cache/index-v2.json");
      const cacheBefore = await readFile(cachePath);
      const verified = await loadFreshArchitectureGraph(root);
      const optimized = await runArchitectureGraphQueryTransaction(
        root,
        {},
        { inventoryReadMode: "sync" },
        async ({ scope, graph, diagnostics, source }) => ({
          scope,
          graph,
          diagnostics,
          source,
        }),
      );
      expect(optimized.scope).toEqual(verified.scope);
      expect(optimized.graph).toEqual(verified.graph);
      expect(optimized.diagnostics).toEqual(verified.diagnostics);
      expect(optimized.source).toBe(verified.source);
      expect(await readFile(cachePath)).toEqual(cacheBefore);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it.skipIf(process.platform === "win32")(
    "restarts the complete verified inventory for symlink files, aliases and cycles",
    async () => {
      for (const kind of ["file", "alias", "cycle"]) {
        const root = await fixture();
        const directory = join(root, "docs/architecture/f-core/artifacts");
        const source = join(directory, "ADR-0000.md");
        if (kind === "file")
          await symlink("ADR-0000.md", join(directory, "linked.md"));
        if (kind === "alias")
          await symlink("artifacts", join(dirname(directory), "alias"));
        if (kind === "cycle") await symlink(".", join(directory, "cycle"));
        const identity = fs.statSync(source);
        const originalOpen = fs.openSync;
        let reads = 0;
        try {
          const args = ["artifacts", "list", "--format", "json"];
          const library = await query(root, args);
          fs.openSync = (path, ...args) => {
            const descriptor = originalOpen(path, ...args);
            const opened = fs.fstatSync(descriptor);
            if (opened.dev === identity.dev && opened.ino === identity.ino)
              reads++;
            return descriptor;
          };
          syncBuiltinESMExports();
          let output = "";
          let error = "";
          const result = await runArchitectureQueryForCLI(args, {
            root,
            stdout: { write: (value) => (output += value) },
            stderr: { write: (value) => (error += value) },
          });
          expect({ ...result, output, error }).toEqual(library);
          // Both observations discard their first inventory and re-read it fully.
          expect(reads).toBe(kind === "file" ? 8 : 4);
        } finally {
          fs.openSync = originalOpen;
          syncBuiltinESMExports();
          await rm(root, { recursive: true, force: true });
        }
      }
    },
  );

  it.each(atomicReplacementCases)(
    "retries atomic file and directory replacements before emitting a result ($kind, repeated=$repeated)",
    async ({ kind, repeated }) => {
      const root = await fixture();
      const directory = realpathForSourceObservation(
        join(root, "docs/architecture/f-core/artifacts"),
      );
      const lastFile = fs
        .readdirSync(directory)
        .sort((a, b) => a.localeCompare(b, "en"))
        .at(-1);
      const source = realpathForSourceObservation(
        join(directory, kind === "directory" ? lastFile : "ADR-0000.md"),
      );
      const originalOpen = fs.openSync;
      const originalRead = fs.readFileSync;
      const opened = new Map();
      let mutations = 0;
      let output = "";
      let error = "";
      try {
        expect((await runArchitectureIndex([], { root })).exitCode).toBe(0);
        const cachePath = join(root, ".arcshape/cache/index-v2.json");
        const cacheBefore = await readFile(cachePath);
        fs.openSync = (path, ...args) => {
          const descriptor = originalOpen(path, ...args);
          opened.set(descriptor, String(path));
          return descriptor;
        };
        fs.readFileSync = (descriptor, ...args) => {
          const bytes = originalRead(descriptor, ...args);
          if (
            opened.get(descriptor) === source &&
            mutations < (repeated ? 2 : 1)
          ) {
            expect(output).toBe("");
            mutations++;
            if (kind === "file") {
              const replacement = `${source}.replacement`;
              fs.writeFileSync(replacement, bytes);
              fs.renameSync(replacement, source);
            } else {
              const replacement = `${directory}.replacement`;
              const previous = `${directory}.previous`;
              const selectedIdentity = fs.statSync(source);
              fs.cpSync(directory, replacement, { recursive: true });
              const replacementSource = join(replacement, lastFile);
              fs.unlinkSync(replacementSource);
              fs.linkSync(source, replacementSource);
              fs.renameSync(directory, previous);
              fs.renameSync(replacement, directory);
              fs.rmSync(previous, { recursive: true, force: true });
              expect(fs.statSync(source).ino).toBe(selectedIdentity.ino);
              expect(fs.statSync(source).dev).toBe(selectedIdentity.dev);
            }
          }
          return bytes;
        };
        syncBuiltinESMExports();
        const result = await runArchitectureQueryForCLI(
          ["artifacts", "list", "--format", "json"],
          {
            root,
            stdout: { write: (value) => (output += value) },
            stderr: { write: (value) => (error += value) },
          },
        );
        expect(
          mutations,
          sourceObservationPathDiagnostic(source, opened.values()),
        ).toBe(repeated ? 2 : 1);
        expect(await readFile(cachePath)).toEqual(cacheBefore);
        if (repeated) {
          expect(result.exitCode).toBe(1);
          expect(output).toBe("");
          expect(error).toContain("SOURCE_CHANGED");
        } else {
          expect(result.exitCode, error).toBe(0);
          expect(JSON.parse(output).items.length).toBeGreaterThan(0);
          expect(error).toBe("");
        }
      } finally {
        fs.openSync = originalOpen;
        fs.readFileSync = originalRead;
        syncBuiltinESMExports();
        await rm(root, { recursive: true, force: true });
      }
    },
    5_000,
  );

  it("retries a source-derived not-found when snapshot B changes", async () => {
    const root = await fixture();
    const sourcePath = realpathForSourceObservation(
      join(root, "docs/architecture/f-core/artifacts/ADR-0000.md"),
    );
    const changedPath = join(
      root,
      "docs/architecture/f-core/artifacts/ADR-0002.md",
    );
    const originalOpenSync = fs.openSync;
    const originalReadFileSync = fs.readFileSync;
    const openedPaths = new Map();
    let sourceReads = 0;
    let changed = false;
    fs.openSync = (path, ...args) => {
      const descriptor = originalOpenSync(path, ...args);
      openedPaths.set(descriptor, String(path));
      return descriptor;
    };
    fs.readFileSync = (descriptor, ...args) => {
      const bytes = originalReadFileSync(descriptor, ...args);
      if (openedPaths.get(descriptor) === sourcePath) sourceReads++;
      if (
        !changed &&
        sourceReads === 2 &&
        openedPaths.get(descriptor) === sourcePath
      ) {
        changed = true;
        const source = fs.readFileSync(changedPath, "utf8");
        fs.writeFileSync(
          changedPath,
          source.replace(
            "title: Persist retry identity",
            "title: Persist retry identity refreshed",
          ),
        );
      }
      return bytes;
    };
    syncBuiltinESMExports();
    try {
      let output = "";
      let error = "";
      const result = await runArchitectureQueryForCLI(
        ["artifacts", "show", "NOT-PRESENT", "--format", "json"],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        },
      );
      expect(
        changed,
        sourceObservationPathDiagnostic(sourcePath, openedPaths.values()),
      ).toBe(true);
      expect(
        sourceReads,
        sourceObservationPathDiagnostic(sourcePath, openedPaths.values()),
      ).toBe(4);
      expect(result.exitCode, `${error} ${output}`).toBe(1);
      expect(output).toBe("");
      expect(error).toContain("ARTIFACT_NOT_FOUND");
    } finally {
      fs.openSync = originalOpenSync;
      fs.readFileSync = originalReadFileSync;
      syncBuiltinESMExports();
      await rm(root, { recursive: true, force: true });
    }
  });

  describe("config and consumer inventory retry isolation", () => {
    let pendingRetryCase;

    afterEach(async () => {
      const currentCase = pendingRetryCase;
      if (currentCase) await currentCase.catch(() => {});
      if (pendingRetryCase === currentCase) pendingRetryCase = null;
    });

    it.each(["config-bytes", "consumer-added", "consumer-removed"])(
      "retries when config or consumer inventory changes between observations (%s)",
      async (change) => {
        const casePromise = runConfigConsumerInventoryRetryCase(change);
        pendingRetryCase = casePromise;
        await casePromise;
      },
      5_000,
    );
  });

  async function runConfigConsumerInventoryRetryCase(change) {
    let root;
    const originalOpenSync = fs.openSync;
    const originalReadFileSync = fs.readFileSync;
    let hooksInstalled = false;
    try {
      root = await fixture();
      const configPath = join(root, ".arcshape/config.yaml");
      const consumerRoot = join(root, "design-readers");
      const existingConsumer = join(consumerRoot, "consumer.md");
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(consumerRoot, { recursive: true });
      await writeFile(
        configPath,
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [design-readers]\n",
      );
      if (change === "consumer-removed")
        await writeFile(existingConsumer, "Existing consumer bytes.\n");

      const sourcePath = realpathForSourceObservation(
        join(root, "docs/architecture/f-core/artifacts/ADR-0000.md"),
      );
      const openedPaths = new Map();
      let sourceReads = 0;
      let changed = false;
      fs.openSync = (path, ...args) => {
        const descriptor = originalOpenSync(path, ...args);
        openedPaths.set(descriptor, String(path));
        return descriptor;
      };
      fs.readFileSync = (descriptor, ...args) => {
        const bytes = originalReadFileSync(descriptor, ...args);
        if (openedPaths.get(descriptor) === sourcePath) {
          sourceReads++;
          if (!changed && sourceReads === 1) {
            changed = true;
            if (change === "config-bytes")
              fs.writeFileSync(
                configPath,
                `${fs.readFileSync(configPath, "utf8")}# concurrent config edit\n`,
              );
            else if (change === "consumer-added")
              fs.writeFileSync(
                join(consumerRoot, "added.md"),
                "New consumer bytes.\n",
              );
            else fs.unlinkSync(existingConsumer);
          }
        }
        return bytes;
      };
      hooksInstalled = true;
      syncBuiltinESMExports();

      let output = "";
      let error = "";
      const result = await runArchitectureQueryForCLI(
        ["artifacts", "list", "--format", "json"],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        },
      );
      expect(
        changed,
        sourceObservationPathDiagnostic(sourcePath, openedPaths.values()),
      ).toBe(true);
      expect(
        sourceReads,
        sourceObservationPathDiagnostic(sourcePath, openedPaths.values()),
      ).toBe(4);
      expect(result.exitCode, `${error}\n${output}`).toBe(0);
      expect(error).toBe("");
      expect(JSON.parse(output).scope.consumer).toEqual(["design-readers"]);
    } finally {
      if (hooksInstalled) {
        fs.openSync = originalOpenSync;
        fs.readFileSync = originalReadFileSync;
        syncBuiltinESMExports();
      }
      if (root) {
        await rm(root, { recursive: true, force: true });
      }
    }
  }

  it("rechecks selected external evidence after snapshot B and retries once", async () => {
    for (const repeatedChange of [false, true]) {
      const root = await fixture();
      const evidencePath = join(root, "evidence/decision-proof.bin");
      const sourcePath = realpathForSourceObservation(
        join(root, "docs/architecture/f-core/artifacts/ADR-0000.md"),
      );
      const artifactPath = join(
        root,
        "docs/architecture/f-core/artifacts/BLK-reservation.md",
      );
      const initialEvidence = Buffer.from("accepted proof");
      const originalOpenSync = fs.openSync;
      const originalReadFileSync = fs.readFileSync;
      const openedPaths = new Map();
      let sourceReads = 0;
      let mutations = 0;
      try {
        await mkdir(join(root, "evidence"), { recursive: true });
        await writeFile(evidencePath, initialEvidence);
        const digest = `sha256:${createHash("sha256")
          .update(initialEvidence)
          .digest("hex")}`;
        const source = await readFile(artifactPath, "utf8");
        await writeFile(
          artifactPath,
          source.replace(
            "status: current\n",
            `status: current\nevidence:\n  - path: evidence/decision-proof.bin\n    digest: ${digest}\n`,
          ),
        );
        fs.openSync = (path, ...args) => {
          const descriptor = originalOpenSync(path, ...args);
          openedPaths.set(descriptor, String(path));
          return descriptor;
        };
        fs.readFileSync = (descriptor, ...args) => {
          const bytes = originalReadFileSync(descriptor, ...args);
          if (openedPaths.get(descriptor) === sourcePath) {
            sourceReads++;
            if (sourceReads === 2 || (repeatedChange && sourceReads === 4)) {
              mutations++;
              fs.writeFileSync(
                evidencePath,
                Buffer.from(`changed proof ${mutations}`),
              );
            }
          }
          return bytes;
        };
        syncBuiltinESMExports();
        let output = "";
        let error = "";
        const result = await runArchitectureQueryForCLI(
          ["artifacts", "show", "BLK-reservation", "--format", "json"],
          {
            root,
            stdout: { write: (value) => (output += value) },
            stderr: { write: (value) => (error += value) },
          },
        );
        expect(
          sourceReads,
          sourceObservationPathDiagnostic(sourcePath, openedPaths.values()),
        ).toBe(4);
        expect(mutations).toBe(repeatedChange ? 2 : 1);
        if (repeatedChange) {
          expect(result.exitCode).toBe(1);
          expect(output).toBe("");
          expect(error).toContain("SOURCE_CHANGED");
        } else {
          expect(result.exitCode, `${error}\n${output}`).toBe(0);
          expect(error).toBe("");
          expect(JSON.parse(output).items[0].evidence[0].state).toBe("changed");
        }
      } finally {
        fs.openSync = originalOpenSync;
        fs.readFileSync = originalReadFileSync;
        syncBuiltinESMExports();
        await rm(root, { recursive: true, force: true });
      }
    }
  });

  it("reuses verified graph source bytes for impact with exact async API output", async () => {
    const root = await fixture();
    const citationSourceIdentity = fs.statSync(
      join(root, "docs/architecture/f-core/artifacts/CONCEPT-analytics.md"),
    );
    const originalOpenSync = fs.openSync;
    let citationSourceSyncReads = 0;
    fs.openSync = (path, ...args) => {
      const descriptor = originalOpenSync(path, ...args);
      const opened = fs.fstatSync(descriptor);
      if (
        opened.dev === citationSourceIdentity.dev &&
        opened.ino === citationSourceIdentity.ino
      )
        citationSourceSyncReads++;
      return descriptor;
    };
    syncBuiltinESMExports();
    try {
      expect((await runArchitectureIndex([], { root })).exitCode).toBe(0);
      const impactArgs = [
        "impact",
        "--id",
        "IF-RESERVE",
        "--depth",
        "2",
        "--format",
        "json",
      ];
      const library = await query(root, impactArgs);
      expect(citationSourceSyncReads).toBe(0);

      const runCli = async (args) => {
        citationSourceSyncReads = 0;
        let output = "";
        let error = "";
        const result = await runArchitectureQueryForCLI(args, {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        });
        return { ...result, output, error, citationSourceSyncReads };
      };
      const inventory = await runCli(["artifacts", "list", "--format", "json"]);
      const impact = await runCli(impactArgs);

      expect(inventory.citationSourceSyncReads).toBe(2);
      expect(impact.citationSourceSyncReads).toBe(
        inventory.citationSourceSyncReads,
      );
      expect(JSON.parse(impact.output).states.current.provenance.source).toBe(
        "cache",
      );
      expect({
        exitCode: impact.exitCode,
        output: impact.output,
        error: impact.error,
      }).toEqual(library);
    } finally {
      fs.openSync = originalOpenSync;
      syncBuiltinESMExports();
      await rm(root, { recursive: true, force: true });
    }
  });

  it("discards the entire verified-source capture when either cap is exceeded", () => {
    const bytesA = Buffer.from("artifact a");
    const bytesB = Buffer.from("artifact b");
    const scope = {
      inventory: [
        {
          path: "docs/architecture/a.md",
          roles: ["architecture"],
          rawDigest: "sha256:a",
          bytes: bytesA.length,
        },
        {
          path: "docs/architecture/b.md",
          roles: ["consumer"],
          rawDigest: "sha256:b",
          bytes: bytesB.length,
        },
      ],
    };
    const graph = {
      scopeFingerprint: "scope",
      inventoryFingerprint: "inventory",
    };
    const sources = new Map([
      [scope.inventory[0].path, bytesA],
      [scope.inventory[1].path, bytesB],
    ]);

    expect(
      createVerifiedSourceCapture(graph, scope, sources, {
        maxBytes: bytesA.length + bytesB.length - 1,
      }),
    ).toBeUndefined();
    expect(
      createVerifiedSourceCapture(graph, scope, sources, { maxEntries: 1 }),
    ).toBeUndefined();

    const byteLimited = createVerifiedSourceByteCollector({
      maxBytes: bytesA.length + bytesB.length - 1,
    });
    appendVerifiedSourceBytes(byteLimited, scope.inventory[0], bytesA);
    appendVerifiedSourceBytes(byteLimited, scope.inventory[1], bytesB);
    expect(byteLimited.failed).toBe(true);
    expect(byteLimited.entries.size).toBe(0);

    const entryLimited = createVerifiedSourceByteCollector({ maxEntries: 1 });
    appendVerifiedSourceBytes(entryLimited, scope.inventory[0], bytesA);
    appendVerifiedSourceBytes(entryLimited, scope.inventory[1], bytesB);
    expect(entryLimited.failed).toBe(true);
    expect(entryLimited.entries.size).toBe(0);

    const complete = createVerifiedSourceCapture(graph, scope, sources);
    expect(complete.entries.get(scope.inventory[0].path).bytes).toBe(bytesA);
    expect(complete.entries.get(scope.inventory[1].path).bytes).toBe(bytesB);
    expect(complete.entries.get(scope.inventory[1].path).roles).toEqual([
      "consumer",
    ]);
  });

  it("falls back to the verified loader when the source capture exceeds its byte cap", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(join(root, "design-readers"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [design-readers]\n",
      );
      await writeFile(
        join(root, "design-readers/large-consumer.md"),
        Buffer.alloc(64 * 1024 * 1024 + 1, 0x61),
      );
      const args = ["artifacts", "list", "--format", "json"];
      const library = await query(root, args);
      let output = "";
      let error = "";
      const result = await runArchitectureQueryForCLI(args, {
        root,
        stdout: { write: (value) => (output += value) },
        stderr: { write: (value) => (error += value) },
      });
      expect({ ...result, output, error }).toEqual(library);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 120_000);

  it("retries capture fallback when the verified loader cannot return an A/B scope", async () => {
    const root = await fixture();
    const sourcePath = realpathForSourceObservation(
      join(root, "docs/architecture/f-core/artifacts/ADR-0000.md"),
    );
    const originalOpenSync = fs.openSync;
    const originalReadFileSync = fs.readFileSync;
    const originalWriteFileSync = fs.writeFileSync;
    const mutationOpens = new Set([3, 5, 8, 10]);
    const mutations = [];
    const observedSourcePaths = [];
    let currentSourceBytes = originalReadFileSync(sourcePath);
    let sourceOpens = 0;
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(join(root, "design-readers"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [design-readers]\n",
      );
      await writeFile(
        join(root, "design-readers/large-consumer.md"),
        Buffer.alloc(64 * 1024 * 1024 + 1, 0x61),
      );
      fs.openSync = (path, ...args) => {
        observedSourcePaths.push(String(path));
        if (String(path) === sourcePath) {
          sourceOpens++;
          if (mutationOpens.has(sourceOpens)) {
            currentSourceBytes = Buffer.concat([
              currentSourceBytes,
              Buffer.from(`\nConcurrent edit ${sourceOpens}.\n`),
            ]);
            const temporaryPath = `${sourcePath}.concurrent-edit`;
            originalWriteFileSync(temporaryPath, currentSourceBytes);
            fs.renameSync(temporaryPath, sourcePath);
            mutations.push(sourceOpens);
          }
        }
        const descriptor = originalOpenSync(path, ...args);
        return descriptor;
      };
      syncBuiltinESMExports();
      let output = "";
      let error = "";
      const result = await runArchitectureQueryForCLI(
        ["artifacts", "list", "--format", "json"],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        },
      );
      expect(result.exitCode).toBe(1);
      expect(output).toBe("");
      expect(error).toContain("SOURCE_CHANGED");
      expect(error).not.toContain("QUERY_FAILED");
      expect(
        mutations,
        sourceObservationPathDiagnostic(sourcePath, observedSourcePaths),
      ).toEqual([3, 5]);
      expect(sourceOpens).toBeGreaterThanOrEqual(5);
    } finally {
      fs.openSync = originalOpenSync;
      syncBuiltinESMExports();
      await rm(root, { recursive: true, force: true });
    }
  }, 120_000);

  it("keeps metadata discovery body-free and applies repeatable filters as OR within AND across", async () => {
    const root = await fixture();
    try {
      for (const [file, tag] of [
        ["BLK-platform.md", "services"],
        ["BLK-reservation.md", "persistence"],
        ["IF-RESERVE.md", "api"],
      ]) {
        const path = join(root, "docs/architecture/f-core/artifacts", file);
        const source = await readFile(path, "utf8");
        await writeFile(
          path,
          source.replace(
            "status: current\n",
            `status: current\ntags: [${tag}]\n`,
          ),
        );
      }
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/IF-RESERVE-PLAN.md"),
        '---\nid: IF-RESERVE-PLAN\ntype: interface\ntitle: Reservation plan\nsummary: Proposed reservation interface\narc42-section: "05"\nstatus: proposed\ntags: [api]\nowner: BLK-reservation\ninterface-contract: Planned reservation request.\n---\nProposal.\n',
      );
      const result = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--type",
        "interface",
        "--type",
        "building-block",
        "--section",
        "05",
        "--tag",
        "persistence",
        "--tag",
        "services",
        "--tag",
        "api",
        "--status",
        "current",
        "--status",
        "proposed",
        "--search",
        "reservation",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.items.map(({ id }) => id)).toEqual([
        "arcshape:BLK-platform",
        "arcshape:BLK-reservation",
        "arcshape:IF-RESERVE",
        "arcshape:IF-RESERVE-PLAN",
      ]);
      expect(data.items.every((item) => !Object.hasOwn(item, "body"))).toBe(
        true,
      );
      expect(Buffer.byteLength(result.output)).toBeLessThanOrEqual(16 * 1024);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reports searched roots and tags in bounded metadata without source bodies", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [design-readers]\n",
      );
      await mkdir(join(root, "design-readers"), { recursive: true });
      await writeFile(
        join(root, "design-readers/consumer.md"),
        "A selected consumer source.\n",
      );
      const artifactPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      const source = await readFile(artifactPath, "utf8");
      await writeFile(
        artifactPath,
        source.replace(
          "status: current\n",
          "status: current\ntags: [critical]\n",
        ),
      );

      for (const args of [
        [
          "artifacts",
          "list",
          "--format",
          "json",
          "--limit",
          "1",
          "--tag",
          "critical",
        ],
        ["artifacts", "show", "IF-RESERVE", "--format", "json"],
        ["context", "--id", "IF-RESERVE", "--format", "json"],
        ["graph", "--id", "IF-RESERVE", "--depth", "0", "--format", "json"],
      ]) {
        const result = await query(root, args);
        expect(result.exitCode, result.error).toBe(0);
        const data = JSON.parse(result.output);
        expect(data.scope).toEqual({
          architecture: ["docs/architecture"],
          consumer: ["design-readers"],
        });
        const item = data.items.find(({ id }) => id === "arcshape:IF-RESERVE");
        expect(item).toBeDefined();
        expect(item.tags).toEqual(["critical"]);
        if (args[0] === "graph" || args[1] === "list")
          expect(
            data.items.every((entry) => !Object.hasOwn(entry, "body")),
          ).toBe(true);
      }

      const bounded = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--depth",
        "0",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(bounded.exitCode, bounded.error).toBe(0);
      expect(Buffer.byteLength(bounded.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(bounded.output).scope.consumer).toEqual([
        "design-readers",
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-command scope fixture on slower hosted runners.

  it("reports the complete minimum when a page cannot fit the requested byte budget", async () => {
    const root = await fixture();
    try {
      const consumerRoot = `design-readers/${"reference-".repeat(24)}`;
      await mkdir(join(root, consumerRoot), { recursive: true });
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        `schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [${consumerRoot}]\n`,
      );
      const artifactPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      const source = await readFile(artifactPath, "utf8");
      await writeFile(
        artifactPath,
        source.replace(
          "status: current\n",
          "status: current\ntags: [critical]\n",
        ),
      );
      const args = [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--tag",
        "critical",
      ];
      const tooSmall = await query(root, [...args, "--max-bytes", "1024"]);
      expect(tooSmall.exitCode, tooSmall.output).toBe(1);
      const failure = JSON.parse(tooSmall.output);
      expect(failure.diagnostics[0].code).toBe("BUDGET_TOO_SMALL");
      expect(failure.requiredMinimum).toBeGreaterThan(1024);

      const fitting = await query(root, [...args, "--max-bytes", "2048"]);
      expect(fitting.exitCode, fitting.error).toBe(0);
      expect(Buffer.byteLength(fitting.output, "utf8")).toBeLessThanOrEqual(
        2048,
      );
      expect(failure.requiredMinimum).toBe(
        Buffer.byteLength(fitting.output, "utf8"),
      );
      expect(JSON.parse(fitting.output).items).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-command fixture includes independent budget probes.

  const usesIndependentFcoreExpectedPaths = async () => {
    const root = await fixture();
    try {
      const manifest = JSON.parse(
        await readFile(join(example, "expected-relations.json"), "utf8"),
      );
      const expectedDecisionPath = manifest.authoredEdges.find(
        ([from, relation, to]) =>
          from === "ADR-0002" &&
          relation === "decides-for" &&
          to === "IF-RESERVE",
      );
      expect(expectedDecisionPath).toEqual([
        "ADR-0002",
        "decides-for",
        "IF-RESERVE",
      ]);
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
        "--depth",
        "0",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      const ids = data.items.map(({ id }) => id);
      expect(ids).toContain("arcshape:ADR-0002");
      expect(ids).not.toContain("arcshape:ADR-0001");
      expect(ids).not.toContain("arcshape:VIEW-runtime");
      expect(data.edges).toContainEqual(
        expect.objectContaining({
          from: "arcshape:ADR-0002",
          relation: "decides-for",
          to: "arcshape:IF-RESERVE",
        }),
      );
      expect(data.coverage.reviewComplete).toBe(false);
      expect(data.coverage.traversal.distinctVisitedIdentities).toBeGreaterThan(
        1,
      );
      expect(data.coverage.traversal.maximumDiscoveredDepth).toBeGreaterThan(0);
      expect(data.coverage.unknownApplicability).toContainEqual(
        expect.objectContaining({ id: "arcshape:CONCEPT-analytics" }),
      );
      const bounded = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ]);
      expect(bounded.exitCode, bounded.error).toBe(0);
      expect(JSON.parse(bounded.output).coverage.reviewComplete).toBe(false);
      expect(JSON.parse(bounded.output).items.map(({ id }) => id)).toEqual(ids);
      expect(JSON.parse(bounded.output).coverage.traversal).toEqual(
        data.coverage.traversal,
      );
      const text = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--depth",
        "0",
      ]);
      expect(text.exitCode, text.error).toBe(0);
      expect(text.output).toContain(
        `Traversal: distinctVisitedIdentities=${data.coverage.traversal.distinctVisitedIdentities}; maximumDiscoveredDepth=${data.coverage.traversal.maximumDiscoveredDepth}`,
      );
      expect(text.output).toContain("reviewComplete: false");
      const graphText = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--format",
        "text",
      ]);
      expect(graphText.exitCode, graphText.error).toBe(0);
      expect(graphText.output).toContain(
        "Traversal: distinctVisitedIdentities=",
      );
      expect(graphText.output).not.toContain("reviewComplete:");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  };
  impactIntegrationTest(
    "uses the independent F-CORE expected paths for decision selection and omits unrelated views and default history",
    usesIndependentFcoreExpectedPaths,
  );

  it(
    "selects the bounded F-CORE reservation context through located typed paths",
    async () => {
      const root = await fixture();
      try {
        const manifest = JSON.parse(
          await readFile(join(example, "expected-relations.json"), "utf8"),
        );
        const expectedAuthoredEdges = [
          ["IF-RESERVE", "owner", "BLK-platform"],
          ["BLK-reservation", "implements-interfaces", "IF-RESERVE"],
          ["CONN-reservation", "destination.interface", "IF-RESERVE"],
          ["RUN-retry", "steps[0].relationship", "CONN-reservation"],
          ["QSC-reservation", "uses-scenario", "RUN-retry"],
          ["CONCEPT-idempotency", "applies-to", "IF-RESERVE"],
          ["ADR-0002", "decides-for", "IF-RESERVE"],
          ["CONSTRAINT-idempotency", "applies-to", "IF-RESERVE"],
          ["RISK-reservation", "affects", "BLK-reservation"],
        ];
        for (const edge of expectedAuthoredEdges)
          expect(manifest.authoredEdges).toContainEqual(edge);

        const relationFilters = [
          "owner",
          "implements-interfaces",
          "destination.interface",
          "relationship",
          "uses-scenario",
          "applies-to",
          "decides-for",
          "affects",
        ];
        const typeFilters = [
          "interface",
          "building-block",
          "connection",
          "runtime-scenario",
          "quality-scenario",
          "crosscutting-concept",
          "architecture-decision",
          "constraint",
          "risk",
        ];
        const args = [
          "context",
          "--id",
          "IF-RESERVE",
          "--format",
          "json",
          "--direction",
          "both",
          "--depth",
          "3",
          "--status",
          "current",
          ...typeFilters.flatMap((type) => ["--type", type]),
          ...relationFilters.flatMap((relation) => ["--relation", relation]),
        ];
        const reports = [];
        let cursor;
        do {
          const result = await query(
            root,
            cursor ? [...args, "--cursor", cursor] : args,
          );
          expect(result.exitCode, result.error).toBe(0);
          expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
            16_384,
          );
          const page = JSON.parse(result.output);
          reports.push(page);
          cursor = page.cursor;
          if (reports.length > 10)
            throw new Error("F-CORE context cursor did not progress.");
        } while (cursor);

        const report = reports[0];
        expect(reports.at(-1).hasMore).toBe(false);
        expect(reports.at(-1).omissions.count).toBe(0);
        const expectedItems = [
          ["arcshape:ADR-0002", "architecture-decision", "09", "ADR-0002.md"],
          ["arcshape:BLK-platform", "building-block", "05", "BLK-platform.md"],
          [
            "arcshape:BLK-reservation",
            "building-block",
            "05",
            "BLK-reservation.md",
          ],
          [
            "arcshape:CONCEPT-idempotency",
            "crosscutting-concept",
            "08",
            "CONCEPT-idempotency.md",
          ],
          [
            "arcshape:CONN-reservation",
            "connection",
            "05",
            "CONN-reservation.md",
          ],
          [
            "arcshape:CONSTRAINT-idempotency",
            "constraint",
            "02",
            "CONSTRAINT-idempotency.md",
          ],
          ["arcshape:IF-RESERVE", "interface", "05", "IF-RESERVE.md"],
          [
            "arcshape:QSC-reservation",
            "quality-scenario",
            "10",
            "QSC-reservation.md",
          ],
          ["arcshape:RISK-reservation", "risk", "11", "RISK-reservation.md"],
          ["arcshape:RUN-retry", "runtime-scenario", "06", "RUN-retry.md"],
        ];
        const expectedIds = expectedItems.map(([id]) => id);
        const items = reports.flatMap((page) => page.items);
        expect(items.map(({ id }) => id)).toEqual(expectedIds);
        expect(
          items.map(({ id, type, section, source }) => [
            id,
            type,
            section,
            source,
          ]),
        ).toEqual(
          expectedItems.map(([id, type, section, filename]) => [
            id,
            type,
            section,
            `docs/architecture/f-core/artifacts/${filename}`,
          ]),
        );
        expect(items.every(({ status }) => status === "current")).toBe(true);
        expect(items.every(({ body }) => typeof body === "string")).toBe(true);

        const locatedEdges = [
          {
            from: "arcshape:IF-RESERVE",
            relation: "owner",
            to: "arcshape:BLK-platform",
            source: "docs/architecture/f-core/artifacts/IF-RESERVE.md",
            field: "owner",
            line: 9,
          },
          {
            from: "arcshape:BLK-reservation",
            relation: "implements-interfaces",
            to: "arcshape:IF-RESERVE",
            source: "docs/architecture/f-core/artifacts/BLK-reservation.md",
            field: "implements-interfaces",
            line: 13,
          },
          {
            from: "arcshape:CONN-reservation",
            relation: "destination.interface",
            to: "arcshape:IF-RESERVE",
            source: "docs/architecture/f-core/artifacts/CONN-reservation.md",
            field: "destination.interface",
            line: 11,
          },
          {
            from: "arcshape:RUN-retry",
            relation: "relationship",
            to: "arcshape:CONN-reservation",
            source: "docs/architecture/f-core/artifacts/RUN-retry.md",
            field: "steps[].relationship",
            line: 9,
          },
          {
            from: "arcshape:QSC-reservation",
            relation: "uses-scenario",
            to: "arcshape:RUN-retry",
            source: "docs/architecture/f-core/artifacts/QSC-reservation.md",
            field: "uses-scenario",
            line: 13,
          },
          {
            from: "arcshape:CONCEPT-idempotency",
            relation: "applies-to",
            to: "arcshape:IF-RESERVE",
            source: "docs/architecture/f-core/artifacts/CONCEPT-idempotency.md",
            field: "applies-to",
            line: 12,
          },
          {
            from: "arcshape:ADR-0002",
            relation: "decides-for",
            to: "arcshape:IF-RESERVE",
            source: "docs/architecture/f-core/artifacts/ADR-0002.md",
            field: "decides-for",
            line: 12,
          },
          {
            from: "arcshape:CONSTRAINT-idempotency",
            relation: "applies-to",
            to: "arcshape:IF-RESERVE",
            source:
              "docs/architecture/f-core/artifacts/CONSTRAINT-idempotency.md",
            field: "applies-to",
            line: 10,
          },
          {
            from: "arcshape:RISK-reservation",
            relation: "affects",
            to: "arcshape:BLK-reservation",
            source: "docs/architecture/f-core/artifacts/RISK-reservation.md",
            field: "affects",
            line: 10,
          },
        ];
        expect(report.edges).toEqual(
          expect.arrayContaining(
            locatedEdges.map((edge) =>
              expect.objectContaining({ ...edge, authored: true }),
            ),
          ),
        );

        const expectedPaths = [
          [["IF-RESERVE", "owner", "BLK-platform"]],
          [["BLK-reservation", "implements-interfaces", "IF-RESERVE"]],
          [["CONN-reservation", "destination.interface", "IF-RESERVE"]],
          [["CONCEPT-idempotency", "applies-to", "IF-RESERVE"]],
          [["CONSTRAINT-idempotency", "applies-to", "IF-RESERVE"]],
          [["ADR-0002", "decides-for", "IF-RESERVE"]],
          [
            ["CONN-reservation", "destination.interface", "IF-RESERVE"],
            ["RUN-retry", "relationship", "CONN-reservation"],
          ],
          [
            ["CONN-reservation", "destination.interface", "IF-RESERVE"],
            ["RUN-retry", "relationship", "CONN-reservation"],
            ["QSC-reservation", "uses-scenario", "RUN-retry"],
          ],
          [
            ["BLK-reservation", "implements-interfaces", "IF-RESERVE"],
            ["RISK-reservation", "affects", "BLK-reservation"],
          ],
        ];
        const edgeKeys = new Set(
          report.edges.map(({ from, relation, to }) =>
            [
              from.replace(/^arcshape:/, ""),
              relation,
              to.replace(/^arcshape:/, ""),
            ].join("\0"),
          ),
        );
        for (const path of expectedPaths) {
          let current = "IF-RESERVE";
          for (const [from, relation, to] of path) {
            expect(from === current || to === current).toBe(true);
            expect(edgeKeys.has([from, relation, to].join("\0"))).toBe(true);
            current = from === current ? to : from;
          }
        }

        expect(items.map(({ id }) => id)).not.toContain("arcshape:ADR-0001");
        expect(items.map(({ id }) => id)).not.toContain("arcshape:ADR-0000");
        expect(items.map(({ id }) => id)).not.toContain(
          "arcshape:VIEW-runtime",
        );
        expect(report.coverage.traversal).toMatchObject({
          distinctVisitedIdentities: expect.any(Number),
          maximumDiscoveredDepth: 3,
        });
        expect(report.coverage.omittedEdges).toBe(0);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    canonicalDecisionBindingsIntegrationTimeoutMs,
  );

  it("counts every selected decision omitted by the page limit and reconstructs the full context", async () => {
    const root = await fixture();
    try {
      const base = [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ];
      const complete = await query(root, base);
      expect(complete.exitCode, complete.error).toBe(0);
      const completeData = JSON.parse(complete.output);
      const expectedIds = completeData.items.map(({ id }) => id);
      const received = [];
      let cursor;
      let pageCount = 0;
      do {
        const page = await query(root, [
          ...base,
          "--limit",
          "1",
          "--max-bytes",
          "100000",
          ...(cursor ? ["--cursor", cursor] : []),
        ]);
        expect(page.exitCode, page.error).toBe(0);
        expect(Buffer.byteLength(page.output, "utf8")).toBeLessThanOrEqual(
          100000,
        );
        const data = JSON.parse(page.output);
        expect(data.items).toHaveLength(1);
        received.push(...data.items.map(({ id }) => id));
        if (pageCount === 0) {
          expect(data.omissions.count).toBe(expectedIds.length - 1);
          expect(data.coverage.reviewComplete).toBe(false);
        }
        expect(data.coverage.traversal).toEqual(
          completeData.coverage.traversal,
        );
        cursor = data.cursor;
        pageCount++;
        expect(pageCount).toBeLessThanOrEqual(expectedIds.length);
      } while (cursor);
      expect(pageCount).toBe(expectedIds.length);
      expect(received).toEqual(expectedIds);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("keeps decision coverage incomplete on every page when earlier required evidence is unresolved", async () => {
    const root = await fixture();
    const decisionPath = join(
      root,
      "docs/architecture/f-core/artifacts/ADR-0002.md",
    );
    const original = await readFile(decisionPath, "utf8");
    try {
      const evidenceCases = [
        ["changed", "evidence/changed.bin", "sha256:" + "0".repeat(64)],
        ["missing", "evidence/missing.bin", "sha256:" + "0".repeat(64)],
        ["unverified", "evidence/unverified.bin", undefined],
      ];
      for (const [expectedState, path, digest] of evidenceCases) {
        if (expectedState === "changed") {
          await mkdir(join(root, "evidence"), { recursive: true });
          await writeFile(join(root, path), Buffer.from([0x00, 0xff]));
        }
        if (expectedState === "unverified") {
          await mkdir(join(root, "evidence"), { recursive: true });
          await writeFile(join(root, path), "unverified source evidence\n");
        }
        const evidence = `evidence:\n  - path: ${path}${digest ? `\n    digest: ${digest}` : ""}\n`;
        await writeFile(
          decisionPath,
          original.replace("status: current\n", `status: current\n${evidence}`),
        );
        const base = [
          "context",
          "--id",
          "IF-RESERVE",
          "--purpose",
          "decision",
          "--format",
          "json",
          "--limit",
          "1",
          "--max-bytes",
          "100000",
        ];
        let cursor;
        let pageCount = 0;
        do {
          const result = await query(root, [
            ...base,
            ...(cursor ? ["--cursor", cursor] : []),
          ]);
          expect(result.exitCode, result.error).toBe(0);
          const data = JSON.parse(result.output);
          expect(data.coverage.reviewComplete).toBe(false);
          if (pageCount === 0) {
            const decision = data.items.find(
              ({ id }) => id === "arcshape:ADR-0002",
            );
            expect(decision.evidence[0].state).toBe(expectedState);
          }
          cursor = data.cursor;
          pageCount++;
          expect(pageCount).toBeLessThanOrEqual(10);
        } while (cursor);
        expect(pageCount).toBeGreaterThan(1);
      }
    } finally {
      await writeFile(decisionPath, original);
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);

  it("exports bulk metadata outside the interactive budget with expected authored edges", async () => {
    const root = await fixture();
    try {
      const manifest = JSON.parse(
        await readFile(join(example, "expected-relations.json"), "utf8"),
      );
      const before = await fileSnapshot(root);
      const result = await query(root, ["graph", "--bulk", "--format", "json"]);
      expect(result.exitCode).toBe(0);
      expect(await fileSnapshot(root)).toEqual(before);
      const data = JSON.parse(result.output);
      const currentIdentities = manifest.expectedIdentities.filter(
        (id) => !["arcshape:ADR-0000", "arcshape:ADR-0001"].includes(id),
      );
      expect(data.items.map(({ id }) => id).sort()).toEqual(
        currentIdentities.sort(),
      );
      expect(data.items.every((item) => !Object.hasOwn(item, "body"))).toBe(
        true,
      );
      expect(
        data.edges
          .filter((edge) => edge.authored)
          .map(({ from, relation, to }) => [
            from.slice("arcshape:".length),
            relation
              .replace(/^(destination|source)\..+$/, "$1")
              .replace(/^steps\[\d+\]\.relationship$/, "relationship"),
            to.slice("arcshape:".length),
          ])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      ).toEqual(
        manifest.authoredEdges
          .filter(([from]) => currentIdentities.includes(`arcshape:${from}`))
          .map(([from, relation, to]) => [
            from,
            relation
              .replace(/^(destination|source)\..+$/, "$1")
              .replace(/^steps\[\d+\]\.relationship$/, "relationship"),
            to,
          ])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      );
      expect(Buffer.byteLength(result.output, "utf8")).toBeGreaterThan(
        16 * 1024,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  // Four real query-producer calls share one isolated full-graph fixture.
  it("keeps list, show, and bulk relation counts aligned for authored and derived self-edges", async () => {
    const root = await fixture();
    const artifactPath = join(
      root,
      "docs/architecture/f-core/artifacts/CONSTRAINT-self.md",
    );
    const identity = "arcshape:CONSTRAINT-self";
    try {
      await writeFile(
        artifactPath,
        '---\nid: CONSTRAINT-self\ntype: constraint\ntitle: Self applicability\nsummary: A constraint that explicitly applies to itself and another constraint.\narc42-section: "02"\nstatus: current\nschema: arcshape/v1\nstatement: This fixture exercises relation metadata counting.\napplies-to:\n  - CONSTRAINT-self\n  - CONSTRAINT-outside\n---\n\n# Self applicability\n',
      );
      await writeFile(
        join(dirname(artifactPath), "CONSTRAINT-outside.md"),
        '---\nid: CONSTRAINT-outside\ntype: constraint\ntitle: Outside constraint\nsummary: This target stays outside the bounded result.\narc42-section: "02"\nstatus: current\nschema: arcshape/v1\nstatement: An unselected relation target.\n---\n\n# Outside constraint\n',
      );

      const bulk = await query(root, ["graph", "--bulk", "--format", "json"]);
      expect(bulk.exitCode, bulk.error).toBe(0);
      const bulkData = JSON.parse(bulk.output);
      const bulkItem = bulkData.items.find(({ id }) => id === identity);
      const selfEdges = bulkData.edges
        .filter((edge) => edge.from === identity && edge.to === identity)
        .map(({ relation, authored }) => ({ relation, authored }))
        .sort((left, right) => left.relation.localeCompare(right.relation));
      expect(selfEdges).toEqual([
        { relation: "applicable-rules", authored: false },
        { relation: "applies-to", authored: true },
      ]);
      expect(bulkItem.relations).toEqual({
        "applicable-rules": 3,
        "applies-to": 3,
      });

      const bounded = await query(root, [
        "graph",
        "--id",
        "CONSTRAINT-self",
        "--depth",
        "0",
        "--format",
        "json",
        "--max-bytes",
        "65536",
      ]);
      expect(bounded.exitCode, bounded.error).toBe(0);
      const boundedData = JSON.parse(bounded.output);
      expect(boundedData.items.map(({ id }) => id)).toEqual([identity]);
      expect(boundedData.edges).toEqual([]);
      expect(boundedData.items[0].relations).toEqual(bulkItem.relations);

      const listed = await query(root, [
        "artifacts",
        "list",
        "--search",
        "Self applicability",
        "--format",
        "json",
        "--limit",
        "100",
        "--max-bytes",
        "65536",
      ]);
      expect(listed.exitCode, listed.error).toBe(0);
      const listedItem = JSON.parse(listed.output).items.find(
        ({ id }) => id === identity,
      );
      expect(listedItem.relations).toEqual(bulkItem.relations);

      const shown = await query(root, [
        "artifacts",
        "show",
        "CONSTRAINT-self",
        "--format",
        "json",
        "--max-bytes",
        "65536",
      ]);
      expect(shown.exitCode, shown.error).toBe(0);
      expect(JSON.parse(shown.output).items[0].relations).toEqual(
        bulkItem.relations,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  sourceInventoryIntegrationTest(hiddenSourceStateTitle, async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".git"), { recursive: true });
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await mkdir(join(root, ".arcshape/checkpoints"), { recursive: true });
      await writeFile(join(root, ".git/index"), "index sentinel\n");
      await writeFile(join(root, ".gitignore"), "ignored.txt\n");
      await writeFile(join(root, "ignored.txt"), "ignored content\n");
      await writeFile(
        join(root, ".arcshape/cache/graph.json"),
        "cache sentinel\n",
      );
      await writeFile(
        join(root, ".arcshape/checkpoints/query.json"),
        "checkpoint sentinel\n",
      );
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-untracked.md"),
        '---\nid: BLK-untracked\ntype: building-block\ntitle: Untracked\nsummary: Untracked source\narc42-section: "05"\nstatus: current\nresponsibility: Untracked sources stay discoverable.\n---\nUntracked source.\n',
      );
      const before = await fileSnapshot(root);
      const listed = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
      ]);
      expect(listed.exitCode, listed.error).toBe(0);
      expect(JSON.parse(listed.output).hasMore).toBe(true);
      expect(await fileSnapshot(root)).toEqual(before);
      const graph = await query(root, ["graph", "--bulk", "--format", "json"]);
      expect(graph.exitCode, graph.error).toBe(0);
      expect(JSON.parse(graph.output).items.map(({ id }) => id)).toContain(
        "arcshape:BLK-untracked",
      );
      expect(await fileSnapshot(root)).toEqual(before);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  impactIntegrationTest("checks read-only impact files", async () => {
    const startPhase = (phase) => {
      const startedAt = performance.now();
      process.stderr.write(
        `[impact-readonly-phase] ${JSON.stringify({ phase, event: "start" })}\n`,
      );
      return (status = "ok") => {
        process.stderr.write(
          `[impact-readonly-phase] ${JSON.stringify({
            phase,
            event: "end",
            status,
            elapsedMs: Math.round(performance.now() - startedAt),
          })}\n`,
        );
      };
    };
    const endFixturePhase = startPhase("fixture-copy");
    const root = await fixture();
    endFixturePhase();
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    try {
      const gitSetupEnd = startPhase("git-fixture-setup");
      await mkdir(join(root, ".hidden-impact/untracked"), {
        recursive: true,
      });
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await mkdir(join(root, ".arcshape/checkpoints"), { recursive: true });
      await writeFile(join(root, ".gitignore"), "ignored.txt\n");
      await writeFile(join(root, "ignored.txt"), "Ignored fixture bytes.\n");
      await writeFile(
        join(root, ".hidden-impact/untracked/note.md"),
        "Hidden untracked fixture bytes.\n",
      );
      await writeFile(
        join(root, ".arcshape/cache/index.json"),
        "Cache fixture bytes.\n",
      );
      await writeFile(
        join(root, ".arcshape/checkpoints/query.json"),
        "Checkpoint fixture bytes.\n",
      );
      const untrackedArtifact = join(
        root,
        "docs/architecture/f-core/artifacts/BLK-untracked-inventory.md",
      );
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", ".gitignore", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "seed read-only impact inventory"]);
      git(["tag", "inventory-baseline"]);
      await writeFile(
        untrackedArtifact,
        '---\nid: BLK-untracked-inventory\ntype: building-block\ntitle: Untracked inventory input\nsummary: Remains discoverable without staging.\narc42-section: "05"\nstatus: current\nresponsibility: Query fixture for untracked architecture input.\n---\nUntracked architecture bytes.\n',
      );

      const proposalSource = join(
        root,
        "docs/architecture/f-core/artifacts/ADR-0002.md",
      );
      const currentProposalSource = await readFile(proposalSource, "utf8");
      const baseDigest = computeArchitectureDigestV1(
        Buffer.from(currentProposalSource),
      );
      const proposalPath = join(root, "private/proposals/ADR-0002.md");
      await mkdir(dirname(proposalPath), { recursive: true });
      await writeFile(
        proposalPath,
        currentProposalSource
          .replace(
            "status: current\n",
            `status: current\nreplaces:\n  id: arcshape:ADR-0002\n  hash: ${baseDigest}\n`,
          )
          .replace(
            "Persist retry identity with reservation outcomes",
            "Proposed retry identity for inventory check",
          ),
      );

      const before = await fileSnapshot(root);
      const beforePaths = before.map(([path]) => path.split(sep).join("/"));
      for (const path of [
        ".git/HEAD",
        ".git/index",
        ".git/refs/tags/inventory-baseline",
        ".gitignore",
        "ignored.txt",
        ".hidden-impact/untracked/note.md",
        ".arcshape/cache/index.json",
        ".arcshape/checkpoints/query.json",
        "docs/architecture/f-core/artifacts/BLK-untracked-inventory.md",
        "private/proposals/ADR-0002.md",
      ])
        expect(beforePaths, path).toContain(path);
      gitSetupEnd();

      const operations = [
        {
          name: "current-impact",
          args: ["impact", "--id", "IF-RESERVE", "--format", "json"],
          verify(result) {
            expect(result.exitCode, result.error).toBe(0);
            expect(JSON.parse(result.output).states.current.state).toBe(
              "current",
            );
          },
        },
        {
          name: "head-impact",
          args: [
            "impact",
            "--id",
            "IF-RESERVE",
            "--against",
            "HEAD",
            "--format",
            "json",
          ],
          verify(result) {
            expect(result.exitCode, result.error).toBe(0);
            expect(JSON.parse(result.output).states.before.state).toBe(
              "available",
            );
          },
        },
        {
          name: "proposal-impact",
          args: [
            "impact",
            "--id",
            "IF-RESERVE",
            "--proposal",
            proposalPath,
            "--expect-base",
            `arcshape:ADR-0002=${baseDigest}`,
            "--format",
            "json",
          ],
          verify(result) {
            expect(result.exitCode, result.error).toBe(0);
            expect(JSON.parse(result.output).states.proposed.state).toBe(
              "available",
            );
          },
        },
        {
          name: "missing-history-impact",
          args: [
            "impact",
            "--id",
            "IF-RESERVE",
            "--against",
            "missing-history-object",
            "--format",
            "json",
          ],
          verify(result) {
            expect(result.exitCode).toBe(1);
            expect(JSON.parse(result.output).states.before.state).toBe(
              "unavailable",
            );
          },
        },
      ];
      for (const { name, args, verify } of operations) {
        const endPhase = startPhase(name);
        let status = "ok";
        try {
          const result = await query(root, args);
          verify(result);
          expect(await fileSnapshot(root)).toEqual(before);
        } catch (error) {
          status = "error";
          throw error;
        } finally {
          endPhase(status);
        }
      }

      const endNonGitFixturePhase = startPhase("non-git-fixture-copy");
      const nonGitRoot = await fixture();
      endNonGitFixturePhase();
      try {
        const endPhase = startPhase("non-git-impact-and-snapshot");
        let status = "ok";
        try {
          const nonGitBefore = await fileSnapshot(nonGitRoot);
          const nonGitCurrent = await query(nonGitRoot, [
            "impact",
            "--id",
            "IF-RESERVE",
            "--format",
            "json",
          ]);
          expect(nonGitCurrent.exitCode, nonGitCurrent.error).toBe(0);
          expect(JSON.parse(nonGitCurrent.output).states.current.state).toBe(
            "current",
          );
          expect(await fileSnapshot(nonGitRoot)).toEqual(nonGitBefore);
        } catch (error) {
          status = "error";
          throw error;
        } finally {
          endPhase(status);
        }
      } finally {
        await rm(nonGitRoot, { recursive: true, force: true });
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  sourceInventoryIntegrationTest(staleIndexArtifactTitle, async () => {
    const root = await fixture();
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    const cachePath = join(root, ".arcshape/cache/index-v2.json");
    const cacheIgnorePath = join(root, ".arcshape/cache/.gitignore");
    const addedPath = join(
      root,
      "docs/architecture/f-core/artifacts/A03-UNTRACKED.md",
    );
    try {
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "seed cached F-CORE query"]);

      const built = await runArchitectureIndex([], { root });
      expect(built.exitCode).toBe(0);
      const cacheBefore = await readFile(cachePath);
      const cacheIgnoreBefore = await readFile(cacheIgnorePath);
      await writeFile(
        addedPath,
        '---\nid: A03-UNTRACKED\ntype: building-block\ntitle: New in-scope block\nsummary: Added after index construction\narc42-section: "05"\nstatus: current\nresponsibility: This untracked artifact is discovered from current source bytes.\n---\nAuthored fixture body.\n',
      );
      const beforeCheck = await fileSnapshot(root);
      const stale = await runArchitectureIndex(["--check"], { root });
      expect(stale.status).toBe("stale-or-corrupt");
      expect(await fileSnapshot(root)).toEqual(beforeCheck);

      const beforeQuery = await fileSnapshot(root);
      const shown = await query(root, [
        "artifacts",
        "show",
        "A03-UNTRACKED",
        "--format",
        "json",
      ]);
      expect(shown.exitCode, shown.error).toBe(0);
      expect(JSON.parse(shown.output).items).toContainEqual(
        expect.objectContaining({
          id: "arcshape:A03-UNTRACKED",
          source: "docs/architecture/f-core/artifacts/A03-UNTRACKED.md",
          status: "current",
        }),
      );
      expect(await fileSnapshot(root)).toEqual(beforeQuery);
      expect(await readFile(cachePath)).toEqual(cacheBefore);
      expect(await readFile(cacheIgnorePath)).toEqual(cacheIgnoreBefore);
      expect(git(["status", "--short"]).toString()).toContain(
        "?? docs/architecture/f-core/artifacts/A03-UNTRACKED.md",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("bounds serialized UTF-8 output and advances a snapshot-bound cursor", async () => {
    const root = await fixture();
    try {
      const first = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
      ]);
      expect(first.exitCode).toBe(0);
      expect(Buffer.byteLength(first.output)).toBeLessThanOrEqual(2048);
      const firstData = JSON.parse(first.output);
      expect(firstData.hasMore).toBe(true);
      const next = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
        "--cursor",
        firstData.cursor,
      ]);
      expect(next.exitCode).toBe(0);
      expect(JSON.parse(next.output).items[0].id).not.toBe(
        firstData.items[0].id,
      );
      const invalid = await query(root, [
        "artifacts",
        "list",
        "--format",
        "text",
        "--cursor",
        firstData.cursor,
      ]);
      expect(invalid.exitCode).toBe(1);
      expect(invalid.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects a cursor after the source inventory changes", async () => {
    const root = await fixture();
    try {
      const first = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
      ]);
      const cursor = JSON.parse(first.output).cursor;
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-new.md"),
        '---\nid: BLK-new\ntype: building-block\ntitle: New\nsummary: New block\narc42-section: "05"\nstatus: current\nresponsibility: New block.\n---\nNew body.\n',
      );
      const next = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
        "--cursor",
        cursor,
      ]);
      expect(next.exitCode).toBe(1);
      expect(next.error).toContain("CURSOR_STALE");
      expect(Buffer.byteLength(next.error)).toBeLessThanOrEqual(1024);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("binds list cursors to exact case-folded search substrings", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      for (const [id, title, summary] of [
        ["BLK-search-a", "Lunarneedle A", "Leading search match"],
        ["BLK-search-b", "B", "The lunarneedle B match"],
        ["BLK-search-c", "C", "The lunarneedle C match"],
      ])
        await writeFile(
          join(directory, `${id}.md`),
          `---\nid: ${id}\ntype: building-block\ntitle: ${title}\nsummary: ${summary}\narc42-section: "05"\nstatus: current\nresponsibility: Search cursor fixture.\n---\nFixture.\n`,
        );
      const base = [
        "artifacts",
        "list",
        "--type",
        "building-block",
        "--limit",
        "1",
        "--max-bytes",
        "1024",
        "--format",
        "json",
      ];
      const first = await query(root, [...base, "--search", "lunarneedle"]);
      expect(first.exitCode, first.error).toBe(0);
      const firstPage = JSON.parse(first.output);
      expect(firstPage.items[0].id).toBe("arcshape:BLK-search-a");
      expect(firstPage.hasMore).toBe(true);
      const sameSearchDifferentCase = await query(root, [
        ...base,
        "--search",
        "LUNARNEEDLE",
        "--cursor",
        firstPage.cursor,
      ]);
      expect(
        sameSearchDifferentCase.exitCode,
        sameSearchDifferentCase.error,
      ).toBe(0);
      expect(JSON.parse(sameSearchDifferentCase.output).items[0].id).toBe(
        "arcshape:BLK-search-b",
      );
      const changedSearch = await query(root, [
        ...base,
        "--search",
        " lunarneedle",
        "--cursor",
        firstPage.cursor,
      ]);
      expect(changedSearch.exitCode).toBe(1);
      expect(changedSearch.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps oversized selected bodies out of budgeted output and reports the omission", async () => {
    const root = await fixture();
    try {
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-large.md"),
        `---\nid: BLK-large\ntype: building-block\ntitle: Large source\nsummary: Large body\narc42-section: \"05\"\nstatus: current\nresponsibility: Large source.\n---\n${"é".repeat(2000)}\n`,
      );
      let expectedRoot = await fileSnapshot(root);
      const result = await query(root, [
        "artifacts",
        "show",
        "BLK-large",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(result.exitCode).toBe(0);
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(result.output)).toMatchObject({
        omissions: { count: 1, reason: "selected-body-too-large" },
      });
      expect(JSON.parse(result.output).items[0]).not.toHaveProperty("body");
      expect(await fileSnapshot(root)).toEqual(expectedRoot);

      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-wide.md"),
        `---\nid: BLK-wide\ntype: building-block\ntitle: ${"界".repeat(500)}\nsummary: Wide metadata\narc42-section: \"05\"\nstatus: current\nresponsibility: Wide metadata.\n---\nBody.\n`,
      );
      expectedRoot = await fileSnapshot(root);
      const tooSmall = await query(root, [
        "artifacts",
        "show",
        "BLK-wide",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(tooSmall.exitCode).toBe(1);
      expect(Buffer.byteLength(tooSmall.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(tooSmall.output).diagnostics[0].code).toBe(
        "BUDGET_TOO_SMALL",
      );
      expect(JSON.parse(tooSmall.output).requiredMinimum).toBeGreaterThan(1024);
      expect(await fileSnapshot(root)).toEqual(expectedRoot);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  const keepsRawEvidencePinStatesSeparate = async () => {
    const root = await fixture();
    try {
      const source = join(
        root,
        "docs/architecture/f-core/artifacts/BLK-reservation.md",
      );
      const original = await readFile(source, "utf8");
      const currentBytes = Buffer.from([0x00, 0xff, 0x0a]);
      const changedBytes = Buffer.from([0x41, 0x42]);
      await mkdir(join(root, "evidence"), { recursive: true });
      await writeFile(join(root, "evidence/current.bin"), currentBytes);
      await writeFile(join(root, "evidence/changed.bin"), changedBytes);
      await writeFile(
        join(root, "evidence/unverified.bin"),
        Buffer.from("present"),
      );
      await symlink("current.bin", join(root, "evidence/linked.bin"));
      const digest = (bytes) =>
        `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
      const evidence = [
        `  - path: evidence/current.bin\n    digest: ${digest(currentBytes)}`,
        `  - path: evidence/changed.bin\n    digest: ${digest(Buffer.from("old"))}`,
        `  - path: evidence/missing.bin\n    digest: ${digest(Buffer.from("missing"))}`,
        "  - path: evidence/unverified.bin",
        "  - path: evidence/linked.bin",
      ].join("\n");
      await writeFile(
        source,
        original.replace(
          "status: current\n",
          `status: current\nevidence:\n${evidence}\n`,
        ),
      );
      await mkdir(join(root, "docs/architecture/04-solution-strategy"), {
        recursive: true,
      });
      for (let index = 0; index < 23; index++)
        await writeFile(
          join(
            root,
            `docs/architecture/04-solution-strategy/legacy-${index}.md`,
          ),
          `Legacy architecture note ${index} without typed metadata.\n`,
        );
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      const block = data.items.find(
        (item) => item.id === "arcshape:BLK-reservation",
      );
      expect(block.evidence.map(({ state }) => state)).toEqual([
        "current-by-pin",
        "changed",
        "missing",
        "unverified",
        "unavailable",
      ]);
      expect(block.evidence[1].expected).toBe(digest(Buffer.from("old")));
      expect(block.evidence[1].actual).toBe(digest(changedBytes));
      expect(data.coverage.unclassifiedSources).toHaveLength(20);
      expect(data.coverage.unclassifiedSourcesCount).toBe(23);
      expect(data.coverage.unclassifiedSourcesOmitted).toBe(3);
      expect(data.coverage.reviewComplete).toBe(false);
      const acknowledged = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--acknowledge",
        "UNCLASSIFIED_SOURCE",
        "--format",
        "json",
      ]);
      expect(JSON.parse(acknowledged.output).coverage.reviewComplete).toBe(
        false,
      );
      expect(JSON.parse(acknowledged.output).coverage.acknowledgements).toEqual(
        ["UNCLASSIFIED_SOURCE"],
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  };
  impactIntegrationTest(
    "keeps raw evidence pin states separate and legacy coverage incomplete",
    keepsRawEvidencePinStatesSeparate,
  );

  it("keeps required decisions incomplete when filters hide current or unknown inputs", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "ADR-0003.md"),
        '---\nid: ADR-0003\ntype: architecture-decision\ntitle: Unscoped current decision\nsummary: A current decision with unresolved applicability.\narc42-section: "09"\nstatus: current\ndecision: Keep the reservation contract.\n---\nThis decision has no declared applicability.\n',
      );
      const currentDecision = await readFile(
        join(directory, "ADR-0002.md"),
        "utf8",
      );
      await writeFile(
        join(directory, "ADR-0002.md"),
        currentDecision.replace(
          "supersedes:\n  - ADR-0000",
          "supersedes:\n  - ADR-0003\n  - ADR-0000",
        ),
      );
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--type",
        "building-block",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const coverage = JSON.parse(result.output).coverage;
      expect(coverage.reviewComplete).toBe(false);
      expect(coverage.filteredRequiredCount).toBeGreaterThan(0);
      expect(coverage.filteredRequired.map(({ id }) => id)).toContain(
        "arcshape:ADR-0002",
      );
      const unknownShown = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(unknownShown.exitCode, unknownShown.error).toBe(0);
      const unknownCoverage = JSON.parse(unknownShown.output).coverage;
      expect(unknownCoverage.reviewComplete).toBe(false);
      expect(unknownCoverage.traversal).toEqual(coverage.traversal);
      expect(
        unknownCoverage.unknownApplicability.map(({ id }) => id),
      ).toContain("arcshape:ADR-0003");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  // prettier-ignore
  it("keeps canonical decision bindings and unknown scope visible", async () => {
    const root = await fixture();
    const directory = join(root, "docs/architecture/f-core/artifacts");
    try {
      await writeFile(
        join(directory, "CONCEPT-global.md"),
        '---\nid: CONCEPT-global\ntype: crosscutting-concept\ntitle: Global concept\nsummary: A global current concept.\narc42-section: "08"\nstatus: current\nschema: arcshape/v1\nstatement: Applies across the architecture.\napplies-to:\n  - "*"\n---\nGlobal concept.\n',
      );
      await writeFile(
        join(directory, "QSC-interface.md"),
        '---\nid: QSC-interface\ntype: quality-scenario\ntitle: Interface response quality\nsummary: The interface returns a stable response.\narc42-section: "10"\nstatus: current\nschema: arcshape/v1\nstimulus: A client retries.\nresponse: The same result is returned.\nconcerns:\n  - IF-RESERVE\n---\nQuality condition.\n',
      );
      await writeFile(
        join(directory, "RISK-interface.md"),
        '---\nid: RISK-interface\ntype: risk\ntitle: Interface response risk\nsummary: A lost response can repeat a request.\narc42-section: "11"\nstatus: current\nschema: arcshape/v1\nexposure: A response is lost.\naffects:\n  - IF-RESERVE\n---\nRisk.\n',
      );
      await writeFile(
        join(directory, "ADR-unscoped.md"),
        '---\nid: ADR-unscoped\ntype: architecture-decision\ntitle: Unscoped current decision\nsummary: Current decision with unspecified scope.\narc42-section: "09"\nstatus: current\ndecision: Retain the current contract.\n---\nIts applicability was not recorded.\n',
      );
      await writeFile(
        join(directory, "BLK-independent.md"),
        '---\nid: BLK-independent\ntype: building-block\ntitle: Independent block\nsummary: A block outside the selected interface ancestry.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nresponsibility: Performs an independent task.\n---\nIndependent block.\n',
      );
      await writeFile(
        join(directory, "CONCEPT-unrelated.md"),
        '---\nid: CONCEPT-unrelated\ntype: crosscutting-concept\ntitle: Unrelated concept\nsummary: A concept scoped to another artifact.\narc42-section: "08"\nstatus: current\nschema: arcshape/v1\nstatement: This concept is unrelated to the selected interface.\napplies-to:\n  - BLK-independent\n---\nUnrelated.\n',
      );
      await writeFile(
        join(directory, "CONSTRAINT-owner.md"),
        '---\nid: CONSTRAINT-owner\ntype: constraint\ntitle: Owner constraint\nsummary: A constraint for the interface owner.\narc42-section: "04"\nstatus: current\nschema: arcshape/v1\nstatement: Owner operations remain bounded.\napplies-to:\n  - BLK-platform\n---\nOwner constraint.\n',
      );
      await writeFile(
        join(directory, "CONSTRAINT-unrelated.md"),
        '---\nid: CONSTRAINT-unrelated\ntype: constraint\ntitle: Unrelated constraint\nsummary: A constraint for an independent block.\narc42-section: "04"\nstatus: current\nschema: arcshape/v1\nstatement: Independent operations remain bounded.\napplies-to:\n  - BLK-independent\n---\nUnrelated constraint.\n',
      );

      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const report = JSON.parse(result.output);
      const ids = report.items.map(({ id }) => id);
      expect(ids).toContain("arcshape:CONCEPT-global");
      expect(ids).toContain("arcshape:QSC-interface");
      expect(ids).toContain("arcshape:RISK-interface");
      expect(ids).toContain("arcshape:CONSTRAINT-owner");
      expect(ids).not.toContain("arcshape:CONCEPT-unrelated");
      expect(ids).not.toContain("arcshape:CONSTRAINT-unrelated");
      expect(report.edges).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            from: "arcshape:QSC-interface",
            relation: "concerns",
            to: "arcshape:IF-RESERVE",
          }),
          expect.objectContaining({
            from: "arcshape:RISK-interface",
            relation: "affects",
            to: "arcshape:IF-RESERVE",
          }),
        ]),
      );
      expect(report.coverage.unknownApplicability).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: "arcshape:ADR-unscoped" }),
        ]),
      );
      const unknownIds = report.coverage.unknownApplicability.map(
        ({ id }) => id,
      );
      expect(unknownIds).not.toContain("arcshape:QSC-interface");
      expect(unknownIds).not.toContain("arcshape:RISK-interface");
      expect(result.output).not.toContain(
        "Its applicability was not recorded.",
      );
      expect(report.coverage.reviewComplete).toBe(false);
      expect(report.coverage.compactGlobalSelectedCount).toBe(1);
      expect(report.coverage.traversal.distinctVisitedIdentities).toBeGreaterThan(
        1,
      );

      await writeFile(
        join(directory, "PTN-owner.md"),
        '---\nid: PTN-owner\ntype: participant\ntitle: Contract owner\nsummary: A participant that owns an interface.\narc42-section: "03"\nstatus: current\nschema: arcshape/v1\ncategory: external-system\nboundary: Outside the application boundary.\n---\nOwner participant.\n',
      );
      await writeFile(
        join(directory, "IF-owner-participant.md"),
        '---\nid: IF-owner-participant\ntype: interface\ntitle: Participant-owned interface\nsummary: A contract owned by a participant.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nowner: PTN-owner\ninterface-contract: A participant-owned contract.\n---\nParticipant interface.\n',
      );
      await writeFile(
        join(directory, "CONSTRAINT-participant-owner.md"),
        '---\nid: CONSTRAINT-participant-owner\ntype: constraint\ntitle: Participant owner constraint\nsummary: A constraint for a participant-owned interface.\narc42-section: "04"\nstatus: current\nschema: arcshape/v1\nstatement: Participant-owned contracts retain their declared boundary.\napplies-to:\n  - PTN-owner\n---\nParticipant owner constraint.\n',
      );
      await writeFile(
        join(directory, "INF-edge.md"),
        '---\nid: INF-edge\ntype: infrastructure-node\ntitle: Edge infrastructure\nsummary: An infrastructure node that owns an interface.\narc42-section: "07"\nstatus: current\nschema: arcshape/v1\nresponsibility: Serves edge requests.\npart-of: INF-platform\n---\nEdge infrastructure.\n',
      );
      await writeFile(
        join(directory, "INF-platform.md"),
        '---\nid: INF-platform\ntype: infrastructure-node\ntitle: Infrastructure platform\nsummary: Parent infrastructure node.\narc42-section: "07"\nstatus: current\nschema: arcshape/v1\nresponsibility: Hosts edge infrastructure.\n---\nParent infrastructure.\n',
      );
      await writeFile(
        join(directory, "IF-owner-infrastructure.md"),
        '---\nid: IF-owner-infrastructure\ntype: interface\ntitle: Infrastructure-owned interface\nsummary: A contract owned by an infrastructure node.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nowner: INF-edge\ninterface-contract: An infrastructure-owned contract.\n---\nInfrastructure interface.\n',
      );
      await writeFile(
        join(directory, "CONSTRAINT-infrastructure-owner.md"),
        '---\nid: CONSTRAINT-infrastructure-owner\ntype: constraint\ntitle: Infrastructure owner constraint\nsummary: A constraint for the infrastructure parent.\narc42-section: "04"\nstatus: current\nschema: arcshape/v1\nstatement: Infrastructure interfaces inherit parent constraints.\napplies-to:\n  - INF-platform\n---\nInfrastructure owner constraint.\n',
      );
      const participantOwner = await query(root, [
        "context",
        "--id",
        "IF-owner-participant",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(participantOwner.exitCode, participantOwner.error).toBe(0);
      expect(
        JSON.parse(participantOwner.output).items.map(({ id }) => id),
      ).toContain("arcshape:CONSTRAINT-participant-owner");
      const infrastructureOwner = await query(root, [
        "context",
        "--id",
        "IF-owner-infrastructure",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(infrastructureOwner.exitCode, infrastructureOwner.error).toBe(0);
      expect(
        JSON.parse(infrastructureOwner.output).items.map(({ id }) => id),
      ).toContain("arcshape:CONSTRAINT-infrastructure-owner");

      const acknowledged = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--acknowledge",
        "UNKNOWN_APPLICABILITY",
        "--format",
        "json",
      ]);
      expect(JSON.parse(acknowledged.output).coverage.reviewComplete).toBe(
        false,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, canonicalDecisionBindingsIntegrationTimeoutMs);

  it("caps interactive graph edges while keeping bulk as the explicit full export", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "BLK-hub.md"),
        '---\nid: BLK-hub\ntype: building-block\ntitle: Hub\nsummary: Hub\narc42-section: "05"\nstatus: current\nresponsibility: Hub.\n---\nHub.\n',
      );
      for (let index = 0; index < 25; index++)
        await writeFile(
          join(directory, `BLK-spoke-${index}.md`),
          `---\nid: BLK-spoke-${index}\ntype: building-block\ntitle: Spoke ${index}\nsummary: Spoke\narc42-section: \"05\"\nstatus: current\nresponsibility: Spoke.\npart-of: BLK-hub\n---\nSpoke.\n`,
        );
      const result = await query(root, [
        "graph",
        "--id",
        "BLK-hub",
        "--direction",
        "incoming",
        "--depth",
        "1",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.edges).toHaveLength(20);
      expect(data.edgeOmissions).toEqual({ count: 5 });
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        16384,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps compact graph budget failures within the requested UTF-8 limit", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "BLK-budget-hub.md"),
        '---\nid: BLK-budget-hub\ntype: building-block\ntitle: Budget hub 🧭\nsummary: Hub with many outgoing relationships\narc42-section: "05"\nstatus: current\nresponsibility: Hub.\n---\nHub.\n',
      );
      for (let index = 0; index < 25; index++)
        await writeFile(
          join(directory, `BLK-budget-spoke-${index}.md`),
          `---\nid: BLK-budget-spoke-${index}\ntype: building-block\ntitle: Spoke ${index} 🧪\nsummary: Unicode edge budget\narc42-section: "05"\nstatus: current\nresponsibility: Spoke.\npart-of: BLK-budget-hub\n---\nSpoke.\n`,
        );
      const result = await query(root, [
        "graph",
        "--id",
        "BLK-budget-hub",
        "--direction",
        "incoming",
        "--depth",
        "1",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(result.exitCode).toBe(1);
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(result.output).diagnostics[0].code).toBe(
        "BUDGET_TOO_SMALL",
      );
      expect(JSON.parse(result.output)).not.toHaveProperty("edges");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("caps discovery at twenty items and terminates cyclic traversal with progressing graph cursors", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "VIEW-hub.md"),
        '---\nid: VIEW-hub\ntype: architecture-view\ntitle: Hub\nsummary: Hub\narc42-section: "05"\nstatus: current\nincludes:\n  - VIEW-spoke-0\n---\nHub.\n',
      );
      for (let index = 0; index < 25; index++)
        await writeFile(
          join(directory, `VIEW-spoke-${index}.md`),
          `---\nid: VIEW-spoke-${index}\ntype: architecture-view\ntitle: Spoke ${index}\nsummary: Spoke\narc42-section: "05"\nstatus: current\nincludes:\n  - VIEW-hub\n---\nSpoke.\n`,
        );
      const args = [
        "graph",
        "--id",
        "VIEW-hub",
        "--direction",
        "both",
        "--depth",
        "100",
        "--format",
        "json",
      ];
      const first = await query(root, args);
      expect(first.exitCode, first.error).toBe(0);
      const firstPage = JSON.parse(first.output);
      expect(firstPage.items).toHaveLength(20);
      expect(new Set(firstPage.items.map(({ id }) => id)).size).toBe(20);
      expect(firstPage.hasMore).toBe(true);
      expect(firstPage.coverage.traversal).toEqual({
        distinctVisitedIdentities: 26,
        maximumDiscoveredDepth: 1,
      });
      const second = await query(root, [...args, "--cursor", firstPage.cursor]);
      const secondPage = JSON.parse(second.output);
      expect(secondPage.coverage.traversal).toEqual(
        firstPage.coverage.traversal,
      );
      expect(secondPage.items.length).toBeGreaterThan(0);
      expect(
        secondPage.items.some(({ id }) =>
          firstPage.items.some((firstItem) => firstItem.id === id),
        ),
      ).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  // This multi-query workflow needs cross-platform CI headroom; it is not an SLO sample.
  it("binds graph cursors to their canonical root identity", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      for (const [hub, prefix, count] of [
        ["VIEW-hub-a", "VIEW-a", 25],
        ["VIEW-hub-b", "VIEW-b", 6],
      ]) {
        await writeFile(
          join(directory, `${hub}.md`),
          `---\nid: ${hub}\ntype: architecture-view\ntitle: ${hub}\nsummary: Cursor root\narc42-section: "05"\nstatus: current\nincludes:\n  - ${prefix}-0\n---\nHub.\n`,
        );
        for (let index = 0; index < count; index++)
          await writeFile(
            join(directory, `${prefix}-${index}.md`),
            `---\nid: ${prefix}-${index}\ntype: architecture-view\ntitle: ${prefix} ${index}\nsummary: Cursor member\narc42-section: "05"\nstatus: current\nincludes:\n  - ${hub}\n---\nMember.\n`,
          );
      }
      const args = [
        "graph",
        "--direction",
        "both",
        "--depth",
        "10",
        "--format",
        "json",
        "--type",
        "architecture-view",
        "--type",
        "architecture-decision",
      ];
      const first = await query(root, [...args, "--id", "VIEW-hub-a"]);
      expect(first.exitCode, first.error).toBe(0);
      const page = JSON.parse(first.output);
      expect(page.hasMore).toBe(true);
      const sameRoot = await query(root, [
        "graph",
        "--direction",
        "both",
        "--depth",
        "10",
        "--format",
        "json",
        "--type",
        "architecture-decision",
        "--type",
        "architecture-view",
        "--id",
        "arcshape:VIEW-hub-a",
        "--cursor",
        page.cursor,
      ]);
      expect(sameRoot.exitCode, sameRoot.error).toBe(0);
      expect(JSON.parse(sameRoot.output).items.length).toBeGreaterThan(0);
      const otherRoot = await query(root, [
        ...args,
        "--id",
        "VIEW-hub-b",
        "--cursor",
        page.cursor,
      ]);
      expect(otherRoot.exitCode).toBe(1);
      expect(otherRoot.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  it("accepts a declared partial section profile without treating unlisted discovered sources as cleared", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        'schema: arcshape/v1\nsection-profile: ["01", "05"]\n',
      );
      await mkdir(join(root, "docs/architecture/04-solution-strategy"), {
        recursive: true,
      });
      await writeFile(
        join(root, "docs/architecture/04-solution-strategy/legacy-notes.md"),
        "Ordinary legacy notes remain untyped.\n",
      );
      for (const section of ["02", "08", "09", "10", "11"]) {
        const directory = join(root, `docs/architecture/${section}-legacy`);
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, "notes.md"), "Legacy notes.\n");
      }
      for (const section of ["02", "04", "08", "09", "10", "11"])
        await writeFile(
          join(root, `docs/architecture/${section}-flat-legacy.md`),
          `Flat legacy notes for section ${section}.\n`,
        );
      await writeFile(
        join(root, "docs/architecture/README.md"),
        "# Architecture navigation\n\nThis file only links to section documents.\n",
      );
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.coverage.reviewComplete).toBe(false);
      expect(
        new Set(
          data.coverage.unclassifiedSources.map(({ section }) => section),
        ),
      ).toEqual(new Set(["02", "04", "08", "09", "10", "11"]));
      expect(data.coverage.unclassifiedSourcesCount).toBe(12);
      expect(
        data.coverage.unclassifiedSources.some(({ path }) =>
          path.endsWith("README.md"),
        ),
      ).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns only the selected artifact at graph depth zero", async () => {
    const root = await fixture();
    try {
      const result = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "applies-to",
        "--depth",
        "0",
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.items.map(({ id }) => id)).toEqual(["arcshape:IF-RESERVE"]);
      expect(data.edges).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  impactIntegrationTest("retries impact after provider edit", async () => {
    const root = await fixture();
    const sourcePath =
      "docs/architecture/f-core/artifacts/CTX-product-impact.md";
    const sourceFile = join(root, sourcePath);
    const productId = "CON-IMPACT-RETRY";
    try {
      await writeFile(
        sourceFile,
        `---\nid: CTX-product-impact\ntype: context-definition\ntitle: Product-bound impact\nsummary: Product provider retry fixture.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${productId}\n---\nOriginal body.\n`,
      );
      execFileSync("git", ["init", "--quiet"], { cwd: root });
      execFileSync("git", ["config", "user.name", "ArcShape Test"], {
        cwd: root,
      });
      execFileSync("git", ["config", "user.email", "test@example.invalid"], {
        cwd: root,
      });
      execFileSync("git", ["add", "--", "docs/architecture/f-core/artifacts"], {
        cwd: root,
      });
      execFileSync(
        "git",
        ["commit", "--quiet", "-m", "impact retry baseline"],
        {
          cwd: root,
        },
      );
      const { calls } = await installProductProviderFixture(root, {
        mutateSource: sourcePath,
        mutateOnce: true,
        mutateOn: "inspect",
      });
      let output = "";
      let error = "";
      const result = await runArchitectureQueryForCLI(
        [
          "impact",
          "--id",
          "CTX-product-impact",
          "--include-product",
          "--against",
          "HEAD",
          "--format",
          "json",
        ],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        },
      );
      expect(result.exitCode, `${error}\n${output}`).toBe(1);
      expect(error).toBe("");
      expect(output).toContain(
        '"sourceSnapshotFreshness":"verified-before-emission"',
      );
      const report = JSON.parse(output);
      expect(report.states.before.state).toBe("available");
      expect(
        report.changes.history.artifacts["arcshape:CTX-product-impact"],
      ).toMatchObject({ content: { kind: "body-change" } });
      expect(await readFile(sourceFile, "utf8")).toContain(
        "Concurrent provider-time edit.",
      );
      const operations = (await readFile(calls, "utf8"))
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(
        operations.filter(([operation]) => operation === "inspect"),
      ).toHaveLength(2);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  impactIntegrationTest(
    "returns no impact report after current sources keep changing across retry",
    async () => {
      const root = await fixture();
      const sourcePath =
        "docs/architecture/f-core/artifacts/CTX-product-impact.md";
      const sourceFile = join(root, sourcePath);
      try {
        await writeFile(
          sourceFile,
          '---\nid: CTX-product-impact\ntype: context-definition\ntitle: Product-bound impact\nsummary: Repeated source change fixture.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: CON-IMPACT-REPEATED\n---\nOriginal body.\n',
        );
        execFileSync("git", ["init", "--quiet"], { cwd: root });
        execFileSync("git", ["config", "user.name", "ArcShape Test"], {
          cwd: root,
        });
        execFileSync("git", ["config", "user.email", "test@example.invalid"], {
          cwd: root,
        });
        execFileSync(
          "git",
          ["add", "--", "docs/architecture/f-core/artifacts"],
          {
            cwd: root,
          },
        );
        execFileSync(
          "git",
          ["commit", "--quiet", "-m", "impact retry baseline"],
          {
            cwd: root,
          },
        );
        const { calls } = await installProductProviderFixture(root, {
          mutateSource: sourcePath,
          mutateOn: "inspect",
        });
        let output = "";
        let error = "";
        const result = await runArchitectureQueryForCLI(
          [
            "impact",
            "--id",
            "CTX-product-impact",
            "--include-product",
            "--against",
            "HEAD",
            "--format",
            "json",
          ],
          {
            root,
            stdout: { write: (value) => (output += value) },
            stderr: { write: (value) => (error += value) },
          },
        );
        expect(result.exitCode).toBe(1);
        expect(output).toBe("");
        expect(error).toContain("SOURCE_CHANGED");
        expect(
          (await readFile(sourceFile, "utf8")).match(
            /Concurrent provider-time edit\./g,
          ),
        ).toHaveLength(2);
        const operations = (await readFile(calls, "utf8"))
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line));
        expect(
          operations.filter(([operation]) => operation === "inspect"),
        ).toHaveLength(2);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  // Six real queries and two fixtures exercise current, proposed and Git history.
  // Their combined integration budget is separate from individual query SLOs.
  it("rejects stale impact cursors", async () => {
    const root = await fixture();
    try {
      const baseArgs = ["impact", "--id", "IF-RESERVE", "--limit", "1"];
      const firstCurrent = await query(root, [...baseArgs, "--format", "json"]);
      expect(firstCurrent.exitCode, firstCurrent.error).toBe(0);
      const currentCursor = JSON.parse(firstCurrent.output).cursor;
      expect(currentCursor).toBeTruthy();

      const changedCurrentPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      await writeFile(
        changedCurrentPath,
        `${await readFile(changedCurrentPath, "utf8")}\nCurrent inventory edit.\n`,
      );
      const changedCurrent = await query(root, [
        ...baseArgs,
        "--cursor",
        currentCursor,
        "--format",
        "json",
      ]);
      expect(changedCurrent.exitCode).toBe(1);
      expect(changedCurrent.error).toContain("CURSOR_STALE");

      const targetPath = join(
        root,
        "docs/architecture/f-core/artifacts/ADR-0002.md",
      );
      const currentText = await readFile(targetPath, "utf8");
      const baseDigest = computeArchitectureDigestV1(Buffer.from(currentText));
      const proposalPath = join(root, "private/proposals/ADR-0002.md");
      await mkdir(dirname(proposalPath), { recursive: true });
      const makeProposal = (title) =>
        currentText
          .replace(
            "status: current\n",
            `status: current\nreplaces:\n  id: arcshape:ADR-0002\n  hash: ${baseDigest}\n`,
          )
          .replace("Persist retry identity with reservation outcomes", title);
      await writeFile(proposalPath, makeProposal("Proposed retry identity"));
      const proposalArgs = [
        ...baseArgs,
        "--proposal",
        proposalPath,
        "--expect-base",
        `arcshape:ADR-0002=${baseDigest}`,
      ];
      const firstProposal = await query(root, [
        ...proposalArgs,
        "--format",
        "json",
      ]);
      expect(firstProposal.exitCode, firstProposal.error).toBe(0);
      const proposalCursor = JSON.parse(firstProposal.output).cursor;
      expect(proposalCursor).toBeTruthy();
      await writeFile(proposalPath, makeProposal("Reviewed retry identity"));
      const changedProposal = await query(root, [
        ...proposalArgs,
        "--cursor",
        proposalCursor,
        "--format",
        "json",
      ]);
      expect(changedProposal.exitCode, changedProposal.error).toBe(1);
      expect(changedProposal.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }

    const historicalRoot = await fixture();
    try {
      const git = (args) =>
        execFileSync("git", args, {
          cwd: historicalRoot,
          stdio: ["ignore", "pipe", "pipe"],
        });
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "impact cursor history baseline"]);
      const historyArgs = [
        "impact",
        "--id",
        "IF-RESERVE",
        "--against",
        "HEAD",
        "--limit",
        "1",
        "--format",
        "json",
      ];
      const firstHistory = await query(historicalRoot, historyArgs);
      expect(firstHistory.exitCode, firstHistory.error).toBe(0);
      const historyCursor = JSON.parse(firstHistory.output).cursor;
      expect(historyCursor).toBeTruthy();
      await writeFile(
        join(historicalRoot, "README.md"),
        "A commit outside the architecture inventory.\n",
      );
      git(["add", "--", "README.md"]);
      git(["commit", "--quiet", "-m", "advance historical base"]);
      const changedHistory = await query(historicalRoot, [
        ...historyArgs.slice(0, -2),
        "--cursor",
        historyCursor,
        ...historyArgs.slice(-2),
      ]);
      expect(changedHistory.exitCode, changedHistory.error).toBe(1);
      expect(changedHistory.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(historicalRoot, { recursive: true, force: true });
    }
  }, 20_000);

  it("filters graph queries by compiler-emitted endpoint and inverse relation names", async () => {
    const root = await fixture();
    try {
      const endpoint = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "destination.interface",
        "--depth",
        "1",
        "--format",
        "json",
      ]);
      expect(endpoint.exitCode).toBe(0);
      const report = JSON.parse(endpoint.output);
      expect(
        report.edges.some((edge) => edge.relation === "destination.interface"),
      ).toBe(true);
      const inverse = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "interfaces",
        "--depth",
        "1",
        "--format",
        "json",
      ]);
      expect(inverse.exitCode).toBe(0);
      expect(
        JSON.parse(inverse.output).edges.some(
          (edge) => edge.relation === "interfaces",
        ),
      ).toBe(true);
      expect(
        await query(root, [
          "graph",
          "--id",
          "IF-RESERVE",
          "--relation",
          "destination.interfce",
        ]),
      ).toMatchObject({ exitCode: 2 });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns named bounded errors for malformed options and unknown identities", async () => {
    const root = await fixture();
    try {
      expect((await query(root, ["context", "--id", "missing"])).exitCode).toBe(
        1,
      );
      expect(
        (await query(root, ["context", "--id", "IF-RESERVE", "--depth", "-1"]))
          .exitCode,
      ).toBe(2);
      expect(
        await query(root, [
          "graph",
          "--id",
          "IF-RESERVE",
          "--depth",
          "0",
          "--relation",
          "includes",
          "--format",
          "json",
        ]),
      ).toMatchObject({
        exitCode: 0,
        output: expect.stringContaining('"items":[{"id":"arcshape:IF-RESERVE"'),
      });
      const zeroDepth = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--depth",
        "0",
        "--format",
        "json",
      ]);
      expect(JSON.parse(zeroDepth.output).items.map(({ id }) => id)).toEqual([
        "arcshape:IF-RESERVE",
      ]);
      expect(JSON.parse(zeroDepth.output).edges).toEqual([]);
      const historical = await query(root, [
        "artifacts",
        "show",
        "ADR-0001",
        "--format",
        "json",
      ]);
      expect(historical.exitCode).toBe(0);
      expect(JSON.parse(historical.output).items[0].status).toBe("proposed");
      expect(
        (await query(root, ["artifacts", "list", "--relation", "includes"]))
          .exitCode,
      ).toBe(2);
      expect(
        (await query(root, ["artifacts", "show", "BLK-platform", "unexpected"]))
          .exitCode,
      ).toBe(2);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-operation functional fixture on slower Windows runners.

  it("keeps unknown impact reports within JSON and text response budgets", async () => {
    const root = await fixture();
    try {
      const smallBudget = await query(root, [
        "impact",
        "--id",
        "MISSING",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(smallBudget.exitCode).toBe(1);
      expect(Buffer.byteLength(smallBudget.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(smallBudget.output)).toMatchObject({
        schema: "arcshape/impact-v1",
        diagnostics: [expect.objectContaining({ code: "ARTIFACT_NOT_FOUND" })],
      });
      expect(JSON.parse(smallBudget.output).requiredMinimum).toBeGreaterThan(
        1024,
      );

      const longId = `MISSING-${"x".repeat(20_000)}`;
      const longJson = await query(root, [
        "impact",
        "--id",
        longId,
        "--format",
        "json",
      ]);
      expect(longJson.exitCode).toBe(1);
      expect(Buffer.byteLength(longJson.output, "utf8")).toBeLessThanOrEqual(
        16 * 1024,
      );
      expect(longJson.output).not.toContain(longId);
      expect(JSON.parse(longJson.output).request.id).toBe("[omitted]");

      const longText = await query(root, [
        "impact",
        "--id",
        longId,
        "--format",
        "text",
        "--max-bytes",
        "1024",
      ]);
      expect(longText.exitCode).toBe(1);
      expect(Buffer.byteLength(longText.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(longText.output).not.toContain(longId);
      expect(longText.output).toContain("Required minimum:");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  it("prints historical changes, citations, coverage and continuation in text mode", async () => {
    const root = await fixture();
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    try {
      const originalPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      const original = await readFile(originalPath, "utf8");
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "seed text impact comparison"]);
      const revision = git(["rev-parse", "HEAD"]).toString().trim();

      const metadataOnlyPath = join(
        root,
        "docs/architecture/f-core/artifacts/BLK-reservation.md",
      );
      const metadataOnly = await readFile(metadataOnlyPath, "utf8");
      await writeFile(
        metadataOnlyPath,
        metadataOnly.replace(
          "summary: Creates reservations and returns the stable result for retries.",
          "summary: Creates updated reservations and returns the stable result for retries.",
        ),
      );

      const movedPath = join(
        root,
        "docs/architecture/05-building-block-view/IF-RESERVE.md",
      );
      await mkdir(join(root, "docs/architecture/05-building-block-view"), {
        recursive: true,
      });
      await writeFile(
        movedPath,
        original
          .replace(
            "summary: Accepts a reservation request and returns its stable result.",
            "summary: Accepts an updated reservation request.",
          )
          .replace("owner: BLK-platform", "owner: BLK-reservation")
          .replace("# Reserve a resource", "# Reserve an updated resource")
          .replace(
            "Inference: the documented relationship",
            "Inference: the updated documented relationship",
          ),
      );
      await rm(originalPath);

      const result = await query(root, [
        "impact",
        "--id",
        "IF-RESERVE",
        "--against",
        "HEAD",
        "--direction",
        "incoming",
        "--depth",
        "1",
        "--limit",
        "1",
        "--format",
        "text",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        16 * 1024,
      );
      expect(result.output).toContain(`Git object ${revision}`);
      expect(result.output).toContain("history change: arcshape:IF-RESERVE");
      expect(result.output).toContain("field-and-body-change");
      expect(result.output).toContain(
        "history change: arcshape:BLK-reservation (field-change, summary)",
      );
      expect(result.output).not.toContain(
        "history change: arcshape:BLK-reservation (field-change, body-change",
      );
      expect(result.output).toContain(
        "moved: docs/architecture/f-core/artifacts/IF-RESERVE.md -> docs/architecture/05-building-block-view/IF-RESERVE.md",
      );
      expect(result.output).toContain("history edge removed:");
      expect(result.output).toContain("Citations before: available");
      expect(result.output).toContain("Product provider: not-requested");
      expect(result.output).toContain("Coverage: reviewComplete=");
      expect(result.output).toContain("Continuation cursor:");
      expect(result.output).toContain("reuse the original impact options");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("compares committed F-HISTORY changes and a dirty working proposal against an independent manifest", async () => {
    const root = await fixture();
    const artifacts = join(root, "docs/architecture/f-core/artifacts");
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        env: {
          ...process.env,
          ...(args[0] === "commit"
            ? {
                GIT_AUTHOR_DATE: args.includes("F-HISTORY baseline")
                  ? "2026-01-01T00:00:00Z"
                  : "2026-01-02T00:00:00Z",
                GIT_COMMITTER_DATE: args.includes("F-HISTORY baseline")
                  ? "2026-01-01T00:00:00Z"
                  : "2026-01-02T00:00:00Z",
              }
            : {}),
        },
      }).trim();
    const file = (name) => join(artifacts, name);
    try {
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["config", "core.autocrlf", "false"]);
      git(["config", "commit.gpgsign", "false"]);
      await mkdir(join(root, ".hooks"));
      git(["config", "core.hooksPath", join(root, ".hooks")]);
      git(["add", "--", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "F-HISTORY baseline"]);
      const base = git(["rev-parse", "HEAD"]);

      const interfacePath = file("IF-RESERVE.md");
      const interfaceBytes = await readFile(interfacePath);
      await mkdir(join(artifacts, "moved"), { recursive: true });
      await writeFile(file("moved/IF-RESERVE.md"), interfaceBytes);
      expect(await readFile(file("moved/IF-RESERVE.md"))).toEqual(
        interfaceBytes,
      );
      await rm(interfacePath);

      const blockPath = file("BLK-reservation.md");
      await writeFile(
        blockPath,
        (await readFile(blockPath, "utf8"))
          .replace(
            "summary: Creates reservations and returns the stable result for retries.",
            "summary: Creates reservations with the reviewed retry result.",
          )
          .replace(
            "The service implements [IF-RESERVE]",
            "The reviewed service implements [IF-RESERVE]",
          ),
      );

      const deploymentPath = file("DEP-reservation.md");
      await writeFile(
        deploymentPath,
        (await readFile(deploymentPath, "utf8")).replace(
          "target: NODE-app",
          "target: NODE-worker",
        ),
      );
      const node = (await readFile(file("NODE-app.md"), "utf8"))
        .replaceAll("NODE-app", "NODE-worker")
        .replaceAll("Application node", "Worker node");
      await writeFile(file("NODE-worker.md"), node);

      const runtimePath = file("RUN-retry.md");
      await writeFile(
        runtimePath,
        (await readFile(runtimePath, "utf8")).replaceAll(
          "relationship: CONN-reservation",
          "relationship: CONN-retry",
        ),
      );
      const connection = (await readFile(file("CONN-reservation.md"), "utf8"))
        .replaceAll("CONN-reservation", "CONN-retry")
        .replaceAll("Client reservation request", "Client retry request");
      await writeFile(file("CONN-retry.md"), connection);

      const platformPath = file("BLK-platform.md");
      await writeFile(
        platformPath,
        (await readFile(platformPath, "utf8")).replace(
          "status: current",
          "status: current\npart-of: BLK-runtime",
        ),
      );
      await writeFile(
        file("BLK-runtime.md"),
        '---\nid: BLK-runtime\ntype: building-block\ntitle: Runtime container\nsummary: Owns runtime infrastructure.\narc42-section: "05"\nstatus: current\nresponsibility: Owns runtime infrastructure.\n---\n\n# Runtime container\n\nOwns runtime infrastructure.\n',
      );
      await rm(file("CONCEPT-analytics.md"));
      git(["add", "--all", "--", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "F-HISTORY structural proposal"]);
      const current = git(["rev-parse", "HEAD"]);

      const adrPath = file("ADR-0002.md");
      await writeFile(
        adrPath,
        (await readFile(adrPath, "utf8")).replace(
          "title: Persist retry identity with reservation outcomes",
          "title: Persist retry identity with reviewed reservation outcomes",
        ),
      );
      const dirtyAdr = await readFile(adrPath, "utf8");
      const adrDigest = `sha256-v1:${createHash("sha256")
        .update(dirtyAdr.replace(/\r\n?/g, "\n"))
        .digest("hex")}`;
      const proposalPath = join(root, "private/proposals/ADR-0002.md");
      await mkdir(join(root, "private/proposals"), { recursive: true });
      await writeFile(
        proposalPath,
        dirtyAdr
          .replace(
            "status: current\n",
            `status: current\nreplaces:\n  id: arcshape:ADR-0002\n  hash: ${adrDigest}\n`,
          )
          .replace(
            "reviewed reservation outcomes",
            "proposed reservation outcomes",
          ),
      );

      const result = await query(root, [
        "impact",
        "--id",
        "IF-RESERVE",
        "--against",
        base,
        "--depth",
        "0",
        "--proposal",
        proposalPath,
        "--expect-base",
        `arcshape:ADR-0002=${adrDigest}`,
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const report = JSON.parse(result.output);
      const history = report.changes.history;
      const expectedArtifacts = {
        "arcshape:IF-RESERVE": {
          path: {
            kind: "move",
            before: "docs/architecture/f-core/artifacts/IF-RESERVE.md",
            after: "docs/architecture/f-core/artifacts/moved/IF-RESERVE.md",
          },
        },
        "arcshape:BLK-platform": {
          content: { kind: "field-change", fields: ["part-of"] },
        },
        "arcshape:BLK-reservation": { content: { fields: ["summary"] } },
        "arcshape:DEP-reservation": {
          content: { kind: "field-change", fields: ["target"] },
        },
        "arcshape:RUN-retry": {
          content: { kind: "field-change", fields: ["steps"] },
        },
        "arcshape:CONCEPT-analytics": { kind: "deletion" },
        "arcshape:NODE-worker": { kind: "addition" },
        "arcshape:CONN-retry": { kind: "addition" },
        "arcshape:BLK-runtime": { kind: "addition" },
        "arcshape:ADR-0002": {
          content: {
            kind: "field-change",
            fields: ["title"],
          },
        },
      };
      for (const [id, expected] of Object.entries(expectedArtifacts))
        expect(history.artifacts[id], id).toMatchObject(expected);
      expect(Object.keys(history.artifacts).sort()).toEqual([
        "arcshape:ADR-0002",
        "arcshape:BLK-platform",
        "arcshape:BLK-reservation",
        "arcshape:BLK-runtime",
        "arcshape:CONCEPT-analytics",
        "arcshape:CONN-retry",
        "arcshape:DEP-reservation",
        "arcshape:IF-RESERVE",
        "arcshape:NODE-worker",
        "arcshape:RUN-retry",
      ]);
      expect(history.artifacts["arcshape:IF-RESERVE"]).toEqual({
        path: {
          kind: "move",
          before: "docs/architecture/f-core/artifacts/IF-RESERVE.md",
          after: "docs/architecture/f-core/artifacts/moved/IF-RESERVE.md",
        },
      });
      expect(history.artifacts["arcshape:BLK-reservation"].content.kind).toBe(
        "field-and-body-change",
      );
      expect(
        history.artifacts["arcshape:BLK-reservation"].content.fields,
      ).toEqual(["summary"]);

      const edgeIds = (edges) =>
        edges
          .map(({ from, relation, to }) => `${from}|${relation}|${to}`)
          .sort();
      expect(edgeIds(history.edges.added)).toEqual(
        edgeIds([
          {
            from: "arcshape:DEP-reservation",
            relation: "target",
            to: "arcshape:NODE-worker",
          },
          {
            from: "arcshape:BLK-platform",
            relation: "part-of",
            to: "arcshape:BLK-runtime",
          },
          {
            from: "arcshape:BLK-reservation",
            relation: "connections",
            to: "arcshape:CONN-retry",
          },
          {
            from: "arcshape:BLK-runtime",
            relation: "contains",
            to: "arcshape:BLK-platform",
          },
          {
            from: "arcshape:CONN-retry",
            relation: "destination.interface",
            to: "arcshape:IF-RESERVE",
          },
          {
            from: "arcshape:CONN-retry",
            relation: "destination",
            to: "arcshape:BLK-reservation",
          },
          {
            from: "arcshape:CONN-retry",
            relation: "source",
            to: "arcshape:PTN-client",
          },
          {
            from: "arcshape:CONN-retry",
            relation: "used-by-scenario",
            to: "arcshape:RUN-retry",
          },
          {
            from: "arcshape:IF-RESERVE",
            relation: "connections",
            to: "arcshape:CONN-retry",
          },
          {
            from: "arcshape:NODE-worker",
            relation: "deployed-software",
            to: "arcshape:DEP-reservation",
          },
          {
            from: "arcshape:PTN-client",
            relation: "connections",
            to: "arcshape:CONN-retry",
          },
          {
            from: "arcshape:RUN-retry",
            relation: "relationship",
            to: "arcshape:CONN-retry",
          },
        ]),
      );
      expect(edgeIds(history.edges.removed)).toEqual(
        edgeIds([
          {
            from: "arcshape:DEP-reservation",
            relation: "target",
            to: "arcshape:NODE-app",
          },
          {
            from: "arcshape:CONN-reservation",
            relation: "used-by-scenario",
            to: "arcshape:RUN-retry",
          },
          {
            from: "arcshape:NODE-app",
            relation: "deployed-software",
            to: "arcshape:DEP-reservation",
          },
          {
            from: "arcshape:RUN-retry",
            relation: "relationship",
            to: "arcshape:CONN-reservation",
          },
        ]),
      );
      expect(report.states.before.provenance.revision).toBe(base);
      expect(report.states.current.provenance.snapshot).toBeTruthy();
      expect(current).toMatch(/^[0-9a-f]{40,64}$/);
      expect(
        git([
          "show",
          `${current}:docs/architecture/f-core/artifacts/ADR-0002.md`,
        ]),
      ).not.toContain("reviewed reservation outcomes");
      expect(
        git([
          "status",
          "--short",
          "--",
          "docs/architecture/f-core/artifacts/ADR-0002.md",
        ]),
      ).toContain("ADR-0002.md");
      expect(history.artifacts["arcshape:ADR-0002"]).toMatchObject({
        content: { kind: "field-change", fields: ["title"] },
      });
      expect(
        report.changes.proposal.artifacts["arcshape:ADR-0002"],
      ).toMatchObject({
        content: { kind: "field-change", fields: ["title"] },
      });
      expect(git(["status", "--short"]).length).toBeGreaterThan(0);

      const pathResult = await query(root, [
        "impact",
        "--id",
        "DEP-reservation",
        "--against",
        base,
        "--direction",
        "outgoing",
        "--depth",
        "1",
        "--relation",
        "target",
        "--proposal",
        proposalPath,
        "--expect-base",
        `arcshape:ADR-0002=${adrDigest}`,
        "--format",
        "json",
      ]);
      expect(pathResult.exitCode, pathResult.error).toBe(0);
      const pathReport = JSON.parse(pathResult.output);
      const pathsByState = Object.fromEntries(
        ["before", "current", "proposed"].map((state) => [
          state,
          pathReport.candidates.flatMap((candidate) =>
            (candidate.paths ?? [])
              .filter(
                (path) =>
                  path.state === state &&
                  ["arcshape:NODE-app", "arcshape:NODE-worker"].includes(
                    path.steps[0]?.to,
                  ),
              )
              .map((path) => [
                path.steps[0]?.from,
                path.steps[0]?.relation,
                path.steps[0]?.to,
              ]),
          ),
        ]),
      );
      expect(pathsByState).toEqual({
        before: [["arcshape:DEP-reservation", "target", "arcshape:NODE-app"]],
        current: [
          ["arcshape:DEP-reservation", "target", "arcshape:NODE-worker"],
        ],
        proposed: [
          ["arcshape:DEP-reservation", "target", "arcshape:NODE-worker"],
        ],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("reports exact body-byte changes across normalized line endings and BOM offsets", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-impact-body-bytes-"));
    const artifactPath = join(root, "docs/architecture/BLK-RESERVE.md");
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    try {
      await mkdir(join(root, "docs/architecture"), { recursive: true });
      const markdown =
        '---\nid: BLK-RESERVE\ntype: building-block\ntitle: Reserve\nsummary: Reserve work\narc42-section: "05"\nstatus: current\nresponsibility: Reserve requests.\n---\nBody.\n';
      const beforeBytes = Buffer.from(`\uFEFF${markdown}`, "utf8");
      const afterBytes = Buffer.from(
        beforeBytes.toString("utf8").replace("Body.\n", "Body.\r\n"),
        "utf8",
      );
      expect(computeArchitectureDigestV1(beforeBytes)).toBe(
        computeArchitectureDigestV1(afterBytes),
      );
      await writeFile(artifactPath, beforeBytes);
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", "docs/architecture/BLK-RESERVE.md"]);
      git(["commit", "--quiet", "-m", "seed exact body comparison"]);
      await writeFile(artifactPath, afterBytes);

      const result = await query(root, [
        "impact",
        "--id",
        "BLK-RESERVE",
        "--against",
        "HEAD",
        "--depth",
        "0",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      expect(
        JSON.parse(result.output).changes.history.artifacts[
          "arcshape:BLK-RESERVE"
        ].content,
      ).toEqual({ kind: "body-change" });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  it("bounds malformed invocation diagnostics under the default and requested byte budgets", async () => {
    const root = await fixture();
    try {
      const oversizedOption = `--${"x".repeat(20_000)}`;
      for (const args of [
        ["context", "--id", "IF-RESERVE", oversizedOption],
        [
          "context",
          "--id",
          "IF-RESERVE",
          "--max-bytes",
          "1024",
          oversizedOption,
        ],
      ]) {
        const result = await query(root, args);
        const budget = args.includes("1024") ? 1024 : 16 * 1024;
        expect(result.exitCode).toBe(2);
        expect(result.output).toBe("");
        expect(Buffer.byteLength(result.error, "utf8")).toBeLessThanOrEqual(
          budget,
        );
        expect(result.error).not.toContain("x".repeat(1024));
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("explains independent F-CORE impact paths with typed relations and compact global rules", async () => {
    const root = await fixture();
    try {
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/CONSTRAINT-global.md"),
        `---\nid: CONSTRAINT-global\ntype: constraint\ntitle: Global rule\nsummary: Applies to every architecture artifact.\narc42-section: "02"\nstatus: current\nstatement: Review every affected artifact.\napplies-to:\n  - "*"\n---\nGlobal test rule.\n`,
      );
      const manifest = JSON.parse(
        await readFile(join(example, "expected-relations.json"), "utf8"),
      );
      const reports = [];
      let cursor;
      do {
        const args = ["impact", "--id", "IF-RESERVE", "--format", "json"];
        if (cursor) args.push("--cursor", cursor);
        const result = await query(root, args);
        expect(result.exitCode, result.error).toBe(0);
        expect(Buffer.byteLength(result.output)).toBeLessThanOrEqual(16 * 1024);
        const report = JSON.parse(result.output);
        reports.push(report);
        cursor = report.cursor;
        if (reports.length > 10)
          throw new Error("Impact cursor did not progress.");
      } while (cursor);
      const report = reports[0];
      expect(report.schema).toBe("arcshape/impact-v1");
      expect(report.request).toMatchObject({
        id: "arcshape:IF-RESERVE",
        direction: "incoming",
        depth: 2,
      });
      expect(report.coverage.provider).toEqual({ state: "not-requested" });
      expect(
        report.candidates.every((candidate) => !("body" in candidate)),
      ).toBe(true);

      const directExpected = manifest.authoredEdges.filter(
        ([from, , to]) =>
          to === "IF-RESERVE" && from !== "ADR-0000" && from !== "ADR-0001",
      );
      const paths = reports
        .flatMap((page) => page.candidates)
        .flatMap((candidate) => candidate.paths);
      const directReasons = paths
        .filter((path) => path.steps.length === 1)
        .map((path) => [
          path.steps[0].from.replace(/^arcshape:/, ""),
          path.steps[0].relation,
          path.steps[0].to.replace(/^arcshape:/, ""),
        ]);
      for (const [from, relation, to] of directExpected)
        expect(directReasons).toContainEqual([from, relation, to]);
      expect(
        paths.some((path) =>
          path.steps.some(
            (step) =>
              step.relation === "destination.interface" &&
              step.source.endsWith("CONN-reservation.md") &&
              Number.isInteger(step.line),
          ),
        ),
      ).toBe(true);
      expect(
        paths.some((path) => path.steps.some((step) => step.global === true)),
      ).toBe(true);
      const outgoingGlobal = await query(root, [
        "impact",
        "--id",
        "CONSTRAINT-global",
        "--direction",
        "outgoing",
        "--depth",
        "1",
        "--limit",
        "1000",
        "--format",
        "json",
      ]);
      expect(outgoingGlobal.exitCode, outgoingGlobal.error).toBe(0);
      expect(
        JSON.parse(outgoingGlobal.output).candidates.some(
          (candidate) =>
            candidate.id === "arcshape:IF-RESERVE" &&
            candidate.paths.some((path) => path.steps[0].global === true),
        ),
      ).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-page impact/citation fixture on slower runners.

  impactIntegrationTest(
    "bounds typed impact paths through a runtime call cycle with stable omissions",
    async () => {
      const root = await mkdtemp(join(tmpdir(), "arcshape-impact-cycle-"));
      const directory = join(root, "cycle");
      const connections = [
        ...Array.from({ length: 5 }, (_, index) => ({
          id: `CONN-call-${String(index + 1).padStart(2, "0")}`,
          source: "CYCLE-A",
          destination: "CYCLE-B",
        })),
        {
          id: "CONN-call-return",
          source: "CYCLE-B",
          destination: "CYCLE-A",
        },
      ];
      try {
        await mkdir(directory, { recursive: true });
        await mkdir(join(root, ".arcshape"), { recursive: true });
        await mkdir(join(root, "consumers"), { recursive: true });
        await writeFile(
          join(root, ".arcshape/config.yaml"),
          "schema: arcshape/v1\narchitecture-roots: [cycle]\nconsumer-roots: [consumers]\n",
        );
        for (const [id, title] of [
          ["CYCLE-A", "Cycle caller"],
          ["CYCLE-B", "Cycle callee"],
        ])
          await writeFile(
            join(directory, `${id}.md`),
            `---\nid: ${id}\ntype: participant\ntitle: ${title}\nsummary: Runtime call-cycle endpoint.\narc42-section: "05"\nstatus: current\ncategory: actor\nboundary: internal\n---\n${title}.\n`,
          );
        for (const connection of connections)
          await writeFile(
            join(directory, `${connection.id}.md`),
            `---\nid: ${connection.id}\ntype: connection\ntitle: ${connection.id}\nsummary: Typed runtime call edge for impact traversal.\narc42-section: "05"\nstatus: current\nsource:\n  element: ${connection.source}\ndestination:\n  element: ${connection.destination}\ninteraction: calls\n---\nCall-cycle fixture.\n`,
          );

        const filters = ["--relation", "destination", "--relation", "source"];
        const depthOne = await query(root, [
          "impact",
          "--id",
          "CYCLE-A",
          "--direction",
          "both",
          "--depth",
          "1",
          ...filters,
          "--format",
          "json",
        ]);
        expect(depthOne.exitCode, depthOne.error).toBe(0);
        const depthOneReport = JSON.parse(depthOne.output);
        expect(depthOneReport.request.depth).toBe(1);
        expect(depthOneReport.candidates.map(({ id }) => id)).toEqual([
          "arcshape:CONN-call-01",
          "arcshape:CONN-call-02",
          "arcshape:CONN-call-03",
          "arcshape:CONN-call-04",
          "arcshape:CONN-call-05",
          "arcshape:CONN-call-return",
        ]);
        expect(
          depthOneReport.candidates.every(
            (candidate) => candidate.type === "connection",
          ),
        ).toBe(true);
        expect(
          depthOneReport.candidates.some(({ id }) => id === "arcshape:CYCLE-B"),
        ).toBe(false);

        const args = [
          "impact",
          "--id",
          "CYCLE-A",
          "--direction",
          "both",
          "--depth",
          "3",
          "--type",
          "participant",
          ...filters,
          "--format",
          "json",
        ];
        const first = await query(root, args);
        expect(first.exitCode, first.error).toBe(0);
        const report = JSON.parse(first.output);
        expect(report.request.filters.type).toEqual(["participant"]);
        expect(report.candidates.map(({ id }) => id)).toEqual([
          "arcshape:CYCLE-B",
        ]);
        expect(report.coverage.traversal.filteredCandidateCount).toBe(6);
        const reservation = report.candidates.find(
          ({ id }) => id === "arcshape:CYCLE-B",
        );
        expect(reservation.type).toBe("participant");
        expect(reservation.paths).toHaveLength(4);
        expect(reservation.alternativesOmitted).toBe(2);
        const canonicalCallPath = reservation.paths.find(
          ({ steps }) => steps[0].from === "arcshape:CONN-call-01",
        );
        expect(canonicalCallPath).toBeDefined();
        expect(canonicalCallPath.steps).toEqual([
          expect.objectContaining({
            from: "arcshape:CONN-call-01",
            to: "arcshape:CYCLE-A",
            relation: "source",
            source: "cycle/CONN-call-01.md",
            field: "source",
            authored: true,
          }),
          expect.objectContaining({
            from: "arcshape:CONN-call-01",
            to: "arcshape:CYCLE-B",
            relation: "destination",
            source: "cycle/CONN-call-01.md",
            field: "destination",
            authored: true,
          }),
        ]);
        expect(report.coverage.traversal.cycleEdgesSkipped).toBeGreaterThan(0);
        expect(
          report.coverage.traversal.filteredEdgesConsidered,
        ).toBeGreaterThan(0);
        expect(report.coverage.traversal.alternativePathsOmitted).toBe(2);
        expect(
          report.candidates
            .flatMap(({ paths }) => paths)
            .flatMap(({ steps }) => steps)
            .every(({ relation }) =>
              ["destination", "source"].includes(relation),
            ),
        ).toBe(true);
        const repeated = await query(root, args);
        expect(repeated.exitCode, repeated.error).toBe(0);
        const repeatedReport = JSON.parse(repeated.output);
        expect(repeatedReport.candidates).toEqual(report.candidates);
        expect(repeatedReport.coverage.traversal).toEqual(
          report.coverage.traversal,
        );

        const cursorArgs = [
          "impact",
          "--id",
          "CYCLE-A",
          "--direction",
          "both",
          "--depth",
          "3",
          "--relation",
          "destination",
          "--relation",
          "source",
        ];
        const firstPage = await query(root, [
          ...cursorArgs,
          "--limit",
          "1",
          "--format",
          "json",
        ]);
        expect(firstPage.exitCode, firstPage.error).toBe(0);
        const firstPageReport = JSON.parse(firstPage.output);
        expect(firstPageReport.cursor).toBeTruthy();
        const canonicalizedPage = await query(root, [
          ...cursorArgs,
          "--relation",
          "destination",
          "--limit",
          "1",
          "--cursor",
          firstPageReport.cursor,
          "--format",
          "json",
        ]);
        expect(canonicalizedPage.exitCode, canonicalizedPage.error).toBe(0);
        const nextPageReport = JSON.parse(canonicalizedPage.output);
        expect(nextPageReport.candidates).toHaveLength(1);
        expect(firstPageReport.candidates).toHaveLength(1);
        expect(nextPageReport.candidates[0].id).not.toBe(
          firstPageReport.candidates[0].id,
        );

        for (const changedFilter of [
          ["--type", "participant"],
          ["--search", "Cycle callee"],
        ]) {
          const changedQuery = await query(root, [
            ...cursorArgs,
            ...changedFilter,
            "--limit",
            "1",
            "--cursor",
            firstPageReport.cursor,
            "--format",
            "json",
          ]);
          expect(changedQuery.exitCode).toBe(1);
          expect(changedQuery.error).toContain("CURSOR_INVALID");
        }
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  it("caps unique impact identities across current and historical graphs", async () => {
    const root = await fixture();
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "CTX-impact-limit.md"),
        '---\nid: CTX-impact-limit\ntype: building-block\ntitle: Impact limit root\nsummary: Root for expansion-budget coverage.\narc42-section: "03"\nstatus: current\nresponsibility: Expansion root.\n---\nRoot.\n',
      );
      const basePaths = [];
      for (let index = 0; index < 250; index++) {
        const id = `CTX-before-${String(index).padStart(3, "0")}`;
        const path = join(directory, `${id}.md`);
        await writeFile(
          path,
          `---\nid: ${id}\ntype: building-block\ntitle: Before ${index}\nsummary: Historical impact node.\narc42-section: "03"\nstatus: current\nresponsibility: Historical impact node.\npart-of: CTX-impact-limit\n---\nHistorical node.\n`,
        );
        basePaths.push(path);
      }
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", "docs/architecture/f-core/artifacts"]);
      git(["commit", "--quiet", "-m", "seed historical impact identities"]);
      for (const path of basePaths) await rm(path);
      for (let index = 0; index < 250; index++) {
        const id = `CTX-current-${String(index).padStart(3, "0")}`;
        await writeFile(
          join(directory, `${id}.md`),
          `---\nid: ${id}\ntype: building-block\ntitle: Current ${index}\nsummary: Current impact node.\narc42-section: "03"\nstatus: current\nresponsibility: Current impact node.\npart-of: CTX-impact-limit\n---\nCurrent node.\n`,
        );
      }
      const args = [
        "impact",
        "--id",
        "CTX-impact-limit",
        "--direction",
        "incoming",
        "--against",
        "HEAD",
        "--depth",
        "2",
        "--limit",
        "20",
        "--format",
        "json",
      ];
      const result = await query(root, args);
      expect(result.exitCode, result.error).toBe(0);
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        16 * 1024,
      );
      const report = JSON.parse(result.output);
      expect(report.coverage.report).toMatchObject({
        expandedIdentityCount: 500,
        expansionLimit: 500,
        traversalLimitReached: true,
        reviewComplete: false,
      });
      expect(report.coverage.report.expansionWorkCount).toBe(501);
      expect(report.coverage.report.expansionWorkCount).toBeLessThanOrEqual(
        report.coverage.report.expansionWorkLimit,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000); // Synthetic graph exercises the qualified identity ceiling.

  it(
    "bounds deterministic global-rule candidates without expanding a Cartesian graph",
    async () => {
      const root = await fixture();
      try {
        const directory = join(root, "docs/architecture/f-core/artifacts");
        const rootPath = join(directory, "CON-impact-global.md");
        await writeFile(
          rootPath,
          '---\nid: CON-impact-global\ntype: constraint\ntitle: Global impact rule\nsummary: Rule for every architecture artifact.\narc42-section: "02"\nstatus: current\nstatement: Review every affected artifact.\napplies-to: ["*"]\n---\nGlobal rule.\n',
        );
        for (let index = 0; index < 520; index++) {
          const id = `CTX-global-${String(index).padStart(3, "0")}`;
          await writeFile(
            join(directory, `${id}.md`),
            `---\nid: ${id}\ntype: building-block\ntitle: Global candidate ${index}\nsummary: Candidate reached by a compact global rule.\narc42-section: "03"\nstatus: current\nresponsibility: Global candidate.\n---\nCandidate.\n`,
          );
        }
        const args = [
          "impact",
          "--id",
          "CON-impact-global",
          "--direction",
          "outgoing",
          "--depth",
          "2",
          "--format",
          "json",
        ];
        const first = await query(root, args);
        const second = await query(root, args);
        expect(first.exitCode, first.error).toBe(0);
        expect(second.output).toBe(first.output);
        expect(Buffer.byteLength(first.output, "utf8")).toBeLessThanOrEqual(
          16 * 1024,
        );
        const report = JSON.parse(first.output);
        expect(report.coverage.report.candidateAdmission).toEqual({
          distinctQualifiedIds: 500,
          limit: 500,
          truncated: true,
          omittedCount: null,
          omittedCountLowerBound: 1,
        });
        expect(
          report.coverage.report.expandedIdentityCount,
        ).toBeLessThanOrEqual(500);
        expect(report.coverage.report.expansionWorkCount).toBeLessThanOrEqual(
          1500,
        );
        expect(report.coverage.report.reviewComplete).toBe(false);
        expect(report.candidates[0].paths[0].steps[0]).toMatchObject({
          relation: "applies-to",
          global: true,
        });
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    globalRuleGraphFixtureTimeout,
  );

  it(
    "loads ProductShape metadata only on explicit current-state requests",
    async () => {
      const root = await fixture();
      const git = (args) =>
        execFileSync("git", args, {
          cwd: root,
          stdio: ["ignore", "pipe", "pipe"],
        });
      const productId = "CON-IMPACT-PRODUCT";
      const artifactPath = join(
        root,
        "docs/architecture/f-core/artifacts/CTX-product-impact.md",
      );
      const providerRoot = join(root, "node_modules/@prodshape/cli");
      const providerBin = join(providerRoot, "dist/bin.js");
      const callsPath = join(providerRoot, "calls.log");
      try {
        const artifact = `---\nid: CTX-product-impact\ntype: context-definition\ntitle: Product-bound impact\nsummary: Product provider integration fixture.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${productId}\n---\nFixture.\n`;
        await writeFile(artifactPath, artifact);

        const defaultResult = await query(root, [
          "impact",
          "--id",
          "CTX-product-impact",
          "--format",
          "json",
        ]);
        expect(defaultResult.exitCode).toBe(0);
        expect(JSON.parse(defaultResult.output).coverage.provider).toEqual({
          state: "not-requested",
        });
        await expect(readFile(callsPath, "utf8")).rejects.toMatchObject({
          code: "ENOENT",
        });

        const disabledResult = await query(root, [
          "impact",
          "--id",
          "CTX-product-impact",
          "--include-product",
          "--format",
          "json",
        ]);
        expect(disabledResult.exitCode).toBe(1);
        expect(
          JSON.parse(disabledResult.output).coverage.provider,
        ).toMatchObject({
          state: "unavailable",
          observations: [
            { availability: "disabled", cause: "provider-disabled" },
          ],
        });
        await expect(readFile(callsPath, "utf8")).rejects.toMatchObject({
          code: "ENOENT",
        });

        await mkdir(join(root, ".arcshape"), { recursive: true });
        await writeFile(
          join(root, ".arcshape/config.yaml"),
          "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
        );
        await mkdir(join(providerRoot, "dist"), { recursive: true });
        await writeFile(
          join(providerRoot, "package.json"),
          JSON.stringify({
            name: "@prodshape/cli",
            version: "0.26.0",
            type: "module",
            engines: { node: ">=22.0.0" },
            bin: { prodshape: "dist/bin.js" },
          }),
        );
        await writeFile(
          providerBin,
          `import { appendFileSync } from "node:fs";\nimport { dirname, join } from "node:path";\nimport { fileURLToPath } from "node:url";\nconst args = process.argv.slice(2);\nappendFileSync(join(dirname(fileURLToPath(import.meta.url)), "../calls.log"), args.join(" ") + "\\n");\nprocess.stdout.write(JSON.stringify({ id: args[1], type: "constraint", title: "Provider metadata", status: "current", digest: "sha256:${"a".repeat(64)}", path: "docs/product/model/CON-IMPACT-PRODUCT.md", outgoing: [], incoming: [] }));\n`,
        );

        const defaultMetadata = await query(root, [
          "artifacts",
          "list",
          "--format",
          "json",
        ]);
        expect(defaultMetadata.exitCode).toBe(0);
        await expect(readFile(callsPath, "utf8")).rejects.toMatchObject({
          code: "ENOENT",
        });

        const defaultImpactAfterProviderInstall = await query(root, [
          "impact",
          "--id",
          "CTX-product-impact",
          "--format",
          "json",
        ]);
        expect(defaultImpactAfterProviderInstall.exitCode).toBe(0);
        expect(
          JSON.parse(defaultImpactAfterProviderInstall.output).coverage
            .provider,
        ).toEqual({ state: "not-requested" });
        await expect(readFile(callsPath, "utf8")).rejects.toMatchObject({
          code: "ENOENT",
        });

        const currentResult = await query(root, [
          "impact",
          "--id",
          "CTX-product-impact",
          "--include-product",
          "--format",
          "json",
        ]);
        expect(currentResult.exitCode).toBe(0);
        const currentReport = JSON.parse(currentResult.output);
        expect(currentReport.coverage.provider).toMatchObject({
          state: "available",
          source: "current-product-provider",
          asOf: "current-working-tree",
          observations: [
            {
              provider: "productshape",
              id: productId,
              availability: "available",
              referenceState: "current",
              reference: { id: productId, type: "constraint" },
            },
          ],
          historical: { state: "not-requested" },
        });
        expect(
          currentReport.coverage.provider.observations[0],
        ).not.toHaveProperty("process");
        expect(
          currentReport.coverage.provider.observations[0],
        ).not.toHaveProperty("reference.body");
        expect(await readFile(callsPath, "utf8")).toBe(
          `inspect ${productId} --format json\n`,
        );

        git(["init", "--quiet"]);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        git([
          "add",
          "--",
          "docs/architecture/f-core/artifacts/CTX-product-impact.md",
        ]);
        git(["commit", "--quiet", "-m", "seed product impact state"]);
        await writeFile(
          artifactPath,
          artifact.replace("Fixture.", "Current fixture."),
        );
        const historicalResult = await query(root, [
          "impact",
          "--id",
          "CTX-product-impact",
          "--against",
          "HEAD",
          "--include-product",
          "--format",
          "json",
        ]);
        expect(historicalResult.exitCode).toBe(1);
        const historicalReport = JSON.parse(historicalResult.output);
        expect(historicalReport.coverage.provider).toMatchObject({
          state: "available",
          historical: { state: "unavailable" },
        });
        expect(await readFile(callsPath, "utf8")).toBe(
          `inspect ${productId} --format json\ninspect ${productId} --format json\n`,
        );
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    productMetadataFixtureTimeout,
  );

  it(
    "uses the qualified public ProductShape CLI for current impact metadata only",
    async () => {
      const root = await fixture();
      const source =
        "docs/architecture/f-core/artifacts/CTX-impact-public-product.md";
      const sourcePath = join(root, source);
      const productId = "FR-ARCHITECTURE-IMPACT";
      const providerLink = join(root, "node_modules/@prodshape/cli");
      try {
        const packageMetadata = JSON.parse(
          await readFile(join(productShapePackageRoot, "package.json"), "utf8"),
        );
        expect(packageMetadata.version).toBe("0.26.0");
        await cp(resolve(".product"), join(root, ".product"), {
          recursive: true,
        });
        await cp(
          resolve("docs/product/model"),
          join(root, "docs/product/model"),
          {
            recursive: true,
          },
        );
        await mkdir(join(root, ".arcshape"), { recursive: true });
        await writeFile(
          join(root, ".arcshape/config.yaml"),
          "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
        );
        await mkdir(dirname(providerLink), { recursive: true });
        await symlink(productShapePackageRoot, providerLink, "junction");
        const sourceText = `---\nid: CTX-IMPACT-PUBLIC-PRODUCT\ntype: context-definition\ntitle: Product-linked impact context\nsummary: Uses a real public ProductShape reference.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${productId}\n---\nArchitecture retains its own implementation decision.\n`;
        await writeFile(sourcePath, sourceText);

        const git = (args) =>
          execFileSync("git", args, {
            cwd: root,
            stdio: ["ignore", "pipe", "pipe"],
          });
        git(["init", "--quiet"]);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        git(["add", "--", ".arcshape/config.yaml", source]);
        git(["commit", "--quiet", "-m", "seed product-linked impact"]);

        const runImpact = (args) =>
          spawnSync(
            process.execPath,
            [
              arcshapeBin,
              "impact",
              "--id",
              "CTX-IMPACT-PUBLIC-PRODUCT",
              ...args,
            ],
            { cwd: root, encoding: "utf8", timeout: 15_000 },
          );
        const defaultResult = runImpact(["--format", "json"]);
        expect(defaultResult.error).toBeUndefined();
        expect(defaultResult.status, defaultResult.stderr).toBe(0);
        expect(JSON.parse(defaultResult.stdout).coverage.provider).toEqual({
          state: "not-requested",
        });

        const currentResult = runImpact([
          "--include-product",
          "--format",
          "json",
        ]);
        expect(currentResult.error).toBeUndefined();
        expect(currentResult.status, currentResult.stderr).toBe(0);
        const currentReport = JSON.parse(currentResult.stdout);
        expect(currentReport.coverage.provider).toMatchObject({
          state: "available",
          source: "current-product-provider",
          asOf: "current-working-tree",
          historical: { state: "not-requested" },
          observations: [
            {
              provider: "productshape",
              id: productId,
              availability: "available",
              packageVersion: "0.26.0",
              referenceState: "current",
              reference: {
                id: productId,
                type: "functional-requirement",
                lifecycle: "active",
                source:
                  "docs/product/model/requirements/functional/fr-architecture-impact.md",
              },
              architectureSources: [
                {
                  id: "arcshape:CTX-IMPACT-PUBLIC-PRODUCT",
                  source,
                  field: "product-ref",
                },
              ],
            },
          ],
        });
        expect(
          currentReport.coverage.provider.observations[0].reference,
        ).not.toHaveProperty("body");
        expect(JSON.stringify(currentReport)).not.toContain(
          "ArcShape must identify and explain candidates for review",
        );

        await writeFile(
          sourcePath,
          sourceText.replace(
            "Architecture retains its own implementation decision.",
            "The current architecture implementation decision changed.",
          ),
        );
        const historicalResult = runImpact([
          "--against",
          "HEAD",
          "--include-product",
          "--format",
          "json",
        ]);
        expect(historicalResult.error).toBeUndefined();
        expect(historicalResult.status, historicalResult.stderr).toBe(1);
        const historicalReport = JSON.parse(historicalResult.stdout);
        expect(historicalReport.states.before.state).toBe("available");
        expect(historicalReport.coverage.provider).toMatchObject({
          state: "available",
          source: "current-product-provider",
          asOf: "current-working-tree",
          historical: {
            state: "unavailable",
            reason:
              "The public ProductShape adapter resolves current metadata only.",
          },
        });
        expect(
          historicalReport.coverage.provider.observations[0],
        ).toMatchObject({
          provider: "productshape",
          id: productId,
          packageVersion: "0.26.0",
          referenceState: "current",
        });
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    actualProductProviderFixtureTimeout,
  );

  it("filters graph queries by compiler-emitted endpoint and inverse relation names", async () => {
    const root = await fixture();
    try {
      const endpoint = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "destination.interface",
        "--depth",
        "1",
        "--format",
        "json",
      ]);
      expect(endpoint.exitCode).toBe(0);
      const report = JSON.parse(endpoint.output);
      expect(
        report.edges.some((edge) => edge.relation === "destination.interface"),
      ).toBe(true);
      const inverse = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "interfaces",
        "--depth",
        "1",
        "--format",
        "json",
      ]);
      expect(inverse.exitCode).toBe(0);
      expect(
        JSON.parse(inverse.output).edges.some(
          (edge) => edge.relation === "interfaces",
        ),
      ).toBe(true);
      expect(
        await query(root, [
          "graph",
          "--id",
          "IF-RESERVE",
          "--relation",
          "destination.interfce",
        ]),
      ).toMatchObject({ exitCode: 2 });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reports explicit unavailable history and product providers without claiming completeness", async () => {
    const root = await fixture();
    try {
      const historical = await query(root, [
        "impact",
        "--id",
        "IF-RESERVE",
        "--against",
        "HEAD",
        "--format",
        "json",
      ]);
      expect(historical.exitCode).toBe(1);
      const historicalReport = JSON.parse(historical.output);
      expect(historicalReport.states.before).toMatchObject({
        state: "unavailable",
      });
      expect(historicalReport.states.before.diagnostics[0].code).toMatch(
        /^HISTORY_/,
      );
      expect(historicalReport.coverage.report.reviewComplete).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  sourceInventoryIntegrationTest(
    "keeps missing shallow history unavailable without changing dirty repository state",
    async () => {
      const ownedTempRoot = await mkdtemp(
        join(tmpdir(), "arcshape-impact-shallow-"),
      );
      const sourceRoot = await fixture();
      const cloneRoot = join(ownedTempRoot, "clone");
      const gitEnv = {
        ...process.env,
        GIT_OPTIONAL_LOCKS: "0",
        GIT_TERMINAL_PROMPT: "0",
      };
      const sourceGit = (args) =>
        execFileSync("git", args, {
          cwd: sourceRoot,
          env: gitEnv,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        }).trim();
      const git = (args) =>
        execFileSync("git", args, {
          cwd: cloneRoot,
          env: gitEnv,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        }).trim();

      try {
        await writeFile(join(sourceRoot, ".gitignore"), ".arcshape/cache/**\n");
        sourceGit(["init", "--quiet"]);
        sourceGit(["config", "user.name", "ArcShape Test"]);
        sourceGit(["config", "user.email", "test@example.invalid"]);
        sourceGit(["add", "--all"]);
        sourceGit(["commit", "--quiet", "-m", "seed shallow F-CORE source"]);
        const olderRevision = sourceGit(["rev-parse", "HEAD"]);

        const reservationSource = join(
          sourceRoot,
          "docs/architecture/f-core/artifacts/BLK-reservation.md",
        );
        const reservationBody = await readFile(reservationSource, "utf8");
        await writeFile(
          reservationSource,
          `${reservationBody}\nSecond committed F-CORE revision.\n`,
        );
        sourceGit([
          "add",
          "--",
          "docs/architecture/f-core/artifacts/BLK-reservation.md",
        ]);
        sourceGit(["commit", "--quiet", "-m", "update shallow F-CORE source"]);

        await rm(cloneRoot, { recursive: true, force: true });
        execFileSync(
          "git",
          [
            "clone",
            "--quiet",
            "--depth=1",
            pathToFileURL(sourceRoot).href,
            cloneRoot,
          ],
          { env: gitEnv, stdio: ["ignore", "pipe", "pipe"] },
        );

        expect(git(["rev-parse", "--is-shallow-repository"])).toBe("true");
        const shallowFile = await readFile(
          join(cloneRoot, ".git/shallow"),
          "utf8",
        );
        expect(shallowFile.trim()).toBe(git(["rev-parse", "HEAD"]));
        expect(
          spawnSync("git", ["cat-file", "-e", `${olderRevision}^{commit}`], {
            cwd: cloneRoot,
            env: gitEnv,
            stdio: "ignore",
          }).status,
        ).not.toBe(0);

        const trackedEdit = join(
          cloneRoot,
          "docs/architecture/f-core/artifacts/BLK-reservation.md",
        );
        await writeFile(
          trackedEdit,
          `${await readFile(trackedEdit, "utf8")}Local tracked edit.\n`,
        );
        await writeFile(
          join(cloneRoot, "staged-note.md"),
          "Staged local bytes.\n",
        );
        git(["add", "--", "staged-note.md"]);
        await mkdir(join(cloneRoot, ".hidden-impact/untracked"), {
          recursive: true,
        });
        await writeFile(
          join(cloneRoot, ".hidden-impact/untracked/note.md"),
          "Untracked local bytes.\n",
        );
        await mkdir(join(cloneRoot, ".arcshape/cache"), { recursive: true });
        await writeFile(
          join(cloneRoot, ".arcshape/cache/index-v2.json"),
          '{"localCache":"preserve"}\n',
        );

        const snapshot = async () => ({
          files: await fileSnapshot(cloneRoot),
          head: git(["rev-parse", "HEAD"]),
          index: (await readFile(join(cloneRoot, ".git/index"))).toString(
            "base64",
          ),
          refs: git(["for-each-ref", "--format=%(refname) %(objectname)"]),
          status: git(["status", "--porcelain=v1", "--untracked-files=all"]),
          cache: await fileSnapshot(cloneRoot, ".arcshape/cache"),
        });
        const before = await snapshot();
        expect(before.status).toContain("M ");
        expect(before.status).toContain("A ");
        expect(before.status).toContain(".hidden-impact/untracked/note.md");
        expect(before.cache).toContainEqual([
          join(".arcshape", "cache", "index-v2.json"),
          Buffer.from('{"localCache":"preserve"}\n').toString("base64"),
        ]);

        const currentHead = await query(cloneRoot, [
          "impact",
          "--id",
          "IF-RESERVE",
          "--against",
          "HEAD",
          "--format",
          "json",
        ]);
        expect(currentHead.exitCode, currentHead.error).toBe(0);
        expect(JSON.parse(currentHead.output).states.before.state).toBe(
          "available",
        );
        expect(await snapshot()).toEqual(before);

        const missingShallowHistory = await query(cloneRoot, [
          "impact",
          "--id",
          "IF-RESERVE",
          "--against",
          olderRevision,
          "--format",
          "json",
        ]);
        expect(missingShallowHistory.exitCode).toBe(1);
        const report = JSON.parse(missingShallowHistory.output);
        expect(report.states.before).toMatchObject({ state: "unavailable" });
        expect(report.states.before.diagnostics[0]).toMatchObject({
          code: "HISTORY_OBJECT_UNAVAILABLE",
        });
        expect(report.states.before.diagnostics[0].message).toMatch(
          /Historical architecture state is unavailable/i,
        );
        expect(report.coverage.report.reviewComplete).toBe(false);
        expect(await snapshot()).toEqual(before);
      } finally {
        await rm(sourceRoot, { recursive: true, force: true });
        await rm(ownedTempRoot, { recursive: true, force: true });
      }
    },
  );

  it("uses historical roots, consumers and exclusions from the committed config", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "arcshape-impact-history-roots-"),
    );
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    const artifact =
      '---\nid: CTX-HISTORY\ntype: context-definition\ntitle: Historical context\nsummary: Historical root fixture.\narc42-section: "01"\nstatus: current\ncategory: capability\ndefinition: Historical configuration selects this context.\n---\nHistorical source.\n';
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await mkdir(join(root, "custom/architecture/excluded"), {
        recursive: true,
      });
      await mkdir(join(root, "custom/consumers"), { recursive: true });
      await mkdir(join(root, "docs/architecture"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [custom/architecture]\nconsumer-roots: [custom/consumers]\nexclusions: [custom/architecture/excluded/**]\n",
      );
      await writeFile(
        join(root, "custom/architecture/CTX-HISTORY.md"),
        artifact,
      );
      await writeFile(
        join(root, "custom/architecture/excluded/ignored.md"),
        "Excluded historical narrative.\n",
      );
      await writeFile(
        join(root, "custom/consumers/decision.md"),
        "<!-- historical consumer fixture -->\n",
      );
      await writeFile(
        join(root, "docs/architecture/not-historical.md"),
        artifact.replaceAll("CTX-HISTORY", "CTX-CURRENT-ONLY"),
      );
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", ".arcshape/config.yaml", "custom", "docs"]);
      git(["commit", "--quiet", "-m", "seed custom historical roots"]);
      const revision = git(["rev-parse", "HEAD"]).toString().trim();

      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v999\narchitecture-roots: [docs/architecture]\n",
      );
      const historical = await loadHistoricalArchitectureGraph(root, revision);
      expect(historical.state).toBe("available");
      expect(historical.source).toBe("git-objects");
      expect(historical.scope.roots).toEqual(["custom/architecture"]);
      expect(historical.scope.consumerRoots).toEqual(["custom/consumers"]);
      expect(
        historical.scope.inventory.map(({ path, roles }) => [path, roles]),
      ).toEqual([
        ["custom/architecture/CTX-HISTORY.md", ["architecture"]],
        ["custom/consumers/decision.md", ["consumer"]],
      ]);
      expect(historical.graph.nodes.map(({ id }) => id)).toEqual([
        "arcshape:CTX-HISTORY",
      ]);

      const unsupported = await loadHistoricalArchitectureGraph(
        root,
        "missing-history-object",
      );
      expect(unsupported.state).toBe("unavailable");
      expect(unsupported.diagnostics[0].code).toMatch(/^HISTORY_/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("resolves native citation pins independently in before, current and proposed states", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-impact-pins-"));
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    const digest = (value) =>
      `sha256-v1:${createHash("sha256")
        .update(value.replace(/\r\n?/g, "\n"))
        .digest("hex")}`;
    try {
      const targetPath = join(
        root,
        "docs/architecture/01-introduction/CTX-impact.md",
      );
      const consumerPath = join(root, "docs/consumers/impact.md");
      await mkdir(join(root, "docs/architecture/01-introduction"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/consumers"), { recursive: true });
      const before =
        '---\nid: CTX-impact\ntype: context-definition\ntitle: Impact\nsummary: Before\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Boundary\n---\nBefore body\n';
      await writeFile(targetPath, before);
      await writeFile(
        consumerPath,
        `<!-- arcshape:cite id="CTX-impact" hash="${digest(before)}" -->\n`,
      );
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git([
        "add",
        "--",
        "docs/architecture/01-introduction/CTX-impact.md",
        "docs/consumers/impact.md",
      ]);
      git(["commit", "--quiet", "-m", "seed impact citation state"]);

      const current = before.replace("summary: Before", "summary: Current");
      await writeFile(targetPath, current);
      await writeFile(
        consumerPath,
        `<!-- arcshape:cite id="CTX-impact" hash="${digest(current)}" -->\n`,
      );
      const currentDigest = digest(current);
      const proposed = current
        .replace("title: Impact", "title: Proposed impact")
        .replace(
          "status: current\n",
          `status: current\nreplaces:\n  id: arcshape:CTX-impact\n  hash: ${currentDigest}\n`,
        );
      const proposalPath = join(root, "private/proposals/impact.md");
      await mkdir(join(root, "private/proposals"), { recursive: true });
      await writeFile(proposalPath, proposed);
      const result = await query(root, [
        "impact",
        "--id",
        "CTX-impact",
        "--against",
        "HEAD",
        "--proposal",
        proposalPath,
        "--expect-base",
        `arcshape:CTX-impact=${currentDigest}`,
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const report = JSON.parse(result.output);
      expect(report.states).toMatchObject({
        before: { state: "available" },
        current: { state: "current" },
        proposed: { state: "available" },
      });
      const observation = (state) =>
        report.citations[state].observations.find(
          (item) => item.targetId === "arcshape:CTX-impact",
        );
      expect(observation("before")).toMatchObject({
        consumer: "docs/consumers/impact.md",
        status: "current",
      });
      expect(observation("current")).toMatchObject({ status: "current" });
      expect(observation("proposed")).toMatchObject({ status: "stale" });
      expect(report.citations.proposed.state).toBe("available");
      expect(
        report.changes.history.artifacts["arcshape:CTX-impact"],
      ).toMatchObject({
        content: { kind: "field-change", fields: ["summary"] },
      });
      expect(
        report.changes.proposal.artifacts["arcshape:CTX-impact"],
      ).toMatchObject({
        path: {
          kind: "move",
          before: "docs/architecture/01-introduction/CTX-impact.md",
          after: "private/proposals/impact.md",
        },
        content: { kind: "field-change", fields: ["title"] },
      });
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        16 * 1024,
      );

      const removal = await query(root, [
        "impact",
        "--id",
        "CTX-impact",
        "--against",
        "HEAD",
        "--remove",
        "arcshape:CTX-impact",
        "--expect-base",
        `arcshape:CTX-impact=${currentDigest}`,
        "--format",
        "json",
      ]);
      expect(removal.exitCode).toBe(0);
      const removedReport = JSON.parse(removal.output);
      expect(
        removedReport.changes.proposal.artifacts["arcshape:CTX-impact"],
      ).toEqual({
        kind: "deletion",
      });
      expect(
        removedReport.citations.current.observations.find(
          (item) => item.targetId === "arcshape:CTX-impact",
        ).status,
      ).toBe("current");
      expect(
        removedReport.citations.proposed.observations.find(
          (item) => item.targetId === "arcshape:CTX-impact",
        ).status,
      ).toBe("missing");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  it("keeps citation status, navigation and lifecycle observations independent across impact states", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "arcshape-impact-citation-asof-"),
    );
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    const targetPath = "docs/architecture/01-introduction/CTX-impact-asof.md";
    const targetFile = join(root, targetPath);
    const target =
      '---\nid: CTX-impact-asof\ntype: context-definition\ntitle: As-of context\nsummary: Stable citation target.\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Historical and current observations are separate.\n---\nStable body.\n';
    const digest = `sha256-v1:${createHash("sha256")
      .update(target)
      .digest("hex")}`;
    const consumers = {
      malformed: "docs/consumers/malformed.md",
      unsupported: "docs/consumers/unsupported.md",
      unavailable: "docs/consumers/unavailable.md",
    };
    const link =
      "[As-of context](<../architecture/01-introduction/CTX-impact-asof.md>)\n";
    try {
      await mkdir(join(root, "docs/architecture/01-introduction"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/consumers"), { recursive: true });
      await writeFile(targetFile, target);
      for (const consumerPath of Object.values(consumers))
        await writeFile(
          join(root, consumerPath),
          `${link}<!-- arcshape:cite id="CTX-impact-asof" hash="${digest}" -->\n`,
        );
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", targetPath, ...Object.values(consumers)]);
      git(["commit", "--quiet", "-m", "seed citation as-of observations"]);
      const base = git(["rev-parse", "HEAD"]).toString().trim();

      await writeFile(
        join(root, consumers.malformed),
        `${link}<!-- arcshape:cite id="CTX-impact-asof" hash="${digest}" extra="unsupported" -->\n`,
      );
      await writeFile(
        join(root, consumers.unsupported),
        `${link}<!-- arcshape:cite id="CTX-impact-asof" hash="sha512-v1:${"0".repeat(64)}" -->\n`,
      );
      await writeFile(
        targetFile,
        Buffer.concat([Buffer.from(target), Buffer.from([0xff])]),
      );

      const result = await query(root, [
        "impact",
        "--id",
        "CTX-impact-asof",
        "--against",
        "HEAD",
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(0);
      const report = JSON.parse(result.output);
      expect(report.states).toMatchObject({
        before: { state: "available", provenance: { revision: base } },
        current: { state: "current" },
      });

      const observation = (state, path) =>
        report.citations[state].observations.find(
          (item) => item.consumer === path,
        );
      for (const consumerPath of Object.values(consumers)) {
        expect(observation("before", consumerPath)).toMatchObject({
          targetId: "arcshape:CTX-impact-asof",
          status: "current",
          targetPath,
          targetLifecycle: "current",
          navigationStatus: "current",
          navigationPath: "../architecture/01-introduction/CTX-impact-asof.md",
        });
      }
      expect(observation("current", consumers.malformed)).toMatchObject({
        status: "malformed",
        targetLifecycle: "current",
        navigationStatus: "current",
        navigationPath: "../architecture/01-introduction/CTX-impact-asof.md",
        diagnostics: expect.arrayContaining(["UNKNOWN_ATTRIBUTE"]),
      });
      expect(observation("current", consumers.unsupported)).toMatchObject({
        status: "unsupported",
        targetLifecycle: "current",
        navigationStatus: "current",
        navigationPath: "../architecture/01-introduction/CTX-impact-asof.md",
        diagnostics: expect.arrayContaining(["UNSUPPORTED_HASH_VERSION"]),
      });
      expect(observation("current", consumers.unavailable)).toMatchObject({
        status: "unavailable",
        targetLifecycle: "current",
        navigationStatus: "current",
        navigationPath: "../architecture/01-introduction/CTX-impact-asof.md",
        diagnostics: expect.arrayContaining(["TARGET_ENCODING_INVALID"]),
      });
      expect(report.citations.before.source).toBe("git-objects");
      expect(report.citations.current.source).toBe("memory");
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        16 * 1024,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  it("retains before-only incoming paths and removed pinned consumers in history", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "arcshape-impact-before-only-incoming-"),
    );
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    const artifacts = "docs/architecture/f-core/artifacts";
    const targetPath = `${artifacts}/BLK-HISTORY-TARGET.md`;
    const referrerPath = `${artifacts}/BLK-HISTORY-INCOMING.md`;
    const consumerPath = "docs/consumers/historical-interface.md";
    const target =
      '---\nid: BLK-HISTORY-TARGET\ntype: building-block\ntitle: Historical target block\nsummary: Block retained after its incoming edge is removed.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nresponsibility: Retains its current identity after the incoming edge is removed.\n---\nThe authored block remains current.\n';
    const referrer =
      '---\nid: BLK-HISTORY-INCOMING\ntype: building-block\ntitle: Historical referrer\nsummary: Refers to the historical target block.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nresponsibility: Owns the historical incoming relationship.\npart-of: BLK-HISTORY-TARGET\n---\nThe referrer belongs to the target block.\n';
    const digest = `sha256-v1:${createHash("sha256")
      .update(target)
      .digest("hex")}`;
    try {
      await mkdir(join(root, artifacts), { recursive: true });
      await mkdir(join(root, "docs/consumers"), { recursive: true });
      await writeFile(join(root, targetPath), target);
      await writeFile(join(root, referrerPath), referrer);
      await writeFile(
        join(root, consumerPath),
        `<!-- arcshape:cite id="BLK-HISTORY-TARGET" hash="${digest}" -->\n`,
      );
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git(["add", "--", targetPath, referrerPath, consumerPath]);
      git(["commit", "--quiet", "-m", "seed historical incoming citation"]);
      const base = git(["rev-parse", "HEAD"]).toString().trim();

      await writeFile(
        join(root, referrerPath),
        referrer
          .replace(
            "responsibility: Owns the historical incoming relationship.",
            "responsibility: No longer belongs to the target block.",
          )
          .replace("part-of: BLK-HISTORY-TARGET\n", ""),
      );
      await rm(join(root, consumerPath));

      const result = await query(root, [
        "impact",
        "--id",
        "BLK-HISTORY-TARGET",
        "--direction",
        "incoming",
        "--against",
        "HEAD",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const report = JSON.parse(result.output);
      expect(report.states).toMatchObject({
        before: { state: "available", provenance: { revision: base } },
        current: { state: "current" },
      });

      const incomingPaths = (state) =>
        report.candidates.flatMap((candidate) =>
          (candidate.paths ?? [])
            .filter((path) => path.state === state)
            .map((path) => [
              candidate.id,
              path.steps.map((step) => [
                step.from,
                step.relation,
                step.to,
                step.source,
              ]),
            ]),
        );
      expect(incomingPaths("before")).toContainEqual([
        "arcshape:BLK-HISTORY-INCOMING",
        [
          [
            "arcshape:BLK-HISTORY-INCOMING",
            "part-of",
            "arcshape:BLK-HISTORY-TARGET",
            referrerPath,
          ],
        ],
      ]);
      expect(incomingPaths("current")).toEqual([]);

      expect(report.citations.before.observations).toContainEqual(
        expect.objectContaining({
          consumer: consumerPath,
          targetId: "arcshape:BLK-HISTORY-TARGET",
          status: "current",
          targetPath,
          targetLifecycle: "current",
        }),
      );
      expect(report.citations.current.coverage.consumers).not.toContain(
        consumerPath,
      );
      expect(report.citations.current.observations).not.toContainEqual(
        expect.objectContaining({ consumer: consumerPath }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  impactIntegrationTest(
    "keeps F-CORE dependants and a native consumer as before-only after a changed interface is deleted",
    async () => {
      const root = await fixture();
      const artifacts = "docs/architecture/f-core/artifacts";
      const interfacePath = `${artifacts}/IF-RESERVE.md`;
      const consumerPath = "docs/consumers/reservation.md";
      const legacyPath = "docs/architecture/04-section-04/legacy-notes.md";
      const git = (args) =>
        execFileSync("git", args, {
          cwd: root,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
          env: {
            ...process.env,
            ...(args[0] === "commit"
              ? {
                  GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z",
                  GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z",
                }
              : {}),
          },
        }).trim();
      const artifact = (id) => join(root, artifacts, `${id}.md`);
      try {
        const baseInterface = await readFile(artifact("IF-RESERVE"), "utf8");
        const baseDigest = `sha256-v1:${createHash("sha256")
          .update(baseInterface.replace(/\r\n?/g, "\n"))
          .digest("hex")}`;
        await mkdir(join(root, "docs/consumers"), { recursive: true });
        await mkdir(join(root, "docs/architecture/04-section-04"), {
          recursive: true,
        });
        await writeFile(
          join(root, legacyPath),
          "# Legacy reservation notes\n\nHistorical architecture narrative.\n",
        );
        await writeFile(
          join(root, consumerPath),
          `<!-- arcshape:cite id="IF-RESERVE" hash="${baseDigest}" -->\n`,
        );
        git(["init", "--quiet"]);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        git(["config", "core.autocrlf", "false"]);
        git(["config", "commit.gpgsign", "false"]);
        git([
          "add",
          "--all",
          "--",
          legacyPath,
          "docs/architecture/f-core/artifacts",
          consumerPath,
        ]);
        git(["commit", "--quiet", "-m", "F-CORE history base"]);
        const base = git(["rev-parse", "HEAD"]);

        const changedInterface = baseInterface
          .replace(
            "summary: Accepts a reservation request and returns its stable result.",
            "summary: Accepts a revised reservation request and returns its stable result.",
          )
          .replace(
            "Inference: the documented relationship and behavior follow from the synthetic contract above.",
            "Inference: the revised documented relationship and behavior follow from the synthetic contract above.",
          );
        await writeFile(artifact("IF-RESERVE"), changedInterface);

        const removeFieldValue = async (id, value) => {
          const path = artifact(id);
          const source = await readFile(path, "utf8");
          const updated = source.replace(value, "");
          expect(updated).not.toBe(source);
          await writeFile(path, updated);
        };
        await removeFieldValue(
          "BLK-reservation",
          "implements-interfaces:\n  - IF-RESERVE\n",
        );
        await removeFieldValue("CONN-reservation", "  interface: IF-RESERVE\n");
        await removeFieldValue("CONCEPT-idempotency", "  - IF-RESERVE\n");
        await removeFieldValue("ADR-0002", "  - IF-RESERVE\n");
        await removeFieldValue("ADR-0000", "  - IF-RESERVE\n");
        await removeFieldValue("ADR-0001", "  - IF-RESERVE\n");
        await removeFieldValue("CONSTRAINT-idempotency", "  - IF-RESERVE\n");
        await removeFieldValue("VIEW-runtime", "  - IF-RESERVE\n");
        await removeFieldValue("VIEW-structure", "  - IF-RESERVE\n");
        git(["add", "--all", "--", "docs/architecture/f-core/artifacts"]);
        git([
          "commit",
          "--quiet",
          "-m",
          "F-HISTORY revise reservation contract",
        ]);
        const changedRevision = git(["rev-parse", "HEAD"]);

        const historyImpactArgs = [
          "impact",
          "--id",
          "IF-RESERVE",
          "--against",
          base,
          "--direction",
          "both",
          "--depth",
          "3",
          "--limit",
          "100",
          "--max-bytes",
          "65536",
          ...[
            "implements-interfaces",
            "destination.interface",
            "applies-to",
            "decides-for",
            "relationship",
            "uses-scenario",
            "affects",
          ].flatMap((relation) => ["--relation", relation]),
          "--format",
          "json",
        ];
        const expectedHistoryHead = git(["rev-parse", "HEAD"]);
        const expectedHistoryIndex = await readFile(join(root, ".git/index"));
        let expectedHistoryTree = await fileSnapshot(root);
        const changed = await query(root, historyImpactArgs);
        expect(changed.exitCode, changed.error).toBe(0);
        expect(await fileSnapshot(root)).toEqual(expectedHistoryTree);
        expect(git(["rev-parse", "HEAD"])).toBe(expectedHistoryHead);
        expect(await readFile(join(root, ".git/index"))).toEqual(
          expectedHistoryIndex,
        );
        const changedReport = JSON.parse(changed.output);
        expect(changedReport.coverage.states).toMatchObject({
          before: { untypedArchitectureSources: 1 },
          current: { untypedArchitectureSources: 1 },
        });
        expect(
          changedReport.changes.history.artifacts["arcshape:IF-RESERVE"],
        ).toMatchObject({
          content: { kind: "field-and-body-change", fields: ["summary"] },
        });

        await rm(artifact("IF-RESERVE"));
        await rm(join(root, legacyPath));
        expectedHistoryTree = await fileSnapshot(root);
        const deleted = await query(root, historyImpactArgs);
        expect(deleted.exitCode, deleted.error).toBe(0);
        expect(await fileSnapshot(root)).toEqual(expectedHistoryTree);
        expect(git(["rev-parse", "HEAD"])).toBe(expectedHistoryHead);
        expect(await readFile(join(root, ".git/index"))).toEqual(
          expectedHistoryIndex,
        );
        const report = JSON.parse(deleted.output);
        expect(report.coverage.states).toMatchObject({
          before: { untypedArchitectureSources: 1 },
        });
        expect(report.states).toMatchObject({
          before: { state: "available", provenance: { revision: base } },
          current: { state: "current" },
        });
        expect(
          report.changes.history.artifacts["arcshape:IF-RESERVE"],
        ).toMatchObject({
          kind: "deletion",
        });

        const expectedBeforePaths = [
          {
            candidate: "arcshape:BLK-reservation",
            steps: [
              [
                "BLK-reservation",
                "implements-interfaces",
                "IF-RESERVE",
                `${artifacts}/BLK-reservation.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:CONN-reservation",
            steps: [
              [
                "CONN-reservation",
                "destination.interface",
                "IF-RESERVE",
                `${artifacts}/CONN-reservation.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:CONCEPT-idempotency",
            steps: [
              [
                "CONCEPT-idempotency",
                "applies-to",
                "IF-RESERVE",
                `${artifacts}/CONCEPT-idempotency.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:ADR-0002",
            steps: [
              [
                "ADR-0002",
                "decides-for",
                "IF-RESERVE",
                `${artifacts}/ADR-0002.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:CONSTRAINT-idempotency",
            steps: [
              [
                "CONSTRAINT-idempotency",
                "applies-to",
                "IF-RESERVE",
                `${artifacts}/CONSTRAINT-idempotency.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:RUN-retry",
            steps: [
              [
                "CONN-reservation",
                "destination.interface",
                "IF-RESERVE",
                `${artifacts}/CONN-reservation.md`,
              ],
              [
                "RUN-retry",
                "relationship",
                "CONN-reservation",
                `${artifacts}/RUN-retry.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:QSC-reservation",
            steps: [
              [
                "CONN-reservation",
                "destination.interface",
                "IF-RESERVE",
                `${artifacts}/CONN-reservation.md`,
              ],
              [
                "RUN-retry",
                "relationship",
                "CONN-reservation",
                `${artifacts}/RUN-retry.md`,
              ],
              [
                "QSC-reservation",
                "uses-scenario",
                "RUN-retry",
                `${artifacts}/QSC-reservation.md`,
              ],
            ],
          },
          {
            candidate: "arcshape:RISK-reservation",
            steps: [
              [
                "BLK-reservation",
                "implements-interfaces",
                "IF-RESERVE",
                `${artifacts}/BLK-reservation.md`,
              ],
              [
                "RISK-reservation",
                "affects",
                "BLK-reservation",
                `${artifacts}/RISK-reservation.md`,
              ],
            ],
          },
        ];
        const beforePaths = (sourceReport) =>
          sourceReport.candidates.flatMap((candidate) =>
            (candidate.paths ?? [])
              .filter((path) => path.state === "before")
              .map((path) => ({
                candidate: candidate.id,
                steps: path.steps.map((step) => [
                  step.from.replace(/^arcshape:/, ""),
                  step.relation,
                  step.to.replace(/^arcshape:/, ""),
                  step.source,
                ]),
              })),
          );
        const assertHistoricalPaths = (sourceReport) => {
          const paths = beforePaths(sourceReport);
          for (const expected of expectedBeforePaths)
            expect(paths, expected.candidate).toContainEqual(expected);
          expect(
            sourceReport.candidates.flatMap((candidate) =>
              (candidate.paths ?? []).filter(
                (path) => path.state === "current",
              ),
            ),
          ).toEqual([]);
        };
        assertHistoricalPaths(changedReport);
        assertHistoricalPaths(report);

        expect(report.citations.before.observations).toContainEqual(
          expect.objectContaining({
            consumer: consumerPath,
            targetId: "arcshape:IF-RESERVE",
            status: "current",
            targetPath: interfacePath,
            targetLifecycle: "current",
          }),
        );
        expect(report.citations.current.observations).not.toContainEqual(
          expect.objectContaining({
            consumer: consumerPath,
            status: "current",
          }),
        );
        expect(report.states.before.provenance.revision).toBe(base);
        expect(report.states.current.provenance.snapshot).toBeTruthy();
        expect(changedRevision).toMatch(/^[0-9a-f]{40,64}$/);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  it("retains independently expected F-CORE paths and consumers when a guarded proposal removes an interface", async () => {
    const root = await fixture();
    const git = (args) =>
      execFileSync("git", args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
      });
    try {
      const targetPath = "docs/architecture/f-core/artifacts/IF-RESERVE.md";
      const target = await readFile(join(root, targetPath));
      const consumerPath = "docs/consumers/reservation.md";
      const citationDigest = `sha256-v1:${createHash("sha256")
        .update(target.toString("utf8").replace(/\r\n?/g, "\n"))
        .digest("hex")}`;
      await mkdir(join(root, "docs/consumers"), { recursive: true });
      await writeFile(
        join(root, consumerPath),
        `<!-- arcshape:cite id="IF-RESERVE" hash="${citationDigest}" -->\n`,
      );
      await mkdir(join(root, ".hidden-impact/untracked"), { recursive: true });
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await mkdir(join(root, ".arcshape/checkpoints"), { recursive: true });
      await writeFile(join(root, ".gitignore"), ".hidden-impact/**\n");
      await writeFile(
        join(root, ".hidden-impact/untracked/source.md"),
        "Untracked input must remain untouched.\n",
      );
      await writeFile(
        join(root, ".arcshape/cache/index-v1.json"),
        "Existing cache bytes must remain untouched.\n",
      );
      await writeFile(
        join(root, ".arcshape/checkpoints/saved.json"),
        "Existing checkpoint bytes must remain untouched.\n",
      );
      git(["init", "--quiet"]);
      git(["config", "user.name", "ArcShape Test"]);
      git(["config", "user.email", "test@example.invalid"]);
      git([
        "add",
        "--",
        ".gitignore",
        "docs/architecture/f-core/artifacts",
        consumerPath,
      ]);
      git(["commit", "--quiet", "-m", "seed F-CORE impact deletion"]);
      const base = git(["rev-parse", "HEAD"]).toString().trim();
      const beforeFiles = await fileSnapshot(root);
      const beforeHead = git(["rev-parse", "HEAD"]).toString().trim();
      const beforeIndex = await readFile(join(root, ".git/index"));

      const result = await query(root, [
        "impact",
        "--id",
        "IF-RESERVE",
        "--against",
        "HEAD",
        "--remove",
        "arcshape:IF-RESERVE",
        "--expect-base",
        `arcshape:IF-RESERVE=${citationDigest}`,
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(1);
      const report = JSON.parse(result.output);
      expect(report.states).toMatchObject({
        before: { state: "available", provenance: { revision: base } },
        current: { state: "current" },
        proposed: { state: "invalid" },
      });

      // These paths are authored fixture expectations, independent of the graph output.
      const expectedBeforePaths = [
        [
          "arcshape:BLK-reservation",
          "implements-interfaces",
          "arcshape:IF-RESERVE",
          "docs/architecture/f-core/artifacts/BLK-reservation.md",
        ],
        [
          "arcshape:CONN-reservation",
          "destination.interface",
          "arcshape:IF-RESERVE",
          "docs/architecture/f-core/artifacts/CONN-reservation.md",
        ],
      ];
      const beforePaths = report.candidates.flatMap((candidate) =>
        (candidate.paths ?? [])
          .filter((path) => path.state === "before")
          .map((path) => [
            path.steps[0]?.from,
            path.steps[0]?.relation,
            path.steps[0]?.to,
            path.steps[0]?.source,
          ]),
      );
      for (const expected of expectedBeforePaths)
        expect(beforePaths).toContainEqual(expected);
      expect(report.citations.before.observations).toContainEqual(
        expect.objectContaining({
          consumer: consumerPath,
          targetId: "arcshape:IF-RESERVE",
          status: "current",
        }),
      );
      expect(report.citations.proposed.state).toBe("unavailable");
      expect(report.citations.proposed.diagnostics).not.toContainEqual(
        expect.objectContaining({ code: "PROPOSAL_STALE_GUARD" }),
      );
      expect(report.states.before.provenance.revision).toBe(base);
      expect(await fileSnapshot(root)).toEqual(beforeFiles);
      expect(git(["rev-parse", "HEAD"]).toString().trim()).toBe(beforeHead);
      expect(await readFile(join(root, ".git/index"))).toEqual(beforeIndex);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it(
    "keeps the optional product provider unloaded by default and unavailable when requested",
    async () => {
      const root = await fixture();
      try {
        const path = join(
          root,
          "docs/architecture/f-core/artifacts/CTX-product-request.md",
        );
        await writeFile(
          path,
          '---\nid: CTX-product-request\ntype: context-definition\ntitle: Product request\nsummary: Product provider request fixture.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: FR-PROVIDER-REQUEST\n---\nFixture.\n',
        );
        const defaultProduct = await query(root, [
          "impact",
          "--id",
          "CTX-product-request",
          "--format",
          "json",
        ]);
        expect(defaultProduct.exitCode).toBe(0);
        expect(JSON.parse(defaultProduct.output).coverage.provider.state).toBe(
          "not-requested",
        );
        const product = await query(root, [
          "impact",
          "--id",
          "CTX-product-request",
          "--include-product",
          "--format",
          "json",
        ]);
        expect(product.exitCode).toBe(1);
        expect(JSON.parse(product.output).coverage.provider).toMatchObject({
          state: "unavailable",
          observations: [
            { availability: "disabled", cause: "provider-disabled" },
          ],
        });
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    productMetadataFixtureTimeout,
  );

  it("applies guarded proposal removals and classifies field and edge changes", async () => {
    const root = await fixture();
    try {
      const artifact = join(
        root,
        "docs/architecture/f-core/artifacts/BLK-reservation.md",
      );
      const source = await readFile(artifact, "utf8");
      const replacement = join(root, "proposal.md");
      const digest = `sha256-v1:${createHash("sha256")
        .update(source.replace(/\r\n/g, "\n"))
        .digest("hex")}`;
      await writeFile(
        replacement,
        source.replace(
          "summary: Reservation service",
          "summary: Updated reservation service",
        ),
      );
      const result = await query(root, [
        "impact",
        "--id",
        "IF-RESERVE",
        "--proposal",
        replacement,
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.output).states.proposed.state).toBe("invalid");
      expect(JSON.parse(result.output).diagnostics).toContainEqual(
        expect.objectContaining({ code: "PROPOSAL_ID_COLLISION" }),
      );
      expect(digest).toMatch(/^sha256-v1:[0-9a-f]{64}$/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  impactIntegrationTest(
    "returns partial current impact for stale and missing proposal guards",
    async () => {
      const root = await fixture();
      try {
        const source = "docs/architecture/f-core/artifacts/IF-RESERVE.md";
        const sourcePath = join(root, source);
        const original = await readFile(sourcePath, "utf8");
        const initialGraph = await compileArchitectureGraph(root);
        expect(initialGraph.diagnostics).toEqual([]);

        const staleDigest = `sha256-v1:${"0".repeat(64)}`;
        const proposalDirectory = join(root, "private/proposals");
        await mkdir(proposalDirectory, { recursive: true });
        const proposalPath = join(proposalDirectory, "IF-RESERVE.md");
        await writeFile(
          proposalPath,
          original
            .replace(
              "title: Reserve a resource",
              "title: Stale reviewed proposal",
            )
            .replace(
              "status: current",
              `status: proposed\nreplaces:\n  id: arcshape:IF-RESERVE\n  hash: ${staleDigest}`,
            ),
        );
        const beforeQueries = await fileSnapshot(root);

        const stale = await query(root, [
          "impact",
          "--id",
          "IF-RESERVE",
          "--proposal",
          proposalPath,
          "--expect-base",
          `arcshape:IF-RESERVE=${staleDigest}`,
          "--format",
          "json",
        ]);
        expect(stale.exitCode).toBe(1);
        const staleReport = JSON.parse(stale.output);
        expect(staleReport.states).toMatchObject({
          current: { state: "current" },
          proposed: { state: "invalid" },
        });
        const staleDiagnostic = staleReport.diagnostics.find(
          ({ code }) => code === "PROPOSAL_BASE_STALE",
        );
        expect(staleDiagnostic).toMatchObject({
          file: "private/proposals/IF-RESERVE.md",
          field: "replaces",
        });
        expect(staleDiagnostic.message.trim().length).toBeGreaterThan(0);
        expectCurrentImpactPaths(staleReport);
        expect(await fileSnapshot(root)).toEqual(beforeQueries);

        const missing = await query(root, [
          "impact",
          "--id",
          "IF-RESERVE",
          "--remove",
          "arcshape:IF-RESERVE",
          "--format",
          "json",
        ]);
        expect(missing.exitCode).toBe(1);
        const missingReport = JSON.parse(missing.output);
        expect(missingReport.states).toMatchObject({
          current: { state: "current" },
          proposed: { state: "invalid" },
        });
        const missingDiagnostic = missingReport.diagnostics.find(
          ({ code }) => code === "PROPOSAL_REMOVAL_GUARD_REQUIRED",
        );
        expect(missingDiagnostic).toMatchObject({
          file: source,
          field: "remove",
        });
        expect(missingDiagnostic.message.trim().length).toBeGreaterThan(0);
        expectCurrentImpactPaths(missingReport);

        const finalGraph = await compileArchitectureGraph(root);
        expect(finalGraph.diagnostics).toEqual([]);
        expect(finalGraph.graph).toEqual(initialGraph.graph);
        expect(finalGraph.graph.inventory).toEqual(
          initialGraph.graph.inventory,
        );
        expect(await fileSnapshot(root)).toEqual(beforeQueries);
        expect(await readFile(sourcePath, "utf8")).toBe(original);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  const validateCanonicalFcoreReplacements = async () => {
    const root = await fixture();
    try {
      const targetPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      const targetSource = await readFile(targetPath, "utf8");
      const targetDigest = `sha256-v1:${createHash("sha256")
        .update(targetSource.replace(/\r\n/g, "\n"))
        .digest("hex")}`;
      const consumerPath = join(root, "openspec/consumers/F-CORE.md");
      await mkdir(join(root, "openspec/consumers"), { recursive: true });
      const validationConsumer = join(
        root,
        "docs/architecture/f-core/F-CORE-validation-consumer.md",
      );
      await writeFile(
        consumerPath,
        `F-CORE consumer evidence.\n<!-- arcshape:cite id="arcshape:IF-RESERVE" hash="${targetDigest}" -->\n`,
      );
      await writeFile(
        validationConsumer,
        `Validation consumer evidence.\n<!-- arcshape:cite id="arcshape:IF-RESERVE" hash="${targetDigest}" -->\n`,
      );
      const proposalDirectory = join(root, ".arcshape/proposals");
      await mkdir(proposalDirectory, { recursive: true });
      const proposalPath = join(proposalDirectory, "IF-RESERVE.md");
      await writeFile(
        proposalPath,
        targetSource
          .replace("title: Reserve a resource", "title: Reviewed reservation")
          .replace("status: current", "status: proposed")
          .replace(
            "\n---\n",
            `\nreplaces:\n  id: arcshape:IF-RESERVE\n  hash: ${targetDigest}\n---\n`,
          ),
      );

      const result = await query(root, [
        "impact",
        "--id",
        "IF-RESERVE",
        "--proposal",
        proposalPath,
        "--expect-base",
        `arcshape:IF-RESERVE=${targetDigest}`,
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const report = JSON.parse(result.output);
      expect(report.states.proposed).toMatchObject({
        state: "available",
        provenance: {
          overlay: expect.any(String),
        },
      });
      expect(report.diagnostics).toEqual([]);
      expect(report.citations.current).toMatchObject({
        state: "available",
        source: "memory",
        coverage: { citationCount: 2 },
      });
      expect(report.citations.current.observations).toContainEqual(
        expect.objectContaining({
          consumer: "openspec/consumers/F-CORE.md",
          targetId: "arcshape:IF-RESERVE",
          status: "current",
          targetLifecycle: "current",
        }),
      );
      expect(report.citations.proposed).toMatchObject({
        state: "available",
        source: "proposal-overlay",
        coverage: { citationCount: 2 },
      });
      expect(report.citations.proposed.observations).toContainEqual(
        expect.objectContaining({
          consumer: "openspec/consumers/F-CORE.md",
          targetId: "arcshape:IF-RESERVE",
          status: "stale",
          targetLifecycle: "proposed",
        }),
      );

      const validation = await runValidate(
        [
          "--docs",
          "docs/architecture/f-core",
          "--citations",
          "--proposal",
          ".arcshape/proposals",
          "--expect-base",
          `arcshape:IF-RESERVE=${targetDigest}`,
          "--format",
          "json",
        ],
        { cwd: root, emit: false },
      );
      expect(validation.result.checks.proposal).toMatchObject({
        status: "verified",
        required: true,
      });
      expect(validation.result.checks.proposalCitations.required).toBe(true);
      expect(
        validation.result.checks.proposalCitations.coverage.consumers,
      ).toContain("docs/architecture/f-core/F-CORE-validation-consumer.md");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  };

  it(
    "validates canonical F-CORE replacements through impact with scoped citations",
    validateCanonicalFcoreReplacements,
    productMetadataFixtureTimeout,
  );
});

describe("optional ProductShape context", () => {
  const productId = "CON-PRODUCT-CONTEXT";
  const requiredContext = (id, relation = "product-ref") =>
    `---\nid: ${id}\ntype: context-definition\ntitle: Product-bound context\nsummary: Required product meaning for a selected context.\narc42-section: "01"\nstatus: current\ncategory: capability\n${relation}:\n  provider: productshape\n  id: ${productId}\n---\nArchitecture-owned context remains distinct.\n`;
  const decisionArtifact = (ids) =>
    `---\nid: ADR-product-context\ntype: architecture-decision\ntitle: Product context decision\nsummary: Selects product-bound context inputs.\narc42-section: "09"\nstatus: current\ndecision: Retain the selected product context.\ndecides-for:\n${ids.map((id) => `  - ${id}`).join("\n")}\n---\nThe architecture decision remains locally owned.\n`;

  it(
    "retains located required bindings in ordinary and decision context without loading the provider",
    async () => {
      const root = await fixture();
      const requiredPath = join(
        root,
        "docs/architecture/f-core/artifacts/CTX-required-product.md",
      );
      const navigationPath = join(
        root,
        "docs/architecture/f-core/artifacts/CTX-product-navigation.md",
      );
      try {
        await writeFile(requiredPath, requiredContext("CTX-required-product"));
        await writeFile(
          navigationPath,
          `---\nid: TERM-product-navigation\ntype: technical-term\ntitle: Product navigation\nsummary: Optional external terminology link.\narc42-section: "01"\nstatus: current\ndefinition: A local navigation term.\nexternal-ref:\n  provider: productshape\n  id: ${productId}\n---\nLocal term.\n`,
        );
        const { calls } = await installProductProviderFixture(root);

        const ordinary = await query(root, [
          "context",
          "--id",
          "CTX-required-product",
          "--format",
          "json",
        ]);
        expect(ordinary.exitCode, ordinary.error).toBe(0);
        const ordinaryReport = JSON.parse(ordinary.output);
        expect(ordinaryReport.coverage).toMatchObject({
          reviewComplete: false,
          requiredProductBindingsCount: 1,
          requiredProductBindings: [
            {
              qualifiedId: `productshape:${productId}`,
              source:
                "docs/architecture/f-core/artifacts/CTX-required-product.md",
              field: "product-ref",
              line: expect.any(Number),
              state: "not-requested",
            },
          ],
        });
        expect(ordinaryReport.productProvider.state).toBe("not-requested");

        await writeFile(
          join(
            root,
            "docs/architecture/f-core/artifacts/ADR-product-context.md",
          ),
          decisionArtifact(["IF-RESERVE", "CTX-required-product"]),
        );
        const decision = await query(root, [
          "context",
          "--id",
          "IF-RESERVE",
          "--purpose",
          "decision",
          "--format",
          "json",
        ]);
        expect(decision.exitCode, decision.error).toBe(0);
        const decisionReport = JSON.parse(decision.output);
        expect(
          decisionReport.coverage.requiredProductBindings.map(
            ({ source, state }) => ({ source, state }),
          ),
        ).toContainEqual({
          source: "docs/architecture/f-core/artifacts/CTX-required-product.md",
          state: "not-requested",
        });
        expect(decisionReport.coverage.reviewComplete).toBe(false);

        const filtered = await query(root, [
          "context",
          "--id",
          "IF-RESERVE",
          "--purpose",
          "decision",
          "--type",
          "interface",
          "--format",
          "json",
        ]);
        expect(JSON.parse(filtered.output).coverage.reviewComplete).toBe(false);
        const navigation = await query(root, [
          "context",
          "--id",
          "TERM-product-navigation",
          "--format",
          "json",
        ]);
        expect(JSON.parse(navigation.output).coverage).not.toHaveProperty(
          "requiredProductBindingsCount",
        );
        await expect(readFile(calls, "utf8")).rejects.toMatchObject({
          code: "ENOENT",
        });
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    productMetadataFixtureTimeout,
  );

  it("expands a shared product body once and requires each consumer's matching current citation", async () => {
    const root = await fixture();
    const firstPath = join(
      root,
      "docs/architecture/f-core/artifacts/CTX-required-first.md",
    );
    const secondPath = join(
      root,
      "docs/architecture/f-core/artifacts/CTX-required-second.md",
    );
    const digest = `sha256:${"a".repeat(64)}`;
    try {
      await writeFile(firstPath, requiredContext("CTX-required-first"));
      await writeFile(secondPath, requiredContext("CTX-required-second"));
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/ADR-product-context.md"),
        decisionArtifact([
          "IF-RESERVE",
          "CTX-required-first",
          "CTX-required-second",
        ]),
      );
      const { calls } = await installProductProviderFixture(root);
      await writeFile(
        firstPath,
        `${await readFile(firstPath, "utf8")}\n<!-- pdac:cite id="${productId}" digest="${digest}" -->\n`,
      );

      const incomplete = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--include-product",
        "--format",
        "json",
        "--max-bytes",
        "16000",
      ]);
      expect(incomplete.exitCode, incomplete.error).toBe(0);
      let report = JSON.parse(incomplete.output);
      expect(report.productProvider).toMatchObject({ state: "available" });
      expect(report.coverage.reviewComplete).toBe(false);
      expect(report.coverage.requiredProductBindings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            source: "docs/architecture/f-core/artifacts/CTX-required-first.md",
            state: "current-by-pin",
          }),
          expect.objectContaining({
            source: "docs/architecture/f-core/artifacts/CTX-required-second.md",
            state: "omitted",
          }),
        ]),
      );
      expect(
        incomplete.output.split("Selected ProductShape body.").length - 1,
      ).toBe(1);
      let operations = (await readFile(calls, "utf8"))
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(
        operations.filter(([operation]) => operation === "context"),
      ).toHaveLength(1);
      expect(
        operations.filter(([operation]) => operation === "citations"),
      ).toHaveLength(2);

      await writeFile(
        secondPath,
        `${await readFile(secondPath, "utf8")}\n<!-- pdac:cite id="${productId}" digest="${digest}" -->\n`,
      );
      const complete = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--include-product",
        "--format",
        "json",
        "--max-bytes",
        "32768",
      ]);
      report = JSON.parse(complete.output);
      expect(report.coverage.reviewComplete).toBe(false);
      expect(report.coverage.unknownApplicability).toContainEqual(
        expect.objectContaining({ id: "arcshape:CONCEPT-analytics" }),
      );
      expect(
        report.coverage.requiredProductBindings.every(
          ({ state }) => state === "current-by-pin",
        ),
      ).toBe(true);

      await writeFile(
        secondPath,
        `${(await readFile(secondPath, "utf8")).replace(
          new RegExp(`digest="${digest}"`),
          `digest="sha256:${"b".repeat(64)}"`,
        )}\n`,
      );
      const stale = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--include-product",
        "--format",
        "json",
        "--max-bytes",
        "32768",
      ]);
      report = JSON.parse(stale.output);
      expect(report.coverage.reviewComplete).toBe(false);
      expect(
        report.coverage.requiredProductBindings.find((binding) =>
          binding.source.endsWith("CTX-required-second.md"),
        ).state,
      ).toBe("stale");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("keeps failed or mis-scoped public provider results from completing required bindings", async () => {
    const cases = [
      {
        name: "unknown product identity",
        provider: { unknownContext: true },
        bindingState: "missing",
        providerState: "unavailable",
        exitCode: 1,
      },
      {
        name: "failed context process",
        provider: { contextFailure: true },
        bindingState: "unavailable",
        providerState: "unavailable",
        exitCode: 1,
      },
      {
        name: "pin for a different consumer",
        provider: { citationSource: "docs/unrelated.md" },
        bindingState: "missing",
        providerState: "available",
        exitCode: 0,
      },
      {
        name: "citation process failure with a current entry",
        provider: {
          citationExitCode: 1,
          citationDiagnostics: [
            {
              code: "PRODUCT-FAIL",
              severity: "error",
              message: "Required citation verification failed.",
            },
          ],
        },
        bindingState: "unavailable",
        providerState: "unavailable",
        exitCode: 1,
      },
    ];
    for (const [index, scenario] of cases.entries()) {
      const root = await fixture();
      const id = `CTX-provider-truth-${index}`;
      const source = `docs/architecture/f-core/artifacts/${id}.md`;
      try {
        await writeFile(
          join(root, source),
          `${requiredContext(id)}\n<!-- pdac:cite id="${productId}" digest="sha256:${"a".repeat(64)}" -->\n`,
        );
        await installProductProviderFixture(root, scenario.provider);
        const result = await query(root, [
          "context",
          "--id",
          id,
          "--include-product",
          "--format",
          "json",
        ]);
        expect(
          result.exitCode,
          `${scenario.name}: ${result.error} ${result.output}`,
        ).toBe(scenario.exitCode);
        const report = JSON.parse(result.output);
        const binding = report.coverage.requiredProductBindings[0];
        expect(report.coverage.reviewComplete, scenario.name).toBe(false);
        expect(binding.state, scenario.name).toBe(scenario.bindingState);
        expect(report.productProvider.state, scenario.name).toBe(
          scenario.providerState,
        );
        if (
          scenario.provider.unknownContext ||
          scenario.provider.contextFailure
        )
          expect(report.items[0].productBindings[0]).not.toHaveProperty(
            "productContent",
          );
        if (scenario.provider.citationExitCode) {
          expect(binding.citationDiagnostics).toEqual(
            scenario.provider.citationDiagnostics,
          );
          expect(binding.citationCause).toBe("process-failure");
          expect(binding.citationMessage).toContain("exited 1");
          expect(report.productProvider.operations).toContainEqual(
            expect.objectContaining({
              operation: "citations",
              cause: "process-failure",
              diagnostics: scenario.provider.citationDiagnostics,
            }),
          );
        }
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    }
  }, 30_000);

  it("accounts separately for capped references and public context/citation operations", async () => {
    const root = await fixture();
    const referenceIds = Array.from(
      { length: 9 },
      (_, index) => `CTX-cap-${index + 1}`,
    );
    const digest = `sha256:${"a".repeat(64)}`;
    try {
      for (const [index, id] of referenceIds.entries()) {
        const product = `FR-cap-${index + 1}`;
        await writeFile(
          join(root, `docs/architecture/f-core/artifacts/${id}.md`),
          `---\nid: ${id}\ntype: context-definition\ntitle: Capped product context\nsummary: Product binding ${product}.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${product}\n---\nArchitecture-owned ${id}.\n\n<!-- pdac:cite id="${product}" digest="${digest}" -->\n`,
        );
      }
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/ADR-product-context.md"),
        decisionArtifact(referenceIds),
      );
      const { calls } = await installProductProviderFixture(root);
      const result = await query(root, [
        "context",
        "--id",
        "ADR-product-context",
        "--purpose",
        "decision",
        "--include-product",
        "--format",
        "json",
        "--max-bytes",
        "262144",
      ]);
      expect(result.exitCode, `${result.error} ${result.output}`).toBe(1);
      const report = JSON.parse(result.output);
      const provider = report.productProvider;
      const callsMade = (await readFile(calls, "utf8"))
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      expect(
        callsMade.filter(([operation]) => operation === "context"),
      ).toHaveLength(8);
      expect(
        callsMade.filter(([operation]) => operation === "citations"),
      ).toHaveLength(8);
      expect(provider).toMatchObject({
        referenceCount: 9,
        omitted: 1,
        operationCounts: {
          context: { requested: 9, reported: 8, omitted: 1 },
          citations: { requested: 9, reported: 8, omitted: 1 },
        },
        operationsTotal: 18,
        operationsReported: 16,
        operationsOmitted: 2,
      });
      expect(
        provider.operations.filter(({ operation }) => operation === "context"),
      ).toHaveLength(8);
      expect(
        provider.operations.filter(
          ({ operation }) => operation === "citations",
        ),
      ).toHaveLength(8);
      expect(report.coverage.requiredProductBindingsCount).toBe(9);
      expect(report.coverage.requiredProductBindingsOmitted).toBe(0);
      expect(
        report.coverage.requiredProductBindings.map(({ state }) => state),
      ).toContain("omitted");
      expect(report.coverage.reviewComplete).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("bounds the complete product context and retries the whole query after provider-time source changes", async () => {
    const root = await fixture();
    const sourcePath =
      "docs/architecture/f-core/artifacts/CTX-required-budget.md";
    const absolutePath = join(root, sourcePath);
    try {
      await writeFile(absolutePath, requiredContext("CTX-required-budget"));
      await installProductProviderFixture(root, {
        body: "é🙂".repeat(1_000),
      });
      for (const format of ["json", "text"]) {
        const bounded = await query(root, [
          "context",
          "--id",
          "CTX-required-budget",
          "--include-product",
          "--format",
          format,
          "--max-bytes",
          "1024",
        ]);
        expect(bounded.exitCode).toBe(1);
        expect(Buffer.byteLength(bounded.output, "utf8")).toBeLessThanOrEqual(
          1024,
        );
        if (format === "json") {
          expect(JSON.parse(bounded.output)).toMatchObject({
            diagnostics: [
              expect.objectContaining({ code: "BUDGET_TOO_SMALL" }),
            ],
            requiredMinimum: expect.any(Number),
          });
          expect(JSON.parse(bounded.output).requiredMinimum).toBeGreaterThan(
            1024,
          );
        } else {
          expect(bounded.output).toContain("BUDGET_TOO_SMALL");
          expect(bounded.output).toContain("Required minimum is");
        }
      }

      const raceRoot = await fixture();
      try {
        const racePath =
          "docs/architecture/f-core/artifacts/CTX-provider-race.md";
        await writeFile(
          join(raceRoot, racePath),
          requiredContext("CTX-provider-race"),
        );
        const { calls } = await installProductProviderFixture(raceRoot, {
          mutateSource: racePath,
        });
        const race = await query(raceRoot, [
          "context",
          "--id",
          "CTX-provider-race",
          "--include-product",
          "--format",
          "json",
        ]);
        expect(race.exitCode).toBe(1);
        expect(JSON.parse(race.error).diagnostics[0].code).toBe(
          "SOURCE_CHANGED",
        );
        const operations = (await readFile(calls, "utf8"))
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line));
        expect(
          operations.filter(([operation]) => operation === "context"),
        ).toHaveLength(2);
      } finally {
        await rm(raceRoot, { recursive: true, force: true });
      }
    } finally {
      await rm(root, { recursive: true, force: true });
      expect(absolutePath).toContain(root);
    }
  }, 30_000);
});
