import { execFile } from "node:child_process";
import { createServer } from "node:https";
import {
  access,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../packages/cli",
);
const temporaryDirectories = [];
const activeServers = [];

afterEach(async () => {
  await Promise.all(activeServers.splice(0).map(closeServer));
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("packed export compatibility", () => {
  it("preserves legacy, mixed and F-CORE sources in local vaults and mocked Confluence", async () => {
    const npmCli = process.env.npm_execpath;
    expect(npmCli, "run this test with npm test").toBeTruthy();

    const sandbox = await mkdtemp(join(tmpdir(), "arcshape-141-packed-"));
    temporaryDirectories.push(sandbox);
    const tarballs = join(sandbox, "tarballs");
    const adopter = join(sandbox, "adopter");
    const tlsDirectory = join(sandbox, "mock-confluence-tls");
    await mkdir(tarballs, { recursive: true });
    await mkdir(adopter, { recursive: true });
    await mkdir(tlsDirectory, { recursive: true });
    const tls = await createMockTlsFixtures(tlsDirectory);
    const packed = await execFileAsync(
      process.execPath,
      [
        npmCli,
        "pack",
        "--json",
        "--silent",
        "--ignore-scripts",
        "--pack-destination",
        tarballs,
      ],
      { cwd: packageRoot, encoding: "utf8", timeout: 120_000 },
    );
    const packRecord = JSON.parse(packed.stdout)[0];
    expect(packRecord.name).toBe("@arcshape/cli");
    expect(packRecord.shasum).toMatch(/^[a-f\d]{40}$/);
    const tarballName = packRecord.filename;
    const tarballPath = join(tarballs, tarballName);
    const adopterPackage = JSON.parse(
      await readFile(join(packageRoot, "package.json"), "utf8"),
    );
    await prepareOfflineAdopter(
      adopter,
      tarballPath,
      packRecord,
      adopterPackage,
    );
    await execFileAsync(
      process.execPath,
      [
        npmCli,
        "ci",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
        "--offline",
      ],
      { cwd: adopter, encoding: "utf8", timeout: 120_000 },
    );
    const packageDirectory = join(adopter, "node_modules/@arcshape/cli");
    await expect(
      lstat(join(adopter, "node_modules/@prodshape/cli")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    const installedPackage = JSON.parse(
      await readFile(join(packageDirectory, "package.json"), "utf8"),
    );
    expect(installedPackage.name).toBe("@arcshape/cli");
    expect(installedPackage.version).toBe(
      JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"))
        .version,
    );
    expect((await lstat(join(adopter, "node_modules"))).isSymbolicLink()).toBe(
      false,
    );
    const publicBinShim = join(
      adopter,
      "node_modules/.bin",
      process.platform === "win32" ? "arcshape.cmd" : "arcshape",
    );
    await access(publicBinShim);
    const publicBin = join(packageDirectory, installedPackage.bin.arcshape);
    const endpoint = await startMockConfluence(tls);

    for (const shape of ["F-LEGACY", "F-MIXED", "F-CORE"]) {
      const fixture = join(sandbox, shape.toLowerCase());
      await seedFixture(fixture, shape);
      const pageId = `page-${shape.toLowerCase()}`;
      const backupPath = join(
        fixture,
        ".arcshape/confluence-sync",
        `${pageId}.json.backup`,
      );
      await mkdir(dirname(backupPath), { recursive: true });
      await writeFile(
        backupPath,
        "Existing local backup remains owned by its user.\n",
      );
      const architecture = join(fixture, "docs/architecture");
      const consumerPath = join(fixture, "docs/consumer-notes/decision.md");
      await mkdir(dirname(consumerPath), { recursive: true });
      await writeFile(
        consumerPath,
        "# Consumer decision note\n\nconsumer-body-secret\n",
      );
      const consumerBytes = await readFile(consumerPath);
      const sourceFiles = await markdownFiles(architecture);
      const sourceBytes = new Map(
        await Promise.all(
          sourceFiles.map(async (path) => [
            path,
            await readFile(join(architecture, path)),
          ]),
        ),
      );
      const assertArchitectureUnchanged = async (after) => {
        const currentFiles = await markdownFiles(architecture);
        expect(
          currentFiles,
          `${shape} architecture inventory ${after}`,
        ).toEqual(sourceFiles);
        for (const source of sourceFiles) {
          expect(
            await readFile(join(architecture, source)),
            `${shape} source bytes ${after}: ${source}`,
          ).toEqual(sourceBytes.get(source));
        }
        expect(await readFile(consumerPath)).toEqual(consumerBytes);
      };

      const vault = join(fixture, "vault");
      await mkdir(vault);
      const initialInventory = await byteInventory(fixture);
      expect(
        initialInventory.has(`.arcshape/confluence-sync/${pageId}.json.backup`),
      ).toBe(true);
      const dryRun = await runInstalledCli(publicBin, fixture, [
        "sync",
        "obsidian",
        "--vault",
        vault,
        "--dry-run",
      ]);
      expect(dryRun.exitCode, `${shape} Obsidian dry run`).toBe(0);
      const plannedVault = JSON.parse(dryRun.stdout);
      expect(plannedVault.action).toBe("dry-run");
      expect(plannedVault.created.length).toBeGreaterThan(0);
      await expectByteInventory(fixture, initialInventory);

      const obsidian = await runInstalledCli(publicBin, fixture, [
        "sync",
        "obsidian",
        "--vault",
        vault,
      ]);
      expect(obsidian.exitCode, `${shape} Obsidian sync`).toBe(0);
      const obsidianResult = JSON.parse(obsidian.stdout);
      expect(obsidianResult.created.length).toBeGreaterThan(0);
      const vaultTarget = join(vault, "Architecture", shape.toLowerCase());
      const copiedReadme = await readFile(join(vaultTarget, "README.md"));
      expect(copiedReadme).toEqual(sourceBytes.get("README.md"));
      const copiedManifest = JSON.parse(
        await readFile(join(vaultTarget, ".arcshape-sync.json"), "utf8"),
      );
      expect(copiedManifest.version).toBe(1);
      expect(copiedManifest.provenance.version).toBe(1);
      for (const source of Object.keys(copiedManifest.files)) {
        const bytes = sourceBytes.get(source);
        if (!bytes) continue;
        expect(
          await readFile(join(vaultTarget, source)),
          `${shape} exact vault copy: ${source}`,
        ).toEqual(bytes);
      }
      await assertArchitectureUnchanged("after Obsidian sync");
      const vaultRepresentation = (await textFiles(vaultTarget)).join("\n");
      expect(vaultRepresentation).toContain("ArcShape export provenance");
      expect(vaultRepresentation).toContain("it does not report approval");
      expect(vaultRepresentation).toContain("unchecked");
      expect(vaultRepresentation).not.toContain("consumer-body-secret");
      expect(vaultRepresentation).not.toContain("docs/consumer-notes");
      await expectByteInventory(fixture, initialInventory, ["vault/"]);

      const confluenceDryRun = await runInstalledCli(
        publicBin,
        fixture,
        [
          "sync",
          "confluence",
          "--base-url",
          endpoint.baseUrl,
          "--page-id",
          pageId,
          "--dry-run",
        ],
        confluenceEnvironment(tls.certificatePath),
      );
      expect(confluenceDryRun.exitCode, `${shape} Confluence dry run`).toBe(0);
      expect(JSON.parse(confluenceDryRun.stdout).action).toBe("dry-run-update");
      await expectByteInventory(fixture, initialInventory, ["vault/"]);

      const confluence = await runInstalledCli(
        publicBin,
        fixture,
        [
          "sync",
          "confluence",
          "--base-url",
          endpoint.baseUrl,
          "--page-id",
          pageId,
        ],
        confluenceEnvironment(tls.certificatePath),
      );
      expect(confluence.exitCode, `${shape} mocked Confluence sync`).toBe(0);
      const confluenceResult = JSON.parse(confluence.stdout);
      expect(confluenceResult.action).toBe("updated");
      expect(confluenceResult.contentBytes).toBeGreaterThan(0);
      const html = endpoint.pages.get(pageId).body.storage.value;
      expect(html).toContain("ArcShape source provenance");
      expect(html).toContain("docs/architecture/README.md");
      expect(html).toContain("unchecked");
      expect(html).toContain("it does not report approval");
      expect(html).not.toContain("<script");
      expect(html).not.toContain("consumer-body-secret");
      expect(html).not.toContain("docs/consumer-notes");
      if (shape === "F-LEGACY") {
        expect(html).toContain("Legacy architecture narrative");
        expect(html).toContain("ADR-0042-preserved.md");
      } else {
        expect(html).toContain("Reserve a resource");
        expect(html).toContain("ADR-0002");
        expect(html).toContain("Fixture Mermaid");
      }
      await assertArchitectureUnchanged("after mocked Confluence sync");
      await expectByteInventory(fixture, initialInventory, [
        "vault/",
        `.arcshape/confluence-sync/${pageId}.json`,
      ]);
      expect(
        endpoint.requests.filter((request) => request.pageId === pageId),
      ).toEqual([
        expect.objectContaining({
          method: "GET",
          path: `/wiki/api/v2/pages/${pageId}`,
        }),
        expect.objectContaining({
          method: "GET",
          path: `/wiki/api/v2/pages/${pageId}`,
        }),
        expect.objectContaining({
          method: "PUT",
          path: `/wiki/api/v2/pages/${pageId}`,
        }),
        expect.objectContaining({
          method: "GET",
          path: `/wiki/api/v2/pages/${pageId}`,
        }),
      ]);
    }
  }, 120_000);
});

async function runInstalledCli(publicBin, cwd, args, extraEnvironment = {}) {
  try {
    const result = await execFileAsync(process.execPath, [publicBin, ...args], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, ...extraEnvironment },
      timeout: 45_000,
    });
    return { ...result, exitCode: 0 };
  } catch (error) {
    return {
      exitCode: error.code ?? error.signal,
      stdout: error.stdout ?? "",
      stderr: error.stderr ?? "",
    };
  }
}

async function prepareOfflineAdopter(adopter, tarballPath, packRecord, pkg) {
  const packageName = "arcshape-packed-adopter";
  const tarballSpecifier = `file:${relative(adopter, tarballPath)
    .split(sep)
    .join("/")}`;
  const repositoryRoot = join(packageRoot, "../..");
  const rootPackage = JSON.parse(
    await readFile(join(repositoryRoot, "package.json"), "utf8"),
  );
  const lock = JSON.parse(
    await readFile(join(repositoryRoot, "package-lock.json"), "utf8"),
  );
  const peerCacheRecords = JSON.parse(
    await readFile(
      join(
        repositoryRoot,
        "tests/fixtures/export-compatibility/offline-peer-cache-records.json",
      ),
      "utf8",
    ),
  );
  const peerCachePath = "node_modules/tailwindcss";
  const rootIntegrityByPath = Object.fromEntries(
    Object.entries(lock.packages)
      .filter(([, record]) => record.integrity)
      .map(([path, record]) => [path, record.integrity]),
  );
  lock.packages = Object.fromEntries(
    Object.entries(lock.packages).filter(([, record]) => !record.dev),
  );
  const adopterManifest = {
    name: packageName,
    version: "1.0.0",
    private: true,
    dependencies: { [pkg.name]: tarballSpecifier },
    overrides: rootPackage.overrides,
  };
  await writeFile(
    join(adopter, "package.json"),
    `${JSON.stringify(adopterManifest, null, 2)}\n`,
  );

  // Reuse the repository's exact dependency closure and intentional overrides.
  lock.name = packageName;
  lock.packages[""] = adopterManifest;
  delete lock.packages["packages/cli"];
  lock.packages[`node_modules/${pkg.name}`] = {
    version: pkg.version,
    resolved: tarballSpecifier,
    integrity: packRecord.integrity,
    dependencies: pkg.dependencies,
    bin: pkg.bin,
    engines: pkg.engines,
  };
  lock.packages[peerCachePath] = peerCacheRecords.tailwindcss;
  for (const [path, record] of Object.entries(lock.packages)) {
    if (!record.integrity || path === `node_modules/${pkg.name}`) continue;
    if (path === peerCachePath) {
      expect(record.integrity).toBe(peerCacheRecords.tailwindcss.integrity);
      continue;
    }
    expect(record.integrity, `cached package integrity: ${path}`).toBe(
      rootIntegrityByPath[path],
    );
  }
  await writeFile(
    join(adopter, "package-lock.json"),
    `${JSON.stringify(lock, null, 2)}\n`,
  );
}

function confluenceEnvironment(certificatePath) {
  return {
    CONFLUENCE_EMAIL: "fixture@example.invalid",
    CONFLUENCE_API_TOKEN: "local-test-token",
    NODE_EXTRA_CA_CERTS: certificatePath,
  };
}

async function createMockTlsFixtures(directory) {
  const openssl = await findOpenSsl();
  const configPath = join(directory, "openssl.cnf");
  const certificatePath = join(directory, "localhost.crt");
  const keyPath = join(directory, "localhost.key");
  await writeFile(
    configPath,
    [
      "[req]",
      "prompt = no",
      "distinguished_name = subject",
      "x509_extensions = server_extensions",
      "[subject]",
      "CN = localhost",
      "[server_extensions]",
      "basicConstraints = critical,CA:TRUE",
      "keyUsage = critical,digitalSignature,keyEncipherment,keyCertSign",
      "subjectAltName = @subject_alt_names",
      "[subject_alt_names]",
      "DNS.1 = localhost",
      "IP.1 = 127.0.0.1",
      "",
    ].join("\n"),
  );
  await execFileAsync(
    openssl,
    [
      "req",
      "-batch",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-sha256",
      "-days",
      "1",
      "-config",
      configPath,
      "-keyout",
      keyPath,
      "-out",
      certificatePath,
    ],
    { encoding: "utf8", timeout: 30_000 },
  );
  return { certificatePath, keyPath };
}

async function findOpenSsl() {
  const candidates = ["openssl"];
  if (process.platform === "win32") {
    for (const root of [
      process.env.ProgramFiles,
      process.env["ProgramFiles(x86)"],
      process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Programs"),
    ]) {
      if (root) candidates.push(join(root, "Git", "usr", "bin", "openssl.exe"));
    }
  }
  for (const candidate of candidates) {
    try {
      await execFileAsync(candidate, ["version"], {
        encoding: "utf8",
        timeout: 5_000,
      });
      return candidate;
    } catch {
      // Try the next standard executable location without exposing command output.
    }
  }
  throw new Error(
    "OpenSSL is required to create an ephemeral certificate for the local HTTPS fixture.",
  );
}

async function startMockConfluence(tls) {
  const pages = new Map();
  const requests = [];
  const server = createServer(
    {
      cert: await readFile(tls.certificatePath),
      key: await readFile(tls.keyPath),
    },
    async (request, response) => {
      const path = new URL(request.url, `https://${request.headers.host}`)
        .pathname;
      const pageId = decodeURIComponent(path.split("/").at(-1));
      requests.push({ method: request.method, pageId, path });
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      let page = pages.get(pageId) ?? {
        id: pageId,
        title: `Fixture ${pageId}`,
        status: "current",
        version: { number: 1 },
        body: { storage: { value: "<p></p>" } },
      };
      if (request.method === "PUT") {
        const update = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        page = {
          ...page,
          version: { number: update.version.number },
          body: { storage: { value: update.body.value } },
        };
        pages.set(pageId, page);
      } else if (request.method !== "GET") {
        response.writeHead(405);
        response.end();
        return;
      }
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify(page));
    },
  );
  activeServers.push(server);
  await new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  const address = server.address();
  return {
    pages,
    requests,
    baseUrl: `https://127.0.0.1:${address.port}/wiki`,
  };
}

function closeServer(server) {
  return new Promise((resolveClose, rejectClose) => {
    server.close((error) => (error ? rejectClose(error) : resolveClose()));
    server.closeAllConnections();
  });
}

async function byteInventory(root, excludedPaths = []) {
  const excluded = excludedPaths.map((path) => path.replaceAll("\\", "/"));
  const result = new Map();
  async function visit(directory, prefix = "") {
    const entries = await readdir(join(directory, prefix), {
      withFileTypes: true,
    });
    await Promise.all(
      entries.map(async (entry) => {
        const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (
          excluded.some((path) => {
            const normalizedPath = path.replace(/\/$/, "");
            return (
              relativePath === normalizedPath ||
              (path.endsWith("/") && relativePath.startsWith(path))
            );
          })
        )
          return;
        if (entry.isDirectory()) await visit(directory, relativePath);
        else
          result.set(
            relativePath,
            await readFile(join(directory, relativePath)),
          );
      }),
    );
  }
  await visit(root);
  return new Map(
    [...result].sort(([left], [right]) => left.localeCompare(right)),
  );
}

async function expectByteInventory(root, expected, excludedPaths = []) {
  const actual = await byteInventory(root, excludedPaths);
  expect([...actual.keys()]).toEqual([...expected.keys()]);
  for (const [path, content] of expected)
    expect(actual.get(path), `unchanged adopter bytes: ${path}`).toEqual(
      content,
    );
}

async function seedFixture(root, shape) {
  const docs = join(root, "docs/architecture");
  await mkdir(docs, { recursive: true });
  await mkdir(join(root, ".arcshape"), { recursive: true });
  if (shape === "F-LEGACY") {
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01", "09"]\n',
    );
    await writeFile(
      join(docs, "README.md"),
      "# Legacy architecture\n\n[Decision](09-architecture-decisions/ADR-0042-preserved.md)\n",
    );
    await writeSection(
      docs,
      "01",
      "Introduction and Goals",
      "Legacy architecture narrative.",
    );
    await writeSection(
      docs,
      "09",
      "Architecture Decisions",
      "Legacy decision collection.",
    );
    await writeFile(
      join(docs, "09-architecture-decisions/ADR-0042-preserved.md"),
      "# ADR 0042: Preserve the route\n\nStatus: Accepted\n\nThe authored decision remains unchanged.\n",
    );
    return;
  }

  await writeFile(
    join(root, ".arcshape/config.yaml"),
    `schema: arcshape/v1\nsection-profile: [${Array.from({ length: 12 }, (_, index) => `"${String(index + 1).padStart(2, "0")}"`).join(", ")}]\n`,
  );
  await writeFile(
    join(docs, "README.md"),
    `# ${shape}\n\nCanonical architecture fixture.\n`,
  );
  const sectionDirectories = new Map();
  for (let index = 1; index <= 12; index += 1) {
    const number = String(index).padStart(2, "0");
    const directory = join(docs, `${number}-section-${number}`);
    await writeSection(
      docs,
      number,
      `Section ${number}`,
      `Fixture section ${number}.`,
    );
    sectionDirectories.set(number, directory);
  }
  if (shape === "F-MIXED") {
    await writeFile(
      join(sectionDirectories.get("05"), "legacy-notes.md"),
      "# Legacy notes\n\nNarrative content beside typed artifacts.\n",
    );
  }
  const artifactRoot = join(
    packageRoot,
    "src/templates/architecture/examples/f-core/artifacts",
  );
  for (const filename of await readdir(artifactRoot)) {
    if (!filename.endsWith(".md")) continue;
    const content = await readFile(join(artifactRoot, filename), "utf8");
    const section = /^arc42-section:\s*["']?(\d{2})/m.exec(content)?.[1];
    if (!section || !sectionDirectories.has(section))
      throw new Error(`Missing section for F-CORE artifact ${filename}`);
    const target = join(sectionDirectories.get(section), "artifacts");
    await mkdir(target, { recursive: true });
    await writeFile(join(target, filename), content);
  }
  const gallery = join(sectionDirectories.get("08"), "diagram-gallery.md");
  await writeFile(
    gallery,
    "# Diagram gallery\n\n```mermaid\nflowchart LR\n  A[Fixture Mermaid] --> B[Published]\n```\n",
  );
}

async function writeSection(docs, number, title, body) {
  const directory = join(
    docs,
    `${number}-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`,
  );
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "README.md"),
    `---\ntitle: ${title}\narc42-section: "${number}"\ndescription: Export compatibility fixture.\n---\n\n# ${title}\n\n${body}\n`,
  );
}

async function markdownFiles(directory, prefix = "") {
  const entries = await readdir(join(directory, prefix), {
    withFileTypes: true,
  });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return markdownFiles(directory, path);
      return entry.name.endsWith(".md") ? [path] : [];
    }),
  );
  return files.flat().sort();
}

async function textFiles(directory, prefix = "") {
  const entries = await readdir(join(directory, prefix), {
    withFileTypes: true,
  });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return textFiles(directory, path);
      return readFile(join(directory, path), "utf8");
    }),
  );
  return files.flat();
}
