import { afterEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { constants as fsConstants } from "node:fs";
import {
  cp,
  link,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readFile,
  readdir,
  rename,
  rm,
  symlink,
  unlink,
  writeFile,
} from "node:fs/promises";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { hostname, tmpdir } from "node:os";
import { resolve } from "node:path";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import * as yaml from "js-yaml";
import { createArchitectureCitation } from "../packages/cli/src/architecture-artifacts/citations/create.mjs";
import { verifyArchitectureCitations } from "../packages/cli/src/architecture-artifacts/citations/verify.mjs";
import { runUpgrade } from "../packages/cli/src/bin/upgrade.mjs";
import { verifyProductProviderCitations } from "../packages/cli/src/product-provider-v1.mjs";

const roots = [];
const require = createRequire(import.meta.url);
const productShapeCliPath = require.resolve("@prodshape/cli/dist/bin.js");
// Three real child processes contend for one journal on slower CI hosts.
const concurrentStaleOwnerRecoveryTimeout =
  process.platform === "win32" || process.platform === "darwin"
    ? 20_000
    : 5_000;
// These integration fixtures coordinate separate processes and local Git work.
const concurrentApplyProcessTimeout =
  process.platform === "win32" ? 60_000 : 30_000;
const rollbackLostPostconditionTimeout =
  process.platform === "win32" ? 20_000 : 5_000;
const liveOwnerStagingFixtureTimeout =
  process.platform === "win32" ? 20_000 : 5_000;
const rollbackWhileApplyChildTimeout =
  process.platform === "win32" ? 20_000 : 5_000;
const sortObject = (value) =>
  Array.isArray(value)
    ? value.map(sortObject)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, sortObject(value[key])]),
        )
      : value;
function reidentify(plan) {
  const base = structuredClone(plan);
  delete base.planId;
  return {
    ...base,
    planId: createHash("sha256")
      .update(JSON.stringify(sortObject(base)))
      .digest("hex"),
  };
}

async function readHeldRegularFile(handle) {
  const before = await handle.stat({ bigint: true });
  if (!before.isFile()) throw new Error("Expected a held regular test file.");
  const bytes = Buffer.alloc(Number(before.size));
  let offset = 0;
  while (offset < bytes.length) {
    const { bytesRead } = await handle.read(
      bytes,
      offset,
      bytes.length - offset,
      offset,
    );
    if (bytesRead === 0) throw new Error("Held test file ended unexpectedly.");
    offset += bytesRead;
  }
  const after = await handle.stat({ bigint: true });
  if (
    before.dev !== after.dev ||
    before.ino !== after.ino ||
    before.size !== after.size ||
    before.mtimeNs !== after.mtimeNs ||
    before.ctimeNs !== after.ctimeNs
  )
    throw new Error("Held test file changed during observation.");
  return { bytes, stat: after };
}

async function adopter() {
  const root = await mkdtemp(resolve(tmpdir(), "arcshape-upgrade-test-"));
  roots.push(root);
  await cp(
    new URL("../packages/cli/assets/architecture", import.meta.url),
    resolve(root, "docs/architecture"),
    { recursive: true },
  );
  return root;
}
async function seedCitationStates(root) {
  const architecture = resolve(root, "docs/architecture");
  const section = resolve(architecture, "01-introduction-and-goals");
  const target = resolve(section, "CTX-upgrade-preservation.md");
  await writeFile(
    target,
    `---\nid: CTX-UPGRADE-PRESERVATION\ntype: context-definition\ntitle: Upgrade preservation\nsummary: Typed target for lifecycle preservation tests\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: A resolvable local citation target.\n---\nThis target remains unchanged through adoption recovery.\n`,
  );
  const consumerRelative =
    "docs/architecture/01-introduction-and-goals/README.md";
  const nativePin = await createArchitectureCitation({
    root,
    id: "CTX-UPGRADE-PRESERVATION",
    consumer: consumerRelative,
  });
  expect(nativePin.ok, JSON.stringify(nativePin)).toBe(true);
  const consumer = resolve(root, consumerRelative);
  await writeFile(
    consumer,
    `${await readFile(consumer, "utf8")}\n${nativePin.text}\n`,
  );
  await writeFile(
    resolve(section, "native-stale.md"),
    `# Stale native reference\n\n<!-- arcshape:cite id="CTX-UPGRADE-PRESERVATION" hash="sha256-v1:${"0".repeat(64)}" -->\n`,
  );

  await mkdir(resolve(root, "docs/product"), { recursive: true });
  await cp(
    new URL("../docs/product/model", import.meta.url),
    resolve(root, "docs/product/model"),
    { recursive: true },
  );
  await cp(new URL("../.product", import.meta.url), resolve(root, ".product"), {
    recursive: true,
  });
  await mkdir(resolve(root, "node_modules/@prodshape"), { recursive: true });
  const providerLink = resolve(root, "node_modules/@prodshape/cli");
  await symlink(resolve("node_modules/@prodshape/cli"), providerLink, "dir");
  await mkdir(resolve(root, ".arcshape"), { recursive: true });
  await writeFile(
    resolve(root, ".arcshape/config.yaml"),
    "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
  );

  const productId = "FR-ARC42-DOCUMENTATION";
  const inspect = spawnSync(
    process.execPath,
    [productShapeCliPath, "inspect", productId, "--format", "json"],
    { cwd: root, encoding: "utf8" },
  );
  expect(inspect.status, inspect.stderr).toBe(0);
  const currentDigest = JSON.parse(inspect.stdout).digest;
  const emitProductPin = (digest) =>
    spawnSync(
      process.execPath,
      [productShapeCliPath, "cite", "--id", productId, "--digest", digest],
      { cwd: root, encoding: "utf8" },
    );
  const currentProductPin = emitProductPin(currentDigest);
  const staleProductPin = emitProductPin(`sha256:${"0".repeat(64)}`);
  expect(currentProductPin.status, currentProductPin.stderr).toBe(0);
  expect(staleProductPin.status, staleProductPin.stderr).toBe(0);
  await writeFile(
    resolve(section, "product-current.md"),
    `# Current ProductShape reference\n\n<!-- pdac-scope: cited -->\n<!-- ${currentProductPin.stdout.trim()} -->\n`,
  );
  await writeFile(
    resolve(section, "product-stale.md"),
    `# Stale ProductShape reference\n\n<!-- pdac-scope: cited -->\n<!-- ${staleProductPin.stdout.trim()} -->\n`,
  );
  return { providerLink, productId };
}
async function expectLiveCitationStates(root, providerLink, productId) {
  const native = await verifyArchitectureCitations({ root });
  expect(native.citations).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        targetId: "arcshape:CTX-UPGRADE-PRESERVATION",
        status: "current",
      }),
      expect.objectContaining({
        consumer: "docs/architecture/01-introduction-and-goals/native-stale.md",
        targetId: "arcshape:CTX-UPGRADE-PRESERVATION",
        status: "stale",
      }),
    ]),
  );
  const providerPath = resolve(providerLink, "dist/bin.js");
  const currentProduct = await verifyProductProviderCitations({
    root,
    consumer: "docs/architecture/01-introduction-and-goals/product-current.md",
    cliPath: providerPath,
  });
  expect(currentProduct).toMatchObject({
    availability: "available",
    referenceState: "current",
    report: { citations: [{ id: productId, status: "current" }] },
  });
  const staleProduct = await verifyProductProviderCitations({
    root,
    consumer: "docs/architecture/01-introduction-and-goals/product-stale.md",
    cliPath: providerPath,
  });
  expect(staleProduct).toMatchObject({
    availability: "available",
    referenceState: "stale",
    report: { citations: [{ id: productId, status: "stale" }] },
  });
}
async function fileInventory(root, directory = root, result = []) {
  for (const name of (await readdir(directory, { withFileTypes: true })).sort(
    (left, right) => left.name.localeCompare(right.name),
  )) {
    const path = resolve(directory, name.name);
    if (name.isDirectory()) await fileInventory(root, path, result);
    else if (name.isFile())
      result.push([
        path.slice(root.length + 1),
        createHash("sha256")
          .update(await readFile(path))
          .digest("hex"),
      ]);
  }
  return result;
}
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

async function expectInterruptedChild(child, markerPath, checkpoint) {
  expect(await readFile(markerPath, "utf8")).toBe(checkpoint);
  expect(child.stdout).not.toContain("NORMAL-COMPLETION");
  if (process.platform === "win32") expect(child.status).not.toBe(0);
  else expect(child.signal).toBe("SIGKILL");
}

