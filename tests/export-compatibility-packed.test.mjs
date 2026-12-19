import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:https";
import {
  access,
  cp,
  lstat,
  mkdir,
  mkdtemp,
  open,
  realpath,
  readFile,
  readdir,
  rm,
  rename,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../packages/cli",
);
const temporaryDirectories = [];
const activeServers = [];
const activeChildren = new Set();
const activeWork = new Set();
const packedFixture = {};
let teardownStarted = false;
const npmInstallOutputLimitChars = 4_000;
const packedProviderIntegrationTimeoutMs =
  process.platform === "win32" ? 120_000 : 60_000;
const packedImpactIntegrationTimeoutMs =
  process.platform === "win32" ? 90_000 : 45_000;
const packedUpgradeInterruptionTimeoutMs =
  process.platform === "win32" ? 90_000 : 45_000;
// This packed lifecycle adds public native and ProductShape state checks at
// both ends of a real installed interruption/resume/reapply/rollback flow.
const packedCitationLifecycleTimeoutMs =
  process.platform === "win32" ? 240_000 : 120_000;
// Windows phase ceilings total 485s (seven OpenSSL probes, TLS, pack, and npm
// ci); leave additional time for child termination and setup cleanup.
const packedSetupTimeoutMs = process.platform === "win32" ? 600_000 : 300_000;
// Removing the installed adopter is slower on Windows; inner test and command
// budgets remain independently bounded above.
const packedTeardownTimeoutMs = process.platform === "win32" ? 120_000 : 30_000;

afterAll(async () => {
  await runTeardownPhase("settle-fixture-work", settleFixtureWork);
  await runTeardownPhase("close-mock-servers", () =>
    Promise.all(activeServers.splice(0).map(closeServer)),
  );
  await runTeardownPhase("remove-temporary-directories", () =>
    Promise.all(
      temporaryDirectories
        .splice(0)
        .map((directory) => rm(directory, { recursive: true, force: true })),
    ),
  );
}, packedTeardownTimeoutMs);

async function runTeardownPhase(label, action) {
  const startedAt = performance.now();
  process.stderr.write(
    `[packed-export teardown] phase=${label} status=started\n`,
  );
  try {
    await action();
  } catch (error) {
    process.stderr.write(
      `[packed-export teardown] phase=${label} status=failed elapsedMs=${Math.round(performance.now() - startedAt)}\n`,
    );
    throw error;
  }
  process.stderr.write(
    `[packed-export teardown] phase=${label} status=completed elapsedMs=${Math.round(performance.now() - startedAt)}\n`,
  );
}

function trackFixtureWork(action) {
  if (teardownStarted)
    throw new Error("Packed fixture work cannot start during teardown.");
  const task = Promise.resolve().then(action);
  const settled = task.then(
    () => undefined,
    () => undefined,
  );
  activeWork.add(settled);
  void settled.then(() => activeWork.delete(settled));
  return task;
}

async function settleFixtureWork() {
  teardownStarted = true;
  await Promise.all([...activeChildren].map(stopChild));
  while (activeWork.size > 0) await Promise.all([...activeWork]);
}

