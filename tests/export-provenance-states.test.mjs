import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import {
  cp,
  mkdir,
  mkdtemp,
  rename,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runConfluenceSync } from "../packages/cli/src/bin/confluence.mjs";
import { runSync } from "../packages/cli/src/bin/sync.mjs";
import { verifyProductProviderCitations } from "../packages/cli/src/product-provider-v1.mjs";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../packages/cli",
);
const arcshapeBin = join(packageRoot, "src/bin/arcshape.mjs");
const require = createRequire(import.meta.url);
const productShapeBin = require.resolve("@prodshape/cli/dist/bin.js");
const roots = [];
const originalCwd = process.cwd();
const originalEmail = process.env.CONFLUENCE_EMAIL;
const originalToken = process.env.CONFLUENCE_API_TOKEN;
// The public-provider fixture performs native citation creation and multiple exports.
const provenanceStateIntegrationTimeoutMs =
  process.platform === "win32" ? 120_000 : 60_000;

afterEach(async () => {
  process.chdir(originalCwd);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalEmail === undefined) delete process.env.CONFLUENCE_EMAIL;
  else process.env.CONFLUENCE_EMAIL = originalEmail;
  if (originalToken === undefined) delete process.env.CONFLUENCE_API_TOKEN;
  else process.env.CONFLUENCE_API_TOKEN = originalToken;
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("export provenance observations", () => {
  const keepsNativeAndOptionalProductStates = async () => {
    let root = await mkdtemp(join(tmpdir(), "arcshape-141-states-"));
    roots.push(root);
    await cp(
      join(packageRoot, "assets/architecture"),
      join(root, "docs/architecture"),
      { recursive: true },
    );
    await cp(
      join(packageRoot, "../../docs/product/model"),
      join(root, "docs/product/model"),
      { recursive: true },
    );
    await cp(join(packageRoot, "../../.product"), join(root, ".product"), {
      recursive: true,
    });
    await mkdir(join(root, ".arcshape"), { recursive: true });
    await writeFile(
      join(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
    );
    const providerPackage = join(root, "node_modules/@prodshape/cli");
    await mkdir(dirname(providerPackage), { recursive: true });
    await symlink(
      dirname(dirname(productShapeBin)),
      providerPackage,
      "junction",
    );
    await mkdir(join(root, "docs/proposals"), { recursive: true });

    const targetDirectory = join(
      root,
      "docs/architecture/05-building-block-view",
    );
    await mkdir(targetDirectory, { recursive: true });
    await cp(
      join(
        packageRoot,
        "src/templates/architecture/examples/f-core/artifacts/BLK-platform.md",
      ),
      join(targetDirectory, "BLK-platform.md"),
    );
    await writeNativeTarget(
      targetDirectory,
      "IF-EXPORT-CURRENT",
      "current.md",
      "Current target",
    );
    await writeNativeTarget(
      targetDirectory,
      "IF-EXPORT-STALE",
      "stale.md",
      "Stale target",
    );
    await writeNativeTarget(
      targetDirectory,
      "IF-EXPORT-MOVED",
      "old-location.md",
      "Moved target",
    );
    await writeNativeTarget(
      targetDirectory,
      "IF-EXPORT-MISSING",
      "missing.md",
      "Missing target before removal",
    );
    const unavailableBytes = await writeNativeTarget(
      targetDirectory,
      "IF-EXPORT-UNAVAILABLE",
      "unavailable.md",
      "Unavailable target before encoding change",
    );

    const currentProductId = "FR-ARC42-DOCUMENTATION";
    const staleProductId = "FR-CLI-COMMANDS";
    const inspected = JSON.parse(
      execFileSync(
        process.execPath,
        [productShapeBin, "inspect", currentProductId, "--format", "json"],
        {
          cwd: root,
          encoding: "utf8",
        },
      ),
    );
    const currentProductPayload = execFileSync(
      process.execPath,
      [
        productShapeBin,
        "cite",
        "--id",
        currentProductId,
        "--digest",
        inspected.digest,
      ],
      { cwd: root, encoding: "utf8" },
    ).trim();
    const staleInspected = JSON.parse(
      execFileSync(
        process.execPath,
        [productShapeBin, "inspect", staleProductId, "--format", "json"],
        {
          cwd: root,
          encoding: "utf8",
        },
      ),
    );
    const staleProductPayload = execFileSync(
      process.execPath,
      [
        productShapeBin,
        "cite",
        "--id",
        staleProductId,
        "--digest",
        staleInspected.digest,
      ],
      { cwd: root, encoding: "utf8" },
    ).trim();
    expect(currentProductPayload).toMatch(
      /^pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:[a-f0-9]{64}"$/,
    );
    expect(staleProductPayload).toMatch(
      /^pdac:cite id="FR-CLI-COMMANDS" digest="sha256:[a-f0-9]{64}"$/,
    );
    const currentProductPin = `<!-- ${currentProductPayload} -->`;
    const staleProductPin = `<!-- ${staleProductPayload.replace(
      /digest="sha256:[a-f0-9]{64}"$/,
      `digest="sha256:${"0".repeat(64)}"`,
    )} -->`;
    const unresolvedProductPin = `<!-- pdac:cite id="FR-EXPORT-UNRESOLVED" digest="sha256:${"0".repeat(64)}" -->`;

    const consumerPath = "docs/proposals/export-states.md";
    const nativePins = {};
    for (const id of [
      "IF-EXPORT-CURRENT",
      "IF-EXPORT-STALE",
      "IF-EXPORT-MOVED",
      "IF-EXPORT-MISSING",
      "IF-EXPORT-UNAVAILABLE",
    ]) {
      nativePins[id] = createNativePin(root, id, consumerPath);
    }
    await writeFile(
      join(targetDirectory, "stale.md"),
      nativeTarget("IF-EXPORT-STALE", "Stale target after ordinary edit"),
    );
    await rename(
      join(targetDirectory, "old-location.md"),
      join(targetDirectory, "new-location.md"),
    );
    await rm(join(targetDirectory, "missing.md"));
    await writeFile(
      join(targetDirectory, "unavailable.md"),
      Buffer.concat([unavailableBytes, Buffer.from([0xff, 0x0a])]),
    );
    const consumer = [
      "# Export state fixture",
      "",
      nativePins["IF-EXPORT-CURRENT"],
      "",
      nativePins["IF-EXPORT-MISSING"],
      "",
      nativePins["IF-EXPORT-MOVED"],
      "",
      nativePins["IF-EXPORT-STALE"],
      "",
      nativePins["IF-EXPORT-UNAVAILABLE"],
      "",
      currentProductPin,
      staleProductPin,
      unresolvedProductPin,
      "",
    ].join("\n");
    await writeFile(join(root, consumerPath), consumer);
    const sourceBytes = await readFile(join(root, consumerPath));
    let nativeVerificationOutput;
    try {
      nativeVerificationOutput = execFileSync(
        process.execPath,
        [
          arcshapeBin,
          "citations",
          "verify",
          "--consumer",
          consumerPath,
          "--format",
          "json",
        ],
        { cwd: root, encoding: "utf8" },
      );
    } catch (error) {
      expect(error.status).toBe(1);
      expect(error.stderr.toString()).toBe("");
      nativeVerificationOutput = error.stdout.toString();
    }
    const nativeVerification = JSON.parse(nativeVerificationOutput);
    expect(nativeVerification.exitCode).toBe(1);
    expect(
      Object.fromEntries(
        nativeVerification.citations.map(
          ({ targetId, status, navigationStatus }) => [
            targetId,
            { status, navigationStatus },
          ],
        ),
      ),
    ).toEqual({
      "arcshape:IF-EXPORT-CURRENT": {
        status: "current",
        navigationStatus: "current",
      },
      "arcshape:IF-EXPORT-STALE": {
        status: "stale",
        navigationStatus: "current",
      },
      "arcshape:IF-EXPORT-MOVED": {
        status: "current",
        navigationStatus: "stale",
      },
      "arcshape:IF-EXPORT-MISSING": {
        status: "missing",
        navigationStatus: "unavailable",
      },
      "arcshape:IF-EXPORT-UNAVAILABLE": {
        status: "unavailable",
        navigationStatus: "current",
      },
    });
    const productPrecondition = await verifyProductProviderCitations({
      root,
      consumer: consumerPath,
      cliPath: productShapeBin,
    });
    expect(productPrecondition.availability).toBe("available");
    expect(
      Object.fromEntries(
        productPrecondition.report.citations.map(({ id, status }) => [
          id,
          status,
        ]),
      ),
    ).toEqual({
      [currentProductId]: "current",
      [staleProductId]: "stale",
      "FR-EXPORT-UNRESOLVED": "unresolved",
    });

    process.chdir(root);
    process.env.CONFLUENCE_EMAIL = "qualification@example.invalid";
    process.env.CONFLUENCE_API_TOKEN = "fixture-token";
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const pages = new Map([
      ["states", blankPage("states")],
      ["absent-provider", blankPage("absent-provider")],
      ["default", blankPage("default")],
    ]);
    vi.stubGlobal("fetch", async (input, init = {}) => {
      const pageId = new URL(input).pathname.split("/").at(-1);
      const page = pages.get(pageId);
      if (init.method === "PUT") {
        page.version.number = JSON.parse(init.body).version.number;
        page.body.storage.value = JSON.parse(init.body).body.value;
      }
      return new Response(JSON.stringify(page), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    const sync = async (pageId, includeProduct = false) =>
      runConfluenceSync({
        baseUrl: "https://example.atlassian.net/wiki",
        pageId,
        include: [consumerPath],
        includeProduct,
      });

    const observed = await sync("states", true);
    expect(observed.exitCode).toBe(0);
    const html = pages.get("states").body.storage.value;
    expect(html).toContain("current / navigation current");
    expect(html).toContain(
      "missing / navigation unavailable → arcshape:IF-EXPORT-MISSING",
    );
    expect(html).toContain("current / navigation stale");
    expect(html).toContain("stale / navigation current");
    expect(html).toContain("unavailable / navigation current");
    expect(html).toContain("as of memory");
    expect(html).toContain("as of current-working-tree");
    expect(html).toContain(
      "availability available; as of current-working-tree",
    );
    expect(html).toContain("current → FR-ARC42-DOCUMENTATION");
    expect(html).toContain("stale → FR-CLI-COMMANDS");
    expect(html).toContain("unresolved → FR-EXPORT-UNRESOLVED");
    expect(html).not.toContain("<!-- pdac:cite");
    expect(html).not.toContain("ArcShape must help maintainers");
    expect(await readFile(join(root, consumerPath))).toEqual(sourceBytes);

    const vault = join(root, "vault");
    await mkdir(vault);
    const vaultExport = await runSync([
      "obsidian",
      "--vault",
      vault,
      "--include",
      consumerPath,
      "--include-product",
    ]);
    expect(vaultExport.exitCode).toBe(0);
    const vaultTarget = join(vault, "Architecture", basename(root));
    const copiedConsumer = join(vaultTarget, "proposals/export-states.md");
    const vaultManifest = JSON.parse(
      await readFile(join(vaultTarget, ".arcshape-sync.json"), "utf8"),
    );
    const vaultProvenance = await readFile(
      join(vaultTarget, "_arcshape-provenance.md"),
      "utf8",
    );
    expect(await readFile(copiedConsumer)).toEqual(sourceBytes);
    expect(vaultManifest.provenance.mappings).toContainEqual({
      source: consumerPath,
      destination: "proposals/export-states.md",
      identity: consumerPath,
    });
    expect(vaultProvenance).toContain(
      "| docs/proposals/export-states.md | docs/proposals/export-states.md |",
    );
    expect(vaultProvenance).toContain(
      "current / navigation current → docs/architecture/05-building-block-view/current.md",
    );
    expect(vaultProvenance).toContain(
      "stale / navigation current → docs/architecture/05-building-block-view/stale.md",
    );
    expect(vaultProvenance).toContain(
      "missing / navigation unavailable → arcshape:IF-EXPORT-MISSING",
    );
    expect(vaultProvenance).toContain(
      "unavailable / navigation current → docs/architecture/05-building-block-view/unavailable.md",
    );
    expect(vaultProvenance).toContain("current → FR-ARC42-DOCUMENTATION");
    expect(vaultProvenance).toContain("stale → FR-CLI-COMMANDS");
    expect(vaultProvenance).toContain("unresolved → FR-EXPORT-UNRESOLVED");
    expect(vaultProvenance).toContain("Target limitations");
    expect(vaultProvenance).toContain(
      "does not implement qualified ArcShape Explorer routes",
    );
    expect(vaultProvenance).not.toContain("ArcShape must help maintainers");
    expect(await readFile(join(root, consumerPath))).toEqual(sourceBytes);

    const defaultWithProvider = await sync("default");
    expect(defaultWithProvider.exitCode).toBe(0);
    const defaultHtml = pages.get("default").body.storage.value;
    expect(defaultHtml).toContain("not-requested");
    expect(defaultHtml).not.toContain("availability available");
    expect(defaultHtml).not.toContain("ArcShape must help maintainers");
    expect(await readFile(join(root, consumerPath))).toEqual(sourceBytes);

    await rm(providerPackage, { recursive: true, force: true });
    // Use a fresh lookup root because this in-process test already resolved the provider once.
    process.chdir(originalCwd);
    const rootWithoutProvider = `${root}-without-provider`;
    await rename(root, rootWithoutProvider);
    roots[roots.indexOf(root)] = rootWithoutProvider;
    root = rootWithoutProvider;
    process.chdir(root);
    const absentOutcome = await verifyProductProviderCitations({
      root,
      consumer: consumerPath,
    });
    expect(absentOutcome.availability).toBe("absent");
    expect(absentOutcome.cause).toBe("provider-absent");
    const absentProvider = await sync("absent-provider", true);
    expect(absentProvider.exitCode).toBe(0);
    const absentProviderHtml = pages.get("absent-provider").body.storage.value;
    expect(absentProviderHtml).toContain(
      "absent; availability absent; cause provider-absent",
    );
    expect(absentProviderHtml).not.toContain("<!-- pdac:cite");
    expect(absentProviderHtml).not.toContain("ArcShape must help maintainers");
    expect(await readFile(join(root, consumerPath))).toEqual(sourceBytes);
  };
  it(
    "keeps native and optional product states visible in sanitized Confluence output",
    keepsNativeAndOptionalProductStates,
    provenanceStateIntegrationTimeoutMs,
  );
});

function nativeTarget(id, title) {
  return `---\nid: ${id}\ntype: interface\ntitle: ${title}\nsummary: Export state target.\narc42-section: "05"\nstatus: current\nschema: arcshape/v1\nowner: BLK-platform\ninterface-contract: Read-only export fixture.\n---\n\n${title}.\n`;
}

async function writeNativeTarget(directory, id, filename, title) {
  const bytes = Buffer.from(nativeTarget(id, title));
  await writeFile(join(directory, filename), bytes);
  return bytes;
}

function createNativePin(root, id, consumer) {
  const created = execFileSync(
    process.execPath,
    [arcshapeBin, "citations", "create", "--id", id, "--consumer", consumer],
    { cwd: root, encoding: "utf8" },
  ).trim();
  expect(created).toContain(`<!-- arcshape:cite id="${id}" hash="sha256-v1:`);
  return created;
}

function blankPage(id) {
  return {
    id,
    title: `Fixture ${id}`,
    status: "current",
    version: { number: 1 },
    body: { storage: { value: "<p></p>" } },
  };
}