describe("native architecture upgrade", () => {
  it(
    "resumes a real child interruption while a recorded publication link is still staged",
    async () => {
      const root = await adopter();
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const planFile = resolve(root, "staged-publication-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      const journal = resolve(root, ".arcshape/upgrades", report.plan.planId);
      const manifestPath = resolve(journal, "manifest.json");
      const configPath = resolve(
        report.plan.root.path,
        report.plan.operations[0].target,
      );
      const markerPath = resolve(root, "published-link-interruption.txt");
      const moduleUrl = pathToFileURL(
        resolve("packages/cli/src/bin/upgrade.mjs"),
      ).href;
      const script = `
        import fs from "node:fs";
        import path from "node:path";
        const realLinkSync = fs.linkSync;
        fs.linkSync = function (source, target) {
          const result = realLinkSync.call(this, source, target);
          const sourcePath = path.resolve(source);
          const targetPath = path.resolve(target);
          if (
            targetPath === process.env.CONFIG_PATH &&
            path.basename(sourcePath).startsWith(".arcshape-upgrade-")
          ) {
            fs.writeFileSync(process.env.INTERRUPTION_MARKER, "published-link");
            process.kill(process.pid, "SIGKILL");
          }
          return result;
        };
        const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
        await runUpgrade(["--apply", process.env.PLAN_FILE], {
          cwd: process.env.ADOPTER_ROOT,
          emit: false,
        });
        process.stdout.write("NORMAL-COMPLETION\\n");
      `;
      const child = spawn(
        process.execPath,
        ["--input-type=module", "-e", script],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            PLAN_FILE: planFile,
            ADOPTER_ROOT: root,
            CONFIG_PATH: configPath,
            INTERRUPTION_MARKER: markerPath,
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      let stdout = "";
      let stderr = "";
      child.stdout.setEncoding("utf8").on("data", (chunk) => {
        stdout += chunk;
      });
      child.stderr.setEncoding("utf8").on("data", (chunk) => {
        stderr += chunk;
      });
      const childClosed = new Promise((resolveExit, reject) => {
        child.once("error", reject);
        child.once("close", (code, signal) => resolveExit({ code, signal }));
      });
      const childExit = await childClosed;
      if (process.platform === "win32") expect(childExit.code).not.toBe(0);
      else expect(childExit.signal).toBe("SIGKILL");
      expect(await readFile(markerPath, "utf8")).toBe("published-link");
      expect(stderr).toBe("");
      expect(stdout).not.toContain("NORMAL-COMPLETION");

      const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
      const staging = manifest.operations?.[0]?.staging;
      expect(staging).toMatchObject({ state: "captured" });
      const stagePath = resolve(root, staging.path);
      const [targetAfterCrash, stageAfterCrash] = await Promise.all([
        lstat(configPath, { bigint: true }),
        lstat(stagePath, { bigint: true }),
      ]);
      expect(targetAfterCrash.ino).toBe(stageAfterCrash.ino);
      expect(targetAfterCrash.dev).toBe(stageAfterCrash.dev);
      expect(targetAfterCrash.nlink).toBe(2n);
      expect(staging.device).toBe(String(stageAfterCrash.dev));
      expect(staging.inode).toBe(String(stageAfterCrash.ino));

      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({
        exitCode: 0,
        status: "applied",
        validation: { valid: true },
      });
      await expect(lstat(stagePath)).rejects.toMatchObject({ code: "ENOENT" });
      expect((await lstat(configPath)).nlink).toBe(1);
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "already-applied" });
      expect(
        await runUpgrade(["--rollback", planFile], {
          cwd: root,
          emit: false,
        }),
      ).toMatchObject({ exitCode: 0, status: "rolled-back" });
      await expect(lstat(configPath)).rejects.toMatchObject({
        code: "ENOENT",
      });
    },
    process.platform === "win32" ? 60_000 : 30_000,
  );

  it(
    "cleans a recorded reserved candidate when a child stops before its identity is journaled",
    async () => {
      let interrupted;
      const expectedBytes = Buffer.byteLength(
        `${JSON.stringify({ schema: "arcshape/v1" }, null, 2)}\n`,
      );
      for (let attempt = 0; attempt < 8 && !interrupted; attempt += 1) {
        const root = await adopter();
        const report = await runUpgrade(["--format", "json"], {
          cwd: root,
          emit: false,
        });
        const planFile = resolve(root, "reserved-candidate-plan.json");
        await writeFile(planFile, JSON.stringify(report.plan));
        const manifestPath = resolve(
          root,
          ".arcshape/upgrades",
          report.plan.planId,
          "manifest.json",
        );
        const configPath = resolve(root, ".arcshape/config.yaml");
        const moduleUrl = pathToFileURL(
          resolve("packages/cli/src/bin/upgrade.mjs"),
        ).href;
        const script = `
          const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
          await runUpgrade(["--apply", process.env.PLAN_FILE], {
            cwd: process.env.ADOPTER_ROOT,
            emit: false,
          });
          process.stdout.write("NORMAL-COMPLETION\\n");
        `;
        const child = spawn(
          process.execPath,
          ["--input-type=module", "-e", script],
          {
            cwd: process.cwd(),
            env: { ...process.env, PLAN_FILE: planFile, ADOPTER_ROOT: root },
            stdio: ["ignore", "pipe", "pipe"],
          },
        );
        let stdout = "";
        let stderr = "";
        child.stdout.setEncoding("utf8").on("data", (chunk) => {
          stdout += chunk;
        });
        child.stderr.setEncoding("utf8").on("data", (chunk) => {
          stderr += chunk;
        });
        const closed = new Promise((resolveExit, reject) => {
          child.once("error", reject);
          child.once("close", (code, signal) => resolveExit({ code, signal }));
        });

        const deadline = Date.now() + 10_000;
        while (Date.now() < deadline && child.exitCode === null) {
          try {
            const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
            const staging = manifest.operations?.[0]?.staging;
            if (staging?.state === "reserved") {
              const stagePath = resolve(root, staging.path);
              const stageInfo = await lstat(stagePath).catch(() => null);
              const targetInfo = await lstat(configPath).catch(() => null);
              if (
                stageInfo?.nlink === 1 &&
                stageInfo.size === expectedBytes &&
                !targetInfo
              ) {
                child.kill("SIGKILL");
                const exit = await closed;
                const stageAfterExit = await lstat(stagePath).catch(() => null);
                if (
                  (exit.code !== 0 || exit.signal !== null) &&
                  !stdout.includes("NORMAL-COMPLETION") &&
                  stageAfterExit?.nlink === 1 &&
                  !stderr
                ) {
                  interrupted = { root, planFile, configPath, stagePath };
                  break;
                }
              }
            }
          } catch {
            // The journal is created before the child publishes its first record.
          }
          await new Promise((resolveDelay) => setTimeout(resolveDelay, 1));
        }
        if (!interrupted && child.exitCode === null) {
          child.kill("SIGKILL");
          await closed;
        } else if (!interrupted) {
          await closed;
        }
      }

      expect(interrupted).toBeTruthy();
      const { root, planFile, configPath, stagePath } = interrupted;
      expect((await lstat(stagePath)).nlink).toBe(1);
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({
        exitCode: 0,
        status: "applied",
        validation: { valid: true },
      });
      await expect(lstat(stagePath)).rejects.toMatchObject({ code: "ENOENT" });
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "already-applied" });
      expect(
        await runUpgrade(["--rollback", planFile], {
          cwd: root,
          emit: false,
        }),
      ).toMatchObject({ exitCode: 0, status: "rolled-back" });
      await expect(readFile(configPath)).rejects.toMatchObject({
        code: "ENOENT",
      });
    },
    process.platform === "win32" ? 60_000 : 30_000,
  );

  it("creates a deterministic content-bound plan without writing, then applies, recognizes reapply, and rolls back", async () => {
    const root = await adopter();
    const architectureRoot = resolve(root, "docs/architecture");
    const intro = resolve(
      architectureRoot,
      "01-introduction-and-goals/README.md",
    );
    await writeFile(
      intro,
      `${await readFile(intro, "utf8")}\n<!-- arcshape:cite id="LOCAL-REF" hash="sha256-v1:${"a".repeat(64)}" -->\n<!-- pdac:cite id="LOCAL-REF" digest="sha256:${"b".repeat(64)}" -->\n`,
    );
    await cp(
      new URL("../tests/fixtures/f-citations/current.md", import.meta.url),
      resolve(architectureRoot, "01-introduction-and-goals/current-pin.md"),
    );
    await mkdir(
      resolve(architectureRoot, "01-introduction-and-goals/diagrams"),
      { recursive: true },
    );
    await writeFile(
      resolve(architectureRoot, "01-introduction-and-goals/diagrams/local.md"),
      "# Local diagram\nThis authored diagram source must remain in place.\n",
    );
    await mkdir(resolve(root, "docs/adr"), { recursive: true });
    await writeFile(
      resolve(root, "docs/adr/ADR-2026-12-local-history.md"),
      "# Local history\nKeep this decision record in place.\n",
    );
    await mkdir(resolve(root, ".product"), { recursive: true });
    const providerConfig =
      "# local provider settings\nmodel-root: ./private-model\n";
    await writeFile(resolve(root, ".product/config.yaml"), providerConfig);
    const externalMappings =
      '{"externalMappings":[{"name":"shared","path":"../shared"}]}\n';
    await writeFile(
      resolve(root, ".product/provider-mappings.json"),
      externalMappings,
    );
    await mkdir(resolve(root, ".arcshape"), { recursive: true });
    const capabilityManifest =
      '{"schema":"arcshape/agent-capabilities-v1","capabilities":[]}\n';
    await writeFile(
      resolve(root, ".arcshape/agent-capabilities.json"),
      capabilityManifest,
    );
    const before = await runUpgrade(["--dry-run", "--format", "json"], {
      cwd: root,
      emit: false,
    });
    const again = await runUpgrade(["--dry-run", "--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(before.plan.planId).toBe(again.plan.planId);
    expect(before.plan.operations.map(({ id }) => id)).toEqual([
      "create-project-config/v1",
    ]);
    expect(before.plan.footprint).toEqual(
      [
        ".arcshape/",
        ".arcshape/.arcshape-upgrade-<nonce>.tmp",
        ".arcshape/config.yaml",
        ".arcshape/upgrades/",
        ".arcshape/upgrades/<plan-id>/",
        ".arcshape/upgrades/<plan-id>/manifest.json",
        ".arcshape/upgrades/<plan-id>/manifest.json.<nonce>.tmp",
        ".arcshape/upgrades/<plan-id>/owner.json",
        ".arcshape/upgrades/<plan-id>/owner.json.claim",
        ".arcshape/upgrades/<plan-id>/preimages/",
        ".arcshape/upgrades/<plan-id>/preimages/0.json",
      ].sort(),
    );
    expect(before.plan.source.inventorySummary).toMatchObject({
      diagramFiles: 1,
      adrFiles: 1,
      nativeCitationMarkers: 2,
      productProviderConfig: "present",
      managedCapabilityManifest: "present",
    });
    const authoredBefore = await fileInventory(architectureRoot);
    const expectAuthoredBytesUnchanged = async () => {
      expect(await fileInventory(architectureRoot)).toEqual(authoredBefore);
      expect(
        await readFile(resolve(root, ".product/config.yaml"), "utf8"),
      ).toBe(providerConfig);
      expect(
        await readFile(
          resolve(root, ".product/provider-mappings.json"),
          "utf8",
        ),
      ).toBe(externalMappings);
      expect(
        await readFile(
          resolve(root, ".arcshape/agent-capabilities.json"),
          "utf8",
        ),
      ).toBe(capabilityManifest);
      expect(
        await readFile(
          resolve(root, "docs/adr/ADR-2026-12-local-history.md"),
          "utf8",
        ),
      ).toBe("# Local history\nKeep this decision record in place.\n");
    };
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    const planFile = resolve(root, "upgrade-plan.json");
    await writeFile(planFile, `${JSON.stringify(before.plan)}\n`);

    const applied = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
    });
    expect(applied).toMatchObject({
      exitCode: 0,
      status: "applied",
      validation: { valid: true },
    });
    const config = await readFile(
      resolve(root, ".arcshape/config.yaml"),
      "utf8",
    );
    expect(config).toContain('"schema": "arcshape/v1"');
    await expectAuthoredBytesUnchanged();
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({
      status: "already-applied",
      validation: { historical: true, stored: { valid: true } },
    });
    let output = "";
    const stdout = new Writable({
      write(chunk, _encoding, callback) {
        output += chunk.toString("utf8");
        callback();
      },
    });
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, stdout }),
    ).toMatchObject({
      exitCode: 0,
      status: "already-applied",
    });
    expect(output).toContain("Upgrade already-applied");
    expect(output).not.toContain("Post-validation failed");
    await expectAuthoredBytesUnchanged();
    expect(
      await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    expect(
      await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
    await expectAuthoredBytesUnchanged();
  }, 20_000);

  it("rejects a rehashed operation and forged journal without writing its target", async () => {
    const root = await adopter();
    const original = "schema: arcshape/v1\n";
    await mkdir(resolve(root, ".arcshape"), { recursive: true });
    await writeFile(resolve(root, ".arcshape/config.yaml"), original);
    const report = await runUpgrade(
      ["--format", "json", "--section-profile", "01"],
      { cwd: root, emit: false },
    );
    const plan = structuredClone(report.plan);
    const operation = plan.operations[0];
    operation.parameters.suffix =
      'section-profile: ["01"]\nproduct-provider:\n  enabled: true\n';
    operation.resultDigest = `sha256:${createHash("sha256")
      .update(`${original}${operation.parameters.suffix}`)
      .digest("hex")}`;
    const rehashed = reidentify(plan);
    const journal = resolve(root, ".arcshape/upgrades", rehashed.planId);
    await mkdir(journal, { recursive: true });
    await mkdir(resolve(journal, "preimages"), { recursive: true });
    await writeFile(
      resolve(journal, "preimages/0.json"),
      JSON.stringify({
        exists: true,
        bytes: Buffer.from(original).toString("base64"),
        digest: `sha256:${createHash("sha256").update(original).digest("hex")}`,
      }),
    );
    await writeFile(
      resolve(journal, "manifest.json"),
      JSON.stringify({
        schema: "arcshape/upgrade-journal-v1",
        planId: rehashed.planId,
        root,
        phase: "prepared",
        operations: [
          {
            target: operation.target,
            resultDigest: operation.resultDigest,
            phase: "prepared",
          },
        ],
        validation: null,
      }),
    );
    const planFile = resolve(root, "forged-plan.json");
    await writeFile(planFile, JSON.stringify(rehashed));

    const rejected = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
    });
    expect(rejected).toMatchObject({ exitCode: 1 });
    expect(rejected.diagnostics[0].code).toMatch(/PREIMAGE|JOURNAL|PLAN/);
    expect(await readFile(resolve(root, ".arcshape/config.yaml"), "utf8")).toBe(
      original,
    );
  });

  it.each(["changed", "added"])(
    "rejects an already-applied plan after a selected source is %s",
    async (change) => {
      const root = await adopter();
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const planFile = resolve(root, "source-guard-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "applied" });
      const source = resolve(root, "docs/architecture/README.md");
      if (change === "changed")
        await writeFile(
          source,
          `${await readFile(source, "utf8")}\nA selected source changed.\n`,
        );
      else
        await writeFile(
          resolve(
            root,
            "docs/architecture/01-introduction-and-goals/NEW-SOURCE.md",
          ),
          "# Added selected source\n",
        );
      const reapplied = await runUpgrade(["--apply", planFile], {
        cwd: root,
        emit: false,
      });
      expect(reapplied).toMatchObject({ exitCode: 1 });
      expect(reapplied.diagnostics[0].code).toBe("SOURCE_CHANGED");
      expect(reapplied.status).not.toBe("already-applied");
    },
    30_000,
  );

  it("reports directory-backed typed v1 adoption from shared graph metadata", async () => {
    const root = await adopter();
    await cp(
      new URL(
        "../packages/cli/src/templates/architecture/examples/f-core/artifacts/CTX-reservation.md",
        import.meta.url,
      ),
      resolve(
        root,
        "docs/architecture/01-introduction-and-goals/CTX-reservation.md",
      ),
    );
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(report.plan.source.layout).toBe("v1");
    expect(report.plan.source.inventorySummary.typedArtifacts).toBeGreaterThan(
      0,
    );
    expect(report.plan.source.inventorySummary.markdownFiles).toBeGreaterThan(
      12,
    );
  });

  it("detects the supported flat legacy layout without inferring a profile", async () => {
    const root = await adopter();
    const docs = resolve(root, "docs/architecture");
    const sections = (await readdir(docs)).filter((name) =>
      /^\d{2}-/.test(name),
    );
    for (const section of sections) {
      const directory = resolve(docs, section);
      await rename(
        resolve(directory, "README.md"),
        resolve(docs, `${section}.md`),
      );
      await rm(directory, { recursive: true, force: true });
    }
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(report).toMatchObject({
      exitCode: 0,
      plan: {
        source: { layout: "flat" },
        operations: [
          { id: "create-project-config/v1", parameters: { profile: null } },
        ],
      },
    });
    expect(report.plan.source.config).toEqual({ exists: false });
    expect(report.plan.source.inventorySummary.markdownFiles).toBe(13);
  });

  it("keeps an explicit localized reader root and profile in the plan", async () => {
    const root = await adopter();
    const localized = resolve(root, "docs/arquitectura-local");
    await cp(resolve(root, "docs/architecture"), localized, {
      recursive: true,
    });
    const report = await runUpgrade(
      [
        "--docs",
        "docs/arquitectura-local",
        "--section-profile",
        "01,05,09",
        "--format",
        "json",
      ],
      { cwd: root, emit: false },
    );
    expect(report.plan.source.docs).toBe("docs/arquitectura-local");
    expect(report.plan.operations[0]).toMatchObject({
      id: "create-project-config/v1",
      parameters: { profile: ["01", "05", "09"] },
    });
    expect(
      report.plan.source.inventory.some(({ path }) =>
        path.startsWith("docs/arquitectura-local/"),
      ),
    ).toBe(true);
    expect(
      report.plan.source.inventory.some(({ path }) =>
        path.startsWith("docs/architecture/"),
      ),
    ).toBe(false);
  });

  it("accepts the documented full JSON dry-run report as an apply input", async () => {
    const root = await adopter();
    const planFile = resolve(root, "upgrade-plan.json");
    const report = await runUpgrade(["--dry-run", "--format", "json"], {
      cwd: root,
      emit: false,
    });
    await writeFile(planFile, JSON.stringify(report));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "applied" });
  });

  it("runs the actual ProductShape adapter only for an explicit citation request", async () => {
    const root = await adopter();
    const { productId } = await seedCitationStates(root);

    const before = await fileInventory(root);
    const withoutCitationRequest = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(await fileInventory(root)).toEqual(before);
    expect(withoutCitationRequest.plan.provider).toBe("not-requested");
    expect(withoutCitationRequest).not.toHaveProperty("providerValidation");

    const report = await runUpgrade(["--citations", "--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(await fileInventory(root)).toEqual(before);
    expect(report.plan.provider).toBe("explicit-requested");
    expect(report.providerValidation?.exitCode).toBe(0);
    expect(
      report.providerValidation?.result?.checks?.productCitations,
    ).toMatchObject({
      status: "stale",
      coverage: { checked: expect.any(Number) },
    });
    expect(
      report.providerValidation?.result?.checks?.productCitations?.coverage
        ?.checked,
    ).toBeGreaterThan(0);
    const currentConsumer =
      "docs/architecture/01-introduction-and-goals/product-current.md";
    const currentConsumerReport =
      report.providerValidation?.result?.checks?.productCitations?.coverage?.consumers?.find(
        ({ consumer }) => consumer === currentConsumer,
      );
    expect(currentConsumerReport).toMatchObject({
      status: "verified",
      citations: [
        expect.objectContaining({
          id: productId,
          source: currentConsumer,
          status: "current",
        }),
      ],
    });
    const staleConsumer =
      "docs/architecture/01-introduction-and-goals/product-stale.md";
    const staleConsumerReport =
      report.providerValidation?.result?.checks?.productCitations?.coverage?.consumers?.find(
        ({ consumer }) => consumer === staleConsumer,
      );
    expect(staleConsumerReport).toMatchObject({
      status: "stale",
      citations: [
        expect.objectContaining({
          id: productId,
          source: staleConsumer,
          status: "stale",
        }),
      ],
    });
  }, 30_000);

  it("retains a recoverable journal when post-validation loses its explicit provider", async () => {
    const root = await adopter();
    const architecture = resolve(root, "docs/architecture");
    const consumerPath = resolve(
      architecture,
      "01-introduction-and-goals/README.md",
    );
    await mkdir(resolve(root, "docs/product"), { recursive: true });
    await cp(
      new URL("../docs/product/model", import.meta.url),
      resolve(root, "docs/product/model"),
      { recursive: true },
    );
    await cp(
      new URL("../.product", import.meta.url),
      resolve(root, ".product"),
      {
        recursive: true,
      },
    );
    await mkdir(resolve(root, "node_modules/@prodshape"), { recursive: true });
    const providerLink = resolve(root, "node_modules/@prodshape/cli");
    const productId = "FR-ARC42-DOCUMENTATION";
    const inspect = spawnSync(
      process.execPath,
      [productShapeCliPath, "inspect", productId, "--format", "json"],
      { cwd: root, encoding: "utf8" },
    );
    expect(inspect.status, inspect.stderr).toBe(0);
    const digest = JSON.parse(inspect.stdout).digest;
    const cite = spawnSync(
      process.execPath,
      [productShapeCliPath, "cite", "--id", productId, "--digest", digest],
      { cwd: root, encoding: "utf8" },
    );
    expect(cite.status, cite.stderr).toBe(0);
    await writeFile(
      consumerPath,
      `${(await readFile(consumerPath, "utf8")).replace("\n---\n", "\n---\n<!-- pdac-scope: cited -->\n")}\n<!-- ${cite.stdout.trim()} -->\n`,
    );
    await symlink(resolve("node_modules/@prodshape/cli"), providerLink, "dir");
    await mkdir(resolve(root, ".arcshape"), { recursive: true });
    const originalConfig =
      "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n";
    await writeFile(resolve(root, ".arcshape/config.yaml"), originalConfig);
    const profile = Array.from({ length: 12 }, (_, index) =>
      String(index + 1).padStart(2, "0"),
    ).join(",");
    const report = await runUpgrade(
      ["--section-profile", profile, "--citations", "--format", "json"],
      {
        cwd: root,
        emit: false,
        validateRuntime: {
          productShapeCliPath: resolve(providerLink, "dist/bin.js"),
        },
      },
    );
    expect(report.exitCode).toBe(0);
    expect(report.providerValidation?.exitCode).toBe(0);
    expect(
      report.providerValidation?.result?.checks?.productCitations,
    ).toMatchObject({ status: "verified", coverage: { checked: 1 } });
    expect(report.providerValidation?.result?.productCitations).toMatchObject({
      status: "verified",
      summary: { total: 1, current: 1, errors: 0 },
      citations: [{ id: productId, status: "current" }],
    });
    const planFile = resolve(root, "post-validation-plan.json");
    await writeFile(planFile, JSON.stringify(report));
    const architectureBefore = await fileInventory(root, architecture);
    const productModelRoot = resolve(root, "docs/product/model");
    const productModelBefore = await fileInventory(root, productModelRoot);
    const providerConfigRoot = resolve(root, ".product");
    const providerConfigBefore = await fileInventory(root, providerConfigRoot);
    const expectAuthoredSourcesUnchanged = async () => {
      expect(await fileInventory(root, architecture)).toEqual(
        architectureBefore,
      );
      expect(await fileInventory(root, productModelRoot)).toEqual(
        productModelBefore,
      );
      expect(await fileInventory(root, providerConfigRoot)).toEqual(
        providerConfigBefore,
      );
    };
    let providerRemoved = false;

    const applied = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
      validateRuntime: {
        productShapeCliPath: resolve(providerLink, "dist/bin.js"),
      },
      onCheckpoint: async (name) => {
        if (name === "published")
          await rm(providerLink, { recursive: true, force: true });
        providerRemoved ||= name === "published";
      },
    });

    expect(providerRemoved).toBe(true);
    expect(applied.validation?.result?.checks?.productCitations).toMatchObject({
      required: true,
      status: "unsupported",
    });
    expect(applied).toMatchObject({
      exitCode: 1,
      status: "post-validation-failed",
      validation: { valid: false, before: { valid: true } },
    });
    const configPath = resolve(root, ".arcshape/config.yaml");
    expect(await readFile(configPath, "utf8")).toContain("section-profile:");
    const manifest = JSON.parse(
      await readFile(
        resolve(
          root,
          ".arcshape/upgrades",
          report.plan.planId,
          "manifest.json",
        ),
        "utf8",
      ),
    );
    expect(manifest.phase).toBe("applied");
    expect(manifest.validation.valid).toBe(false);
    await expectAuthoredSourcesUnchanged();

    await symlink(resolve("node_modules/@prodshape/cli"), providerLink, "dir");
    expect(
      await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    expect(await readFile(configPath, "utf8")).toBe(originalConfig);
    await expectAuthoredSourcesUnchanged();
  }, 30_000);

  it("detects mixed legacy and directory layouts and refuses their conflicted plan", async () => {
    const root = await adopter();
    const docs = resolve(root, "docs/architecture");
    await cp(
      resolve(docs, "01-introduction-and-goals/README.md"),
      resolve(docs, "01-introduction-and-goals.md"),
    );
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(report).toMatchObject({
      exitCode: 1,
      status: "conflict",
      plan: { source: { layout: "mixed-v1" } },
    });
    expect(report.plan.conflicts[0].code).toBe("MIXED_LAYOUT_REVIEW_REQUIRED");
    const planFile = resolve(root, "mixed-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 1 });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("fails closed for an unknown selected documentation layout", async () => {
    const root = await mkdtemp(resolve(tmpdir(), "arcshape-upgrade-unknown-"));
    roots.push(root);
    await mkdir(resolve(root, "docs/architecture"), { recursive: true });
    await writeFile(
      resolve(root, "docs/architecture/notes.txt"),
      "Unclassified material remains untouched.\n",
    );
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(report).toMatchObject({ exitCode: 1 });
    expect(report.diagnostics[0].code).toBe("UNRECOGNIZED_LAYOUT");
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it(
    "keeps ignored, hidden, untracked, dirty, and stale cache files untouched while planning",
    async () => {
      const root = await adopter();
      const tracked = resolve(
        root,
        "docs/architecture/01-introduction-and-goals/README.md",
      );
      const git = spawnSync("git", ["init", "-q"], { cwd: root });
      expect(git.status).toBe(0);
      await writeFile(resolve(root, ".gitignore"), ".ignored.md\n");
      spawnSync("git", ["add", ".gitignore", "docs/architecture"], {
        cwd: root,
      });
      await writeFile(
        tracked,
        `${await readFile(tracked, "utf8")}\nlocal edit\n`,
      );
      await writeFile(resolve(root, ".hidden.md"), "untracked hidden source\n");
      await writeFile(resolve(root, ".ignored.md"), "ignored source\n");
      await mkdir(resolve(root, ".arcshape/cache"), { recursive: true });
      await writeFile(
        resolve(root, ".arcshape/cache/index.json"),
        "stale cache\n",
      );
      const beforeFiles = await fileInventory(root);
      const beforeGit = spawnSync(
        "git",
        ["status", "--short", "--ignored", "--untracked-files=all"],
        { cwd: root, encoding: "utf8" },
      ).stdout;

      const planned = await runUpgrade(["--dry-run"], {
        cwd: root,
        emit: false,
      });
      expect(planned.exitCode).toBe(0);
      expect(await fileInventory(root)).toEqual(beforeFiles);
      expect(
        spawnSync(
          "git",
          ["status", "--short", "--ignored", "--untracked-files=all"],
          { cwd: root, encoding: "utf8" },
        ).stdout,
      ).toBe(beforeGit);
      await expect(
        readFile(resolve(root, ".arcshape/upgrades")),
      ).rejects.toMatchObject({ code: "ENOENT" });
    },
    process.platform === "win32" ? 20_000 : 5_000,
  );

  it("reports out-of-section-09 ADRs and caps text output at whole UTF-8 lines", async () => {
    const root = await adopter();
    const adrRoot = resolve(root, "docs/adr");
    await mkdir(adrRoot, { recursive: true });
    for (let index = 0; index < 220; index++) {
      const name = `ADR-${String(index).padStart(4, "0")}-${"review-needed-".repeat(5)}.md`;
      await writeFile(resolve(adrRoot, name), `# ADR ${index}\n`);
    }
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    expect(report.plan.manualActions).toContainEqual(
      expect.objectContaining({ code: "ADR_LOCATION_REVIEW" }),
    );
    expect(report.plan.source.inventorySummary.adrFiles).toBe(220);
    let output = "";
    const stdout = new Writable({
      write(chunk, _encoding, callback) {
        output += chunk.toString("utf8");
        callback();
      },
    });
    const textReport = await runUpgrade([], { cwd: root, stdout });
    expect(textReport.exitCode).toBe(0);
    expect(Buffer.byteLength(output, "utf8")).toBeLessThanOrEqual(16 * 1024);
    expect(output.endsWith("\n")).toBe(true);
    expect(output).toContain("Omitted ");
    expect(output).not.toContain("# ADR 1");
  });

  it("appends only an explicitly requested profile and refuses a different existing profile", async () => {
    const root = await adopter();
    await mkdir(resolve(root, ".arcshape"), { recursive: true });
    await writeFile(
      resolve(root, ".arcshape/config.yaml"),
      "schema: arcshape/v1\n# local comment\n",
    );
    const report = await runUpgrade(
      ["--section-profile", "01,05,09", "--format", "json"],
      { cwd: root, emit: false },
    );
    expect(report.plan.operations[0].id).toBe("append-section-profile/v1");
    const planFile = resolve(root, "profile-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "applied" });
    const text = await readFile(resolve(root, ".arcshape/config.yaml"), "utf8");
    expect(text.startsWith("schema: arcshape/v1\n# local comment\n")).toBe(
      true,
    );
    expect(text).toContain('section-profile: ["01","05","09"]');
    expect(yaml.load(text, { schema: yaml.JSON_SCHEMA })).toEqual({
      schema: "arcshape/v1",
      "section-profile": ["01", "05", "09"],
    });

    const conflict = await runUpgrade(["--section-profile", "01,02"], {
      cwd: root,
      emit: false,
    });
    expect(conflict).toMatchObject({ exitCode: 1, status: "conflict" });
  });

  it("recognizes an equal profile and refuses unsupported configuration contracts", async () => {
    const equalRoot = await adopter();
    await mkdir(resolve(equalRoot, ".arcshape"), { recursive: true });
    await writeFile(
      resolve(equalRoot, ".arcshape/config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01", "05"]\n',
    );
    expect(
      await runUpgrade(["--section-profile", "01,05", "--format", "json"], {
        cwd: equalRoot,
        emit: false,
      }),
    ).toMatchObject({ exitCode: 0, status: "no-op", plan: { operations: [] } });

    for (const content of [
      "schema: arcshape/v99\n",
      "schema: !custom arcshape/v1\n",
    ]) {
      const root = await adopter();
      await mkdir(resolve(root, ".arcshape"), { recursive: true });
      await writeFile(resolve(root, ".arcshape/config.yaml"), content);
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      expect(report.exitCode).toBe(1);
      expect(
        (report.plan?.conflicts.length ?? 0) +
          (report.diagnostics?.length ?? 0),
      ).toBeGreaterThan(0);
    }
  });

  it("repairs only legacy missing-section coverage declared by a profile plan", async () => {
    const root = await adopter();
    const docs = resolve(root, "docs/architecture");
    for (const name of await readdir(docs)) {
      if (/^\d{2}-/.test(name) && name !== "01-introduction-and-goals")
        await rm(resolve(docs, name), { recursive: true, force: true });
    }
    const planned = await runUpgrade(
      ["--section-profile", "01", "--format", "json"],
      { cwd: root, emit: false },
    );
    expect(planned).toMatchObject({
      exitCode: 0,
      plan: { operations: [{ id: "create-project-config/v1" }] },
    });
    const planFile = resolve(root, "partial-profile-plan.json");
    await writeFile(planFile, JSON.stringify(planned.plan));
    const applied = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
    });
    expect(applied).toMatchObject({
      exitCode: 0,
      status: "applied",
      validation: {
        valid: true,
        before: { valid: false, repairable: true },
      },
    });
    expect(
      applied.validation.before.result.coverage.sections.missingSections,
    ).toEqual([]);
    expect(
      applied.validation.result.coverage.sections.expectedSections,
    ).toEqual(["01"]);
  });

  it("rejects edited and root-mismatched plans before authored writes", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "bad-plan.json");
    const edited = structuredClone(report.plan);
    edited.operations[0].target = "README.md";
    await writeFile(planFile, JSON.stringify(edited));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 1 });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });

    const anotherRoot = await adopter();
    const foreignPlanFile = resolve(anotherRoot, "foreign-plan.json");
    await writeFile(foreignPlanFile, JSON.stringify(report.plan));
    expect(
      await runUpgrade(["--apply", foreignPlanFile], {
        cwd: anotherRoot,
        emit: false,
      }),
    ).toMatchObject({ exitCode: 1 });
    await expect(
      readFile(resolve(anotherRoot, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects a target collision introduced after planning", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "collision-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    await mkdir(resolve(root, ".arcshape"), { recursive: true });
    await writeFile(resolve(root, ".arcshape/config.yaml"), "owner data\n");
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 1 });
    expect(await readFile(resolve(root, ".arcshape/config.yaml"), "utf8")).toBe(
      "owner data\n",
    );
  });

  it.each([
    ["unknown operation", (plan) => ({ ...plan, id: "delete-everything/v1" })],
    ["unknown operation version", (plan) => ({ ...plan, version: 99 })],
    ["arbitrary target", (plan) => ({ ...plan, target: "README.md" })],
  ])(
    "rejects a reidentified plan with %s before writes",
    async (_label, edit) => {
      const root = await adopter();
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const planFile = resolve(root, "closed-operation-plan.json");
      const edited = structuredClone(report.plan);
      edited.operations[0] = edit(edited.operations[0]);
      await writeFile(planFile, JSON.stringify(reidentify(edited)));
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 1 });
      await expect(
        readFile(resolve(root, ".arcshape/config.yaml")),
      ).rejects.toMatchObject({ code: "ENOENT" });
    },
  );

  it("rejects changed source bytes before creating the declared target", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "stale-source-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    const source = resolve(
      root,
      "docs/architecture/01-introduction-and-goals/README.md",
    );
    await writeFile(source, `${await readFile(source, "utf8")}local edit\n`);
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 1 });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.skipIf(process.platform === "win32")(
    "refuses an external symlink at the declared configuration parent",
    async () => {
      const root = await adopter();
      const outside = await mkdtemp(
        resolve(tmpdir(), "arcshape-upgrade-outside-"),
      );
      roots.push(outside);
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const planFile = resolve(root, "symlink-target-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      await symlink(outside, resolve(root, ".arcshape"), "dir");

      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 1 });
      await expect(
        readFile(resolve(outside, "config.yaml")),
      ).rejects.toMatchObject({ code: "ENOENT" });
    },
  );

  it("rejects invalid plan encoding and traversal roots before writes", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const invalidEncodingPath = resolve(root, "invalid-encoding.json");
    await writeFile(invalidEncodingPath, Buffer.from([0xff, 0xfe, 0x7b]));
    expect(
      await runUpgrade(["--apply", invalidEncodingPath], {
        cwd: root,
        emit: false,
      }),
    ).toMatchObject({ exitCode: 2 });

    const traversalPath = resolve(root, "traversal-plan.json");
    await writeFile(
      traversalPath,
      JSON.stringify(
        reidentify({
          ...report.plan,
          source: { ...report.plan.source, docs: "../outside" },
        }),
      ),
    );
    expect(
      await runUpgrade(["--apply", traversalPath], {
        cwd: root,
        emit: false,
      }),
    ).toMatchObject({ exitCode: 2 });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.skipIf(process.platform === "win32")(
    "rejects a FIFO plan path without opening or blocking on it",
    async () => {
      const root = await adopter();
      const fifo = resolve(root, "plan.fifo");
      expect(spawnSync("mkfifo", [fifo]).status).toBe(0);
      expect(
        await runUpgrade(["--apply", fifo], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 2 });
      await expect(
        readFile(resolve(root, ".arcshape/config.yaml")),
      ).rejects.toMatchObject({ code: "ENOENT" });
    },
  );

  it("rejects a plan over 1 MiB before parsing or applying it", async () => {
    const root = await adopter();
    const oversizedPlan = resolve(root, "oversized-plan.json");
    await writeFile(oversizedPlan, Buffer.alloc(1024 * 1024 + 1, 0x20));
    const result = await runUpgrade(["--apply", oversizedPlan], {
      cwd: root,
      emit: false,
    });
    expect(result).toMatchObject({
      exitCode: 2,
      diagnostics: [
        {
          code: "PLAN_INVALID",
          message: "Plan must be a regular file no larger than 1 MiB.",
        },
      ],
    });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  const realCitationChildInterruptionTimeoutMs =
    process.platform === "win32" ? 60_000 : 30_000;

  it.each(["prepared", "published"])(
    "resumes a real child interruption after the %s checkpoint",
    async (phase) => {
      const root = await adopter();
      const { providerLink, productId } = await seedCitationStates(root);
      const architectureRoot = resolve(root, "docs/architecture");
      await mkdir(
        resolve(architectureRoot, "01-introduction-and-goals/diagrams"),
        { recursive: true },
      );
      await writeFile(
        resolve(
          architectureRoot,
          "01-introduction-and-goals/diagrams/local.md",
        ),
        "# Local diagram\nThis authored diagram source must remain in place.\n",
      );
      await mkdir(resolve(root, "docs/adr"), { recursive: true });
      await writeFile(
        resolve(root, "docs/adr/ADR-2026-12-local-history.md"),
        "# Local history\nKeep this decision record in place.\n",
      );
      const providerConfigRoot = resolve(root, ".product");
      await writeFile(
        resolve(providerConfigRoot, "provider-mappings.json"),
        '{"externalMappings":[{"name":"shared","path":"../shared"}]}\n',
      );
      await mkdir(resolve(root, ".arcshape"), { recursive: true });
      await writeFile(
        resolve(root, ".arcshape/agent-capabilities.json"),
        '{"schema":"arcshape/agent-capabilities-v1","capabilities":[]}\n',
      );
      const authoredBefore = await fileInventory(root, architectureRoot);
      const productModelRoot = resolve(root, "docs/product/model");
      const productModelBefore = await fileInventory(root, productModelRoot);
      const providerConfigBefore = await fileInventory(
        root,
        providerConfigRoot,
      );
      const expectAuthoredSourcesUnchanged = async () => {
        expect(await fileInventory(root, architectureRoot)).toEqual(
          authoredBefore,
        );
        expect(await fileInventory(root, providerConfigRoot)).toEqual(
          providerConfigBefore,
        );
        expect(await fileInventory(root, productModelRoot)).toEqual(
          productModelBefore,
        );
        expect(
          await readFile(
            resolve(root, "docs/adr/ADR-2026-12-local-history.md"),
            "utf8",
          ),
        ).toBe("# Local history\nKeep this decision record in place.\n");
        expect(
          await readFile(
            resolve(root, ".arcshape/agent-capabilities.json"),
            "utf8",
          ),
        ).toBe(
          '{"schema":"arcshape/agent-capabilities-v1","capabilities":[]}\n',
        );
      };
      const originalConfig = await readFile(
        resolve(root, ".arcshape/config.yaml"),
        "utf8",
      );
      await expectLiveCitationStates(root, providerLink, productId);
      const report = await runUpgrade(
        ["--section-profile", "01,05,09", "--format", "json"],
        {
          cwd: root,
          emit: false,
        },
      );
      const planFile = resolve(root, "crash-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      const moduleUrl = pathToFileURL(
        resolve("packages/cli/src/bin/upgrade.mjs"),
      ).href;
      const interruptionMarker = resolve(root, `${phase}-checkpoint.txt`);
      const script = `
        const { writeFileSync } = await import("node:fs");
        const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
        await runUpgrade(["--apply", process.env.PLAN_FILE], {
          cwd: process.env.ADOPTER_ROOT,
          emit: false,
          onCheckpoint: (name) => {
            if (name === process.env.CRASH_PHASE) {
              writeFileSync(process.env.INTERRUPTION_MARKER, name);
              process.kill(process.pid, "SIGKILL");
            }
          },
        });
        process.stdout.write("NORMAL-COMPLETION\\n");
      `;
      const child = spawnSync(
        process.execPath,
        ["--input-type=module", "-e", script],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            PLAN_FILE: planFile,
            ADOPTER_ROOT: root,
            CRASH_PHASE: phase,
            INTERRUPTION_MARKER: interruptionMarker,
          },
          encoding: "utf8",
        },
      );
      await expectInterruptedChild(child, interruptionMarker, phase);
      await expectAuthoredSourcesUnchanged();
      await expectLiveCitationStates(root, providerLink, productId);
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({
        exitCode: 0,
        status: "applied",
        validation: { valid: true },
      });
      await expectAuthoredSourcesUnchanged();
      await expectLiveCitationStates(root, providerLink, productId);
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "already-applied" });
      await expectAuthoredSourcesUnchanged();
      await expectLiveCitationStates(root, providerLink, productId);
      expect(
        await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "rolled-back" });
      await expectAuthoredSourcesUnchanged();
      expect(
        await readFile(resolve(root, ".arcshape/config.yaml"), "utf8"),
      ).toBe(originalConfig);
      await expectLiveCitationStates(root, providerLink, productId);
    },
    // These real-child cases reverify native and ProductShape citations at
    // each lifecycle boundary; allow Windows extra process-startup headroom.
    realCitationChildInterruptionTimeoutMs,
  );

  it(
    "resumes an interrupted profile append after target publication",
    async () => {
      const root = await adopter();
      const configPath = resolve(root, ".arcshape/config.yaml");
      const originalConfig = "schema: arcshape/v1\n";
      await mkdir(resolve(root, ".arcshape"), { recursive: true });
      await writeFile(configPath, originalConfig);
      const report = await runUpgrade(
        ["--section-profile", "01,05,09", "--format", "json"],
        { cwd: root, emit: false },
      );
      expect(report.plan.operations[0]?.id).toBe("append-section-profile/v1");
      const planFile = resolve(root, "profile-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      const moduleUrl = pathToFileURL(
        resolve("packages/cli/src/bin/upgrade.mjs"),
      ).href;
      const interruptionMarker = resolve(root, "published-checkpoint.txt");
      const script = `
      const { writeFileSync } = await import("node:fs");
      const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
      await runUpgrade(["--apply", process.env.PLAN_FILE], {
        cwd: process.env.ADOPTER_ROOT,
        emit: false,
        onCheckpoint: (name) => {
          if (name === "published") {
            writeFileSync(process.env.INTERRUPTION_MARKER, name);
            process.kill(process.pid, "SIGKILL");
          }
        },
      });
      process.stdout.write("NORMAL-COMPLETION\\n");
    `;
      const child = spawnSync(
        process.execPath,
        ["--input-type=module", "-e", script],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            PLAN_FILE: planFile,
            ADOPTER_ROOT: root,
            INTERRUPTION_MARKER: interruptionMarker,
          },
          encoding: "utf8",
        },
      );
      await expectInterruptedChild(child, interruptionMarker, "published");
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "applied" });
      expect(
        await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "already-applied" });
      expect(
        await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "rolled-back" });
      expect(await readFile(configPath, "utf8")).toBe(originalConfig);
    },
    process.platform === "win32" ? 20_000 : 5_000,
  );

  // prettier-ignore
  it("preserves a later target edit when rollback detects a lost postcondition", async () => {
    const root = await adopter();
    expect(spawnSync("git", ["init", "-q"], { cwd: root }).status).toBe(0);
    expect(
      spawnSync("git", ["add", "docs/architecture"], { cwd: root }).status,
    ).toBe(0);
    expect(
      spawnSync(
        "git",
        [
          "-c",
          "user.name=Tester",
          "-c",
          "user.email=test@example.invalid",
          "commit",
          "-qm",
          "baseline",
        ],
        { cwd: root },
      ).status,
    ).toBe(0);
    const authoredPath = resolve(
      root,
      "docs/architecture/01-introduction-and-goals/README.md",
    );
    await writeFile(
      authoredPath,
      `${await readFile(authoredPath, "utf8")}local edit\n`,
    );
    const userUntracked = resolve(root, "user-notes.md");
    await writeFile(userUntracked, "untracked user data\n");
    const gitBeforeRollback = spawnSync(
      "git",
      ["status", "--short", "--untracked-files=all"],
      { cwd: root, encoding: "utf8" },
    )
      .stdout.split("\n")
      .filter(
        (line) =>
          line.endsWith(
            "docs/architecture/01-introduction-and-goals/README.md",
          ) || line.endsWith("user-notes.md"),
      )
      .sort();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "edited-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ status: "applied" });
    await writeFile(
      resolve(root, ".arcshape/config.yaml"),
      "later owner edit\n",
    );
    const rollback = await runUpgrade(["--rollback", planFile], {
      cwd: root,
      emit: false,
    });
    expect(rollback).toMatchObject({ exitCode: 1 });
    expect(await readFile(resolve(root, ".arcshape/config.yaml"), "utf8")).toBe(
      "later owner edit\n",
    );
    const gitAfterRollback = spawnSync(
      "git",
      ["status", "--short", "--untracked-files=all"],
      { cwd: root, encoding: "utf8" },
    )
      .stdout.split("\n")
      .filter(
        (line) =>
          line.endsWith(
            "docs/architecture/01-introduction-and-goals/README.md",
          ) || line.endsWith("user-notes.md"),
      )
      .sort();
    expect(gitAfterRollback).toEqual(gitBeforeRollback);
    expect(await readFile(userUntracked, "utf8")).toBe("untracked user data\n");
    expect(await readFile(authoredPath, "utf8")).toContain("local edit");
  }, rollbackLostPostconditionTimeout);

  it("rejects a corrupt rollback preimage before changing any target", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "corrupt-preimage-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ status: "applied" });
    const configPath = resolve(root, ".arcshape/config.yaml");
    const appliedConfig = await readFile(configPath, "utf8");
    const preimagePath = resolve(
      root,
      ".arcshape",
      "upgrades",
      report.plan.planId,
      "preimages/0.json",
    );
    await writeFile(preimagePath, JSON.stringify({ exists: false }));

    const rollback = await runUpgrade(["--rollback", planFile], {
      cwd: root,
      emit: false,
    });
    expect(rollback).toMatchObject({ exitCode: 1 });
    expect(rollback.diagnostics[0].code).toBe("PREIMAGE_INVALID");
    expect(await readFile(configPath, "utf8")).toBe(appliedConfig);
  });

  it("rolls back a prepared journal whose target has not been published", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "prepared-rollback-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    const interrupted = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
      onCheckpoint(name) {
        if (name === "prepared") throw new Error("stop after preparation");
      },
    });
    expect(interrupted.exitCode).toBe(1);
    expect(
      await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("allows rollback after unrelated authored documentation changes", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "unrelated-source-rollback-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "applied" });
    const sourcePath = resolve(root, "docs/architecture/README.md");
    const changedSource = `${await readFile(sourcePath, "utf8")}\nLocal edit.\n`;
    await writeFile(sourcePath, changedSource);
    expect(
      await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    expect(await readFile(sourcePath, "utf8")).toBe(changedSource);
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  // prettier-ignore
  it("serializes concurrent apply processes against the same journal", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "concurrent-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    const moduleUrl = pathToFileURL(
      resolve("packages/cli/src/bin/upgrade.mjs"),
    ).href;
    const ownerScript = `
      const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
      const result = await runUpgrade(["--apply", process.env.PLAN_FILE], {
        cwd: process.env.ADOPTER_ROOT,
        emit: false,
        onCheckpoint: async (name) => {
          if (name === "prepared") {
            process.stdout.write("PREPARED\\n");
            await new Promise((resolve) => process.stdin.once("data", resolve));
          }
        },
      });
      process.stdout.write("RESULT " + JSON.stringify(result) + "\\n");
    `;
    const owner = spawn(
      process.execPath,
      ["--input-type=module", "-e", ownerScript],
      {
        cwd: process.cwd(),
        env: { ...process.env, PLAN_FILE: planFile, ADOPTER_ROOT: root },
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    let ownerStdout = "";
    let ownerStderr = "";
    let ownerReady = false;
    let signalOwnerReady;
    let rejectOwnerReady;
    const ownerReadyPromise = new Promise((resolveReady, reject) => {
      signalOwnerReady = resolveReady;
      rejectOwnerReady = reject;
    });
    const ownerClosed = new Promise((resolveClose, reject) => {
      owner.once("error", reject);
      owner.once("close", (code, signal) => resolveClose({ code, signal }));
    });
    owner.stdout.setEncoding("utf8").on("data", (chunk) => {
      ownerStdout += chunk;
      if (!ownerReady && ownerStdout.includes("PREPARED\n")) {
        ownerReady = true;
        signalOwnerReady();
      }
    });
    owner.stderr.setEncoding("utf8").on("data", (chunk) => {
      ownerStderr += chunk;
    });
    ownerClosed.catch(rejectOwnerReady);
    const waitForChild = (promise, child, phase) => {
      let timeout;
      const deadline = new Promise((resolveWait, rejectWait) => {
        timeout = setTimeout(() => {
          child.kill();
          rejectWait(new Error(`${phase} did not finish within 20 seconds`));
        }, 20_000);
      });
      return Promise.race([promise, deadline]).finally(() =>
        clearTimeout(timeout),
      );
    };

    let contender;
    let contenderClosed;
    let contenderStdout = "";
    let contenderStderr = "";
    let ownerExit;
    try {
      await waitForChild(ownerReadyPromise, owner, "owner preparation");
      const contenderScript = `
        const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
        const result = await runUpgrade(["--apply", process.env.PLAN_FILE], {
          cwd: process.env.ADOPTER_ROOT,
          emit: false,
        });
        process.stdout.write(JSON.stringify(result) + "\\n");
      `;
      contender = spawn(
        process.execPath,
        ["--input-type=module", "-e", contenderScript],
        {
          cwd: process.cwd(),
          env: { ...process.env, PLAN_FILE: planFile, ADOPTER_ROOT: root },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      contenderClosed = new Promise((resolveClose, reject) => {
        contender.once("error", reject);
        contender.once("close", (code, signal) => resolveClose({ code, signal }));
      });
      contender.stdout.setEncoding("utf8").on("data", (chunk) => {
        contenderStdout += chunk;
      });
      contender.stderr.setEncoding("utf8").on("data", (chunk) => {
        contenderStderr += chunk;
      });
      const contenderExit = await waitForChild(
        contenderClosed,
        contender,
        "contender completion",
      );
      expect(contenderExit, contenderStderr).toEqual({ code: 0, signal: null });
      const contenderResult = JSON.parse(contenderStdout);
      expect(contenderResult).toMatchObject({ exitCode: 1 });
      expect(["UPGRADE_OWNED", "UPGRADE_CLAIMED"]).toContain(
        contenderResult.diagnostics[0].code,
      );
      owner.stdin.end("continue\\n");
      ownerExit = await waitForChild(ownerClosed, owner, "owner completion");
    } finally {
      if (contender && contender.exitCode === null && contender.signalCode === null)
        contender.kill();
      if (owner.exitCode === null && owner.signalCode === null) {
        owner.stdin.end("continue\\n");
        owner.kill();
      }
      await Promise.allSettled([
        ownerClosed,
        ...(contenderClosed ? [contenderClosed] : []),
      ]);
    }
    expect(ownerExit, ownerStderr).toEqual({ code: 0, signal: null });
    const ownerResult = JSON.parse(
      ownerStdout.match(/^RESULT (.+)$/m)?.[1] ?? "null",
    );
    expect(ownerResult).toMatchObject({ exitCode: 0, status: "applied" });
    expect(
      await readFile(resolve(root, ".arcshape/config.yaml"), "utf8"),
    ).toContain("arcshape/v1");
  }, concurrentApplyProcessTimeout);

  // prettier-ignore
  it("leaves a live owner's staged publication untouched when another apply contends", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "staged-owner-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    const journal = resolve(root, ".arcshape/upgrades", report.plan.planId);
    const manifestPath = resolve(journal, "manifest.json");
    const operation = report.plan.operations[0];
    const output = Buffer.from(
      `${JSON.stringify({ schema: "arcshape/v1" }, null, 2)}\n`,
    );
    expect(createHash("sha256").update(output).digest("hex")).toBe(
      operation.resultDigest.slice("sha256:".length),
    );
    const moduleUrl = pathToFileURL(
      resolve("packages/cli/src/bin/upgrade.mjs"),
    ).href;
    const markerPath = resolve(root, "active-apply-prepared.txt");
    const continuePath = resolve(root, "continue-active-apply.txt");
    const script = `
      const { existsSync, writeFileSync } = await import("node:fs");
      const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
      const result = await runUpgrade(["--apply", process.env.PLAN_FILE], {
        cwd: process.env.ADOPTER_ROOT,
        emit: false,
        onCheckpoint: async (name) => {
          if (name === "prepared") {
            writeFileSync(process.env.READY_FILE, "ready");
            while (!existsSync(process.env.CONTINUE_FILE))
              await new Promise((resolve) => setTimeout(resolve, 5));
          }
        },
      });
      process.stdout.write(JSON.stringify(result) + "\\n");
    `;
    const child = spawn(
      process.execPath,
      ["--input-type=module", "-e", script],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          PLAN_FILE: planFile,
          ADOPTER_ROOT: root,
          READY_FILE: markerPath,
          CONTINUE_FILE: continuePath,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });
    const childClosed = new Promise((resolveExit, reject) => {
      child.once("error", reject);
      child.once("close", (code, signal) => resolveExit({ code, signal }));
    });
    const stageRelative =
      ".arcshape/.arcshape-upgrade-00000000-0000-4000-8000-000000000001.tmp";
    const stagePath = resolve(root, stageRelative);
    const targetPath = resolve(root, operation.target);
    const deadline = Date.now() + 10_000;
    let originalManifest;
    let manifestBeforeContender;
    let stageBeforeContender;
    let identityBeforeContender;
    let stageHandle;
    try {
      while (
        Date.now() < deadline &&
        !(await lstat(markerPath).then(
          () => true,
          () => false,
        ))
      )
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 5));
      expect(await readFile(markerPath, "utf8")).toBe("ready");
      originalManifest = await readFile(manifestPath);
      const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
      await writeFile(stagePath, output, { mode: 0o600 });
      await link(stagePath, targetPath);
      stageHandle = await open(
        stagePath,
        fsConstants.O_RDONLY |
          (fsConstants.O_NOFOLLOW ?? 0) |
          (fsConstants.O_NONBLOCK ?? 0),
      );
      const observedStage = await readHeldRegularFile(stageHandle);
      expect(observedStage.bytes).toEqual(output);
      const stageInfo = observedStage.stat;
      identityBeforeContender = stageInfo;
      manifest.operations[0] = {
        target: operation.target,
        resultDigest: operation.resultDigest,
        phase: "prepared",
        staging: {
          path: stageRelative,
          state: "captured",
          device: String(stageInfo.dev),
          inode: String(stageInfo.ino),
          mode: Number(stageInfo.mode & 0o777n),
        },
      };
      await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
      manifestBeforeContender = await readFile(manifestPath);
      stageBeforeContender = observedStage.bytes;

      const contender = await runUpgrade(["--apply", planFile], {
        cwd: root,
        emit: false,
      });
      expect(contender).toMatchObject({ exitCode: 1 });
      expect(["UPGRADE_OWNED", "UPGRADE_CLAIMED"]).toContain(
        contender.diagnostics[0].code,
      );
      expect(await readFile(manifestPath)).toEqual(manifestBeforeContender);
      const stageAfterContender = await readHeldRegularFile(stageHandle);
      expect(stageAfterContender.bytes).toEqual(stageBeforeContender);
      expect(stageAfterContender.stat.dev).toBe(identityBeforeContender.dev);
      expect(stageAfterContender.stat.ino).toBe(identityBeforeContender.ino);
      expect(stageAfterContender.stat.nlink).toBe(2n);
      const identityAfterContender = await lstat(stagePath, { bigint: true });
      expect(identityAfterContender.dev).toBe(identityBeforeContender.dev);
      expect(identityAfterContender.ino).toBe(identityBeforeContender.ino);
      expect(identityAfterContender.nlink).toBe(2n);
    } finally {
      await stageHandle?.close().catch(() => {});
      await unlink(targetPath).catch(() => {});
      await unlink(stagePath).catch(() => {});
      if (originalManifest) await writeFile(manifestPath, originalManifest);
      await writeFile(continuePath, "continue");
    }
    const winner = await childClosed;
    expect(winner).toEqual({ code: 0, signal: null });
    expect(stderr).toBe("");
    expect(stdout).toContain('"status":"applied"');
    expect(
      await runUpgrade(["--apply", planFile], { cwd: root, emit: false }),
    ).toMatchObject({ exitCode: 0, status: "already-applied" });
    expect(
      await runUpgrade(["--rollback", planFile], {
        cwd: root,
        emit: false,
      }),
    ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    await expect(readFile(targetPath)).rejects.toMatchObject({
      code: "ENOENT",
    });
  }, liveOwnerStagingFixtureTimeout);

  it(
    "refuses rollback while an apply child owns the journal",
    async () => {
      const root = await adopter();
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const planFile = resolve(root, "apply-rollback-race-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      const moduleUrl = pathToFileURL(
        resolve("packages/cli/src/bin/upgrade.mjs"),
      ).href;
      const script = `
      const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
      const result = await runUpgrade(["--apply", process.env.PLAN_FILE], {
        cwd: process.env.ADOPTER_ROOT,
        emit: false,
        onCheckpoint: async (name) => {
          if (name === "prepared") {
            process.stdout.write("APPLY-OWNS-JOURNAL\\n");
            await new Promise((resolve) => setTimeout(resolve, 900));
          }
        },
      });
      process.stdout.write("RESULT " + JSON.stringify(result) + "\\n");
    `;
      const child = spawn(
        process.execPath,
        ["--input-type=module", "-e", script],
        {
          cwd: process.cwd(),
          env: { ...process.env, PLAN_FILE: planFile, ADOPTER_ROOT: root },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      await new Promise((resolveReady, reject) => {
        child.once("error", reject);
        child.stdout.once("data", resolveReady);
      });
      const rollback = await runUpgrade(["--rollback", planFile], {
        cwd: root,
        emit: false,
      });
      expect(rollback.exitCode).toBe(1);
      expect(["UPGRADE_OWNED", "UPGRADE_CLAIMED"]).toContain(
        rollback.diagnostics[0].code,
      );
      const childExit = await new Promise((resolveExit) =>
        child.once("close", (code, signal) => resolveExit({ code, signal })),
      );
      expect(childExit).toEqual({ code: 0, signal: null });
      expect(
        await readFile(resolve(root, ".arcshape/config.yaml"), "utf8"),
      ).toContain("arcshape/v1");
      expect(
        await runUpgrade(["--rollback", planFile], { cwd: root, emit: false }),
      ).toMatchObject({ exitCode: 0, status: "rolled-back" });
    },
    rollbackWhileApplyChildTimeout,
  );

  it(
    "serializes concurrent recovery of one stale owner record",
    async () => {
      const root = await adopter();
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const journal = resolve(
        report.plan.root.path,
        ".arcshape",
        "upgrades",
        report.plan.planId,
      );
      await mkdir(journal, { recursive: true });
      await writeFile(
        resolve(journal, "manifest.json"),
        JSON.stringify({
          schema: "arcshape/upgrade-journal-v1",
          planId: report.plan.planId,
          root: report.plan.root.path,
          phase: "prepared",
          owner: null,
          operations: [],
          validation: null,
        }),
      );
      const deadOwner = spawn(process.execPath, ["-e", ""]);
      const deadPid = deadOwner.pid;
      await new Promise((resolveExit) => deadOwner.once("close", resolveExit));
      await writeFile(
        resolve(journal, "owner.json"),
        JSON.stringify({
          schema: "arcshape/upgrade-owner-v1",
          host: hostname(),
          pid: deadPid,
          nonce: "stale-owner-test",
        }),
      );

      const moduleUrl = pathToFileURL(
        resolve("packages/cli/src/bin/upgrade.mjs"),
      ).href;
      const script = `
      const { runUpgrade } = await import(${JSON.stringify(moduleUrl)});
      const result = await runUpgrade(["--apply", process.env.PLAN_FILE], {
        cwd: process.env.ADOPTER_ROOT,
        emit: false,
        onCheckpoint: async (name) => {
          if (name === "prepared") {
            process.stdout.write("OWNER-CHECKPOINT\\n");
            await new Promise((resolve) => setTimeout(resolve, 900));
          }
        },
      });
      process.stdout.write("RESULT " + JSON.stringify(result) + "\\n");
    `;
      const planFile = resolve(root, "stale-owner-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      const children = Array.from({ length: 3 }, () =>
        spawn(process.execPath, ["--input-type=module", "-e", script], {
          cwd: process.cwd(),
          env: {
            ...process.env,
            PLAN_FILE: planFile,
            ADOPTER_ROOT: root,
          },
          stdio: ["ignore", "pipe", "pipe"],
        }),
      );
      const results = await Promise.all(
        children.map(
          (child) =>
            new Promise((resolveExit, reject) => {
              let stdout = "";
              let stderr = "";
              child.stdout.setEncoding("utf8").on("data", (chunk) => {
                stdout += chunk;
              });
              child.stderr.setEncoding("utf8").on("data", (chunk) => {
                stderr += chunk;
              });
              child.once("error", reject);
              child.once("close", (code, signal) => {
                if (code !== 0 || signal)
                  reject(
                    new Error(`child failed: ${signal ?? code}: ${stderr}`),
                  );
                else resolveExit(stdout);
              });
            }),
        ),
      );
      const outputs = results.join("\n");
      expect(outputs.match(/OWNER-CHECKPOINT/g) ?? [], outputs).toHaveLength(1);
      const applied = [...outputs.matchAll(/RESULT (\{[^\n]+\})/g)].map(
        ([, json]) => JSON.parse(json),
      );
      expect(applied).toHaveLength(3);
      expect(applied.filter(({ status }) => status === "applied")).toHaveLength(
        1,
      );
      expect(applied.every(({ exitCode }) => [0, 1].includes(exitCode))).toBe(
        true,
      );
    },
    concurrentStaleOwnerRecoveryTimeout,
  );

  it("fails closed on an owner record whose liveness cannot be proven", async () => {
    const root = await adopter();
    const report = await runUpgrade(["--format", "json"], {
      cwd: root,
      emit: false,
    });
    const journal = resolve(
      report.plan.root.path,
      ".arcshape/upgrades",
      report.plan.planId,
    );
    await mkdir(journal, { recursive: true });
    await writeFile(
      resolve(journal, "manifest.json"),
      JSON.stringify({
        schema: "arcshape/upgrade-journal-v1",
        planId: report.plan.planId,
        root: report.plan.root.path,
        phase: "prepared",
        owner: null,
        operations: [],
        validation: null,
      }),
    );
    await writeFile(
      resolve(journal, "owner.json"),
      JSON.stringify({
        schema: "arcshape/upgrade-owner-v1",
        host: "unknown-host",
        pid: 99999999,
        nonce: "unknown-owner-test",
      }),
    );
    const planFile = resolve(root, "unknown-owner-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    const result = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
    });
    expect(result.diagnostics[0].code).toBe("UPGRADE_OWNER_UNKNOWN");
    await expect(
      readFile(resolve(root, ".arcshape/config.yaml")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.skipIf(process.platform === "win32")(
    "refuses a redirected owned journal path before target writes",
    async () => {
      const root = await adopter();
      const outside = await mkdtemp(
        resolve(tmpdir(), "arcshape-upgrade-journal-outside-"),
      );
      roots.push(outside);
      const report = await runUpgrade(["--format", "json"], {
        cwd: root,
        emit: false,
      });
      const planFile = resolve(root, "redirected-journal-plan.json");
      await writeFile(planFile, JSON.stringify(report.plan));
      await mkdir(resolve(root, ".arcshape/upgrades"), { recursive: true });
      await symlink(
        outside,
        resolve(root, ".arcshape/upgrades", report.plan.planId),
        "dir",
      );
      const result = await runUpgrade(["--apply", planFile], {
        cwd: root,
        emit: false,
      });
      expect(result.exitCode).toBe(1);
      await expect(
        readFile(resolve(root, ".arcshape/config.yaml")),
      ).rejects.toMatchObject({ code: "ENOENT" });
      expect(await readdir(outside)).toEqual([]);
    },
  );

  it("rechecks an existing target binding immediately before profile publication", async () => {
    const root = await adopter();
    await mkdir(resolve(root, ".arcshape"), { recursive: true });
    const original = "schema: arcshape/v1\n# original\n";
    await writeFile(resolve(root, ".arcshape/config.yaml"), original);
    const report = await runUpgrade(["--section-profile", "01,05"], {
      cwd: root,
      emit: false,
    });
    const planFile = resolve(root, "race-plan.json");
    await writeFile(planFile, JSON.stringify(report.plan));
    const result = await runUpgrade(["--apply", planFile], {
      cwd: root,
      emit: false,
      onCheckpoint: async (name) => {
        if (name === "before-publish")
          await writeFile(
            resolve(root, ".arcshape/config.yaml"),
            "concurrent owner edit\n",
          );
      },
    });
    expect(result).toMatchObject({ exitCode: 1 });
    expect(await readFile(resolve(root, ".arcshape/config.yaml"), "utf8")).toBe(
      "concurrent owner edit\n",
    );
  });
});
