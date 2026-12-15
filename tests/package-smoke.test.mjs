import { execFile } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
  realpath,
} from "node:fs/promises";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../packages/cli",
);
const temporaryDirectories = [];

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
        ].sort(),
      );
      const packageFileList = packageMetadata.files.map(({ path }) => path);
      // Offline renderer assets and packaged architecture guidance share this explicit budget.
      expect(packageFileList.length).toBeLessThan(420);
      expect(packageMetadata.unpackedSize).toBeLessThan(4_500_000);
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
          "for (const path of ['@arcshape/cli/architecture-artifacts', '@arcshape/cli/architecture-artifacts/registry', '@arcshape/cli/architecture-artifacts/citations', '@arcshape/cli/architecture-artifacts/schemas/v1/artifact.schema.json', '@arcshape/cli/architecture-artifacts/schemas/v1/project.schema.json', '@arcshape/cli/architecture-artifacts/citations/digest-v1', '@arcshape/cli/architecture-artifacts/evidence/digest', '@arcshape/cli/src/bin/validate.mjs', '@arcshape/cli/package.json']) console.log(import.meta.resolve(path))",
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
        "architecture-artifacts/evidence/digest.mjs",
      );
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
const citationsApi = await import("@arcshape/cli/architecture-artifacts/citations");
const graphResult = await graphApi.loadFreshArchitectureGraph(process.cwd());
const citationsResult = await citationsApi.verifyArchitectureCitations({ root: process.cwd() });
const artifact = { id: "BLK-packed", type: "building-block", title: "Packed block", summary: "Packed API", "arc42-section": "05", status: "current", responsibility: "Stores records.", evidence: [{ path: "src/storage.ts", digest: evidenceDigest.digestEvidenceBytes(new Uint8Array([0, 255])) }] };
if (metadata.name !== "@arcshape/cli" || typeof validate.runValidate !== "function") process.exit(1);
if (!registry.ARTIFACT_TYPES[artifact.type] || !artifactSchema.default.properties.evidence || !projectSchema.default.properties.schema || !projectSchema.default.properties['section-profile']) process.exit(2);
if (api.validateArtifact(artifact).length !== 0 || !/^sha256:[0-9a-f]{64}$/.test(evidenceDigest.digestEvidenceBytes(new Uint8Array()))) process.exit(3);
if (api.validateLegacyArtifact({ ...artifact, status: "Accepted" }).length !== 0) process.exit(4);
if (citationDigest.computeArchitectureDigestV1(new Uint8Array()).length !== 74) process.exit(5);
const coverage = api.sectionCoverageFor({ schema: "arcshape/v1", "section-profile": ["05", "01"] }, ["12", "05"]);
if (coverage.profileSource !== "declared" || coverage.expectedSections.join(",") !== "01,05" || coverage.unlistedSections.join(",") !== "12") process.exit(6);
if (!graphResult.graph || graphResult.graph.nodes.length !== 0 || graphResult.diagnostics.length !== 0 || graphResult.source !== "memory") process.exit(7);
if (citationsResult.schema !== "arcshape/citations-v1" || citationsResult.exitCode !== 0 || !citationsResult.coverage.empty || citationsApi.parseArchitectureCitations("plain text").length !== 0) process.exit(8);`,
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

      await writeFile(
        join(
          repository,
          "docs/architecture/01-introduction-and-goals/IF-PACKED.md",
        ),
        `---\nid: IF-PACKED\ntype: context-definition\ntitle: Packed target\nsummary: Packed target summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Packed target definition\n---\nPacked content.\n`,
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
          "codex,claude",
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
      ).resolves.toContain("ArcShape architecture documentation");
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
      expect(repeated.exitCode).toBe(0);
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
          ],
          { cwd: repository, timeout: 60000 },
        );
        expect(built.exitCode, built.stderr).toBe(0);
        expect(await readFile(runtimePath, "utf8")).toBe(runtimeMarkdown);
        expect(
          await readFile(
            format === "snapshot" ? out : join(out, "index.html"),
            "utf8",
          ),
        ).toContain("Confirmar una reserva");
        expect(
          await readFile(
            format === "snapshot" ? out : join(out, "index.html"),
            "utf8",
          ),
        ).toContain("native-diagram");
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
