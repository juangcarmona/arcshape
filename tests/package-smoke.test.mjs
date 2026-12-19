import { execFile } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
  realpath,
  cp,
  symlink,
  chmod,
} from "node:fs/promises";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../packages/cli",
);
const repositoryRoot = resolve(packageRoot, "../..");
const productShapeRequire = createRequire(join(packageRoot, "package.json"));
const productShapeBin = productShapeRequire.resolve(
  "@prodshape/cli/dist/bin.js",
);
const productShapePackageRoot = dirname(dirname(productShapeBin));
const temporaryDirectories = [];
const packageUnpackedByteBudget = 5 * 1024 * 1024;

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

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("packed ArcShape package", () => {
  it.skipIf(process.platform === "win32")(
    "installs a packed npm tarball and initializes without overwriting authored files",
    async () => {
      const sandbox = await realpath(
        await mkdtemp(join(tmpdir(), "arcshape-package-smoke-")),
      );
      temporaryDirectories.push(sandbox);
      const tarballDirectory = join(sandbox, "tarball");
      const repository = join(sandbox, "consumer-repository");
      await Promise.all([
        mkdir(tarballDirectory, { recursive: true }),
        mkdir(repository, { recursive: true }),
      ]);
      await writeFile(
        join(repository, "package.json"),
        JSON.stringify({ name: "consumer-repository", private: true }),
      );
      await writeFile(join(repository, "README.md"), "# Smoke repository\n");

      const packed = await runNpm(
        [
          "pack",
          "--json",
          "--silent",
          "--ignore-scripts",
          "--pack-destination",
          tarballDirectory,
        ],
        {
          cwd: packageRoot,
          timeout: 120_000,
        },
      );
      expect(packed.exitCode, `${packed.stderr}\n${packed.stdout}`).toBe(0);
      const jsonStart = packed.stdout.indexOf("[\n");
      expect(jsonStart, packed.stdout).toBeGreaterThanOrEqual(0);
      const packageMetadata = JSON.parse(packed.stdout.slice(jsonStart))[0];
      const packageJson = JSON.parse(
        await readFile(join(packageRoot, "package.json"), "utf8"),
      );
      expect(packageMetadata.name).toBe("@arcshape/cli");
      expect(packageMetadata.name).toBe(packageJson.name);
      expect(packageMetadata.version).toBe(packageJson.version);
      expect(Object.keys(packageJson.exports).sort()).toEqual(
        [
          "./*",
          "./architecture-artifacts",
          "./architecture-artifacts/registry",
          "./architecture-artifacts/citations",
          "./architecture-artifacts/schemas/v1/artifact.schema.json",
          "./architecture-artifacts/schemas/v1/project.schema.json",
          "./architecture-artifacts/citations/digest-v1",
          "./architecture-artifacts/evidence/digest",
          "./architecture-artifacts/graph",
          "./architecture-artifacts/queries",
          "./product-provider-v1",
          "./src/architecture-artifacts/graph-core.mjs",
        ].sort(),
      );
      expect(
        packageJson.exports["./src/architecture-artifacts/graph-core.mjs"],
      ).toBeNull();
      expect(
        packageJson.exports["./architecture-artifacts/evidence/digest"],
      ).toBe("./src/architecture-artifacts/evidence/digest.mjs");
      const packageFileList = packageMetadata.files.map(({ path }) => path);
      // See docs/engineering/package-budget.md for the finite package allowance.
      expect(packageFileList.length).toBeLessThan(440);
      expect(packageMetadata.unpackedSize).toBeLessThan(
        packageUnpackedByteBudget,
      );
      expect(packageFileList).toContain(
        "src/templates/architecture/examples/f-core/expected-relations.json",
      );
      expect(packageFileList).toContain("assets/archify/inventory.json");
      expect(packageFileList).toContain("assets/capabilities/providers.json");
      expect(packageFileList).toContain("assets/architecture/README.md");
      expect(packageFileList).toContain(
        "assets/capabilities/skills/arc-adr/SKILL.md",
      );
      expect(packageFileList).toContain(
        "assets/capabilities/skills/arc-adr/references/template.md",
      );
      expect(packageFileList).toContain(
        "assets/capabilities/skills/arc-architecture/references/arc42/SOURCES.md",
      );
      expect(packageFileList).toContain(
        "assets/capabilities/skills/arc-architecture/references/arc42/12-glossary/README.md",
      );
      expect(packageFileList).toContain("src/bin/arcshape.mjs");
      expect(packageFileList).toContain("src/arc42-site/generate.mjs");
      expect(
        packageFileList.some((path) =>
          path.startsWith("assets/templates/assistants/"),
        ),
      ).toBe(false);
      expect(
        packageFileList.filter((path) =>
          /references\/arc42\/\d{2}-[^/]+\/tips\/tip-[^/]+\.md$/.test(path),
        ),
      ).toHaveLength(145);
      expect(
        packageFileList.filter((path) =>
          /references\/arc42\/\d{2}-[^/]+\/examples\/example-[^/]+\.md$/.test(
            path,
          ),
        ),
      ).toHaveLength(35);
      expect(
        packageFileList.filter(
          (path) =>
            path.startsWith(
              "assets/capabilities/skills/arc-architecture/references/arc42/",
            ) && /\.(?:png|jpe?g|webp|gif|svg)$/i.test(path),
        ),
      ).toHaveLength(0);
      expect(
        packageFileList.find((path) =>
          path.endsWith(
            "01-introduction-and-goals/examples/example-overview-example-htmlsc-1.md",
          ),
        ),
      ).toBeTruthy();
      const packageFileName = packageJson.name
        .replace(/^@/, "")
        .replace("/", "-");
      const tarballName = `${packageFileName}-${packageJson.version}.tgz`;
      const tarball = join(tarballDirectory, tarballName);
      const installed = await runNpm(
        ["install", "--ignore-scripts", "--no-audit", "--no-fund", tarball],
        { cwd: repository, timeout: 180_000 },
      );
      expect(
        installed.exitCode,
        `${installed.stderr}\n${installed.stdout}`,
      ).toBe(0);

      const packageResolutions = await execFileAsync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          "for (const path of ['@arcshape/cli/architecture-artifacts', '@arcshape/cli/architecture-artifacts/registry', '@arcshape/cli/architecture-artifacts/citations', '@arcshape/cli/architecture-artifacts/queries', '@arcshape/cli/architecture-artifacts/schemas/v1/artifact.schema.json', '@arcshape/cli/architecture-artifacts/schemas/v1/project.schema.json', '@arcshape/cli/architecture-artifacts/citations/digest-v1', '@arcshape/cli/architecture-artifacts/evidence/digest', '@arcshape/cli/product-provider-v1', '@arcshape/cli/src/bin/validate.mjs', '@arcshape/cli/package.json']) console.log(import.meta.resolve(path))",
        ],
        { cwd: repository, encoding: "utf8", timeout: 30_000 },
      );
      expect(packageResolutions.stdout).toContain(
        "architecture-artifacts/citations/digest-v1.mjs",
      );
      expect(packageResolutions.stdout).toContain(
        "architecture-artifacts/citations/index.mjs",
      );
      expect(packageResolutions.stdout).toContain(
        "architecture-artifacts/queries.mjs",
      );
      expect(packageResolutions.stdout).toContain(
        "architecture-artifacts/evidence/digest.mjs",
      );
      expect(packageResolutions.stdout).toContain("product-provider-v1.mjs");
      expect(packageResolutions.stdout).toContain(
        "architecture-artifacts/registry.mjs",
      );
      expect(packageResolutions.stdout).toContain(
        "schemas/v1/artifact.schema.json",
      );
      expect(packageResolutions.stdout).toContain(
        "schemas/v1/project.schema.json",
      );
      expect(packageResolutions.stdout).toContain("src/bin/validate.mjs");
      expect(packageResolutions.stdout).toContain("package.json");

      const version = await runNpm(
        ["exec", "--offline", "--", "arcshape", "--version"],
        { cwd: repository, timeout: 30_000 },
      );
      expect(version.exitCode).toBe(0);
      expect(version.stdout.trim()).toBe(packageJson.version);

      const legacyImports = await execFileAsync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const metadata = require("@arcshape/cli/package.json");
const validate = await import("@arcshape/cli/src/bin/validate.mjs");
const api = await import("@arcshape/cli/architecture-artifacts");
const registry = await import("@arcshape/cli/architecture-artifacts/registry");
const artifactSchema = await import("@arcshape/cli/architecture-artifacts/schemas/v1/artifact.schema.json", { with: { type: "json" } });
const projectSchema = await import("@arcshape/cli/architecture-artifacts/schemas/v1/project.schema.json", { with: { type: "json" } });
const citationDigest = await import("@arcshape/cli/architecture-artifacts/citations/digest-v1");
const evidenceDigest = await import("@arcshape/cli/architecture-artifacts/evidence/digest");
const graphApi = await import("@arcshape/cli/architecture-artifacts/graph");
const graphSourceApi = await import("@arcshape/cli/src/architecture-artifacts/graph.mjs");
let privateGraphImportCode;
try { await import("@arcshape/cli/src/architecture-artifacts/graph-core.mjs"); }
catch (error) { privateGraphImportCode = error.code; }
const citationsApi = await import("@arcshape/cli/architecture-artifacts/citations");
const queryApi = await import("@arcshape/cli/architecture-artifacts/queries");
const productProviderApi = await import("@arcshape/cli/product-provider-v1");
const graphResult = await graphApi.loadFreshArchitectureGraph(process.cwd());
const citationsResult = await citationsApi.verifyArchitectureCitations({ root: process.cwd() });
const productProviderResult = await productProviderApi.resolveProductMetadata({ root: process.cwd(), id: "FR-ARC42-DOCUMENTATION" });
const artifact = { id: "BLK-packed", type: "building-block", title: "Packed block", summary: "Packed API", "arc42-section": "05", status: "current", responsibility: "Stores records.", evidence: [{ path: "src/storage.ts", digest: evidenceDigest.digestEvidenceBytes(new Uint8Array([0, 255])) }] };
if (metadata.name !== "@arcshape/cli" || typeof validate.runValidate !== "function") process.exit(1);
if (!registry.ARTIFACT_TYPES[artifact.type] || !artifactSchema.default.properties.evidence || !projectSchema.default.properties.schema || !projectSchema.default.properties['section-profile']) process.exit(2);
if (api.validateArtifact(artifact).length !== 0 || !/^sha256:[0-9a-f]{64}$/.test(evidenceDigest.digestEvidenceBytes(new Uint8Array()))) process.exit(3);
if (api.validateLegacyArtifact({ ...artifact, status: "Accepted" }).length !== 0) process.exit(4);
if (citationDigest.computeArchitectureDigestV1(new Uint8Array()).length !== 74) process.exit(5);
const coverage = api.sectionCoverageFor({ schema: "arcshape/v1", "section-profile": ["05", "01"] }, ["12", "05"]);
if (coverage.profileSource !== "declared" || coverage.expectedSections.join(",") !== "01,05" || coverage.unlistedSections.join(",") !== "12") process.exit(6);
if (!graphResult.graph || graphResult.graph.nodes.length !== 0 || graphResult.diagnostics.length !== 0 || graphResult.source !== "memory" || !graphResult.scope?.root) process.exit(7);
const graphExports = ["architectureGraphMatchesScope", "compileArchitectureGraph", "compileArchitectureGraphFromSources", "createProposalGraph", "isPathWithin", "loadFreshArchitectureGraph", "loadProjectScope", "readRepositoryEvidence", "readScopedSource", "runArchitectureIndex", "selectArchitectureLifecycle", "verifyArchitectureGraphSnapshot"];
if (JSON.stringify(Object.keys(graphApi).sort()) !== JSON.stringify(graphExports) || JSON.stringify(Object.keys(graphSourceApi).sort()) !== JSON.stringify(graphExports) || privateGraphImportCode !== "ERR_PACKAGE_PATH_NOT_EXPORTED") process.exit(13);
if (typeof queryApi.runArchitectureQuery !== "function" || typeof queryApi.openArchitectureMetadataSnapshot !== "function") process.exit(8);
if (citationsResult.schema !== "arcshape/citations-v1" || citationsResult.exitCode !== 0 || !citationsResult.coverage.empty || citationsApi.parseArchitectureCitations("plain text").length !== 0) process.exit(9);
if (productProviderResult.schema !== "arcshape/product-provider-v1" || !["disabled", "absent"].includes(productProviderResult.availability) || productProviderResult.process) process.exit(10);
if (evidenceDigest.digestEvidenceBytes(new Uint8Array([0, 255])) !== "sha256:06eb7d6a69ee19e5fbdf749018d3d2abfa04bcbd1365db312eb86dc7169389b8") process.exit(11);
if (!api.validateArtifact({ ...artifact, evidence: [{ path: "../storage.ts" }] }).some(({ field }) => field === "evidence[0].path")) process.exit(12);`,
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(legacyImports.stderr).toBe("");

      const publicArtifactContract = await execFileAsync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import { ARTIFACT_TYPES, validateArtifact } from "@arcshape/cli/architecture-artifacts";
import { RELATIONSHIPS } from "@arcshape/cli/architecture-artifacts/registry";
const diagnostics = validateArtifact({ id: "smoke-context", type: "context-definition", title: "Smoke", summary: "Smoke context", "arc42-section": "01", status: "current", category: "purpose", definition: "A packed public contract check." });
if (!ARTIFACT_TYPES["context-definition"] || !RELATIONSHIPS.owner.inverse || diagnostics.length) process.exit(1);`,
        ],
        { cwd: repository, encoding: "utf8", timeout: 30_000 },
      );
      expect(publicArtifactContract.stderr).toBe("");

      const initialized = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "init",
          "--target",
          repository,
          "--no-agents",
          "--yes",
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(
        initialized.exitCode,
        `${initialized.stderr}\n${initialized.stdout}`,
      ).toBe(0);
      expect(initialized.stdout).toContain("CLI-only setup");

      const strictValidation = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "validate",
          "--strict",
          "--links",
          "--format",
          "json",
        ],
        { cwd: repository, timeout: 60_000 },
      );
      expect(strictValidation.exitCode, strictValidation.stderr).toBe(0);
      expect(JSON.parse(strictValidation.stdout)).toMatchObject({
        valid: true,
        checks: {
          links: { status: "verified" },
          structure: { status: "verified" },
        },
      });

      await writeFile(
        join(
          repository,
          "docs/architecture/01-introduction-and-goals/IF-PACKED.md",
        ),
        `---\nid: IF-PACKED\ntype: context-definition\ntitle: Packed target\nsummary: Packed target summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Packed target definition\n---\nPacked content.\n`,
      );
      const treeDiagram = await readFile(
        join(
          packageRoot,
          "../../docs/architecture/08-crosscutting-concepts/diagrams/tree.archify.json",
        ),
        "utf8",
      );
      const sectionReadme = join(
        repository,
        "docs/architecture/01-introduction-and-goals/README.md",
      );
      const originalSectionReadme = await readFile(sectionReadme, "utf8");
      await writeFile(
        sectionReadme,
        `${originalSectionReadme}\n\`\`\`archify\n${treeDiagram}\n\`\`\`\n`,
      );
      const citationCreated = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "citations",
          "create",
          "--id",
          "IF-PACKED",
          "--consumer",
          "docs/proposals/future.md",
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(citationCreated.exitCode, citationCreated.stderr).toBe(0);
      expect(citationCreated.stdout).toContain(
        '<!-- arcshape:cite id="IF-PACKED"',
      );
      await mkdir(join(repository, "docs/proposals"), { recursive: true });
      await writeFile(
        join(repository, "docs/proposals/packed.md"),
        citationCreated.stdout.trim().split("\n").at(-1),
      );
      const citationVerified = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "citations",
          "verify",
          "--consumer",
          "docs/proposals/packed.md",
          "--format",
          "json",
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(citationVerified.exitCode, citationVerified.stderr).toBe(0);
      expect(JSON.parse(citationVerified.stdout)).toMatchObject({
        schema: "arcshape/citations-v1",
        counts: { current: 1, stale: 0 },
      });

      const packedSnapshot = join(repository, "packed-architecture.html");
      const packedFolder = join(repository, "packed-architecture-site");
      const snapshotBuild = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "site",
          "build",
          "--docs",
          "docs/architecture",
          "--format",
          "snapshot",
          "--out",
          packedSnapshot,
        ],
        { cwd: repository, timeout: 60_000 },
      );
      expect(snapshotBuild.exitCode, snapshotBuild.stderr).toBe(0);
      expect(snapshotBuild.stdout).toMatch(/snapshot-unit-map byte/);
      const snapshotHtml = await readFile(packedSnapshot, "utf8");
      const snapshotData = JSON.parse(
        snapshotHtml.match(
          /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
        )[1],
      );
      const rendererVersion =
        snapshotData.publication.provenance.rendererVersion;
      expect(rendererVersion).toMatch(/^sha256:[a-f0-9]{64}$/);

      const folderBuild = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "site",
          "build",
          "--docs",
          "docs/architecture",
          "--format",
          "interactive",
          "--out",
          packedFolder,
          "--site-base",
          "/preview/docs/",
        ],
        { cwd: repository, timeout: 60_000 },
      );
      expect(folderBuild.exitCode, folderBuild.stderr).toBe(0);
      expect(folderBuild.stdout).toMatch(
        /publication-bodies: \d+ unit\(s\), \d+ UTF-8 source-body byte\(s\), \d+ folder unit resource\(s\)\/\d+ byte\(s\), \d+ folder fallback page\(s\)\/\d+ byte\(s\), \d+ snapshot-unit-map byte\(s\), \d+ no-script index byte\(s\), \d+ total generated representation byte\(s\)/,
      );
      const folderManifest = JSON.parse(
        await readFile(join(packedFolder, "publication.json"), "utf8"),
      );
      expect(folderManifest.provenance.rendererVersion).toBe(rendererVersion);
      expect(
        await readFile(join(packedFolder, "index.html"), "utf8"),
      ).toContain("script-src 'self'");
      const firstUnit = folderManifest.units[0];
      expect(
        await readFile(
          join(packedFolder, folderManifest.resources[firstUnit.key]),
          "utf8",
        ),
      ).toContain(`register("${firstUnit.key}"`);

      const packageLock = join(repository, "package-lock.json");
      const unrelatedLock = JSON.parse(await readFile(packageLock, "utf8"));
      unrelatedLock.unrelatedAdopterMetadata = "does-not-change-renderer";
      await writeFile(packageLock, JSON.stringify(unrelatedLock));
      const secondSnapshot = join(
        repository,
        "packed-architecture-repeat.html",
      );
      const repeatBuild = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "site",
          "build",
          "--docs",
          "docs/architecture",
          "--format",
          "snapshot",
          "--out",
          secondSnapshot,
        ],
        { cwd: repository, timeout: 60_000 },
      );
      expect(repeatBuild.exitCode, repeatBuild.stderr).toBe(0);
      expect(await readFile(secondSnapshot, "utf8")).toBe(snapshotHtml);

      // A token-only change alters rendered output and must invalidate renderer
      // provenance, while leaving the canonical architecture scope intact.
      const installedPalette = join(
        repository,
        "node_modules/@arcshape/cli/src/arc42-site/semantic-colors.mjs",
      );
      const paletteBefore = await readFile(installedPalette, "utf8");
      expect(paletteBefore).toContain("#2359B5");
      await writeFile(
        installedPalette,
        paletteBefore.replace("#2359B5", "#245AB6"),
      );
      const paletteSnapshot = join(repository, "packed-palette-change.html");
      const paletteBuild = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "site",
          "build",
          "--docs",
          "docs/architecture",
          "--format",
          "snapshot",
          "--out",
          paletteSnapshot,
        ],
        { cwd: repository, timeout: 60_000 },
      );
      expect(paletteBuild.exitCode, paletteBuild.stderr).toBe(0);
      const paletteHtml = await readFile(paletteSnapshot, "utf8");
      const paletteData = JSON.parse(
        paletteHtml.match(
          /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
        )[1],
      );
      expect(paletteHtml).not.toBe(snapshotHtml);
      expect(paletteData.publication.provenance.graphScopeFingerprint).toBe(
        snapshotData.publication.provenance.graphScopeFingerprint,
      );
      expect(paletteData.publication.provenance.rendererVersion).not.toBe(
        rendererVersion,
      );
      await writeFile(installedPalette, paletteBefore);

      const installedTreeRenderer = join(
        repository,
        "node_modules/@arcshape/cli/assets/archify/renderers/tree/render-tree.mjs",
      );
      const originalTreeRenderer = await readFile(
        installedTreeRenderer,
        "utf8",
      );
      expect(originalTreeRenderer.match(/margin:\s*32,/g)).toHaveLength(1);
      await writeFile(
        installedTreeRenderer,
        originalTreeRenderer.replace("margin: 32,", "margin: 48,"),
      );
      const changedAssetSnapshot = join(
        repository,
        "packed-architecture-renderer-change.html",
      );
      const changedAssetBuild = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "site",
          "build",
          "--docs",
          "docs/architecture",
          "--format",
          "snapshot",
          "--out",
          changedAssetSnapshot,
        ],
        { cwd: repository, timeout: 60_000 },
      );
      expect(changedAssetBuild.exitCode, changedAssetBuild.stderr).toBe(0);
      const changedAssetHtml = await readFile(changedAssetSnapshot, "utf8");
      const changedAssetData = JSON.parse(
        changedAssetHtml.match(
          /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
        )[1],
      );
      expect(changedAssetData.publication.provenance.rendererVersion).not.toBe(
        rendererVersion,
      );
      expect(changedAssetHtml).not.toBe(snapshotHtml);
      const treeUnit = Object.entries(snapshotData.units)
        .map(([key]) => readSnapshotUnitBody(snapshotHtml, snapshotData, key))
        .find((body) => body.includes("Capability decomposition"));
      const changedTreeUnit = Object.entries(changedAssetData.units)
        .map(([key]) =>
          readSnapshotUnitBody(changedAssetHtml, changedAssetData, key),
        )
        .find((body) => body.includes("Capability decomposition"));
      expect(treeUnit).toBeDefined();
      expect(changedTreeUnit).not.toBe(treeUnit);
      await writeFile(installedTreeRenderer, originalTreeRenderer);
      await writeFile(sectionReadme, originalSectionReadme);

      const queryRepository = join(sandbox, "native-query-repository");
      await mkdir(queryRepository, { recursive: true });
      await writeFile(
        join(queryRepository, "package.json"),
        JSON.stringify({ name: "native-query-repository", private: true }),
      );
      await symlink(
        join(repository, "node_modules"),
        join(queryRepository, "node_modules"),
        "dir",
      );
      expect(() =>
        createRequire(join(queryRepository, "package.json")).resolve(
          "@prodshape/cli",
        ),
      ).toThrow();
      const fCoreArtifacts = join(
        packageRoot,
        "src/templates/architecture/examples/f-core/artifacts",
      );
      const consumerArtifacts = join(
        queryRepository,
        "docs/architecture/f-core/artifacts",
      );
      await cp(fCoreArtifacts, consumerArtifacts, { recursive: true });
      const legacyDirectory = join(
        queryRepository,
        "docs/architecture/04-solution-strategy",
      );
      await mkdir(legacyDirectory, { recursive: true });
      await writeFile(
        join(legacyDirectory, "legacy.md"),
        "Legacy architecture note without typed metadata.\n",
      );
      const tooSmallList = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "artifacts",
          "list",
          "--format",
          "json",
          "--limit",
          "1",
          "--max-bytes",
          "1024",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(tooSmallList.exitCode, tooSmallList.stderr).toBe(1);
      const minimumList = JSON.parse(tooSmallList.stdout);
      expect(minimumList.diagnostics).toContainEqual(
        expect.objectContaining({ code: "BUDGET_TOO_SMALL" }),
      );
      expect(minimumList.requiredMinimum).toBeGreaterThan(1024);

      const list = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "artifacts",
          "list",
          "--format",
          "json",
          "--limit",
          "1",
          "--max-bytes",
          "2048",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(list.exitCode, list.stderr).toBe(0);
      expect(Buffer.byteLength(list.stdout, "utf8")).toBeLessThanOrEqual(2048);
      expect(JSON.parse(list.stdout)).toMatchObject({ hasMore: true });

      for (const command of ["graph", "context"]) {
        const selectedView = await runNpm(
          [
            "exec",
            "--offline",
            "--",
            "arcshape",
            command,
            "--id",
            "IF-RESERVE",
            "--view",
            "VIEW-structure",
            "--depth",
            "0",
            "--format",
            "json",
          ],
          { cwd: queryRepository, timeout: 30_000 },
        );
        expect(selectedView.exitCode, selectedView.stderr).toBe(0);
        const focused = JSON.parse(selectedView.stdout);
        expect(focused.coverage.view.id).toBe("arcshape:VIEW-structure");
        expect(focused.items).toHaveLength(1);
        expect(focused.items[0].inclusion.view).toBe("arcshape:VIEW-structure");
        if (command === "graph")
          expect(focused.items[0]).not.toHaveProperty("body");
        else {
          expect(focused.items[0].body).toContain("# Reserve a resource");
          expect(focused.coverage.reviewComplete).toBe(false);
        }
        expect(Buffer.byteLength(selectedView.stdout)).toBeLessThanOrEqual(
          16384,
        );
      }

      const decision = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "context",
          "--id",
          "IF-RESERVE",
          "--purpose",
          "decision",
          "--format",
          "json",
          "--max-bytes",
          "16384",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(decision.exitCode, decision.stderr).toBe(0);
      expect(Buffer.byteLength(decision.stdout, "utf8")).toBeLessThanOrEqual(
        16384,
      );
      const decisionContext = JSON.parse(decision.stdout);
      expect(decisionContext.items.map(({ id }) => id)).toContain(
        "arcshape:ADR-0002",
      );
      expect(decisionContext.items.map(({ id }) => id)).not.toContain(
        "arcshape:ADR-0001",
      );
      expect(decisionContext.coverage.reviewComplete).toBe(false);
      expect(decisionContext.coverage.unclassifiedSources).toContainEqual({
        path: "docs/architecture/04-solution-strategy/legacy.md",
        section: "04",
      });

      const importTrace = join(sandbox, "query-imports.log");
      const importLoader = join(sandbox, "query-import-loader.mjs");
      await writeFile(
        importLoader,
        'import { appendFile } from "node:fs/promises";\nexport async function resolve(specifier, context, nextResolve) { const result = await nextResolve(specifier, context); await appendFile(process.env.ARC_TRACE, `${specifier}\\n`); return result; }\n',
      );
      const shim = join(sandbox, "bin");
      await mkdir(shim, { recursive: true });
      const productShapeCalled = join(sandbox, "prodshape-called");
      const productShapeShim = join(shim, "prodshape");
      await writeFile(
        productShapeShim,
        `#!/bin/sh\nprintf called > '${productShapeCalled}'\nexit 91\n`,
      );
      await chmod(productShapeShim, 0o755);
      const queryImportTrace = await execFileAsync(
        process.execPath,
        [
          "--experimental-loader",
          importLoader,
          join(repository, "node_modules/@arcshape/cli/src/bin/arcshape.mjs"),
          "context",
          "--id",
          "IF-RESERVE",
          "--purpose",
          "decision",
          "--format",
          "json",
        ],
        {
          cwd: queryRepository,
          encoding: "utf8",
          timeout: 30_000,
          env: {
            ...process.env,
            ARC_TRACE: importTrace,
            PATH: `${shim}${process.platform === "win32" ? ";" : ":"}${process.env.PATH}`,
          },
        },
      );
      expect(JSON.parse(queryImportTrace.stdout).kind).toBe("context");
      const resolvedImports = await readFile(importTrace, "utf8");
      for (const unavailable of [
        "@prodshape/cli",
        "jsdom",
        "dompurify",
        "mermaid",
        "puppeteer",
      ])
        expect(resolvedImports.toLowerCase()).not.toContain(
          unavailable.toLowerCase(),
        );
      await expect(readFile(productShapeCalled, "utf8")).rejects.toMatchObject({
        code: "ENOENT",
      });

      const packedProviderRoot = join(sandbox, "packed-provider-repository");
      await mkdir(packedProviderRoot, { recursive: true });
      await writeFile(
        join(packedProviderRoot, "package.json"),
        JSON.stringify({ name: "packed-provider-repository", private: true }),
      );
      await symlink(
        join(repository, "node_modules"),
        join(packedProviderRoot, "node_modules"),
        "dir",
      );
      await mkdir(join(packedProviderRoot, "node_modules", "@prodshape"), {
        recursive: true,
      });
      await symlink(
        productShapePackageRoot,
        join(packedProviderRoot, "node_modules", "@prodshape", "cli"),
        "dir",
      );
      await cp(
        join(repositoryRoot, "docs/product/model"),
        join(packedProviderRoot, "custom/product/model"),
        { recursive: true },
      );
      await cp(
        join(repositoryRoot, "docs/architecture"),
        join(packedProviderRoot, "docs/architecture"),
        { recursive: true },
      );
      await cp(
        join(repositoryRoot, ".product"),
        join(packedProviderRoot, ".product"),
        { recursive: true },
      );
      const productConfig = await readFile(
        join(packedProviderRoot, ".product/config.yaml"),
        "utf8",
      );
      await writeFile(
        join(packedProviderRoot, ".product/config.yaml"),
        productConfig.replace(
          "product-root: docs/product",
          "product-root: custom/product",
        ),
      );
      await mkdir(join(packedProviderRoot, ".arcshape"), { recursive: true });
      await writeFile(
        join(packedProviderRoot, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
      );
      const packedConsumer = join(
        packedProviderRoot,
        "docs/architecture/01-introduction-and-goals/CTX-packed-product.md",
      );
      await mkdir(dirname(packedConsumer), { recursive: true });
      const inspect = await execFileAsync(
        process.execPath,
        [
          productShapeBin,
          "inspect",
          "FR-ARC42-DOCUMENTATION",
          "--format",
          "json",
        ],
        { cwd: packedProviderRoot, encoding: "utf8", timeout: 30_000 },
      );
      const productDigest = JSON.parse(inspect.stdout).digest;
      const cite = await execFileAsync(
        process.execPath,
        [
          productShapeBin,
          "cite",
          "--id",
          "FR-ARC42-DOCUMENTATION",
          "--digest",
          productDigest,
        ],
        { cwd: packedProviderRoot, encoding: "utf8", timeout: 30_000 },
      );
      await writeFile(
        packedConsumer,
        `---\nid: CTX-PACKED-PRODUCT\ntype: context-definition\ntitle: Packed product context\nsummary: Context emitted by the packed ArcShape CLI.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: FR-ARC42-DOCUMENTATION\n---\nThe packed consumer owns its architecture decision.\n\n${cite.stdout.trim()}\n`,
      );
      const packedProviderContext = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "context",
          "--id",
          "CTX-PACKED-PRODUCT",
          "--include-product",
          "--format",
          "json",
          "--max-bytes",
          "16384",
        ],
        { cwd: packedProviderRoot, timeout: 30_000 },
      );
      expect(packedProviderContext.exitCode, packedProviderContext.stderr).toBe(
        0,
      );
      expect(
        Buffer.byteLength(packedProviderContext.stdout, "utf8"),
      ).toBeLessThanOrEqual(16384);
      const packedContext = JSON.parse(packedProviderContext.stdout);
      expect(packedContext.productProvider).toMatchObject({
        state: "available",
        packageVersion: "0.26.0",
        operations: expect.arrayContaining([
          expect.objectContaining({
            operation: "context",
            availability: "available",
            process: expect.objectContaining({ exitCode: 0 }),
          }),
          expect.objectContaining({
            operation: "citations",
            availability: "available",
            process: expect.objectContaining({ exitCode: 0 }),
          }),
        ]),
      });
      expect(packedContext.requiredProductBindings[0].state).toBe(
        "current-by-pin",
      );
      expect(
        packedContext.items[0].productBindings[0].productContent.body,
      ).toContain("ArcShape must help maintainers");

      const packedPublicationOutput = join(
        packedProviderRoot,
        "packed-product-publication.html",
      );
      const packedPublication = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "site",
          "build",
          "--format",
          "snapshot",
          "--out",
          packedPublicationOutput,
          "--include-product",
        ],
        { cwd: packedProviderRoot, timeout: 60_000 },
      );
      expect(packedPublication.exitCode, packedPublication.stderr).toBe(0);
      const packedPublicationHtml = await readFile(
        packedPublicationOutput,
        "utf8",
      );
      const packedPublicationData = JSON.parse(
        /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
          packedPublicationHtml,
        )?.[1] ?? "{}",
      );
      expect(packedPublicationData.publication.productProvider).toMatchObject({
        requested: true,
        state: "available",
        packageVersion: "0.26.0",
        references: [
          expect.objectContaining({
            id: "productshape:FR-ARC42-DOCUMENTATION",
            availability: "available",
            referenceState: "current",
            consumers: [
              expect.objectContaining({
                source:
                  "docs/architecture/01-introduction-and-goals/CTX-packed-product.md",
                pinState: "current",
              }),
            ],
          }),
        ],
      });
      expect(packedPublicationHtml).not.toContain(
        "ArcShape must help maintainers",
      );

      const bulk = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "graph",
          "--bulk",
          "--format",
          "json",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(bulk.exitCode, bulk.stderr).toBe(0);
      expect(JSON.parse(bulk.stdout).items.every((item) => !item.body)).toBe(
        true,
      );

      const shown = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "artifacts",
          "show",
          "ADR-0002",
          "--format",
          "json",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(shown.exitCode, shown.stderr).toBe(0);
      expect(JSON.parse(shown.stdout).items[0].id).toBe("arcshape:ADR-0002");

      const graph = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "graph",
          "--id",
          "IF-RESERVE",
          "--relation",
          "applies-to",
          "--direction",
          "incoming",
          "--depth",
          "2",
          "--format",
          "json",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(graph.exitCode, graph.stderr).toBe(0);
      expect(JSON.parse(graph.stdout).items.map(({ id }) => id)).toContain(
        "arcshape:IF-RESERVE",
      );

      const impact = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "impact",
          "--id",
          "IF-RESERVE",
          "--depth",
          "0",
          "--format",
          "json",
          "--max-bytes",
          "16384",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(impact.exitCode, impact.stderr).toBe(0);
      expect(Buffer.byteLength(impact.stdout, "utf8")).toBeLessThanOrEqual(
        16384,
      );
      expect(JSON.parse(impact.stdout)).toMatchObject({
        schema: "arcshape/impact-v1",
        request: { id: "arcshape:IF-RESERVE", direction: "incoming" },
      });

      const unknown = await runNpm(
        ["exec", "--offline", "--", "arcshape", "context", "--id", "missing"],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(unknown.exitCode).toBe(1);
      const malformed = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "graph",
          "--id",
          "IF-RESERVE",
          "--depth",
          "-1",
        ],
        { cwd: queryRepository, timeout: 30_000 },
      );
      expect(malformed.exitCode).toBe(2);

      const installedCapabilities = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "agents",
          "install",
          "--target",
          repository,
          "--providers",
          JSON.parse(
            await readFile(
              join(packageRoot, "assets/capabilities/providers.json"),
              "utf8",
            ),
          )
            .providers.map(({ id }) => id)
            .join(","),
          "--yes",
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(installedCapabilities.exitCode).toBe(0);
      await expect(
        readFile(
          join(repository, ".agents/skills/arc-architecture/SKILL.md"),
          "utf8",
        ),
      ).resolves.toContain("# ArcShape architecture workflow");
      const installedProviderRoots = [".agents", ".claude"];
      for (const providerRoot of installedProviderRoots) {
        for (const capability of [
          "arc-architecture",
          "arc-adr",
          "arc-c4",
          "arc-docs-sync",
        ]) {
          const entryPath = join(
            repository,
            providerRoot,
            "skills",
            capability,
            "SKILL.md",
          );
          const entry = await readFile(entryPath, "utf8");
          expect(Buffer.byteLength(entry, "utf8")).toBeLessThanOrEqual(4096);
          for (const [, reference] of entry.matchAll(/\]\(([^)#]+\.md)\)/g)) {
            expect(reference).not.toMatch(/^https?:/);
            await expect(
              readFile(join(dirname(entryPath), reference), "utf8"),
            ).resolves.toContain("---");
          }
        }
      }
      await expect(
        readFile(
          join(
            repository,
            ".agents/skills/arc-architecture/references/arc42/01-introduction-and-goals/README.md",
          ),
          "utf8",
        ),
      ).resolves.toContain("# 1. Introduction and Goals");
      await expect(
        readFile(
          join(
            repository,
            ".claude/skills/arc-architecture/references/arc42/12-glossary/README.md",
          ),
          "utf8",
        ),
      ).resolves.toContain("# 12. Glossary");
      await expect(
        readFile(
          join(
            repository,
            ".agents/skills/arc-architecture/references/arc42/01-introduction-and-goals/tips/tip-1-1-give-a-compact-summary-of-requirements-and-driving-forces.md",
          ),
          "utf8",
        ),
      ).resolves.toContain("source_revision:");
      await expect(
        readFile(
          join(
            repository,
            ".claude/skills/arc-architecture/references/arc42/01-introduction-and-goals/examples/example-overview-example-htmlsc-1.md",
          ),
          "utf8",
        ),
      ).resolves.toContain("Illustrative example");
      await expect(
        readFile(
          join(
            repository,
            ".claude/skills/arc-architecture/references/arc42/01-introduction-and-goals/examples/example-overview-example-htmlsc-1.md",
          ),
          "utf8",
        ),
      ).resolves.toContain(
        "https://docs.arc42.org/assets/images/examples/htmlsc/1-1-overview.png",
      );
      for (const providerRoot of [".agents", ".claude"]) {
        await expect(
          readFile(
            join(
              repository,
              providerRoot,
              "skills/arc-adr/references/template.md",
            ),
            "utf8",
          ),
        ).resolves.toContain("id: ADR-NNNN");
      }
      await expect(
        readFile(join(repository, ".claude/skills/arc-c4/SKILL.md"), "utf8"),
      ).resolves.toContain("name: arc-c4");

      for (const providerRoot of [".agents", ".claude"]) {
        const installedRoot = join(
          repository,
          providerRoot,
          "skills/arc-architecture/references/arc42",
        );
        const installedFiles = await listFilesRecursively(installedRoot);
        expect(
          installedFiles.filter((path) =>
            /^\d{2}-[^/]+\/tips\/tip-[^/]+\.md$/.test(path),
          ),
          `${providerRoot} installed tip files`,
        ).toHaveLength(145);
        expect(
          installedFiles.filter((path) =>
            /^\d{2}-[^/]+\/examples\/example-[^/]+\.md$/.test(path),
          ),
          `${providerRoot} installed example files`,
        ).toHaveLength(35);
      }

      const repeated = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "init",
          "--target",
          repository,
          "--no-agents",
          "--yes",
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(repeated.exitCode, `${repeated.stderr}\n${repeated.stdout}`).toBe(
        0,
      );
      expect(repeated.stdout).toContain("unchanged");

      const authored = "Maintainer-authored architecture index\n";
      const nativeSource = await readFile(
        new URL("./fixtures/native-diagrams/sequence.json", import.meta.url),
        "utf8",
      );
      const runtimePath = join(
        repository,
        "docs/architecture/06-runtime-view/README.md",
      );
      const runtimeMarkdown =
        (await readFile(runtimePath, "utf8")) +
        "\n```archify\n" +
        nativeSource +
        "\n```\n\n```mermaid\nflowchart LR\naccTitle: Packed consumer flow\nA[Start] --> B[Done]\n```\n\n" +
        "![Native preview](./diagrams/native.png)\n<!-- arcshape-diagram-source: ./diagrams/native.json -->\n";
      await writeFile(runtimePath, runtimeMarkdown);
      const previewDirectory = join(
        repository,
        "docs/architecture/06-runtime-view/diagrams",
      );
      await mkdir(previewDirectory);
      await writeFile(join(previewDirectory, "native.json"), nativeSource);
      for (const extra of [[], ["--check"]]) {
        const previews = await runNpm(
          [
            "exec",
            "--offline",
            "--",
            "arcshape",
            "site",
            extra.length ? "previews" : "diagrams",
            ...extra,
          ],
          { cwd: repository, timeout: 60000 },
        );
        expect(previews.exitCode, previews.stderr).toBe(0);
      }
      expect(
        await readFile(join(previewDirectory, "native.md"), "utf8"),
      ).toMatch(/^```mermaid\n/);
      expect(
        (await readFile(join(previewDirectory, "native.png")))
          .subarray(0, 8)
          .toString("hex"),
      ).toBe("89504e470d0a1a0a");
      const expectPublishedMermaid = (body) => {
        expect(body).toContain('<figure class="diagram">');
        expect(body).toContain("Packed consumer flow");
        expect(body).not.toContain("flowchart LR");
      };
      // Explicit Mermaid mode proves coexistence with the Archify fence below.
      for (const format of ["snapshot", "interactive"]) {
        const out = join(
          repository,
          format === "snapshot" ? "snapshot.html" : "interactive",
        );
        const built = await runNpm(
          [
            "exec",
            "--offline",
            "--",
            "arcshape",
            "site",
            "build",
            "--format",
            format,
            "--out",
            out,
            "--diagram-engine",
            "mermaid",
          ],
          { cwd: repository, timeout: 60000 },
        );
        expect(built.exitCode, built.stderr).toBe(0);
        expect(await readFile(runtimePath, "utf8")).toBe(runtimeMarkdown);
        const publishedHtml = await readFile(
          format === "snapshot" ? out : join(out, "index.html"),
          "utf8",
        );
        if (format === "snapshot") {
          expect(publishedHtml).toContain("Confirmar una reserva");
          expect(publishedHtml).toContain("native-diagram");
          const publicationData = JSON.parse(
            /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
              publishedHtml,
            )?.[1] ?? "{}",
          );
          expect(publicationData.publication.nodes.map(({ id }) => id)).toEqual(
            ["arcshape:IF-PACKED"],
          );
          expect(publicationData.publication.edges).toEqual([]);
          const runtimeUnit = publicationData.publication.units.find(
            (unit) =>
              unit.source === "docs/architecture/06-runtime-view/README.md",
          );
          expect(runtimeUnit).toBeDefined();
          const runtimeRange = publicationData.units[runtimeUnit.key];
          expect(runtimeRange).toMatchObject({
            key: runtimeUnit.key,
            digest: runtimeUnit.digest,
          });
          expectPublishedMermaid(
            readSnapshotUnitBody(
              publishedHtml,
              publicationData,
              runtimeUnit.key,
            ),
          );
          expect(publicationData.publication.productProvider).toMatchObject({
            requested: false,
            state: "not-requested",
          });
        } else {
          expect(publishedHtml).not.toContain("Confirmar una reserva");
          const publication = JSON.parse(
            await readFile(join(out, "publication.json"), "utf8"),
          );
          expect(publication.nodes.map(({ id }) => id)).toEqual([
            "arcshape:IF-PACKED",
          ]);
          expect(publication.edges).toEqual([]);
          const runtimeUnit = publication.units.find((unit) =>
            unit.source.endsWith("/06-runtime-view/README.md"),
          );
          expect(runtimeUnit).toBeDefined();
          expect(publishedHtml).toContain(
            `fallback/units/${runtimeUnit.key}.html`,
          );
          const resource = await readFile(
            join(out, publication.resources[runtimeUnit.key]),
            "utf8",
          );
          expect(publication.resources[runtimeUnit.key]).toBe(
            `units/${runtimeUnit.key}.js`,
          );
          const resourcePrefix = `window.arcshapePublicationUnits.register(${JSON.stringify(runtimeUnit.key)},`;
          expect(resource.startsWith(resourcePrefix)).toBe(true);
          expect(resource.endsWith(");\n")).toBe(true);
          const resourcePayload = JSON.parse(
            resource.slice(resourcePrefix.length, -3),
          );
          expect(resourcePayload).toMatchObject({
            key: runtimeUnit.key,
            digest: runtimeUnit.digest,
          });
          const fallback = await readFile(
            join(out, "fallback", "units", `${runtimeUnit.key}.html`),
            "utf8",
          );
          expectPublishedMermaid(resourcePayload.html);
          for (const body of [resource, fallback]) {
            expect(body).toContain("Confirmar una reserva");
            expect(body).toContain("native-diagram");
          }
          expectPublishedMermaid(fallback);
        }
      }
      expect(
        await readFile(
          join(
            repository,
            ".agents/skills/arc-architecture/references/diagrams/examples/sequence.json",
          ),
          "utf8",
        ),
      ).toBe(nativeSource);
      const architectureReadme = join(
        repository,
        "docs/architecture/README.md",
      );
      await writeFile(architectureReadme, authored);
      const conflict = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "init",
          "--target",
          repository,
          "--no-agents",
          "--yes",
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(conflict.exitCode).toBe(1);
      expect(conflict.stderr).toContain(
        "file already exists with different content",
      );
      expect(await readFile(architectureReadme, "utf8")).toBe(authored);

      await writeFile(join(repository, ".gitignore"), "services/web/dist/\n");
      await mkdir(join(repository, "services/web/dist"), { recursive: true });
      await writeFile(
        join(repository, "services/web/dist/bundle.js"),
        "generated bundle\n",
      );
      const session = await runNpm(
        [
          "exec",
          "--offline",
          "--",
          "arcshape",
          "session",
          "start",
          "--id",
          "packed-ignore",
          "--target",
          repository,
        ],
        { cwd: repository, timeout: 30_000 },
      );
      expect(session.exitCode).toBe(0);
      const sessionState = JSON.parse(
        await readFile(
          join(repository, ".arcshape/sessions/packed-ignore/session.json"),
          "utf8",
        ),
      );
      const inventoriedPaths = sessionState.evidence.map((item) => item.path);
      expect(inventoriedPaths).toContain(".gitignore");
      expect(inventoriedPaths).toContain("README.md");
      expect(inventoriedPaths).not.toContain("services/web/dist/bundle.js");
    },
    240_000,
  );
});

async function runNpm(args, options) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli)
    throw new Error(
      "npm_execpath is unavailable; run this smoke test with npm test",
    );
  try {
    const result = await execFileAsync(process.execPath, [npmCli, ...args], {
      cwd: options.cwd,
      encoding: "utf8",
      timeout: options.timeout,
      maxBuffer: 16 * 1024 * 1024,
    });
    return { exitCode: 0, ...result };
  } catch (error) {
    if (typeof error.code === "number")
      return {
        exitCode: error.code,
        stdout: error.stdout,
        stderr: error.stderr,
      };
    throw error;
  }
}

async function listFilesRecursively(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory())
        return listFilesRecursively(join(directory, entry.name), relativePath);
      return [relativePath];
    }),
  );
  return nested.flat();
}