describe("packed export compatibility", () => {
  beforeAll(
    () =>
      trackFixtureWork(async () => {
        const npmCli = process.env.npm_execpath;
        expect(npmCli, "run this test with npm test").toBeTruthy();

        packedFixture.sandbox = await realpath(
          await mkdtemp(join(tmpdir(), "arcshape-141-packed-")),
        );
        temporaryDirectories.push(packedFixture.sandbox);
        const tarballs = join(packedFixture.sandbox, "tarballs");
        const adopter = join(packedFixture.sandbox, "adopter");
        const tlsDirectory = join(packedFixture.sandbox, "mock-confluence-tls");
        await mkdir(tarballs, { recursive: true });
        await mkdir(adopter, { recursive: true });
        await mkdir(tlsDirectory, { recursive: true });
        const tls = await createMockTlsFixtures(tlsDirectory);
        const packed = await runPhase("npm pack", () =>
          runCommand(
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
            { cwd: packageRoot, timeoutMs: 120_000 },
          ),
        );
        expect(packed.exitCode, `npm pack: ${packed.stderr}`).toBe(0);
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
        // Windows package extraction and integrity checks are slower, so give
        // this one offline installation a bounded, platform-specific budget.
        const offlineInstallTimeoutMs =
          process.platform === "win32" ? 300_000 : 120_000;
        const installed = await runPhase("offline adopter install", () =>
          runCommand(
            process.execPath,
            [
              npmCli,
              "ci",
              "--ignore-scripts",
              "--no-audit",
              "--no-fund",
              "--offline",
              "--loglevel",
              "verbose",
              "--timing",
            ],
            {
              cwd: adopter,
              timeoutMs: offlineInstallTimeoutMs,
              maxCapturedOutputChars: npmInstallOutputLimitChars,
            },
          ),
        );
        expect(installed.exitCode, `offline npm ci: ${installed.stderr}`).toBe(
          0,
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
        process.stdout.write(
          `[packed-export package] ${JSON.stringify({
            name: packRecord.name,
            version: packRecord.version,
            shasum: packRecord.shasum,
            integrity: packRecord.integrity ?? null,
            size: packRecord.size ?? null,
            platform: process.platform,
            architecture: process.arch,
            node: process.version,
          })}\n`,
        );
        expect(
          (await lstat(join(adopter, "node_modules"))).isSymbolicLink(),
        ).toBe(false);
        const publicBinShim = join(
          adopter,
          "node_modules/.bin",
          process.platform === "win32" ? "arcshape.cmd" : "arcshape",
        );
        await access(publicBinShim);
        packedFixture.publicBin = join(
          packageDirectory,
          installedPackage.bin.arcshape,
        );
        packedFixture.packageDirectory = packageDirectory;
        packedFixture.tls = tls;
        packedFixture.endpoint = await startMockConfluence(tls);
      }),
    packedSetupTimeoutMs,
  );

  it.each(["prepared", "published"])(
    "resumes, reapplies, and rolls back an installed CLI interruption at %s",
    (phase) =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, `packed-upgrade-${phase}`);
        await seedFixture(root, "F-CORE");
        const git = (args) =>
          execFileSync("git", args, {
            cwd: root,
            env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
            stdio: ["ignore", "pipe", "pipe"],
          });
        const localTrackedPath = join(root, "local-adopter-notes.md");
        const localTrackedBefore = Buffer.from(
          "This note belongs to the adopter.\n",
        );
        const localTrackedDirty = Buffer.from(
          "This note has an unsaved adopter edit.\n",
        );
        const localUntrackedPath = join(root, "local-untracked-note.md");
        const localUntrackedBytes = Buffer.from(
          "Untracked adopter note remains untouched.\n",
        );
        const localIgnoredPath = join(root, "local-ignored-note.md");
        const localIgnoredBytes = Buffer.from(
          "Ignored adopter note remains untouched.\n",
        );
        await writeFile(localTrackedPath, localTrackedBefore);
        git(["init", "--quiet"]);
        disableAutomaticGitMaintenance(git);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        git(["add", "--all"]);
        git(["commit", "--quiet", "-m", "seed dirty adopter fixture"]);
        await writeFile(localTrackedPath, localTrackedDirty);
        await writeFile(localUntrackedPath, localUntrackedBytes);
        const excludePath = join(root, ".git/info/exclude");
        const excludeBefore = await readFile(excludePath);
        const excludeAfter = Buffer.concat([
          excludeBefore,
          Buffer.from("\n/local-ignored-note.md\n"),
        ]);
        await writeFile(excludePath, excludeAfter);
        await writeFile(localIgnoredPath, localIgnoredBytes);
        const gitHeadBefore = git(["rev-parse", "HEAD"]).toString().trim();
        const gitIndexBefore = await readFile(join(root, ".git/index"));
        const assertDirtyGitPreserved = async () => {
          const status = git([
            "status",
            "--porcelain=v1",
            "--untracked-files=all",
            "--ignored=matching",
          ]).toString();
          expect(status).toContain(" M local-adopter-notes.md");
          expect(status).toContain("?? local-untracked-note.md");
          expect(status).toContain("!! local-ignored-note.md");
          expect(git(["rev-parse", "HEAD"]).toString().trim()).toBe(
            gitHeadBefore,
          );
          expect(await readFile(join(root, ".git/index"))).toEqual(
            gitIndexBefore,
          );
          expect(await readFile(excludePath)).toEqual(excludeAfter);
          expect(await readFile(localTrackedPath)).toEqual(localTrackedDirty);
          expect(await readFile(localUntrackedPath)).toEqual(
            localUntrackedBytes,
          );
          expect(await readFile(localIgnoredPath)).toEqual(localIgnoredBytes);
        };
        await assertDirtyGitPreserved();
        const configPath = join(root, ".arcshape/config.yaml");
        await writeFile(configPath, "schema: arcshape/v1\n# local profile\n");
        const originalConfig = await readFile(configPath);
        const planPath = join(sandbox, `packed-upgrade-${phase}-plan.json`);
        const planResult = await runInstalledCli(
          `packed upgrade ${phase} plan`,
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--section-profile",
            "01,05,09",
            "--format",
            "json",
          ],
        );
        expect(planResult.exitCode, planResult.stderr).toBe(0);
        const plan = JSON.parse(planResult.stdout).plan;
        expect(plan.operations).toHaveLength(1);
        const [operation] = plan.operations;
        expect(operation).toMatchObject({
          id: "append-section-profile/v1",
          target: ".arcshape/config.yaml",
          expected: { exists: true },
        });
        await writeFile(planPath, JSON.stringify(plan));

        const authoredBefore = await byteInventory(root, [
          "node_modules/",
          ".arcshape/upgrades/",
          ".arcshape/config.yaml",
          ".git/",
        ]);
        const completeBefore = await byteInventory(root, [
          "node_modules/",
          ".arcshape/upgrades/",
          ".git/",
        ]);
        const packageBefore = await byteInventory(packageDirectory);
        const instrumentation = await writeUpgradeCheckpointInstrumentation(
          sandbox,
          publicBin,
          phase,
        );
        const apply = spawnInstrumentedInstalledCli(
          root,
          planPath,
          phase,
          instrumentation,
        );
        const checkpoint = await waitForUpgradeCheckpoint(apply, phase);
        expect(checkpoint).toEqual({ type: "upgrade-checkpoint", phase });
        await assertDirtyGitPreserved();
        process.stdout.write(
          `${JSON.stringify({
            event: "packed-upgrade-interruption-checkpoint",
            node: process.version,
            execPath: process.execPath,
            platform: process.platform,
            checkpoint: phase,
          })}\n`,
        );

        const journal = join(root, ".arcshape/upgrades", plan.planId);
        const manifest = JSON.parse(
          await readFile(join(journal, "manifest.json"), "utf8"),
        );
        expect(manifest).toMatchObject({
          schema: "arcshape/upgrade-journal-v1",
          planId: plan.planId,
          phase: "prepared",
          operations: [
            {
              target: operation.target,
              resultDigest: operation.resultDigest,
              phase: "prepared",
            },
          ],
        });
        const preimage = JSON.parse(
          await readFile(join(journal, "preimages/0.json"), "utf8"),
        );
        expect(preimage).toMatchObject({
          exists: true,
          digest: operation.expected.digest,
          bytes: originalConfig.toString("base64"),
        });

        const expectedPublishedConfig = Buffer.concat([
          originalConfig,
          Buffer.from(operation.parameters.suffix),
        ]);
        if (phase === "prepared")
          expect(await readFile(configPath)).toEqual(originalConfig);
        else {
          expect(await readFile(configPath)).toEqual(expectedPublishedConfig);
          expect(sha256Digest(expectedPublishedConfig)).toBe(
            operation.resultDigest,
          );
        }

        const interrupted = await interruptPackedCliChild(apply);
        expect(interrupted.code === 0 && interrupted.signal === null).toBe(
          false,
        );
        await expectByteInventory(root, authoredBefore, [
          "node_modules/",
          ".arcshape/upgrades/",
          ".arcshape/config.yaml",
          ".git/",
        ]);
        await assertDirtyGitPreserved();
        if (phase === "prepared")
          expect(await readFile(configPath)).toEqual(originalConfig);
        else
          expect(await readFile(configPath)).toEqual(expectedPublishedConfig);

        const resumed = await runInstalledCli(
          `plain installed CLI resume after ${phase}`,
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(resumed.exitCode, resumed.stderr).toBe(0);
        expect(resumed.stdout).toContain(`Upgrade applied (${plan.planId})`);
        expect(await readFile(configPath)).toEqual(expectedPublishedConfig);
        await expectByteInventory(root, authoredBefore, [
          "node_modules/",
          ".arcshape/upgrades/",
          ".arcshape/config.yaml",
          ".git/",
        ]);
        await assertDirtyGitPreserved();

        const reapplied = await runInstalledCli(
          `plain installed CLI reapply after ${phase}`,
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(reapplied.exitCode, reapplied.stderr).toBe(0);
        expect(reapplied.stdout).toContain(
          `Upgrade already-applied (${plan.planId})`,
        );
        await expectByteInventory(root, authoredBefore, [
          "node_modules/",
          ".arcshape/upgrades/",
          ".arcshape/config.yaml",
          ".git/",
        ]);
        await assertDirtyGitPreserved();

        const rolledBack = await runInstalledCli(
          `plain installed CLI rollback after ${phase}`,
          publicBin,
          root,
          ["upgrade", "--rollback", planPath],
        );
        expect(rolledBack.exitCode, rolledBack.stderr).toBe(0);
        expect(rolledBack.stdout).toContain(
          `Upgrade rolled-back (${plan.planId})`,
        );
        expect(await readFile(configPath)).toEqual(originalConfig);
        await expectByteInventory(root, completeBefore, [
          "node_modules/",
          ".arcshape/upgrades/",
          ".git/",
        ]);
        await assertDirtyGitPreserved();
        await expectByteInventory(packageDirectory, packageBefore);
      }),
    packedUpgradeInterruptionTimeoutMs,
  );

  it.each([
    ["non-Git", false],
    ["dirty Git", true],
  ])(
    "recovers a localized %s adopter without overwriting later edits",
    (variant, withGit) =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(
          sandbox,
          `packed-upgrade-localized-${withGit ? "dirty-git" : "non-git"}`,
        );
        await seedFixture(root, "F-CORE");
        const docsRoot = "docs/arquitectura-local";
        await cp(
          resolve(packageRoot, "../../examples/starwars-deathstar/es"),
          join(root, docsRoot),
          { recursive: true },
        );
        const readmePath = join(root, docsRoot, "README.md");
        const seededReadme = await readFile(readmePath);
        const outOf09AdrPath = join(root, "docs/adr/ADR-2026-12-existing.md");
        const outOf09Adr = Buffer.from(
          "# Existing decision\n\nStatus: Accepted\n\nKeep this record unchanged.\n",
        );
        await mkdir(dirname(outOf09AdrPath), { recursive: true });
        await writeFile(outOf09AdrPath, outOf09Adr);
        const pins = await seedPackedUpgradeCitationStates(root, publicBin);
        await assertPackedUpgradeCitationStates(root, publicBin, pins);
        const git = (args) =>
          execFileSync("git", args, {
            cwd: root,
            stdio: ["ignore", "pipe", "pipe"],
          });
        if (withGit) {
          await writeFile(
            join(root, ".gitignore"),
            "node_modules/\n.arcshape/cache/\n",
          );
          git(["init", "--quiet"]);
          disableAutomaticGitMaintenance(git);
          git(["config", "user.name", "ArcShape Test"]);
          git(["config", "user.email", "test@example.invalid"]);
          git(["add", "--all"]);
          git(["commit", "--quiet", "-m", "seed localized adopter"]);
        }
        const dirtyReadme = Buffer.concat([
          seededReadme,
          Buffer.from("\nLocal unsaved architecture note.\n"),
        ]);
        await writeFile(readmePath, dirtyReadme);
        const untrackedNotePath = join(root, docsRoot, ".local-state");
        const untrackedNote = Buffer.from(
          "Authored outside the migration operation.\n",
        );
        await writeFile(untrackedNotePath, untrackedNote);
        const staleCachePath = join(root, ".arcshape/cache/index-v2.json");
        const staleCache = Buffer.from('{"schema":"old-index"}\n');
        if (!withGit)
          await expect(lstat(join(root, ".git"))).rejects.toMatchObject({
            code: "ENOENT",
          });
        const captureGitState = async () => ({
          head: git(["rev-parse", "HEAD"]).toString().trim(),
          status: git([
            "status",
            "--porcelain=v1",
            "--untracked-files=all",
            "--ignored=matching",
          ]).toString(),
          index: await readFile(join(root, ".git/index")),
        });
        const assertGitPreserved = async (expected) => {
          if (!withGit) return;
          const current = await captureGitState();
          expect(current.head).toBe(expected.head);
          expect(current.index).toEqual(expected.index);
          const unrelatedStatus = (status) =>
            status
              .split("\n")
              .filter(Boolean)
              .filter((line) => {
                const path = line.slice(3);
                return (
                  path !== ".arcshape/config.yaml" &&
                  !path.startsWith(".arcshape/upgrades/")
                );
              });
          expect(unrelatedStatus(current.status)).toEqual(
            unrelatedStatus(expected.status),
          );
          expect(await readFile(readmePath)).toEqual(dirtyReadme);
          expect(await readFile(untrackedNotePath)).toEqual(untrackedNote);
        };
        const dirtyGitBaseline = withGit ? await captureGitState() : null;
        if (withGit) {
          expect(dirtyGitBaseline.status).toContain(` M ${docsRoot}/README.md`);
          expect(dirtyGitBaseline.status).toContain(
            `?? ${docsRoot}/.local-state`,
          );
        }
        const planPath = join(
          sandbox,
          `localized-${withGit ? "dirty-git" : "non-git"}-plan.json`,
        );
        const absentCacheBefore = await byteInventory(root, ["node_modules/"]);
        let cacheParentEntries = [];
        try {
          cacheParentEntries = await readdir(dirname(staleCachePath));
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
        expect(
          cacheParentEntries.some(
            (entry) => entry.toLowerCase() === "index-v2.json",
          ),
        ).toBe(false);
        expect(absentCacheBefore.has(".arcshape/cache/index-v2.json")).toBe(
          false,
        );
        const absentCacheDryRun = await runInstalledCli(
          `localized ${variant} dry run with absent cache`,
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--docs",
            docsRoot,
            "--section-profile",
            "01,05,09",
            "--format",
            "json",
          ],
        );
        expect(absentCacheDryRun.exitCode, absentCacheDryRun.stderr).toBe(0);
        expect(await byteInventory(root, ["node_modules/"])).toEqual(
          absentCacheBefore,
        );
        await assertGitPreserved(dirtyGitBaseline);
        await expect(
          lstat(join(root, ".arcshape/upgrades")),
        ).rejects.toMatchObject({
          code: "ENOENT",
        });

        await mkdir(dirname(staleCachePath), { recursive: true });
        await writeFile(staleCachePath, staleCache);
        const staleCacheGitState = withGit ? await captureGitState() : null;
        const staleCacheBefore = await byteInventory(root, ["node_modules/"]);
        const dryRun = await runInstalledCli(
          `localized ${variant} dry run with stale cache`,
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--docs",
            docsRoot,
            "--section-profile",
            "01,05,09",
            "--format",
            "json",
          ],
        );
        expect(dryRun.exitCode, dryRun.stderr).toBe(0);
        const plan = JSON.parse(dryRun.stdout).plan;
        expect(plan.source.docs).toBe(docsRoot);
        expect(plan.operations).toEqual([
          expect.objectContaining({
            id: "append-section-profile/v1",
            target: ".arcshape/config.yaml",
          }),
        ]);
        const adrLocationReview = plan.manualActions.find(
          ({ code }) => code === "ADR_LOCATION_REVIEW",
        );
        expect(adrLocationReview).toMatchObject({
          files: expect.arrayContaining(["docs/adr/ADR-2026-12-existing.md"]),
          message:
            "ADR-like files outside section 09 need an explicit reviewed mapping; no relocation is planned.",
        });
        await expectByteInventory(root, staleCacheBefore, ["node_modules/"]);
        await assertGitPreserved(staleCacheGitState);
        expect(await readFile(staleCachePath)).toEqual(staleCache);
        await assertGitPreserved(staleCacheGitState);
        await writeFile(planPath, `${JSON.stringify(plan)}\n`);

        const unrelatedBefore = await byteInventory(root, [
          "node_modules/",
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);
        const packageBefore = await byteInventory(packageDirectory);
        const instrumentation = await writeUpgradeCheckpointInstrumentation(
          sandbox,
          publicBin,
          "localized-non-git-published",
        );
        const apply = spawnInstrumentedInstalledCli(
          root,
          planPath,
          "published",
          instrumentation,
        );
        expect(await waitForUpgradeCheckpoint(apply, "published")).toEqual({
          type: "upgrade-checkpoint",
          phase: "published",
        });
        const configPath = join(root, ".arcshape/config.yaml");
        const originalConfig = Buffer.from(
          "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
        );
        const expectedConfig = Buffer.concat([
          originalConfig,
          Buffer.from(plan.operations[0].parameters.suffix),
        ]);
        expect(await readFile(configPath)).toEqual(expectedConfig);
        await assertGitPreserved(staleCacheGitState);
        const journal = join(root, ".arcshape/upgrades", plan.planId);
        const preimage = JSON.parse(
          await readFile(join(journal, "preimages/0.json"), "utf8"),
        );
        expect(preimage).toMatchObject({
          exists: true,
          digest: plan.operations[0].expected.digest,
        });
        expect(Buffer.from(preimage.bytes, "base64")).toEqual(
          Buffer.from(
            "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
          ),
        );
        const interrupted = await interruptPackedCliChild(apply);
        expect(interrupted.code === 0 && interrupted.signal === null).toBe(
          false,
        );
        await expectByteInventory(root, unrelatedBefore, [
          "node_modules/",
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);
        expect(await readFile(configPath)).toEqual(expectedConfig);

        const resumed = await runInstalledCli(
          `localized ${variant} resume after published interruption`,
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(resumed.exitCode, resumed.stderr).toBe(0);
        expect(resumed.stdout).toContain(`Upgrade applied (${plan.planId})`);
        expect(await readFile(configPath)).toEqual(expectedConfig);
        await assertGitPreserved(staleCacheGitState);
        const reapplied = await runInstalledCli(
          `localized ${variant} recognizes completed reapplication`,
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(reapplied.exitCode, reapplied.stderr).toBe(0);
        expect(reapplied.stdout).toContain(
          `Upgrade already-applied (${plan.planId})`,
        );
        expect(await readFile(configPath)).toEqual(expectedConfig);
        await assertGitPreserved(staleCacheGitState);

        const laterEdit = Buffer.concat([
          expectedConfig,
          Buffer.from("# Kept later adopter edit\n"),
        ]);
        await writeFile(configPath, laterEdit);
        const rollback = await runInstalledCli(
          `localized ${variant} rollback preserves later target edit`,
          publicBin,
          root,
          ["upgrade", "--rollback", planPath],
        );
        expect(rollback.exitCode).toBe(1);
        expect(rollback.stderr).toContain("ROLLBACK_POSTCONDITION_MISMATCH");
        expect(await readFile(configPath)).toEqual(laterEdit);
        await assertGitPreserved(staleCacheGitState);
        await assertPackedUpgradeCitationStates(root, publicBin, pins);
        await expectByteInventory(root, unrelatedBefore, [
          "node_modules/",
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);
        expect(await readFile(readmePath)).toEqual(dirtyReadme);
        expect(await readFile(untrackedNotePath)).toEqual(untrackedNote);
        expect(await readFile(outOf09AdrPath)).toEqual(outOf09Adr);
        expect(await readFile(staleCachePath)).toEqual(staleCache);
        await expectByteInventory(packageDirectory, packageBefore);
      }),
    packedCitationLifecycleTimeoutMs,
  );

  it(
    "refuses an installed upgrade plan after a selected source changes",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-upgrade-stale-source");
        await seedFixture(root, "F-CORE");
        const configPath = join(root, ".arcshape/config.yaml");
        const originalConfig = Buffer.from("schema: arcshape/v1\n");
        await writeFile(configPath, originalConfig);
        const sourcePath = join(
          root,
          "docs/architecture/01-section-01/README.md",
        );
        const planPath = join(sandbox, "packed-upgrade-stale-source-plan.json");
        const packageBefore = await byteInventory(packageDirectory);
        const planned = await runInstalledCli(
          "packed upgrade plan before a selected source edit",
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--section-profile",
            "01,05,09",
            "--format",
            "json",
          ],
        );
        expect(planned.exitCode, planned.stderr).toBe(0);
        const plan = JSON.parse(planned.stdout).plan;
        expect(plan.source.inventory).toContainEqual(
          expect.objectContaining({
            path: "docs/architecture/01-section-01/README.md",
          }),
        );
        expect(plan.operations).toContainEqual(
          expect.objectContaining({
            id: "append-section-profile/v1",
            target: ".arcshape/config.yaml",
          }),
        );
        await writeFile(planPath, `${JSON.stringify(plan)}\n`);

        const changedSource = Buffer.concat([
          await readFile(sourcePath),
          Buffer.from("\nAn authored edit after planning.\n"),
        ]);
        await writeFile(sourcePath, changedSource);
        const beforeApply = await byteInventory(root);
        const apply = await runInstalledCli(
          "packed upgrade refuses the stale selected source plan",
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(apply.exitCode).toBe(1);
        expect(`${apply.stderr}\n${apply.stdout}`).toContain("SOURCE_CHANGED");
        await expectByteInventory(root, beforeApply);
        await expectByteInventory(packageDirectory, packageBefore);
        expect(await readFile(sourcePath)).toEqual(changedSource);
        expect(await readFile(configPath)).toEqual(originalConfig);
        await expect(
          lstat(join(root, ".arcshape/upgrades", plan.planId)),
        ).rejects.toMatchObject({ code: "ENOENT" });
      }),
    packedUpgradeInterruptionTimeoutMs,
  );

  it(
    "refuses an installed plan when an absent configuration target collides",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-upgrade-target-collision");
        await seedFixture(root, "F-CORE");
        const configPath = join(root, ".arcshape/config.yaml");
        await rm(configPath);
        const cachePath = join(root, ".arcshape/cache/index-v2.json");
        const cacheBytes = Buffer.from('{"schema":"stale-cache"}\n');
        await mkdir(dirname(cachePath), { recursive: true });
        await writeFile(cachePath, cacheBytes);
        const planPath = join(
          sandbox,
          "packed-upgrade-target-collision-plan.json",
        );
        const packageBefore = await byteInventory(packageDirectory);
        const authoredBeforePlan = await byteInventory(root);

        const planned = await runInstalledCli(
          "packed upgrade plan with an absent configuration target",
          publicBin,
          root,
          ["upgrade", "--dry-run", "--format", "json"],
        );
        expect(planned.exitCode, planned.stderr).toBe(0);
        const plan = JSON.parse(planned.stdout).plan;
        expect(plan.operations).toEqual([
          expect.objectContaining({
            id: "create-project-config/v1",
            target: ".arcshape/config.yaml",
            expected: { exists: false },
          }),
        ]);
        await expectByteInventory(root, authoredBeforePlan);
        expect(await readFile(cachePath)).toEqual(cacheBytes);
        await writeFile(planPath, `${JSON.stringify(plan)}\n`);

        const collisionBytes = Buffer.from("owner data\n");
        await writeFile(configPath, collisionBytes);
        const beforeApply = await byteInventory(root);
        const apply = await runInstalledCli(
          "packed upgrade refuses the unexpected configuration target",
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(apply.exitCode).toBe(1);
        expect(`${apply.stderr}\n${apply.stdout}`).toContain("TARGET_CHANGED");
        await expectByteInventory(root, beforeApply);
        await expectByteInventory(packageDirectory, packageBefore);
        expect(await readFile(configPath)).toEqual(collisionBytes);
        expect(await readFile(cachePath)).toEqual(cacheBytes);
        await expect(
          lstat(join(root, ".arcshape/upgrades", plan.planId)),
        ).rejects.toMatchObject({ code: "ENOENT" });
      }),
    packedUpgradeInterruptionTimeoutMs,
  );

  it(
    "keeps an installed qualified provider uninvoked during default upgrade planning and apply",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-upgrade-default-provider");
        await seedFixture(root, "F-CORE");
        const configPath = join(root, ".arcshape/config.yaml");
        await writeFile(
          configPath,
          "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
        );
        const providerFixture = await writeInvocationRecordingProvider(root);
        const packageBefore = await byteInventory(packageDirectory);
        const markerAbsent = async () =>
          expect(lstat(providerFixture.markerPath)).rejects.toMatchObject({
            code: "ENOENT",
          });

        const directInvocation = await runCommand(
          process.execPath,
          [providerFixture.bin, "inspect", "FR-ARC42-DOCUMENTATION"],
          { cwd: root, timeoutMs: 10_000 },
        );
        expect(directInvocation.exitCode, directInvocation.stderr).toBe(0);
        expect(await readFile(providerFixture.markerPath, "utf8")).toBe(
          "invoked\n",
        );
        await rm(providerFixture.markerPath);

        const planPath = join(
          sandbox,
          "packed-upgrade-default-provider-plan.json",
        );
        const dryRun = await runInstalledCli(
          "packed default upgrade with qualified provider installed",
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--section-profile",
            "01,05,09",
            "--format",
            "json",
          ],
        );
        expect(dryRun.exitCode, dryRun.stderr).toBe(0);
        const report = JSON.parse(dryRun.stdout);
        expect(report.plan.provider).toBe("not-requested");
        expect(report).not.toHaveProperty("providerValidation");
        await markerAbsent();
        await writeFile(planPath, `${JSON.stringify(report.plan)}\n`);

        const apply = await runInstalledCli(
          "packed default upgrade apply with qualified provider installed",
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(apply.exitCode, apply.stderr).toBe(0);
        expect(apply.stdout).toContain("Upgrade applied");
        await markerAbsent();
        await expectByteInventory(packageDirectory, packageBefore);
      }),
    packedProviderIntegrationTimeoutMs,
  );

  it(
    "preserves current and stale public pins through packed upgrade recovery",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-upgrade-citation-lifecycle");
        await seedFixture(root, "F-CORE");
        const pins = await seedPackedUpgradeCitationStates(root, publicBin);
        await mkdir(join(root, ".product"), { recursive: true });
        await writeFile(
          join(root, ".product/provider-mappings.json"),
          '{"externalMappings":[{"name":"shared","path":"../shared"}]}\n',
        );
        await writeFile(
          join(root, ".arcshape/agent-capabilities.json"),
          '{"schema":"arcshape/agent-capabilities-v1","capabilities":[]}\n',
        );
        const configPath = join(root, ".arcshape/config.yaml");
        const originalConfig = await readFile(configPath);
        const planPath = join(sandbox, "packed-upgrade-citation-plan.json");
        const packageBefore = await byteInventory(packageDirectory);
        const authoredBefore = await byteInventory(root, ["node_modules/"]);
        const preservedBefore = await byteInventory(root, [
          "node_modules/",
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);
        expect(preservedBefore.has(".product/provider-mappings.json")).toBe(
          true,
        );
        expect(preservedBefore.has(".arcshape/agent-capabilities.json")).toBe(
          true,
        );
        const expectAuthoredBytesUnchanged = () =>
          expectByteInventory(root, preservedBefore, [
            "node_modules/",
            ".arcshape/config.yaml",
            ".arcshape/upgrades/",
          ]);
        await assertPackedUpgradeCitationStates(root, publicBin, pins);
        const dryRun = await runInstalledCli(
          "packed citation-bearing upgrade dry run",
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--section-profile",
            "01,05,09",
            "--citations",
            "--format",
            "json",
          ],
        );
        expect(dryRun.exitCode, dryRun.stderr).toBe(0);
        const report = JSON.parse(dryRun.stdout);
        expect(report.plan.provider).toBe("explicit-requested");
        expect(report.providerValidation.exitCode).toBe(0);
        expectPackedProductValidation(report.providerValidation.result);
        await expectByteInventory(root, authoredBefore, ["node_modules/"]);
        await writeFile(planPath, `${JSON.stringify(report.plan)}\n`);

        const operation = report.plan.operations[0];
        expect(operation).toMatchObject({
          id: "append-section-profile/v1",
          target: ".arcshape/config.yaml",
        });
        const expectedConfig = Buffer.concat([
          originalConfig,
          Buffer.from(operation.parameters.suffix),
        ]);
        const instrumentation = await writeUpgradeCheckpointInstrumentation(
          sandbox,
          publicBin,
          "published-citation-lifecycle",
        );
        const apply = spawnInstrumentedInstalledCli(
          root,
          planPath,
          "published",
          instrumentation,
        );
        expect(await waitForUpgradeCheckpoint(apply, "published")).toEqual({
          type: "upgrade-checkpoint",
          phase: "published",
        });
        expect(await readFile(configPath)).toEqual(expectedConfig);
        await expectAuthoredBytesUnchanged();

        const interrupted = await interruptPackedCliChild(apply);
        expect(interrupted.code === 0 && interrupted.signal === null).toBe(
          false,
        );
        expect(await readFile(configPath)).toEqual(expectedConfig);
        await expectAuthoredBytesUnchanged();

        const resumed = await runInstalledCli(
          "plain packed CLI resumes citation-bearing upgrade",
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(resumed.exitCode, resumed.stderr).toBe(0);
        expect(resumed.stdout).toContain(
          `Upgrade applied (${report.plan.planId})`,
        );
        expect(await readFile(configPath)).toEqual(expectedConfig);
        await expectAuthoredBytesUnchanged();

        const reapplied = await runInstalledCli(
          "plain packed CLI recognizes citation-bearing reapplication",
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(reapplied.exitCode, reapplied.stderr).toBe(0);
        expect(reapplied.stdout).toContain(
          `Upgrade already-applied (${report.plan.planId})`,
        );
        await expectAuthoredBytesUnchanged();

        const rolledBack = await runInstalledCli(
          "plain packed CLI rolls back citation-bearing upgrade",
          publicBin,
          root,
          ["upgrade", "--rollback", planPath],
        );
        expect(rolledBack.exitCode, rolledBack.stderr).toBe(0);
        expect(await readFile(configPath)).toEqual(originalConfig);
        await assertPackedUpgradeCitationStates(root, publicBin, pins);
        await expectAuthoredBytesUnchanged();
        await expectByteInventory(packageDirectory, packageBefore);
        expect(await realpath(pins.providerLink)).toBe(
          pins.providerPackageRoot,
        );
      }),
    packedCitationLifecycleTimeoutMs,
  );

  it.each(["flat", "directory"])(
    "applies, recognizes reapplication, and safely rolls back an installed %s legacy layout",
    (layout) =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin } = packedFixture;
        const root = join(sandbox, `packed-upgrade-${layout}-legacy`);
        if (layout === "flat") await seedPackedFlatFixture(root);
        else await seedPackedDirectoryFixture(root);
        const git = (args) =>
          execFileSync("git", args, {
            cwd: root,
            stdio: ["ignore", "pipe", "pipe"],
          });
        git(["init", "--quiet"]);
        disableAutomaticGitMaintenance(git);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        await writeFile(join(root, ".gitignore"), ".ignored-local.md\n");
        await mkdir(join(root, ".arcshape/cache"), { recursive: true });
        await writeFile(
          join(root, ".arcshape/cache/index-v2.json"),
          '{"schema":"old-index","preserve":true}\n',
        );
        await mkdir(join(root, ".product"), { recursive: true });
        await writeFile(
          join(root, ".product/provider-mappings.json"),
          '{"local":"mapping-remains-authored"}\n',
        );
        await writeFile(
          join(root, ".arcshape/agent-capabilities.json"),
          '{"capabilities":["local-customization"]}\n',
        );
        git(["add", "--all"]);
        git(["commit", "--quiet", "-m", "seed packed flat adopter"]);

        const readme =
          layout === "flat"
            ? join(root, "docs/architecture/README.md")
            : join(
                root,
                "docs/architecture/01-introduction-and-goals/README.md",
              );
        await writeFile(
          readme,
          `${await readFile(readme, "utf8")}\nLocal unsaved architecture note.\n`,
        );
        await writeFile(
          join(root, "docs/architecture/.local-state"),
          "hidden local note\n",
        );
        await writeFile(
          join(root, ".ignored-local.md"),
          "ignored local note\n",
        );
        const planPath = join(sandbox, `packed-${layout}-legacy-plan.json`);
        const beforeDryRun = await byteInventory(root);
        const dryRun = await runInstalledCli(
          `packed ${layout} legacy dry run`,
          publicBin,
          root,
          [
            "upgrade",
            "--dry-run",
            "--section-profile",
            "01,05,09",
            "--format",
            "json",
          ],
        );
        expect(dryRun.exitCode, dryRun.stderr).toBe(0);
        const report = JSON.parse(dryRun.stdout);
        expect(report).toMatchObject({
          status: "ready",
          plan: {
            source: {
              layout,
              config: { exists: false },
            },
            operations: [
              {
                id: "create-project-config/v1",
                parameters: { profile: ["01", "05", "09"] },
                target: ".arcshape/config.yaml",
                expected: { exists: false },
              },
            ],
          },
        });
        if (layout === "flat")
          expect(report.plan.manualActions).toContainEqual(
            expect.objectContaining({ code: "FLAT_LAYOUT_REVIEW" }),
          );
        await expectByteInventory(root, beforeDryRun);
        await writeFile(planPath, `${JSON.stringify(report.plan)}\n`);
        const authoredBeforeApply = await byteInventory(root, [
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);

        const apply = await runInstalledCli(
          `packed ${layout} legacy apply`,
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(apply.exitCode, apply.stderr).toBe(0);
        expect(apply.stdout).toContain(
          `Upgrade applied (${report.plan.planId})`,
        );
        const configPath = join(root, ".arcshape/config.yaml");
        const adoptedConfig = await readFile(configPath);
        expect(JSON.parse(adoptedConfig.toString("utf8"))).toEqual({
          schema: "arcshape/v1",
          "section-profile": ["01", "05", "09"],
        });
        await expectByteInventory(root, authoredBeforeApply, [
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);

        const reapply = await runInstalledCli(
          `packed ${layout} legacy reapply`,
          publicBin,
          root,
          ["upgrade", "--apply", planPath],
        );
        expect(reapply.exitCode, reapply.stderr).toBe(0);
        expect(reapply.stdout).toContain(
          `Upgrade already-applied (${report.plan.planId})`,
        );
        expect(await readFile(configPath)).toEqual(adoptedConfig);
        await expectByteInventory(root, authoredBeforeApply, [
          ".arcshape/config.yaml",
          ".arcshape/upgrades/",
        ]);

        if (layout === "flat") {
          const localEdit = Buffer.from(`${adoptedConfig}# maintainer edit\n`);
          await writeFile(configPath, localEdit);
          const beforeRollback = await byteInventory(root, [
            ".arcshape/upgrades/",
          ]);
          const rollback = await runInstalledCli(
            "packed flat legacy rollback preserves later config edit",
            publicBin,
            root,
            ["upgrade", "--rollback", planPath],
          );
          expect(rollback.exitCode).toBe(1);
          expect(rollback.stderr).toContain("ROLLBACK_POSTCONDITION_MISMATCH");
          expect(await readFile(configPath)).toEqual(localEdit);
          await expectByteInventory(root, beforeRollback, [
            ".arcshape/upgrades/",
          ]);
        } else {
          const rollback = await runInstalledCli(
            "packed directory legacy successful rollback",
            publicBin,
            root,
            ["upgrade", "--rollback", planPath],
          );
          expect(rollback.exitCode, rollback.stderr).toBe(0);
          expect(rollback.stdout).toContain(
            `Upgrade rolled-back (${report.plan.planId})`,
          );
          await expect(lstat(configPath)).rejects.toMatchObject({
            code: "ENOENT",
          });
          await expectByteInventory(root, beforeDryRun, [
            ".arcshape/upgrades/",
          ]);
        }
        expect(git(["status", "--short"]).toString()).toContain(
          layout === "flat"
            ? "docs/architecture/README.md"
            : "docs/architecture/01-introduction-and-goals/README.md",
        );
      }),
    packedUpgradeInterruptionTimeoutMs,
  );

  it(
    "reports installed no-op, mixed, and unknown layouts without writes",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin } = packedFixture;
        const noOpRoot = join(sandbox, "packed-upgrade-v1-noop");
        await seedFixture(noOpRoot, "F-CORE");
        const noOpBefore = await byteInventory(noOpRoot);
        const noOp = await runInstalledCli(
          "packed existing v1 no-op",
          publicBin,
          noOpRoot,
          ["upgrade", "--dry-run", "--format", "json"],
        );
        expect(noOp.exitCode, noOp.stderr).toBe(0);
        expect(JSON.parse(noOp.stdout)).toMatchObject({
          status: "no-op",
          plan: { source: { layout: "v1" }, operations: [] },
        });
        await expectByteInventory(noOpRoot, noOpBefore);

        const mixedRoot = join(sandbox, "packed-upgrade-mixed-layout");
        await seedFixture(mixedRoot, "F-CORE");
        const docs = join(mixedRoot, "docs/architecture");
        await cp(
          join(docs, "01-section-01/README.md"),
          join(docs, "01-section-01.md"),
        );
        const git = (args) =>
          execFileSync("git", args, {
            cwd: mixedRoot,
            stdio: ["ignore", "pipe", "pipe"],
          });
        await writeFile(
          join(mixedRoot, ".gitignore"),
          ".ignored-local.md\n.arcshape/cache/\n",
        );
        git(["init", "--quiet"]);
        disableAutomaticGitMaintenance(git);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        git(["add", "--all"]);
        git(["commit", "--quiet", "-m", "seed mixed layout conflict"]);
        const trackedReadme = join(docs, "01-section-01/README.md");
        await writeFile(
          trackedReadme,
          `${await readFile(trackedReadme, "utf8")}\nLocal unsaved note.\n`,
        );
        await writeFile(
          join(docs, ".local-state"),
          "Hidden untracked architecture content.\n",
        );
        await writeFile(
          join(mixedRoot, ".ignored-local.md"),
          "Ignored local content.\n",
        );
        await mkdir(join(mixedRoot, ".arcshape/cache"), { recursive: true });
        await writeFile(
          join(mixedRoot, ".arcshape/cache/index-v2.json"),
          '{"schema":"stale-cache"}\n',
        );
        const mixedBefore = await byteInventory(mixedRoot);
        const mixedHead = git(["rev-parse", "HEAD"]).toString().trim();
        const mixedStatus = git([
          "status",
          "--porcelain=v1",
          "--untracked-files=all",
          "--ignored=matching",
        ]).toString();
        const mixedIndex = await readFile(join(mixedRoot, ".git/index"));
        expect(mixedStatus).toContain(
          " M docs/architecture/01-section-01/README.md",
        );
        expect(mixedStatus).toContain("?? docs/architecture/.local-state");
        expect(mixedStatus).toContain("!! .ignored-local.md");
        expect(mixedStatus).toContain("!! .arcshape/cache/");
        const mixed = await runInstalledCli(
          "packed mixed layout conflict",
          publicBin,
          mixedRoot,
          ["upgrade", "--dry-run", "--format", "json"],
        );
        expect(mixed.exitCode).toBe(1);
        expect(JSON.parse(mixed.stdout)).toMatchObject({
          status: "conflict",
          plan: {
            source: { layout: "mixed-v1" },
            conflicts: [
              expect.objectContaining({ code: "MIXED_LAYOUT_REVIEW_REQUIRED" }),
            ],
          },
        });
        await expectByteInventory(mixedRoot, mixedBefore);
        expect(git(["rev-parse", "HEAD"]).toString().trim()).toBe(mixedHead);
        expect(await readFile(join(mixedRoot, ".git/index"))).toEqual(
          mixedIndex,
        );
        expect(
          git([
            "status",
            "--porcelain=v1",
            "--untracked-files=all",
            "--ignored=matching",
          ]).toString(),
        ).toBe(mixedStatus);
        await expect(
          lstat(join(mixedRoot, ".arcshape/upgrades")),
        ).rejects.toMatchObject({ code: "ENOENT" });

        const unknownRoot = join(sandbox, "packed-upgrade-unknown-layout");
        await mkdir(join(unknownRoot, "docs/architecture"), {
          recursive: true,
        });
        await writeFile(
          join(unknownRoot, "docs/architecture/notes.txt"),
          "Unclassified authored material remains untouched.\n",
        );
        const unknownBefore = await byteInventory(unknownRoot);
        const unknown = await runInstalledCli(
          "packed unknown layout conflict",
          publicBin,
          unknownRoot,
          ["upgrade", "--dry-run", "--format", "json"],
        );
        expect(unknown.exitCode).toBe(1);
        expect(JSON.parse(unknown.stdout).diagnostics).toContainEqual(
          expect.objectContaining({ code: "UNRECOGNIZED_LAYOUT" }),
        );
        await expectByteInventory(unknownRoot, unknownBefore);
      }),
    packedUpgradeInterruptionTimeoutMs,
  );

  it.each(["F-LEGACY", "F-MIXED", "F-CORE"])(
    "preserves %s sources in local vault and mocked Confluence exports",
    (shape) =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, tls, endpoint } = packedFixture;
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
          initialInventory.has(
            `.arcshape/confluence-sync/${pageId}.json.backup`,
          ),
        ).toBe(true);
        const dryRun = await runInstalledCli(
          `${shape} Obsidian dry run`,
          publicBin,
          fixture,
          ["sync", "obsidian", "--vault", vault, "--dry-run"],
        );
        expect(dryRun.exitCode, `${shape} Obsidian dry run`).toBe(0);
        const plannedVault = JSON.parse(dryRun.stdout);
        expect(plannedVault.action).toBe("dry-run");
        expect(plannedVault.created.length).toBeGreaterThan(0);
        await expectByteInventory(fixture, initialInventory);

        const obsidian = await runInstalledCli(
          `${shape} Obsidian sync`,
          publicBin,
          fixture,
          ["sync", "obsidian", "--vault", vault],
        );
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

        const vaultManifestPath = join(vaultTarget, ".arcshape-sync.json");
        const vaultManifestBeforeConflict = await readFile(vaultManifestPath);
        const editedReadmePath = join(vaultTarget, "README.md");
        const localReadmeEdit = Buffer.from(
          "# Local vault edit\n\nOwned by the vault user.\n",
        );
        await writeFile(editedReadmePath, localReadmeEdit);
        const vaultBeforeConflict = await byteInventory(vault);
        const vaultConflict = await runInstalledCli(
          `${shape} Obsidian local edit conflict`,
          publicBin,
          fixture,
          ["sync", "obsidian", "--vault", vault],
        );
        expect(vaultConflict.exitCode).toBe(1);
        expect(JSON.parse(vaultConflict.stdout).conflicts).toContainEqual(
          expect.objectContaining({
            path: "README.md",
            reason:
              "vault copy has local edits; review or reconcile it manually",
          }),
        );
        await expectByteInventory(vault, vaultBeforeConflict);
        expect(await readFile(editedReadmePath)).toEqual(localReadmeEdit);
        expect(await readFile(vaultManifestPath)).toEqual(
          vaultManifestBeforeConflict,
        );
        await assertArchitectureUnchanged("after Obsidian edit conflict");

        const confluenceDryRun = await runInstalledCli(
          `${shape} Confluence dry run`,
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
        expect(confluenceDryRun.exitCode, `${shape} Confluence dry run`).toBe(
          0,
        );
        expect(JSON.parse(confluenceDryRun.stdout).action).toBe(
          "dry-run-update",
        );
        await expectByteInventory(fixture, initialInventory, ["vault/"]);

        const confluence = await runInstalledCli(
          `${shape} mocked Confluence sync`,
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

        const confluenceManifestPath = join(
          fixture,
          ".arcshape/confluence-sync",
          `${pageId}.json`,
        );
        const confluenceManifestBeforeConflict = await readFile(
          confluenceManifestPath,
        );
        const localPageEdit = "<p>Local Confluence edit remains owned.</p>";
        const remotePage = endpoint.pages.get(pageId);
        remotePage.body.storage.value = localPageEdit;
        remotePage.version.number += 1;
        const requestsBeforeConflict = endpoint.requests.filter(
          (request) => request.pageId === pageId,
        ).length;
        const confluenceConflict = await runInstalledCli(
          `${shape} Confluence remote edit conflict`,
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
        expect(confluenceConflict.exitCode).toBe(1);
        expect(JSON.parse(confluenceConflict.stdout)).toEqual(
          expect.objectContaining({
            action: "conflict",
            pageId,
            reason: expect.stringContaining(
              "changed since ArcShape last synchronized it",
            ),
          }),
        );
        expect(remotePage.body.storage.value).toBe(localPageEdit);
        expect(remotePage.version.number).toBe(3);
        expect(
          endpoint.requests.filter((request) => request.pageId === pageId),
        ).toHaveLength(requestsBeforeConflict + 1);
        expect(
          endpoint.requests
            .filter((request) => request.pageId === pageId)
            .at(-1),
        ).toEqual(
          expect.objectContaining({
            method: "GET",
            path: `/wiki/api/v2/pages/${pageId}`,
          }),
        );
        expect(await readFile(confluenceManifestPath)).toEqual(
          confluenceManifestBeforeConflict,
        );
        await assertArchitectureUnchanged("after Confluence edit conflict");
        await expectByteInventory(fixture, initialInventory, [
          "vault/",
          `.arcshape/confluence-sync/${pageId}.json`,
        ]);
      }),
    210_000,
  );

  it(
    "uses the qualified public provider through the installed packed CLI only when requested",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-provider-present");
        await mkdir(join(root, "node_modules/@arcshape"), { recursive: true });
        await mkdir(join(root, "node_modules/@prodshape"), { recursive: true });
        await writeFile(
          join(root, "package.json"),
          JSON.stringify({ name: "packed-provider-present", private: true }),
        );
        await symlink(
          packageDirectory,
          join(root, "node_modules/@arcshape/cli"),
          process.platform === "win32" ? "junction" : "dir",
        );
        const packedBin = join(
          root,
          "node_modules/@arcshape/cli",
          relative(packageDirectory, publicBin),
        );
        const providerPackageRoot = await realpath(
          resolve(packageRoot, "../../node_modules/@prodshape/cli"),
        );
        const providerPackage = JSON.parse(
          await readFile(join(providerPackageRoot, "package.json"), "utf8"),
        );
        expect(providerPackage).toMatchObject({
          name: "@prodshape/cli",
          version: "0.26.0",
        });
        const providerBin = join(
          providerPackageRoot,
          providerPackage.bin.prodshape,
        );

        await seedFixture(root, "F-CORE");
        await cp(
          resolve(packageRoot, "../../docs/product/model"),
          join(root, "docs/product/model"),
          { recursive: true },
        );
        await cp(
          resolve(packageRoot, "../../.product"),
          join(root, ".product"),
          {
            recursive: true,
          },
        );
        const configPath = join(root, ".arcshape/config.yaml");
        await writeFile(
          configPath,
          `${await readFile(configPath, "utf8")}product-provider:\n  enabled: true\n`,
        );
        const consumerRelative =
          "docs/architecture/01-section-01/CTX-packed-product.md";
        const consumerPath = join(root, consumerRelative);
        const sourceInventory = () => byteInventory(root, ["node_modules/"]);

        const consumer = `---\nid: CTX-PACKED-PRODUCT\ntype: context-definition\ntitle: Packed product context\nsummary: Architecture context bound to the public packed provider.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: FR-ARC42-DOCUMENTATION\n---\nThe packed consumer owns its architecture decision.\n`;
        await writeFile(consumerPath, consumer);
        const beforeDefault = await sourceInventory();
        await expect(
          lstat(join(root, "node_modules/@prodshape/cli")),
        ).rejects.toMatchObject({ code: "ENOENT" });
        const defaultAbsent = await runInstalledCli(
          "packed provider absent default context",
          packedBin,
          root,
          [
            "context",
            "--id",
            "CTX-PACKED-PRODUCT",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(defaultAbsent.exitCode, defaultAbsent.stderr).toBe(0);
        expect(JSON.parse(defaultAbsent.stdout).productProvider).toMatchObject({
          state: "not-requested",
          observations: [],
        });
        expect(
          JSON.parse(defaultAbsent.stdout).requiredProductBindings[0].state,
        ).toBe("not-requested");
        await expectByteInventory(root, beforeDefault, ["node_modules/"]);

        const explicitAbsent = await runCommand(
          process.execPath,
          [
            packedBin,
            "context",
            "--id",
            "CTX-PACKED-PRODUCT",
            "--include-product",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
          { cwd: root, timeoutMs: 30_000 },
        );
        expect(explicitAbsent.exitCode).toBe(1);
        const absentReport = JSON.parse(explicitAbsent.stdout);
        expect(absentReport.productProvider).toMatchObject({
          state: "unavailable",
          observations: [expect.objectContaining({ cause: "provider-absent" })],
        });
        expect(absentReport.requiredProductBindings[0].state).toBe(
          "unavailable",
        );
        await expect(
          lstat(join(root, "node_modules/@prodshape/cli")),
        ).rejects.toMatchObject({ code: "ENOENT" });
        await expectByteInventory(root, beforeDefault, ["node_modules/"]);

        const providerLink = join(root, "node_modules/@prodshape/cli");
        await symlink(
          providerPackageRoot,
          providerLink,
          process.platform === "win32" ? "junction" : "dir",
        );
        const providerRootIdentity = await realpath(providerLink);
        const beforeProviderReads = await sourceInventory();
        const defaultInstalled = await runInstalledCli(
          "packed installed provider default context",
          packedBin,
          root,
          [
            "context",
            "--id",
            "CTX-PACKED-PRODUCT",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(defaultInstalled.exitCode, defaultInstalled.stderr).toBe(0);
        expect(
          JSON.parse(defaultInstalled.stdout).productProvider,
        ).toMatchObject({
          state: "not-requested",
          observations: [],
        });
        expect(
          JSON.parse(defaultInstalled.stdout).requiredProductBindings[0].state,
        ).toBe("not-requested");
        await expectByteInventory(root, beforeProviderReads, ["node_modules/"]);
        expect(await realpath(providerLink)).toBe(providerRootIdentity);

        const inspected = await runPhase(
          "packed public ProductShape inspect",
          () =>
            runCommand(
              process.execPath,
              [
                providerBin,
                "inspect",
                "FR-ARC42-DOCUMENTATION",
                "--format",
                "json",
              ],
              {
                cwd: root,
                timeoutMs: 30_000,
                maxCapturedOutputChars: 1_048_576,
              },
            ),
        );
        expect(inspected.exitCode, inspected.stderr).toBe(0);
        expect(Buffer.byteLength(inspected.stdout, "utf8")).toBeLessThanOrEqual(
          1_048_576,
        );
        const productMetadata = JSON.parse(inspected.stdout);
        expect(productMetadata).toMatchObject({
          id: "FR-ARC42-DOCUMENTATION",
          status: "active",
        });
        await expectByteInventory(root, beforeProviderReads, ["node_modules/"]);

        const cited = await runPhase("packed public ProductShape cite", () =>
          runCommand(
            process.execPath,
            [
              providerBin,
              "cite",
              "--id",
              productMetadata.id,
              "--digest",
              productMetadata.digest,
            ],
            { cwd: root, timeoutMs: 30_000, maxCapturedOutputChars: 1_048_576 },
          ),
        );
        expect(cited.exitCode, cited.stderr).toBe(0);
        expect(Buffer.byteLength(cited.stdout, "utf8")).toBeLessThanOrEqual(
          1_048_576,
        );
        await writeFile(
          consumerPath,
          `${consumer}\n<!-- ${cited.stdout.trim()} -->\n`,
        );
        const beforeExplicitContext = await sourceInventory();
        const explicitContext = await runInstalledCli(
          "packed provider explicit context",
          packedBin,
          root,
          [
            "context",
            "--id",
            "CTX-PACKED-PRODUCT",
            "--include-product",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(explicitContext.exitCode, explicitContext.stderr).toBe(0);
        const reportBytes = Buffer.byteLength(explicitContext.stdout, "utf8");
        expect(reportBytes).toBeLessThanOrEqual(16_384);
        const report = JSON.parse(explicitContext.stdout);
        expect(report.productProvider).toMatchObject({
          state: "available",
          packageVersion: "0.26.0",
          operations: expect.arrayContaining([
            expect.objectContaining({
              operation: "context",
              status: "succeeded",
              process: expect.objectContaining({ exitCode: 0 }),
            }),
            expect.objectContaining({
              operation: "citations",
              status: "succeeded",
              referenceState: "current",
              process: expect.objectContaining({ exitCode: 0 }),
            }),
          ]),
        });
        expect(report.requiredProductBindings).toEqual([
          expect.objectContaining({
            qualifiedId: "productshape:FR-ARC42-DOCUMENTATION",
            state: "current-by-pin",
          }),
        ]);
        expect(report.coverage.requiredProductBindings).toEqual([
          expect.objectContaining({
            qualifiedId: "productshape:FR-ARC42-DOCUMENTATION",
            state: "current-by-pin",
          }),
        ]);
        const body = report.items[0].productBindings[0].productContent.body;
        expect(body).toContain("ArcShape must help maintainers");
        expect(explicitContext.stdout.split(JSON.stringify(body))).toHaveLength(
          2,
        );
        for (const operation of report.productProvider.operations) {
          expect(operation.process.stdoutBytes).toBeLessThanOrEqual(
            operation.process.maxOutputBytes,
          );
          expect(operation.process.capturedBytes).toBeLessThanOrEqual(
            operation.process.maxOutputBytes,
          );
          expect(operation.process).not.toHaveProperty("stdout");
          expect(operation.process).not.toHaveProperty("stderr");
        }
        await expectByteInventory(root, beforeExplicitContext, [
          "node_modules/",
        ]);
        expect(await realpath(providerLink)).toBe(providerRootIdentity);
      }),
    packedProviderIntegrationTimeoutMs,
  );

  it(
    "reports an unsupported installed ProductShape version through packed validation",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin } = packedFixture;
        const root = join(sandbox, "packed-unsupported-provider-version");
        await seedFixture(root, "F-CORE");
        const configPath = join(root, ".arcshape/config.yaml");
        await writeFile(
          configPath,
          `schema: arcshape/v1\nproduct-provider:\n  enabled: true\n`,
        );

        const providerFixture = await writeInvocationRecordingProvider(root);
        const packagePath = join(
          dirname(dirname(providerFixture.bin)),
          "package.json",
        );
        const packageMetadata = JSON.parse(await readFile(packagePath, "utf8"));
        packageMetadata.version = "0.26.1";
        await writeFile(
          packagePath,
          `${JSON.stringify(packageMetadata, null, 2)}\n`,
        );

        const consumerRelative =
          "docs/architecture/01-section-01/CTX-packed-unsupported-provider.md";
        await writeFile(
          join(root, consumerRelative),
          `---\nid: CTX-PACKED-UNSUPPORTED-PROVIDER\ntype: context-definition\ntitle: Unsupported packed provider\nsummary: A typed product binding requires a supported provider version.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: FR-ARC42-DOCUMENTATION\n---\nThe architecture decision remains locally authored.\n`,
        );
        const beforeValidation = await byteInventory(root);

        const validation = await runInstalledCli(
          "packed validation with an unsupported ProductShape version",
          publicBin,
          root,
          ["validate", "--citations", "--format", "json"],
        );
        expect(validation.exitCode, validation.stderr).toBe(1);
        const report = JSON.parse(validation.stdout);
        expect(report).toMatchObject({
          checks: {
            productCitations: {
              status: "unsupported",
              required: true,
              coverage: {
                typedBindings: 1,
                unverifiedTypedBindings: [
                  {
                    source: consumerRelative,
                    id: "FR-ARC42-DOCUMENTATION",
                  },
                ],
              },
            },
          },
          productCitations: {
            status: "unsupported",
            provider: {
              availability: "unsupported",
              cause: "unsupported-version",
              packageVersion: "0.26.1",
            },
          },
        });
        await expect(lstat(providerFixture.markerPath)).rejects.toMatchObject({
          code: "ENOENT",
        });
        await expectByteInventory(root, beforeValidation);
      }),
    packedProviderIntegrationTimeoutMs,
  );

  it(
    "keeps custom-root ProductShape pin states aligned across packed validation and snapshot publication",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin } = packedFixture;
        const root = join(sandbox, "packed-provider-state-transitions");
        await seedFixture(root, "F-CORE");
        const galleryPath = join(
          root,
          "docs/architecture/08-section-08/diagram-gallery.md",
        );
        const galleryMarkdown = await readFile(galleryPath, "utf8");
        const accessibleGalleryMarkdown = galleryMarkdown.replace(
          "flowchart LR\n",
          "flowchart LR\naccTitle: Fixture architecture publication diagram\n",
        );
        expect(accessibleGalleryMarkdown).not.toBe(galleryMarkdown);
        await writeFile(galleryPath, accessibleGalleryMarkdown);
        await cp(
          resolve(packageRoot, "../../docs/product/model"),
          join(root, "custom/product/model"),
          { recursive: true },
        );
        await cp(
          resolve(packageRoot, "../../.product"),
          join(root, ".product"),
          {
            recursive: true,
          },
        );
        const productConfigPath = join(root, ".product/config.yaml");
        const productConfig = await readFile(productConfigPath, "utf8");
        expect(productConfig).toContain("product-root: docs/product");
        const configuredProduct = productConfig.replace(
          "product-root: docs/product",
          "product-root: custom/product",
        );
        expect(configuredProduct).not.toBe(productConfig);
        await writeFile(productConfigPath, configuredProduct);

        const arcshapeConfigPath = join(root, ".arcshape/config.yaml");
        await writeFile(
          arcshapeConfigPath,
          `${await readFile(arcshapeConfigPath, "utf8")}product-provider:\n  enabled: true\n`,
        );
        const providerPackageRoot = await realpath(
          resolve(packageRoot, "../../node_modules/@prodshape/cli"),
        );
        const providerPackageBytes = await byteInventory(providerPackageRoot);
        const providerPackage = JSON.parse(
          await readFile(join(providerPackageRoot, "package.json"), "utf8"),
        );
        expect(providerPackage).toMatchObject({
          name: "@prodshape/cli",
          version: "0.26.0",
        });
        const providerBin = join(
          providerPackageRoot,
          providerPackage.bin.prodshape,
        );
        const providerLink = join(root, "node_modules/@prodshape/cli");
        await mkdir(dirname(providerLink), { recursive: true });
        await symlink(
          providerPackageRoot,
          providerLink,
          process.platform === "win32" ? "junction" : "dir",
        );
        const providerLinkIdentity = await realpath(providerLink);
        expect(providerLinkIdentity).toBe(providerPackageRoot);

        const productId = "FR-ARC42-DOCUMENTATION";
        const inspected = await runCommand(
          process.execPath,
          [providerBin, "inspect", productId, "--format", "json"],
          { cwd: root, timeoutMs: 30_000 },
        );
        expect(inspected.exitCode, inspected.stderr).toBe(0);
        const metadata = JSON.parse(inspected.stdout);
        expect(metadata).toMatchObject({ id: productId, status: "active" });
        expect(metadata.path).toMatch(/^custom\/product\//);
        const cited = await runCommand(
          process.execPath,
          [providerBin, "cite", "--id", productId, "--digest", metadata.digest],
          { cwd: root, timeoutMs: 30_000 },
        );
        expect(cited.exitCode, cited.stderr).toBe(0);

        const consumerRelative =
          "docs/architecture/01-section-01/CTX-packed-provider-state.md";
        const consumerPath = join(root, consumerRelative);
        const consumer = `---\nid: CTX-PACKED-PROVIDER-STATE\ntype: context-definition\ntitle: Packed provider state\nsummary: Architecture links to the configured custom product root.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: ${productId}\n---\nArchitecture retains its own decision and links to the product source.\n\n<!-- ${cited.stdout.trim()} -->\n`;
        await writeFile(consumerPath, consumer);
        const consumerBytes = await readFile(consumerPath);
        const configBytes = await readFile(productConfigPath);
        const publicationPath = join(
          sandbox,
          "packed-provider-state-publication.html",
        );

        const observe = async (label) => {
          const fixtureBefore = await byteInventory(root, ["node_modules/"]);
          const validation = await runInstalledCli(
            `${label} packed provider validation`,
            publicBin,
            root,
            ["validate", "--citations", "--format", "json"],
          );
          const build = await runCommand(
            process.execPath,
            [
              publicBin,
              "site",
              "build",
              "--format",
              "snapshot",
              "--out",
              publicationPath,
              "--diagram-engine",
              "mermaid",
              "--include-product",
            ],
            { cwd: root, timeoutMs: 60_000 },
          );
          expect(build.exitCode, `${label}: ${build.stderr}`).toBe(0);
          const html = await readFile(publicationPath, "utf8");
          const match =
            /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/.exec(
              html,
            );
          expect(match, `${label} snapshot data`).toBeTruthy();
          await expectByteInventory(root, fixtureBefore, ["node_modules/"]);
          return {
            validation,
            publication: JSON.parse(match[1]).publication.productProvider,
          };
        };

        const current = await observe("current");
        expect(current.validation.exitCode, current.validation.stderr).toBe(0);
        expect(JSON.parse(current.validation.stdout)).toMatchObject({
          checks: { productCitations: { status: "verified", required: true } },
          productCitations: {
            status: "verified",
            summary: { total: 1, current: 1, errors: 0 },
            provider: { availability: "available", packageVersion: "0.26.0" },
            citations: [
              expect.objectContaining({ id: productId, status: "current" }),
            ],
          },
        });
        expect(current.publication).toMatchObject({
          requested: true,
          state: "available",
          packageVersion: "0.26.0",
          references: [
            expect.objectContaining({
              id: `productshape:${productId}`,
              availability: "available",
              referenceState: "current",
              consumers: [
                expect.objectContaining({
                  source: consumerRelative,
                  pinState: "current",
                }),
              ],
            }),
          ],
        });

        const productTargetPath = join(root, metadata.path);
        const editedProductBytes = Buffer.concat([
          await readFile(productTargetPath),
          Buffer.from("\nFixture edit makes the existing citation stale.\n"),
        ]);
        await writeFile(productTargetPath, editedProductBytes);
        const stale = await observe("stale");
        expect(stale.validation.exitCode, stale.validation.stderr).toBe(1);
        expect(JSON.parse(stale.validation.stdout)).toMatchObject({
          checks: {
            productCitations: {
              status: "unsupported",
              required: true,
              diagnostics: expect.arrayContaining([
                expect.objectContaining({ code: "PRODUCT_BINDING_UNVERIFIED" }),
              ]),
            },
          },
          productCitations: {
            status: "stale",
            summary: { total: 1, current: 0, stale: 1 },
            provider: { availability: "available", packageVersion: "0.26.0" },
            citations: expect.arrayContaining([
              expect.objectContaining({ id: productId, status: "stale" }),
            ]),
          },
        });
        expect(stale.publication).toMatchObject({
          requested: true,
          state: "available",
          references: [
            expect.objectContaining({
              id: `productshape:${productId}`,
              availability: "available",
              referenceState: "current",
              consumers: [
                expect.objectContaining({
                  source: consumerRelative,
                  pinState: "stale",
                }),
              ],
            }),
          ],
        });

        await rm(providerLink);
        const unavailable = await observe("unavailable");
        expect(
          unavailable.validation.exitCode,
          unavailable.validation.stderr,
        ).toBe(1);
        expect(JSON.parse(unavailable.validation.stdout)).toMatchObject({
          checks: {
            productCitations: { status: "unavailable", required: true },
          },
          productCitations: {
            status: "unavailable",
            provider: { availability: "absent", cause: "provider-absent" },
          },
        });
        expect(unavailable.publication).toMatchObject({
          requested: true,
          state: "absent",
          references: [
            expect.objectContaining({
              id: `productshape:${productId}`,
              availability: "absent",
              cause: "provider-absent",
              consumers: [
                expect.objectContaining({
                  source: consumerRelative,
                  pinState: "unavailable",
                }),
              ],
            }),
          ],
        });

        expect(await readFile(productTargetPath)).toEqual(editedProductBytes);
        expect(await readFile(consumerPath)).toEqual(consumerBytes);
        expect(await readFile(productConfigPath)).toEqual(configBytes);
        expect(await realpath(providerPackageRoot)).toBe(providerLinkIdentity);
        await expectByteInventory(providerPackageRoot, providerPackageBytes);
      }),
    packedCitationLifecycleTimeoutMs,
  );

  it(
    "publishes a standalone installed artifact without ProductShape",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const packageInventory = await byteInventory(packageDirectory);
        const root = join(sandbox, "packed-standalone-authored-artifact");
        await mkdir(root, { recursive: true });
        const sentinelPath = join(root, "USER-NOTE.txt");
        const sentinel = Buffer.from("Initial user-owned sentinel.\n");
        await writeFile(sentinelPath, sentinel);

        const initialized = await runInstalledCli(
          "standalone packed initialization",
          publicBin,
          root,
          ["init", "--target", root, "--no-agents", "--yes"],
        );
        expect(initialized.exitCode, initialized.stderr).toBe(0);
        expect(initialized.stdout).toContain("CLI-only setup");
        expect(await readFile(sentinelPath)).toEqual(sentinel);
        await expect(
          lstat(join(root, "node_modules/@prodshape/cli")),
        ).rejects.toMatchObject({ code: "ENOENT" });

        const source =
          "docs/architecture/01-introduction-and-goals/CTX-PACKED-STANDALONE.md";
        const sourcePath = join(root, source);
        const expectedBody =
          "Standalone authored body remains readable in both publication formats.";
        await mkdir(dirname(sourcePath), { recursive: true });
        await writeFile(
          sourcePath,
          `---\nid: CTX-PACKED-STANDALONE\ntype: context-definition\ntitle: Standalone packed context\nsummary: A local authored architecture artifact works without ProductShape.\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: A minimal standalone contract check.\n---\n${expectedBody}\n`,
        );
        const consumerRelative = "docs/proposals/runtime-consumer.md";
        const consumerPath = join(root, consumerRelative);
        await mkdir(dirname(consumerPath), { recursive: true });
        await writeFile(
          consumerPath,
          "# Runtime review\n\nThe standalone context is available locally.\n",
        );

        const graphCachePath = ".arcshape/cache/index-v2.json";
        const graphIgnorePath = ".arcshape/cache/.gitignore";
        const authoredBeforeIndex = await byteInventory(root);
        expect(authoredBeforeIndex.has(graphCachePath)).toBe(false);
        expect(authoredBeforeIndex.has(graphIgnorePath)).toBe(false);
        const indexed = await runInstalledCli(
          "standalone packed public index",
          publicBin,
          root,
          ["index"],
        );
        expect(indexed.exitCode, indexed.stderr).toBe(0);
        expect(indexed.stdout).toContain("Architecture index written");
        const authoredAfterIndex = await byteInventory(root);
        const generatedIndexPaths = [...authoredAfterIndex.keys()].filter(
          (path) => !authoredBeforeIndex.has(path),
        );
        expect(generatedIndexPaths).toEqual([graphIgnorePath, graphCachePath]);
        const authoredAfterIndexWithoutGenerated = new Map(authoredAfterIndex);
        authoredAfterIndexWithoutGenerated.delete(graphIgnorePath);
        authoredAfterIndexWithoutGenerated.delete(graphCachePath);
        expect(authoredAfterIndexWithoutGenerated).toEqual(authoredBeforeIndex);
        expect(await readFile(join(root, graphIgnorePath))).toEqual(
          Buffer.from("*\n!.gitignore\n"),
        );
        expect(
          (await readFile(join(root, graphCachePath))).length,
        ).toBeGreaterThan(0);
        await lstat(join(root, graphCachePath));

        const beforeCitationCreate = await byteInventory(root);
        const citation = await runInstalledCli(
          "standalone packed native citation create",
          publicBin,
          root,
          [
            "citations",
            "create",
            "--id",
            "CTX-PACKED-STANDALONE",
            "--consumer",
            consumerRelative,
            "--format",
            "json",
          ],
        );
        expect(citation.exitCode, citation.stderr).toBe(0);
        const citationResult = JSON.parse(citation.stdout);
        expect(citationResult).toMatchObject({
          schema: "arcshape/citations-v1",
          operation: "create",
          ok: true,
          targetId: "arcshape:CTX-PACKED-STANDALONE",
          targetPath: source,
        });
        expect(citationResult.marker).toContain('id="CTX-PACKED-STANDALONE"');
        await expectByteInventory(root, beforeCitationCreate);
        await writeFile(
          consumerPath,
          `${await readFile(consumerPath, "utf8")}\n${citationResult.marker}\n`,
        );

        const authoredInventory = await byteInventory(root);
        const expectAuthoredTreeUnchanged = async () => {
          expect(await readFile(sentinelPath)).toEqual(sentinel);
          await expectByteInventory(root, authoredInventory);
        };

        const context = await runInstalledCli(
          "standalone packed public context",
          publicBin,
          root,
          ["context", "--id", "CTX-PACKED-STANDALONE", "--format", "json"],
        );
        expect(context.exitCode, context.stderr).toBe(0);
        expect(JSON.parse(context.stdout).items).toContainEqual(
          expect.objectContaining({ id: "arcshape:CTX-PACKED-STANDALONE" }),
        );
        await expectAuthoredTreeUnchanged();

        const validation = await runInstalledCli(
          "standalone packed strict validation",
          publicBin,
          root,
          ["validate", "--strict", "--links", "--format", "json"],
        );
        expect(validation.exitCode, validation.stderr).toBe(0);
        expect(JSON.parse(validation.stdout)).toMatchObject({
          valid: true,
          checks: {
            links: { status: "verified" },
            structure: { status: "verified" },
          },
        });
        await expectAuthoredTreeUnchanged();

        const listed = await runInstalledCli(
          "standalone packed artifact list",
          publicBin,
          root,
          ["artifacts", "list", "--format", "json"],
        );
        expect(listed.exitCode, listed.stderr).toBe(0);
        expect(JSON.parse(listed.stdout).items).toContainEqual(
          expect.objectContaining({
            id: "arcshape:CTX-PACKED-STANDALONE",
            source,
            type: "context-definition",
          }),
        );
        await expectAuthoredTreeUnchanged();

        const citationVerification = await runInstalledCli(
          "standalone packed native citation verify",
          publicBin,
          root,
          [
            "citations",
            "verify",
            "--consumer",
            consumerRelative,
            "--format",
            "json",
          ],
        );
        expect(citationVerification.exitCode, citationVerification.stderr).toBe(
          0,
        );
        expect(
          JSON.parse(citationVerification.stdout).citations,
        ).toContainEqual(
          expect.objectContaining({
            targetId: "arcshape:CTX-PACKED-STANDALONE",
            status: "current",
          }),
        );
        await expectAuthoredTreeUnchanged();

        const shown = await runInstalledCli(
          "standalone packed artifact show",
          publicBin,
          root,
          ["artifacts", "show", "CTX-PACKED-STANDALONE", "--format", "json"],
        );
        expect(shown.exitCode, shown.stderr).toBe(0);
        expect(JSON.parse(shown.stdout).items[0]).toMatchObject({
          id: "arcshape:CTX-PACKED-STANDALONE",
          source,
          type: "context-definition",
          body: expect.stringContaining(expectedBody),
        });
        await expectAuthoredTreeUnchanged();

        const impact = await runInstalledCli(
          "standalone packed public impact",
          publicBin,
          root,
          [
            "impact",
            "--id",
            "CTX-PACKED-STANDALONE",
            "--direction",
            "both",
            "--depth",
            "1",
            "--format",
            "json",
          ],
        );
        expect(impact.exitCode, impact.stderr).toBe(0);
        expect(JSON.parse(impact.stdout)).toMatchObject({
          kind: "impact",
          states: { current: { state: "current" } },
          coverage: { provider: { state: "not-requested" } },
        });
        await expectAuthoredTreeUnchanged();

        const folder = join(sandbox, "packed-standalone-folder");
        const folderBuild = await runInstalledCli(
          "standalone packed folder publication",
          publicBin,
          root,
          [
            "site",
            "build",
            "--format",
            "interactive",
            "--out",
            folder,
            "--diagram-engine",
            "mermaid",
          ],
        );
        expect(folderBuild.exitCode, folderBuild.stderr).toBe(0);
        const folderPublication = JSON.parse(
          await readFile(join(folder, "publication.json"), "utf8"),
        );
        const folderNode = folderPublication.nodes.find(
          ({ id }) => id === "arcshape:CTX-PACKED-STANDALONE",
        );
        expect(folderNode).toMatchObject({
          id: "arcshape:CTX-PACKED-STANDALONE",
          source,
        });
        const folderUnit = folderPublication.units.find(
          ({ source: unitSource }) => unitSource === source,
        );
        expect(folderUnit).toBeDefined();
        const folderResource = await readFile(
          join(folder, folderPublication.resources[folderUnit.key]),
          "utf8",
        );
        const folderResourcePrefix = `window.arcshapePublicationUnits.register(${JSON.stringify(folderUnit.key)},`;
        expect(folderResource.startsWith(folderResourcePrefix)).toBe(true);
        expect(folderResource.endsWith(");\n")).toBe(true);
        const folderBody = JSON.parse(
          folderResource.slice(folderResourcePrefix.length, -3),
        ).html;
        expect(folderBody).toContain(expectedBody);
        await expectAuthoredTreeUnchanged();

        const snapshotPath = join(sandbox, "packed-standalone-snapshot.html");
        const snapshotBuild = await runInstalledCli(
          "standalone packed snapshot publication",
          publicBin,
          root,
          [
            "site",
            "build",
            "--format",
            "snapshot",
            "--out",
            snapshotPath,
            "--diagram-engine",
            "mermaid",
          ],
        );
        expect(snapshotBuild.exitCode, snapshotBuild.stderr).toBe(0);
        const snapshotHtml = await readFile(snapshotPath, "utf8");
        const snapshotData = JSON.parse(
          snapshotHtml.match(
            /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
          )[1],
        );
        const snapshotNode = snapshotData.publication.nodes.find(
          ({ id }) => id === "arcshape:CTX-PACKED-STANDALONE",
        );
        expect(snapshotNode).toMatchObject({
          id: "arcshape:CTX-PACKED-STANDALONE",
          source,
          sourceDigest: folderNode.sourceDigest,
        });
        const snapshotUnit = snapshotData.publication.units.find(
          ({ source: unitSource }) => unitSource === source,
        );
        expect(snapshotUnit).toMatchObject({
          key: folderUnit.key,
          digest: folderUnit.digest,
        });
        const snapshotBodyStore =
          /<noscript id="arcshape-snapshot-unit-bodies">([\s\S]*?)<\/noscript>/.exec(
            snapshotHtml,
          )?.[1];
        const snapshotRange = snapshotData.units[snapshotUnit.key];
        expect(snapshotBodyStore).toBeTruthy();
        expect(snapshotRange).toBeDefined();
        expect(
          snapshotBodyStore.slice(snapshotRange.start, snapshotRange.end),
        ).toBe(folderBody);
        expect(folderBody).toContain(expectedBody);
        await expectAuthoredTreeUnchanged();

        const upgrade = await runInstalledCli(
          "standalone packed upgrade dry run",
          publicBin,
          root,
          ["upgrade", "--dry-run", "--format", "json"],
        );
        expect(upgrade.exitCode, upgrade.stderr).toBe(0);
        expect(JSON.parse(upgrade.stdout)).toMatchObject({
          status: "ready",
          plan: {
            operations: [
              {
                id: "create-project-config/v1",
                target: ".arcshape/config.yaml",
                expected: { exists: false },
                parameters: { profile: null },
              },
            ],
          },
        });
        await expectAuthoredTreeUnchanged();
        await expectByteInventory(packageDirectory, packageInventory);
      }),
    packedCitationLifecycleTimeoutMs,
  );

  it(
    "observes same-size restored-mtime edits without rewriting the index or native pin",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-same-size-restored-mtime");
        await seedFixture(root, "F-CORE");

        const source =
          "docs/architecture/05-section-05/artifacts/IF-RESERVE.md";
        const sourcePath = join(root, source);
        const originalText = await readFile(sourcePath, "utf8");
        const originalPhrase = "authored synthetic contract example";
        const changedPhrase = "authored alternate contract example";
        expect(originalText).toContain(originalPhrase);
        expect(Buffer.byteLength(changedPhrase)).toBe(
          Buffer.byteLength(originalPhrase),
        );
        const changedText = originalText.replace(originalPhrase, changedPhrase);
        const changedBytes = Buffer.from(changedText);
        const originalBytes = Buffer.from(originalText);
        expect(changedBytes.byteLength).toBe(originalBytes.byteLength);

        const consumer = "docs/proposals/freshness-review.md";
        const consumerPath = join(root, consumer);
        await mkdir(dirname(consumerPath), { recursive: true });
        await writeFile(
          consumerPath,
          "# Freshness review\n\n[Reserve](../architecture/05-section-05/artifacts/IF-RESERVE.md)\n",
        );
        const created = await runInstalledCli(
          "packed freshness native citation creation",
          publicBin,
          root,
          [
            "citations",
            "create",
            "--id",
            "IF-RESERVE",
            "--consumer",
            consumer,
            "--format",
            "json",
          ],
        );
        expect(created.exitCode, created.stderr).toBe(0);
        const citation = JSON.parse(created.stdout);
        expect(citation).toMatchObject({
          operation: "create",
          ok: true,
          targetId: "arcshape:IF-RESERVE",
          targetPath: source,
        });
        await writeFile(
          consumerPath,
          `${await readFile(consumerPath, "utf8")}\n${citation.marker}\n`,
        );

        await writeFile(
          join(root, ".gitignore"),
          "node_modules/\n.arcshape/cache/\n",
        );
        const git = (args) =>
          execFileSync("git", args, {
            cwd: root,
            stdio: ["ignore", "pipe", "pipe"],
          });
        git(["init", "--quiet"]);
        disableAutomaticGitMaintenance(git);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        const unrelatedTrackedPath = "docs/proposals/operator-notes.md";
        const unrelatedTrackedBytes = Buffer.from("Committed operator note.\n");
        await writeFile(
          join(root, unrelatedTrackedPath),
          unrelatedTrackedBytes,
        );
        git(["add", "--all"]);
        git(["commit", "--quiet", "-m", "seed packed freshness adopter"]);
        const headBefore = git(["rev-parse", "HEAD"]).toString().trim();
        const indexPath = join(root, ".git/index");
        const gitIndexBefore = await readFile(indexPath);

        const unrelatedDirtyBytes = Buffer.from(
          "Local operator change that queries must preserve.\n",
        );
        await writeFile(join(root, unrelatedTrackedPath), unrelatedDirtyBytes);
        const untrackedPath = "docs/proposals/.local-operator-state";
        const untrackedBytes = Buffer.from("Untracked local state.\n");
        await writeFile(join(root, untrackedPath), untrackedBytes);

        const sourceHandle = await open(sourcePath, "r+");
        try {
          const fixedTime = new Date("2025-01-01T00:00:00.000Z");
          await sourceHandle.utimes(fixedTime, fixedTime);
          const sourceStatBefore = await sourceHandle.stat();
          const indexed = await runInstalledCli(
            "packed freshness public index",
            publicBin,
            root,
            ["index"],
          );
          expect(indexed.exitCode, indexed.stderr).toBe(0);
          expect(indexed.stdout).toContain("Architecture index written");
          const cachePath = ".arcshape/cache/index-v2.json";
          const cacheBytes = await readFile(join(root, cachePath));
          expect(cacheBytes.length).toBeGreaterThan(0);

          const currentVerification = await runInstalledCli(
            "packed freshness current native verification",
            publicBin,
            root,
            ["citations", "verify", "--consumer", consumer, "--format", "json"],
          );
          expect(currentVerification.exitCode, currentVerification.stderr).toBe(
            0,
          );
          expect(
            JSON.parse(currentVerification.stdout).citations,
          ).toContainEqual(
            expect.objectContaining({
              targetId: "arcshape:IF-RESERVE",
              consumer,
              status: "current",
            }),
          );
          const beforeShow = await byteInventory(root, [".git/"]);
          expect(beforeShow.get(source)).toEqual(originalBytes);
          expect(beforeShow.get(".arcshape/config.yaml")).toBeDefined();
          expect(beforeShow.get(cachePath)).toEqual(cacheBytes);
          const packageBefore = await byteInventory(packageDirectory);
          const initialShow = await runInstalledCli(
            "packed freshness initial selected artifact",
            publicBin,
            root,
            ["artifacts", "show", "IF-RESERVE", "--format", "json"],
          );
          expect(initialShow.exitCode, initialShow.stderr).toBe(0);
          const initialData = JSON.parse(initialShow.stdout);
          expect(initialData).toMatchObject({
            sourceSnapshotFreshness: "verified-before-emission",
          });
          expect(initialData.items).toContainEqual(
            expect.objectContaining({
              id: "arcshape:IF-RESERVE",
              source,
              body: expect.stringContaining(originalPhrase),
            }),
          );
          const originalSnapshot = initialData.snapshot;
          await expectByteInventory(root, beforeShow, [".git/"]);

          const writeResult = await sourceHandle.write(
            changedBytes,
            0,
            changedBytes.length,
            0,
          );
          expect(writeResult.bytesWritten).toBe(changedBytes.length);
          await sourceHandle.utimes(fixedTime, fixedTime);
          const sourceStatAfter = await sourceHandle.stat();
          expect(sourceStatAfter.size).toBe(sourceStatBefore.size);
          expect(sourceStatAfter.mtimeMs).toBe(sourceStatBefore.mtimeMs);
          const observedBytes = Buffer.alloc(changedBytes.length);
          const readResult = await sourceHandle.read(
            observedBytes,
            0,
            observedBytes.length,
            0,
          );
          expect(readResult.bytesRead).toBe(changedBytes.length);
          expect(observedBytes).toEqual(changedBytes);

          const changedShow = await runInstalledCli(
            "packed freshness selected artifact after same-size edit",
            publicBin,
            root,
            ["artifacts", "show", "IF-RESERVE", "--format", "json"],
          );
          expect(changedShow.exitCode, changedShow.stderr).toBe(0);
          const changedData = JSON.parse(changedShow.stdout);
          expect(changedData.sourceSnapshotFreshness).toBe(
            "verified-before-emission",
          );
          expect(changedData.snapshot).not.toBe(originalSnapshot);
          expect(changedData.items).toContainEqual(
            expect.objectContaining({
              id: "arcshape:IF-RESERVE",
              source,
              body: expect.stringContaining(changedPhrase),
            }),
          );
          expect(changedData.items[0].body).not.toContain(originalPhrase);

          const staleVerification = await runInstalledCli(
            "packed freshness stale native verification after edit",
            publicBin,
            root,
            ["citations", "verify", "--consumer", consumer, "--format", "json"],
          );
          expect(staleVerification.exitCode).toBe(1);
          expect(JSON.parse(staleVerification.stdout).citations).toContainEqual(
            expect.objectContaining({
              targetId: "arcshape:IF-RESERVE",
              consumer,
              status: "stale",
            }),
          );

          const expectedInventory = new Map(beforeShow);
          expectedInventory.set(source, changedBytes);
          await expectByteInventory(root, expectedInventory, [".git/"]);
          expect(await readFile(join(root, ".arcshape/config.yaml"))).toEqual(
            beforeShow.get(".arcshape/config.yaml"),
          );
          expect(await readFile(join(root, cachePath))).toEqual(cacheBytes);
          expect(await readFile(indexPath)).toEqual(gitIndexBefore);
          expect(git(["rev-parse", "HEAD"]).toString().trim()).toBe(headBefore);
          const status = git([
            "status",
            "--porcelain=v1",
            "--untracked-files=all",
            "--ignored=matching",
          ]).toString();
          expect(status).toContain(
            "M docs/architecture/05-section-05/artifacts/IF-RESERVE.md",
          );
          expect(status).toContain("M docs/proposals/operator-notes.md");
          expect(status).toContain("?? docs/proposals/.local-operator-state");
          expect(status).toContain("!! .arcshape/cache/");
          await expectByteInventory(packageDirectory, packageBefore);
        } finally {
          await sourceHandle.close();
        }
      }),
    packedCitationLifecycleTimeoutMs,
  );

  it(
    "replays installed IF-RESERVE and legacy decision stops against independent guidance expectations",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin, packageDirectory } = packedFixture;
        const root = join(sandbox, "packed-guidance-playbook");
        await seedFixture(root, "F-CORE");
        await expect(
          lstat(join(dirname(dirname(packageDirectory)), "@prodshape/cli")),
        ).rejects.toMatchObject({ code: "ENOENT" });
        const legacyPath = "docs/architecture/04-section-04/legacy-notes.md";
        await writeFile(
          join(root, legacyPath),
          "# Unclassified legacy note\n\nPreserve this authored narrative.\n",
        );

        const installedTemplateRoot = join(
          packageDirectory,
          "src/templates/architecture",
        );
        const installedGuidance = await import(
          pathToFileURL(join(installedTemplateRoot, "guidance.mjs")).href
        );
        const routeExpectation = JSON.parse(
          await readFile(
            resolve(
              packageRoot,
              "../../tests/fixtures/architecture-template-routes/if-reserve.expected.json",
            ),
            "utf8",
          ),
        );
        const route = installedGuidance.selectTemplateGuidance(
          routeExpectation.routeId,
        );
        expect(route.id).toBe("IF-RESERVE");
        expect(
          route.templates.map(({ kind, path: selectedPath }) => ({
            kind,
            path: selectedPath,
          })),
        ).toEqual(
          routeExpectation.selected.map(({ kind, path: selectedPath }) => ({
            kind,
            path: selectedPath,
          })),
        );
        const readPaths = [];
        const selectedFiles = await Promise.all(
          route.templates.map(async ({ path: selectedPath }) => {
            readPaths.push(selectedPath);
            const bytes = await readFile(
              join(installedTemplateRoot, selectedPath),
            );
            return { path: selectedPath, bytes: bytes.byteLength };
          }),
        );
        expect(selectedFiles).toEqual(
          routeExpectation.selected.map(({ path: selectedPath, bytes }) => ({
            path: selectedPath,
            bytes,
          })),
        );
        expect(readPaths).toEqual(
          routeExpectation.selected.map(
            ({ path: selectedPath }) => selectedPath,
          ),
        );
        for (const omitted of routeExpectation.omitted)
          expect(readPaths).not.toContain(omitted.path);

        const context = await runInstalledCli(
          "packed IF-RESERVE decision context",
          publicBin,
          root,
          [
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
        );
        expect(context.exitCode, context.stderr).toBe(0);
        expect(Buffer.byteLength(context.stdout, "utf8")).toBeLessThanOrEqual(
          16_384,
        );
        const report = JSON.parse(context.stdout);
        const itemById = new Map(report.items.map((item) => [item.id, item]));
        expect(itemById.get("arcshape:CONSTRAINT-idempotency")).toMatchObject({
          type: "constraint",
          status: "current",
        });
        expect(itemById.get("arcshape:ADR-0002")).toMatchObject({
          type: "architecture-decision",
          status: "current",
        });
        expect(itemById.has("arcshape:ADR-0001")).toBe(false);
        expect(itemById.has("arcshape:CONCEPT-analytics")).toBe(false);
        expect(report.coverage.unknownApplicability).toContainEqual({
          id: "arcshape:CONCEPT-analytics",
          type: "crosscutting-concept",
          source:
            "docs/architecture/08-section-08/artifacts/CONCEPT-analytics.md",
        });
        expect(report.coverage.unclassifiedSources).toContainEqual({
          path: legacyPath,
          section: "04",
        });
        expect(report.coverage.reviewComplete).toBe(false);
        expect(context.stdout).not.toContain(
          "An unrelated synthetic concept included to exercise selective context.",
        );

        const tooSmall = await runInstalledCli(
          "packed required context omission stop",
          publicBin,
          root,
          [
            "context",
            "--id",
            "IF-RESERVE",
            "--purpose",
            "decision",
            "--format",
            "json",
            "--max-bytes",
            "1024",
          ],
        );
        expect(tooSmall.exitCode).toBe(1);
        const boundedReport = JSON.parse(tooSmall.stdout);
        expect(boundedReport.diagnostics).toContainEqual(
          expect.objectContaining({ code: "BUDGET_TOO_SMALL" }),
        );
        expect(boundedReport.requiredMinimum).toBeGreaterThan(1024);
        expect(boundedReport.items).toEqual([]);

        const consumerPath = "docs/architecture/09-section-09/review.md";
        const citation = await runInstalledCli(
          "packed citation pin for drift stop",
          publicBin,
          root,
          [
            "citations",
            "create",
            "--id",
            "ADR-0002",
            "--consumer",
            consumerPath,
          ],
        );
        expect(citation.exitCode, citation.stderr).toBe(0);
        await writeFile(
          join(root, consumerPath),
          `# Review evidence\n\n${citation.stdout.trim()}\n`,
        );
        const decisionPath = join(
          root,
          "docs/architecture/09-section-09/artifacts/ADR-0002.md",
        );
        const decisionSource = await readFile(decisionPath, "utf8");
        const changedDecision = decisionSource.replace(
          "A current synthetic decision keeps idempotency keys with reservation outcomes.",
          "A changed synthetic decision keeps idempotency keys with reservation outcomes.",
        );
        expect(changedDecision).not.toBe(decisionSource);
        await writeFile(decisionPath, changedDecision);
        const drift = await runInstalledCli(
          "packed stale citation stop",
          publicBin,
          root,
          [
            "citations",
            "verify",
            "--consumer",
            consumerPath,
            "--format",
            "json",
          ],
        );
        expect(drift.exitCode).toBe(1);
        expect(JSON.parse(drift.stdout)).toMatchObject({
          counts: { stale: 1 },
        });

        const proposalDigest = `sha256-v1:${createHash("sha256")
          .update(changedDecision.replace(/\r\n?/g, "\n"))
          .digest("hex")}`;
        const proposalDirectory = join(root, ".arcshape/proposals");
        await mkdir(proposalDirectory, { recursive: true });
        await writeFile(
          join(proposalDirectory, "ADR-0002.md"),
          changedDecision
            .replace(
              "title: Persist retry identity with reservation outcomes",
              "title: Reviewed retry identity with reservation outcomes",
            )
            .replace(
              "status: current",
              `status: current\nreplaces:\n  id: arcshape:ADR-0002\n  hash: ${proposalDigest}`,
            ),
        );
        const validation = await runInstalledCli(
          "packed guarded proposal validation before maintainer review",
          publicBin,
          root,
          [
            "validate",
            "--proposal",
            ".arcshape/proposals",
            "--expect-base",
            `arcshape:ADR-0002=${proposalDigest}`,
            "--format",
            "json",
          ],
        );
        expect(validation.exitCode, validation.stderr).toBe(0);
        expect(JSON.parse(validation.stdout).checks.proposal).toMatchObject({
          status: "verified",
          required: true,
        });
      }),
    packedProviderIntegrationTimeoutMs,
  );

  it(
    "explains packed F-CORE impact across current, historical, guarded, and provider states",
    () =>
      trackFixtureWork(async () => {
        const { sandbox, publicBin } = packedFixture;
        const root = join(sandbox, "packed-impact");
        await seedFixture(root, "F-CORE");
        const configPath = join(root, ".arcshape/config.yaml");
        await writeFile(
          configPath,
          `${await readFile(configPath, "utf8")}product-provider:\n  enabled: true\n`,
        );
        await cp(
          resolve(packageRoot, "../../docs/product/model"),
          join(root, "docs/product/model"),
          { recursive: true },
        );
        await cp(
          resolve(packageRoot, "../../.product"),
          join(root, ".product"),
          {
            recursive: true,
          },
        );
        const productContext = `---\nid: CTX-PACKED-IMPACT-PRODUCT\ntype: context-definition\ntitle: Packed impact product context\nsummary: Product metadata is optional for architecture impact.\narc42-section: "01"\nstatus: current\ncategory: capability\nproduct-ref:\n  provider: productshape\n  id: FR-ARC42-DOCUMENTATION\n---\nThe architecture remains locally authoritative.\n`;
        await writeFile(
          join(
            root,
            "docs/architecture/01-section-01/artifacts/CTX-PACKED-IMPACT-PRODUCT.md",
          ),
          productContext,
        );

        const git = (args) =>
          execFileSync("git", args, {
            cwd: root,
            stdio: ["ignore", "pipe", "pipe"],
          });
        git(["init", "--quiet"]);
        git(["config", "user.name", "ArcShape Test"]);
        git(["config", "user.email", "test@example.invalid"]);
        git(["add", "--", ".arcshape/config.yaml", ".product", "docs"]);
        git(["commit", "--quiet", "-m", "seed packed F-CORE impact fixture"]);
        const base = git(["rev-parse", "HEAD"]).toString().trim();
        const initialIndex = await readFile(join(root, ".git/index"));
        const baseInventory = await byteInventory(root, [".git/"]);

        const current = await runInstalledCli(
          "packed current F-CORE impact",
          publicBin,
          root,
          [
            "impact",
            "--id",
            "IF-RESERVE",
            "--direction",
            "incoming",
            "--depth",
            "1",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(current.exitCode, current.stderr).toBe(0);
        expect(Buffer.byteLength(current.stdout, "utf8")).toBeLessThanOrEqual(
          16_384,
        );
        const currentReport = JSON.parse(current.stdout);
        expect(currentReport).toMatchObject({
          schema: "arcshape/impact-v1",
          states: { current: { state: "current" } },
          coverage: { provider: { state: "not-requested" } },
        });
        const currentPaths = currentReport.candidates
          .flatMap((candidate) => candidate.paths ?? [])
          .filter((path) => path.steps.length === 1)
          .map((path) => [
            path.steps[0].from,
            path.steps[0].relation,
            path.steps[0].to,
            path.steps[0].source,
          ]);
        const expectedIncomingPaths = [
          [
            "arcshape:BLK-reservation",
            "implements-interfaces",
            "arcshape:IF-RESERVE",
            "docs/architecture/05-section-05/artifacts/BLK-reservation.md",
          ],
          [
            "arcshape:CONN-reservation",
            "destination.interface",
            "arcshape:IF-RESERVE",
            "docs/architecture/05-section-05/artifacts/CONN-reservation.md",
          ],
        ];
        for (const expected of expectedIncomingPaths)
          expect(currentPaths).toContainEqual(expected);
        expect(
          currentReport.candidates.every((candidate) => !("body" in candidate)),
        ).toBe(true);

        const interfacePath = join(
          root,
          "docs/architecture/05-section-05/artifacts/IF-RESERVE.md",
        );
        const initialInterface = await readFile(interfacePath, "utf8");
        await writeFile(
          interfacePath,
          initialInterface.replace(
            "Inference: the documented relationship and behavior follow from the synthetic contract above.",
            "Inference: the reviewed relationship and behavior follow from the synthetic contract above.",
          ),
        );
        const workingInterface = await readFile(interfacePath, "utf8");
        const comparison = await runInstalledCli(
          "packed F-CORE historical comparison",
          publicBin,
          root,
          [
            "impact",
            "--id",
            "IF-RESERVE",
            "--against",
            base,
            "--depth",
            "1",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(comparison.exitCode, comparison.stderr).toBe(0);
        const comparisonReport = JSON.parse(comparison.stdout);
        expect(comparisonReport.states.before).toMatchObject({
          state: "available",
          provenance: { revision: base },
        });
        expect(
          comparisonReport.changes.history.artifacts["arcshape:IF-RESERVE"]
            .content,
        ).toEqual({ kind: "body-change" });

        const expectedBaseDigest = `sha256-v1:${createHash("sha256")
          .update(workingInterface.replace(/\r\n?/g, "\n"))
          .digest("hex")}`;
        const removal = await runCommand(
          process.execPath,
          [
            publicBin,
            "impact",
            "--id",
            "IF-RESERVE",
            "--against",
            base,
            "--remove",
            "arcshape:IF-RESERVE",
            "--expect-base",
            `arcshape:IF-RESERVE=${expectedBaseDigest}`,
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
          { cwd: root, timeoutMs: 30_000 },
        );
        expect(removal.exitCode).toBe(1);
        expect(Buffer.byteLength(removal.stdout, "utf8")).toBeLessThanOrEqual(
          16_384,
        );
        const removalReport = JSON.parse(removal.stdout);
        expect(removalReport.states).toMatchObject({
          before: { state: "available", provenance: { revision: base } },
          current: { state: "current" },
          proposed: { state: "invalid" },
        });
        expect(removalReport.diagnostics).toContainEqual(
          expect.objectContaining({ code: "RELATIONSHIP_TARGET_MISSING" }),
        );
        expect(removalReport.diagnostics).not.toContainEqual(
          expect.objectContaining({ code: "PROPOSAL_STALE_GUARD" }),
        );
        const beforePaths = removalReport.candidates.flatMap((candidate) =>
          (candidate.paths ?? [])
            .filter((path) => path.state === "before")
            .map((path) => [
              path.steps[0]?.from,
              path.steps[0]?.relation,
              path.steps[0]?.to,
              path.steps[0]?.source,
            ]),
        );
        for (const expected of expectedIncomingPaths)
          expect(beforePaths).toContainEqual(expected);
        expect(removalReport.coverage.provider).toEqual({
          state: "not-requested",
        });

        const providerPackageRoot = await realpath(
          resolve(packageRoot, "../../node_modules/@prodshape/cli"),
        );
        const providerPackage = JSON.parse(
          await readFile(join(providerPackageRoot, "package.json"), "utf8"),
        );
        expect(providerPackage).toMatchObject({
          name: "@prodshape/cli",
          version: "0.26.0",
        });
        const providerLink = join(root, "node_modules/@prodshape/cli");
        await expect(lstat(providerLink)).rejects.toMatchObject({
          code: "ENOENT",
        });
        const absentProduct = await runCommand(
          process.execPath,
          [
            publicBin,
            "impact",
            "--id",
            "CTX-PACKED-IMPACT-PRODUCT",
            "--include-product",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
          { cwd: root, timeoutMs: 30_000 },
        );
        expect(absentProduct.exitCode).toBe(1);
        expect(
          JSON.parse(absentProduct.stdout).coverage.provider,
        ).toMatchObject({
          state: "unavailable",
          observations: [expect.objectContaining({ cause: "provider-absent" })],
        });
        await expect(lstat(providerLink)).rejects.toMatchObject({
          code: "ENOENT",
        });
        await mkdir(dirname(providerLink), { recursive: true });
        await symlink(
          providerPackageRoot,
          providerLink,
          process.platform === "win32" ? "junction" : "dir",
        );
        const providerRootIdentity = await realpath(providerLink);
        const defaultWithProvider = await runInstalledCli(
          "packed impact leaves installed provider unrequested by default",
          publicBin,
          root,
          [
            "impact",
            "--id",
            "CTX-PACKED-IMPACT-PRODUCT",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(defaultWithProvider.exitCode, defaultWithProvider.stderr).toBe(
          0,
        );
        expect(
          JSON.parse(defaultWithProvider.stdout).coverage.provider,
        ).toEqual({ state: "not-requested" });
        const explicitProduct = await runInstalledCli(
          "packed impact explicitly requests public ProductShape metadata",
          publicBin,
          root,
          [
            "impact",
            "--id",
            "CTX-PACKED-IMPACT-PRODUCT",
            "--include-product",
            "--format",
            "json",
            "--max-bytes",
            "16384",
          ],
        );
        expect(explicitProduct.exitCode, explicitProduct.stderr).toBe(0);
        const productReport = JSON.parse(explicitProduct.stdout);
        expect(productReport.coverage.provider).toMatchObject({
          state: "available",
          source: "current-product-provider",
          asOf: "current-working-tree",
          observations: [
            expect.objectContaining({
              provider: "productshape",
              id: "FR-ARC42-DOCUMENTATION",
              availability: "available",
              reference: expect.objectContaining({
                type: "functional-requirement",
                lifecycle: "active",
              }),
            }),
          ],
          historical: { state: "not-requested" },
        });
        expect(JSON.stringify(productReport)).not.toContain(
          "ArcShape must help maintainers",
        );
        expect(await realpath(providerLink)).toBe(providerRootIdentity);

        const afterInventory = await byteInventory(root, [
          ".git/",
          "node_modules/",
        ]);
        const expectedInventory = new Map(
          [...baseInventory]
            .map(([path, bytes]) => [
              path,
              path === "docs/architecture/05-section-05/artifacts/IF-RESERVE.md"
                ? Buffer.from(workingInterface)
                : bytes,
            ])
            .sort(([left], [right]) => left.localeCompare(right)),
        );
        expect([...afterInventory.keys()]).toEqual([
          ...expectedInventory.keys(),
        ]);
        for (const [path, bytes] of expectedInventory)
          expect(
            afterInventory.get(path),
            `authored bytes after impact: ${path}`,
          ).toEqual(bytes);
        expect(await readFile(join(root, ".git/index"))).toEqual(initialIndex);
        expect(git(["rev-parse", "HEAD"]).toString().trim()).toBe(base);
        expect(await realpath(providerLink)).toBe(providerRootIdentity);
      }),
    packedImpactIntegrationTimeoutMs,
  );
});

describe("packed fixture process lifecycle", () => {
  it("waits for timed-out child processes to close", async () => {
    const command = runCommand(
      process.execPath,
      [
        "-e",
        "process.stdout.write('fixture stdout'); process.stderr.write('fixture stderr'); setTimeout(() => {}, 30000)",
      ],
      { timeoutMs: 1_000 },
    );
    await expect(command).rejects.toMatchObject({
      code: "ETIMEDOUT",
      stdout: "fixture stdout",
      stderr: "fixture stderr",
    });
    expect(activeChildren.size).toBe(0);

    let boundedError;
    try {
      await runCommand(
        process.execPath,
        [
          "-e",
          "process.stdout.write('x'.repeat(4096)); process.stderr.write('y'.repeat(4096)); setTimeout(() => {}, 30000)",
        ],
        { timeoutMs: 1_000, maxCapturedOutputChars: 512 },
      );
    } catch (error) {
      boundedError = error;
    }
    expect(boundedError).toMatchObject({ code: "ETIMEDOUT" });
    expect(Object.keys(boundedError)).toEqual(
      expect.arrayContaining(["stdout", "stderr"]),
    );
    expect(boundedError.stdout).toHaveLength(512);
    expect(boundedError.stderr).toHaveLength(512);
    expect(boundedError.stdout.endsWith("x")).toBe(true);
    expect(boundedError.stderr.endsWith("y")).toBe(true);
    expect(activeChildren.size).toBe(0);
  });

  it("settles in-flight fixture work and blocks new commands at teardown", async () => {
    let continueWork;
    let signalWorkStarted;
    const workStarted = new Promise((resolveStarted) => {
      signalWorkStarted = resolveStarted;
    });
    const work = trackFixtureWork(async () => {
      signalWorkStarted();
      await new Promise((resolveContinue) => {
        continueWork = resolveContinue;
      });
      return runCommand(process.execPath, ["-e", "process.exit(0)"], {
        timeoutMs: 1_000,
      });
    });
    const rejectedWork = expect(work).rejects.toThrow(
      "cannot start during teardown",
    );
    await workStarted;
    const teardown = settleFixtureWork();
    continueWork();
    await teardown;
    await rejectedWork;
    expect(activeWork.size).toBe(0);
    expect(activeChildren.size).toBe(0);
  });
});

async function runInstalledCli(
  label,
  publicBin,
  cwd,
  args,
  extraEnvironment = {},
) {
  try {
    return await runPhase(label, () =>
      runCommand(process.execPath, [publicBin, ...args], {
        cwd,
        env: { ...process.env, ...extraEnvironment },
        timeoutMs: 30_000,
      }),
    );
  } catch (error) {
    return {
      exitCode: error.code ?? error.signal,
      stdout: error.stdout ?? "",
      stderr: error.stderr ?? "",
    };
  }
}

async function runPhase(label, action) {
  const startedAt = performance.now();
  try {
    const result = await action();
    const elapsed = Math.round(performance.now() - startedAt);
    if (result?.exitCode !== undefined && result.exitCode !== 0) {
      console.error(
        `[packed-export] ${label} exited ${result.exitCode} after ${elapsed}ms\n${result.stderr}\n${result.stdout}`,
      );
    } else console.info(`[packed-export] ${label}: ${elapsed}ms`);
    return result;
  } catch (error) {
    console.error(
      `[packed-export] ${label} failed after ${Math.round(performance.now() - startedAt)}ms`,
      error,
    );
    throw error;
  }
}

function runCommand(executable, args, options) {
  if (teardownStarted)
    throw new Error("A packed fixture command cannot start during teardown.");
  const {
    cwd,
    env = process.env,
    timeoutMs,
    maxCapturedOutputChars = Number.POSITIVE_INFINITY,
  } = options;
  const child = spawn(executable, args, {
    cwd,
    env,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const record = {
    child,
    closed: false,
    closePromise: null,
    terminationPromise: null,
  };
  let stdout = "";
  let stderr = "";
  let spawnError;
  let timedOut = false;
  child.stdout
    .setEncoding("utf8")
    .on(
      "data",
      (chunk) =>
        (stdout = appendCapturedOutput(stdout, chunk, maxCapturedOutputChars)),
    );
  child.stderr
    .setEncoding("utf8")
    .on(
      "data",
      (chunk) =>
        (stderr = appendCapturedOutput(stderr, chunk, maxCapturedOutputChars)),
    );
  child.on("error", (error) => {
    spawnError = error;
  });
  record.closePromise = new Promise((resolveClose) => {
    child.once("close", (code, signal) => {
      record.closed = true;
      activeChildren.delete(record);
      resolveClose({ code, signal });
    });
  });
  activeChildren.add(record);
  const timeout = setTimeout(() => {
    timedOut = true;
    void terminateChild(record);
  }, timeoutMs);
  return record.closePromise.then(({ code, signal }) => {
    clearTimeout(timeout);
    if (spawnError) throw spawnError;
    if (timedOut) {
      const error = new Error(
        [
          `Command exceeded ${timeoutMs}ms and exited after termination.`,
          stdout
            ? `stdout (last 4000 chars):\n${stdout.slice(-4000)}`
            : "stdout: <empty>",
          stderr
            ? `stderr (last 4000 chars):\n${stderr.slice(-4000)}`
            : "stderr: <empty>",
        ].join("\n"),
      );
      error.code = "ETIMEDOUT";
      error.stdout = stdout;
      error.stderr = stderr;
      throw error;
    }
    return {
      stdout,
      stderr,
      signal,
      exitCode: code === 0 ? 0 : (code ?? signal),
    };
  });
}

async function writeUpgradeCheckpointInstrumentation(
  sandbox,
  publicBin,
  phase,
) {
  const canonicalPublicBin = await realpath(publicBin);
  const directory = join(sandbox, `upgrade-checkpoint-${phase}-hook`);
  await mkdir(directory, { recursive: true });
  const canonicalDirectory = await realpath(directory);
  const loaderPath = join(canonicalDirectory, "loader.mjs");
  const preloadPath = join(canonicalDirectory, "preload.mjs");
  const wrapperPath = join(canonicalDirectory, "upgrade-wrapper.mjs");
  const matchDiagnosticsPath = join(
    canonicalDirectory,
    "loader-identity-mismatches.jsonl",
  );
  await writeFile(
    loaderPath,
    `import { appendFileSync, realpathSync } from "node:fs";\nimport { fileURLToPath } from "node:url";\nlet target;\nfunction canonicalModulePath(url) {\n  try { return realpathSync.native(fileURLToPath(url)); } catch { return undefined; }\n}\nexport function initialize(data) { target = data; }\nexport async function resolve(specifier, context, nextResolve) {\n  if (specifier === "./upgrade.mjs") {\n    const parentPath = canonicalModulePath(context.parentURL);\n    const expectedPath = canonicalModulePath(target.cliUrl);\n    if (parentPath && expectedPath && parentPath === expectedPath)\n      return { url: target.wrapperUrl, shortCircuit: true };\n    appendFileSync(process.env.ARCSHAPE_TEST_UPGRADE_MATCH_LOG, JSON.stringify({ parentUrl: context.parentURL, targetCliUrl: target.cliUrl, parentPath, expectedPath }) + "\\n");\n  }\n  return nextResolve(specifier, context);\n}\n`,
  );
  await writeFile(
    preloadPath,
    `import { register } from "node:module";\nregister(process.env.ARCSHAPE_TEST_UPGRADE_LOADER, import.meta.url, {\n  data: {\n    cliUrl: process.env.ARCSHAPE_TEST_UPGRADE_CLI_URL,\n    wrapperUrl: process.env.ARCSHAPE_TEST_UPGRADE_WRAPPER_URL,\n  },\n});\n`,
  );
  await writeFile(
    wrapperPath,
    `const { runUpgrade: runInstalledUpgrade } = await import(process.env.ARCSHAPE_TEST_UPGRADE_MODULE_URL);\nexport function runUpgrade(args) {\n  return runInstalledUpgrade(args, {\n    onCheckpoint: async (phase) => {\n      if (phase !== process.env.ARCSHAPE_TEST_UPGRADE_CHECKPOINT) return;\n      if (!process.send) throw new Error("Upgrade checkpoint IPC is unavailable.");\n      const released = new Promise((resolve) => {\n        const onMessage = (message) => {\n          if (message?.type !== "release-upgrade-checkpoint" || message.phase !== phase) return;\n          process.off("message", onMessage);\n          resolve();\n        };\n        process.on("message", onMessage);\n      });\n      process.send({ type: "upgrade-checkpoint", phase });\n      await released;\n    },\n  });\n}\n`,
  );
  await writeFile(matchDiagnosticsPath, "");
  return {
    canonicalPublicBin,
    loaderUrl: pathToFileURL(await realpath(loaderPath)).href,
    preloadPath: pathToFileURL(await realpath(preloadPath)).href,
    wrapperUrl: pathToFileURL(await realpath(wrapperPath)).href,
    upgradeModuleUrl: new URL(
      "./upgrade.mjs",
      pathToFileURL(canonicalPublicBin),
    ).href,
    cliUrl: pathToFileURL(canonicalPublicBin).href,
    matchDiagnosticsPath,
    phase,
  };
}

function spawnInstrumentedInstalledCli(cwd, planPath, phase, instrumentation) {
  if (teardownStarted)
    throw new Error("A packed fixture command cannot start during teardown.");
  const child = spawn(
    process.execPath,
    [
      "--import",
      instrumentation.preloadPath,
      instrumentation.canonicalPublicBin,
      "upgrade",
      "--apply",
      planPath,
    ],
    {
      cwd,
      env: {
        ...process.env,
        ARCSHAPE_TEST_UPGRADE_LOADER: instrumentation.loaderUrl,
        ARCSHAPE_TEST_UPGRADE_CLI_URL: instrumentation.cliUrl,
        ARCSHAPE_TEST_UPGRADE_WRAPPER_URL: instrumentation.wrapperUrl,
        ARCSHAPE_TEST_UPGRADE_MODULE_URL: instrumentation.upgradeModuleUrl,
        ARCSHAPE_TEST_UPGRADE_CHECKPOINT: phase,
        ARCSHAPE_TEST_UPGRADE_MATCH_LOG: instrumentation.matchDiagnosticsPath,
      },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    },
  );
  let stdout = "";
  let stderr = "";
  let checkpointResolve;
  let checkpointReject;
  const checkpointPromise = new Promise((resolve, reject) => {
    checkpointResolve = resolve;
    checkpointReject = reject;
  });
  const record = {
    child,
    closed: false,
    closePromise: null,
    terminationPromise: null,
    checkpointPromise,
    matchDiagnosticsPath: instrumentation.matchDiagnosticsPath,
  };
  child.stdout.setEncoding("utf8").on("data", (chunk) => {
    stdout = appendCapturedOutput(stdout, chunk, 32_768);
  });
  child.stderr.setEncoding("utf8").on("data", (chunk) => {
    stderr = appendCapturedOutput(stderr, chunk, 32_768);
  });
  child.once("error", checkpointReject);
  child.on("message", (message) => {
    if (message?.type === "upgrade-checkpoint" && message.phase === phase)
      checkpointResolve(message);
  });
  record.closePromise = new Promise((resolveClose) => {
    child.once("close", (code, signal) => {
      record.closed = true;
      activeChildren.delete(record);
      resolveClose({ code, signal, stdout, stderr });
    });
  });
  activeChildren.add(record);
  return record;
}

async function waitForUpgradeCheckpoint(record, phase) {
  let timeout;
  try {
    return await Promise.race([
      record.checkpointPromise,
      record.closePromise.then(async (result) => {
        const mismatchLog = await readFile(record.matchDiagnosticsPath, "utf8")
          .then((content) => content.trim())
          .catch(() => "unavailable");
        throw new Error(
          `Installed CLI exited before the ${phase} checkpoint: ${JSON.stringify(result)}; loader identity mismatches: ${mismatchLog || "none recorded"}`,
        );
      }),
      new Promise((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error(`Installed CLI did not reach ${phase}.`)),
          30_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

async function interruptPackedCliChild(record) {
  await terminateChild(record);
  return record.closePromise;
}

function sha256Digest(bytes) {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

function terminateChild(record) {
  if (record.closed) return record.closePromise;
  if (record.terminationPromise) return record.terminationPromise;
  record.child.kill();
  const forceKill = setTimeout(() => {
    if (!record.closed) record.child.kill("SIGKILL");
  }, 1_000);
  record.terminationPromise = record.closePromise.finally(() =>
    clearTimeout(forceKill),
  );
  return record.terminationPromise;
}

function appendCapturedOutput(current, chunk, maximumCharacters) {
  const output = current + chunk;
  return output.length > maximumCharacters
    ? output.slice(-maximumCharacters)
    : output;
}

async function stopChild(record) {
  await terminateChild(record);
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
  const certificate = await runPhase("create mock HTTPS certificate", () =>
    runCommand(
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
      { timeoutMs: 30_000 },
    ),
  );
  expect(
    certificate.exitCode,
    `OpenSSL certificate: ${certificate.stderr}`,
  ).toBe(0);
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
      if (root) {
        candidates.push(join(root, "Git", "ucrt64", "bin", "openssl.exe"));
        candidates.push(join(root, "Git", "usr", "bin", "openssl.exe"));
        candidates.push(join(root, "Git", "mingw64", "bin", "openssl.exe"));
      }
    }
  }
  for (const candidate of candidates) {
    try {
      const version = await runCommand(candidate, ["version"], {
        timeoutMs: 5_000,
      });
      if (version.exitCode === 0) return candidate;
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

function disableAutomaticGitMaintenance(git) {
  // Recursive fixture inventories can otherwise race Git's transient lockfiles.
  git(["config", "--local", "gc.auto", "0"]);
  git(["config", "--local", "maintenance.auto", "false"]);
}

async function writeInvocationRecordingProvider(root) {
  const packageRoot = join(root, "node_modules/@prodshape/cli");
  const bin = join(packageRoot, "dist/bin.js");
  const markerPath = join(packageRoot, "provider-invoked.txt");
  await mkdir(dirname(bin), { recursive: true });
  await writeFile(
    join(packageRoot, "package.json"),
    `${JSON.stringify(
      {
        name: "@prodshape/cli",
        version: "0.26.0",
        type: "module",
        engines: { node: ">=22.0.0" },
        bin: { prodshape: "dist/bin.js" },
      },
      null,
      2,
    )}\n`,
  );
  await writeFile(
    bin,
    [
      'import { writeFile } from "node:fs/promises";',
      'import { dirname, join } from "node:path";',
      'import { fileURLToPath } from "node:url";',
      "const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));",
      'await writeFile(join(packageRoot, "provider-invoked.txt"), "invoked\\n");',
      'process.stdout.write("{}\\n");',
      "",
    ].join("\n"),
  );
  return { bin, markerPath };
}

async function seedPackedUpgradeCitationStates(root, publicBin) {
  const repositoryRoot = resolve(packageRoot, "../..");
  await cp(
    join(repositoryRoot, "docs/product/model"),
    join(root, "docs/product/model"),
    { recursive: true },
  );
  await cp(join(repositoryRoot, ".product"), join(root, ".product"), {
    recursive: true,
  });
  const configPath = join(root, ".arcshape/config.yaml");
  await writeFile(
    configPath,
    "schema: arcshape/v1\nproduct-provider:\n  enabled: true\n",
  );

  const providerPackageRoot = await realpath(
    resolve(packageRoot, "../../node_modules/@prodshape/cli"),
  );
  const providerPackage = JSON.parse(
    await readFile(join(providerPackageRoot, "package.json"), "utf8"),
  );
  expect(providerPackage).toMatchObject({
    name: "@prodshape/cli",
    version: "0.26.0",
  });
  const providerBin = join(providerPackageRoot, providerPackage.bin.prodshape);
  const providerLink = join(root, "node_modules/@prodshape/cli");
  await mkdir(dirname(providerLink), { recursive: true });
  await symlink(
    providerPackageRoot,
    providerLink,
    process.platform === "win32" ? "junction" : "dir",
  );

  const productPinConsumer = "docs/architecture/01-section-01/README.md";
  const productPins = [];
  for (const id of ["FR-ARC42-DOCUMENTATION", "FR-ARCHITECTURE-UPGRADE"]) {
    const inspected = await runPhase(`public ProductShape inspect ${id}`, () =>
      runCommand(
        process.execPath,
        [providerBin, "inspect", id, "--format", "json"],
        { cwd: root, timeoutMs: 30_000 },
      ),
    );
    expect(inspected.exitCode, inspected.stderr).toBe(0);
    const metadata = JSON.parse(inspected.stdout);
    expect(metadata).toMatchObject({ id, status: "active" });
    const cited = await runPhase(`public ProductShape cite ${id}`, () =>
      runCommand(
        process.execPath,
        [providerBin, "cite", "--id", id, "--digest", metadata.digest],
        { cwd: root, timeoutMs: 30_000 },
      ),
    );
    expect(cited.exitCode, cited.stderr).toBe(0);
    productPins.push({ id, metadata, payload: cited.stdout.trim() });
  }
  expect(productPins[0].metadata.digest).not.toBe(
    productPins[1].metadata.digest,
  );
  const productConsumerPath = join(root, productPinConsumer);
  const staleProductPin = productPins[1];
  await writeFile(
    productConsumerPath,
    `${await readFile(productConsumerPath, "utf8")}\n${productPins
      .map(({ payload }) => `<!-- ${payload} -->`)
      .join("\n")}\n`,
  );

  const staleProductPath = join(root, staleProductPin.metadata.path);
  await writeFile(
    staleProductPath,
    Buffer.concat([
      await readFile(staleProductPath),
      Buffer.from(
        "\nLocal wording changed after the public citation was created.\n",
      ),
    ]),
  );
  const changedProduct = await runPhase(
    "public ProductShape confirms the deliberately stale target changed",
    () =>
      runCommand(
        process.execPath,
        [providerBin, "inspect", staleProductPin.id, "--format", "json"],
        { cwd: root, timeoutMs: 30_000 },
      ),
  );
  expect(changedProduct.exitCode, changedProduct.stderr).toBe(0);
  expect(JSON.parse(changedProduct.stdout).digest).not.toBe(
    staleProductPin.metadata.digest,
  );
  const nativeCurrentConsumer = "docs/architecture/01-section-01/README.md";
  const nativeStaleConsumer = "docs/architecture/05-section-05/README.md";
  const createNativePin = async (id, consumer) => {
    const result = await runInstalledCli(
      `installed public native citation create ${id}`,
      publicBin,
      root,
      [
        "citations",
        "create",
        "--id",
        id,
        "--consumer",
        consumer,
        "--format",
        "json",
      ],
    );
    expect(result.exitCode, result.stderr).toBe(0);
    const created = JSON.parse(result.stdout);
    expect(created).toMatchObject({ ok: true, targetId: `arcshape:${id}` });
    return created.text;
  };
  const currentNativeText = await createNativePin(
    "CTX-reservation",
    nativeCurrentConsumer,
  );
  const staleNativeText = await createNativePin(
    "IF-RESERVE",
    nativeStaleConsumer,
  );
  for (const [consumer, text] of [
    [nativeCurrentConsumer, currentNativeText],
    [nativeStaleConsumer, staleNativeText],
  ]) {
    const consumerPath = join(root, consumer);
    await writeFile(
      consumerPath,
      `${await readFile(consumerPath, "utf8")}\n${text}\n`,
    );
  }
  const staleNativeTarget = join(
    root,
    "docs/architecture/05-section-05/artifacts/IF-RESERVE.md",
  );
  await writeFile(
    staleNativeTarget,
    Buffer.concat([
      await readFile(staleNativeTarget),
      Buffer.from(
        "\nLocal architecture wording changed after citation creation.\n",
      ),
    ]),
  );

  return {
    nativeCurrentConsumer,
    nativeStaleConsumer,
    providerLink,
    providerPackageRoot,
  };
}

async function assertPackedUpgradeCitationStates(root, publicBin, pins) {
  const nativeResult = await runInstalledCli(
    "installed public native citation verification",
    publicBin,
    root,
    ["citations", "verify", "--format", "json"],
  );
  expect(nativeResult.exitCode).toBe(1);
  const native = JSON.parse(nativeResult.stdout);
  const nativeFor = (id, consumer) =>
    native.citations.find(
      (citation) =>
        citation.targetId === `arcshape:${id}` &&
        citation.consumer === consumer,
    );
  expect(
    nativeFor("CTX-reservation", pins.nativeCurrentConsumer),
  ).toMatchObject({ status: "current", navigationStatus: "current" });
  expect(nativeFor("IF-RESERVE", pins.nativeStaleConsumer)).toMatchObject({
    status: "stale",
    navigationStatus: "current",
  });

  const validation = await runInstalledCli(
    "installed CLI validates actual ProductShape citations",
    publicBin,
    root,
    ["validate", "--citations", "--format", "json"],
  );
  expect(validation.exitCode, validation.stderr).toBe(0);
  const report = JSON.parse(validation.stdout);
  expectPackedProductValidation(report);
}

function expectPackedProductValidation(report) {
  expect(report).toMatchObject({ valid: true });
  expect(report.checks.productCitations).toMatchObject({
    status: "stale",
    required: true,
    coverage: { checked: 2 },
  });
  expect(report.productCitations).toMatchObject({
    status: "stale",
    summary: { total: 2, current: 1, stale: 1 },
    provider: {
      availability: "available",
      operation: "citations",
      packageVersion: "0.26.0",
    },
  });
  expect(
    report.productCitations.citations.map(({ id, status }) => [id, status]),
  ).toEqual(
    expect.arrayContaining([
      ["FR-ARC42-DOCUMENTATION", "current"],
      ["FR-ARCHITECTURE-UPGRADE", "stale"],
    ]),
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

async function seedPackedFlatFixture(root) {
  const docs = join(root, "docs/architecture");
  await cp(resolve(packageRoot, "assets/architecture"), docs, {
    recursive: true,
  });
  for (const entry of await readdir(docs, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^\d{2}-/.test(entry.name)) continue;
    const directory = join(docs, entry.name);
    await rename(join(directory, "README.md"), join(docs, `${entry.name}.md`));
    await rm(directory, { recursive: true, force: true });
  }
}

async function seedPackedDirectoryFixture(root) {
  await cp(
    resolve(packageRoot, "assets/architecture"),
    join(root, "docs/architecture"),
    {
      recursive: true,
    },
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
