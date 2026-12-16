import { createHash, randomUUID } from "node:crypto";
import { constants as fsConstants } from "node:fs";
import {
  lstat,
  mkdir,
  open,
  readdir,
  realpath,
  rename,
  rm,
} from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { hostname } from "node:os";
import { createRequire } from "node:module";
import * as yaml from "js-yaml";
import { loadDocs } from "../arc42-site/loadDocs.mjs";
import {
  compileArchitectureGraph,
  readScopedSource,
} from "../architecture-artifacts/graph.mjs";
import {
  sectionCoverageFor,
  validateProjectConfig,
} from "../architecture-artifacts/index.mjs";
import { runValidate } from "./validate.mjs";
import { parseArchitectureCitations } from "../architecture-artifacts/citations/index.mjs";
import {
  captureAtomicOutput,
  captureRegularFileBinding,
  publishRegularFileBinding,
  quarantineRemoveRegularFileBinding,
  releaseRegularFileBinding,
  removeOwnedRegularFile,
  verifyRegularFileBinding,
} from "../../assets/archify/renderers/shared/atomic-output.mjs";

const PLAN_SCHEMA = "arcshape/upgrade-plan-v1";
const CONFIG_PATH = ".arcshape/config.yaml";
const MAX_PLAN_BYTES = 1024 * 1024;
const MAX_OWNER_RECORD_BYTES = 16 * 1024;
const CLI_PACKAGE_VERSION = createRequire(import.meta.url)(
  "../../package.json",
).version;
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const digest = (bytes) => `sha256:${sha(bytes)}`;

export async function runUpgrade(args, runtime = {}) {
  let options;
  try {
    options = parseArgs(args);
  } catch (error) {
    return emit(
      {
        exitCode: 2,
        diagnostics: [{ code: "INVALID_INVOCATION", message: error.message }],
      },
      options,
      runtime,
    );
  }
  try {
    if (options.help)
      return emit({ exitCode: 0, help: true }, options, runtime);
    if (options.mode === "plan") {
      const report = await createUpgradePlan(options, runtime);
      return emit(report, options, runtime);
    }
    const root = await realpath(
      resolve(options.root ?? runtime.cwd ?? process.cwd()),
    );
    const bytes = await readBoundedPlan(options.planFile);
    let plan;
    try {
      const imported = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
      plan = imported?.plan ?? imported;
    } catch (error) {
      throw failure(
        "PLAN_INVALID",
        `Plan must be valid UTF-8 JSON (${error.message}).`,
      );
    }
    validatePlanShape(plan, root);
    const report =
      options.mode === "apply"
        ? await applyPlan(root, plan, runtime)
        : await rollbackPlan(root, plan);
    return emit(report, options, runtime);
  } catch (error) {
    return emit(
      {
        exitCode: error.exitCode ?? 1,
        diagnostics: [
          { code: error.code ?? "UPGRADE_FAILED", message: error.message },
        ],
      },
      options,
      runtime,
    );
  }
}

async function createUpgradePlan(options, runtime) {
  const root = await realpath(
    resolve(options.root ?? runtime.cwd ?? process.cwd()),
  );
  const docs = await realpath(
    resolve(root, options.docs ?? "docs/architecture"),
  );
  if (!within(root, docs))
    throw failure(
      "DOCS_ROOT_ESCAPE",
      "The selected documentation root must be inside the repository.",
    );
  const graphResult = await compileArchitectureGraph(root, {
    readerDocsDir: docs,
  });
  const scope = graphResult.scope;
  if (scope.configDiagnostics?.length)
    throw failure(
      "CONFIG_UNSUPPORTED",
      scope.configDiagnostics.map((item) => item.message).join("; "),
    );
  const requestedProfile = options.sectionProfile
    ? parseProfile(options.sectionProfile)
    : undefined;
  const currentProfile = scope.config?.["section-profile"];
  const effectiveReaderProfile =
    requestedProfile &&
    (currentProfile === undefined ||
      deepEqual(currentProfile, requestedProfile))
      ? requestedProfile
      : currentProfile;
  const readerScope = effectiveReaderProfile
    ? {
        ...scope,
        config: { ...scope.config, "section-profile": effectiveReaderProfile },
      }
    : scope;
  const docsRelative = slash(relative(root, docs));
  const initialPaths = (scope.inventory ?? [])
    .map((item) => item.path)
    .filter(
      (path) => path === docsRelative || path.startsWith(`${docsRelative}/`),
    );
  const hasFlatSections = initialPaths.some((path) =>
    /^.+\/\d{2}-[^/]+\.md$/.test(path),
  );
  const hasDirectorySections = initialPaths.some((path) =>
    /^.+\/\d{2}-[^/]+\/README\.md$/.test(path),
  );
  let layoutDiagnostic;
  let loaded;
  try {
    loaded = await loadDocs(docs, { root, scope: readerScope });
  } catch (error) {
    if (hasFlatSections && hasDirectorySections) {
      loaded = { sections: [] };
      layoutDiagnostic = error.message;
    } else {
      throw failure(
        "UNRECOGNIZED_LAYOUT",
        `Selected architecture root is not a recognized ArcShape layout: ${error.message}`,
      );
    }
  }
  const sourceInventory = await currentSelectedSourceInventory(
    root,
    scope,
    docsRelative,
  );
  let nativeCitationMarkers = 0;
  for (const item of scope.inventory.filter(
    (candidate) =>
      candidate.path.startsWith(`${docsRelative}/`) &&
      candidate.path.toLowerCase().endsWith(".md"),
  )) {
    const bytes = await readScopedSource(scope, item);
    nativeCitationMarkers += parseArchitectureCitations(
      bytes.toString("utf8"),
      {
        path: item.path,
      },
    ).length;
  }
  const inventorySummary = {
    markdownFiles: sourceInventory.filter((item) =>
      item.path.toLowerCase().endsWith(".md"),
    ).length,
    diagramFiles: sourceInventory.filter((item) =>
      /\/diagrams\/[^/]+\.(?:md|mmd)$/i.test(item.path),
    ).length,
    adrFiles: sourceInventory.filter((item) =>
      /(?:^|\/)ADR-[^/]+\.md$/i.test(item.path),
    ).length,
    nativeCitationMarkers,
    typedArtifacts: graphResult.graph?.nodes.length ?? 0,
    managedCapabilityManifest: sourceInventory.some(
      (item) => item.path === ".arcshape/agent-capabilities.json",
    )
      ? "present"
      : "absent",
    productProviderConfig: sourceInventory.some(
      (item) => item.path === ".product/config.yaml",
    )
      ? "present"
      : "absent",
  };
  const configAbsolute = resolve(root, CONFIG_PATH);
  const existing = await safeRead(root, configAbsolute, true);
  const conflicts = [];
  if (layoutDiagnostic)
    conflicts.push({
      code: "MIXED_LAYOUT_REVIEW_REQUIRED",
      file: docsRelative,
      message: `The mixed flat and directory layout needs manual review before application: ${layoutDiagnostic}`,
    });
  const operations = [];
  const profile = requestedProfile;
  if (!existing.exists) {
    if (profile) sectionCoverageFor({ "section-profile": profile });
    const config = { schema: "arcshape/v1" };
    if (profile) config["section-profile"] = profile;
    const targetBytes = Buffer.from(`${JSON.stringify(config, null, 2)}\n`);
    operations.push(
      makeOperation("create-project-config/v1", {
        target: CONFIG_PATH,
        expected: { exists: false },
        parameters: { profile: profile ?? null },
        resultDigest: digest(targetBytes),
      }),
    );
  } else {
    let parsed;
    try {
      parsed = yaml.load(existing.bytes.toString("utf8"), {
        schema: yaml.JSON_SCHEMA,
      });
    } catch (error) {
      conflicts.push({
        code: "CONFIG_PARSE_CONFLICT",
        file: CONFIG_PATH,
        message: error.message,
      });
    }
    if (!conflicts.length) {
      const validation = validateProjectConfig(parsed, { file: CONFIG_PATH });
      if (validation.length)
        conflicts.push(
          ...validation.map((item) => ({
            code: item.code,
            file: CONFIG_PATH,
            message: item.message,
          })),
        );
      else if (profile) {
        const current = parsed["section-profile"];
        if (current === undefined) {
          const suffix = appendProfileText(existing.bytes, profile);
          const proposed = Buffer.concat([existing.bytes, Buffer.from(suffix)]);
          const reparsed = yaml.load(proposed.toString("utf8"), {
            schema: yaml.JSON_SCHEMA,
          });
          const expected = { ...parsed, "section-profile": profile };
          if (!deepEqual(reparsed, expected))
            conflicts.push({
              code: "CONFIG_APPEND_AMBIGUOUS",
              file: CONFIG_PATH,
              message:
                "Appending the requested profile does not preserve the parsed configuration semantics.",
            });
          else
            operations.push(
              makeOperation("append-section-profile/v1", {
                target: CONFIG_PATH,
                expected: { exists: true, digest: digest(existing.bytes) },
                parameters: { profile, suffix },
                resultDigest: digest(proposed),
              }),
            );
        } else if (deepEqual(current, profile)) {
          // Explicitly requested profile is already present.
        } else
          conflicts.push({
            code: "SECTION_PROFILE_CONFLICT",
            file: CONFIG_PATH,
            message:
              "An existing section profile differs from the requested profile; review it manually.",
          });
      }
    }
  }
  const layout = classifyLayout(
    loaded,
    sourceInventory,
    (graphResult.graph?.nodes.length ?? 0) > 0,
  );
  const misplacedAdrs = sourceInventory
    .filter(({ path }) => /(?:^|\/)ADR-[^/]+\.md$/i.test(path))
    .filter(({ path }) => !/(?:^|\/)09-architecture-decisions\//.test(path));
  const manualActions =
    layout === "mixed-v1"
      ? [
          {
            code: "MIXED_LAYOUT_REVIEW",
            message:
              "Review the mixed legacy and directory layout; extraction and file moves remain manual.",
          },
        ]
      : [];
  if (layout === "flat")
    manualActions.push({
      code: "FLAT_LAYOUT_REVIEW",
      message:
        "Flat legacy documents remain in place; semantic extraction is a reviewed manual change.",
    });
  if (misplacedAdrs.length)
    manualActions.push({
      code: "ADR_LOCATION_REVIEW",
      files: misplacedAdrs.map(({ path }) => path),
      message:
        "ADR-like files outside section 09 need an explicit reviewed mapping; no relocation is planned.",
    });
  if (!operations.length && !conflicts.length && !manualActions.length)
    manualActions.push({
      code: "NO_CONFIGURATION_CHANGE",
      message: "No supported configuration operation is needed.",
    });
  const base = {
    schema: PLAN_SCHEMA,
    root: { path: root },
    source: {
      docs: docsRelative,
      layout,
      packageVersion: CLI_PACKAGE_VERSION,
      inventorySummary,
      config: existing.exists
        ? { exists: true, digest: digest(existing.bytes) }
        : { exists: false },
      inventory: sourceInventory,
    },
    operations,
    conflicts,
    manualActions,
    footprint: footprintFor(operations),
    validation: {
      command: "validate",
      mode: "compatibility",
      before: "required-for-apply",
      after: "required-for-success",
    },
    provider: options.citations ? "explicit-requested" : "not-requested",
  };
  const planId = sha(Buffer.from(stableStringify(base)));
  const plan = { ...base, planId };
  const providerValidation =
    options.citations && !runtime.skipProvider
      ? await runValidate(["--docs", docsRelative, "--citations"], {
          cwd: root,
          emit: false,
          ...(runtime.validateRuntime ?? {}),
        })
      : undefined;
  return {
    exitCode:
      conflicts.length ||
      (providerValidation && providerValidation.exitCode !== 0)
        ? 1
        : 0,
    status: conflicts.length
      ? "conflict"
      : operations.length
        ? "ready"
        : "no-op",
    plan,
    diagnostics: conflicts,
    summary: {
      layout,
      operationCount: operations.length,
      conflictCount: conflicts.length,
      manualActionCount: manualActions.length,
    },
    ...(providerValidation ? { providerValidation } : {}),
  };
}

function makeOperation(id, value) {
  return { id, version: 1, ...value };
}

async function currentSelectedSourceInventory(root, scope, docsRelative) {
  const inventory = (scope.inventory ?? [])
    .filter(
      (item) =>
        item.path === docsRelative ||
        item.path.startsWith(`${docsRelative}/`) ||
        /(?:^|\/)ADR-[^/]+\.md$/i.test(item.path),
    )
    .map(({ path, rawDigest, bytes, roles }) => ({
      path,
      rawDigest,
      bytes,
      roles,
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
  for (const path of [
    ".arcshape/agent-capabilities.json",
    ".product/config.yaml",
  ]) {
    const state = await safeRead(root, resolve(root, path), true);
    if (state.exists)
      inventory.push({
        path,
        rawDigest: digest(state.bytes),
        bytes: state.bytes.length,
        roles: [
          path.startsWith(".product/")
            ? "product-provider"
            : "managed-capability",
        ],
      });
  }
  return inventory.sort((a, b) => a.path.localeCompare(b.path));
}

function footprintFor(operations) {
  return [
    ...new Set([
      ...operations.map((operation) => operation.target),
      ".arcshape/",
      ".arcshape/upgrades/",
      `.arcshape/upgrades/${"<plan-id>"}/`,
      `.arcshape/upgrades/${"<plan-id>"}/manifest.json`,
      `.arcshape/upgrades/${"<plan-id>"}/manifest.json.<nonce>.tmp`,
      `.arcshape/upgrades/${"<plan-id>"}/owner.json`,
      `.arcshape/upgrades/${"<plan-id>"}/owner.json.claim`,
      `.arcshape/upgrades/${"<plan-id>"}/preimages/`,
      ...operations.map(
        (_operation, index) =>
          `.arcshape/upgrades/${"<plan-id>"}/preimages/${index}.json`,
      ),
      ".arcshape/.arcshape-upgrade-<nonce>.tmp",
    ]),
  ].sort();
}

async function applyPlan(root, plan, runtime) {
  const journal = resolve(root, `.arcshape/upgrades/${plan.planId}`);
  await assertSafeAncestors(root, dirname(journal));
  await mkdir(dirname(journal), { recursive: true });
  await ensureSafeParents(root, dirname(journal));
  const lockPath = resolve(journal, "owner.json");
  const owner = {
    schema: "arcshape/upgrade-owner-v1",
    host: hostname(),
    pid: process.pid,
    nonce: randomUUID(),
  };
  let ownerClaimed = false;
  let existingJournal = await exists(journal);
  let initialManifest;
  try {
    if (existingJournal) {
      const journalInfo = await lstat(journal);
      if (!journalInfo.isDirectory() || journalInfo.isSymbolicLink())
        throw failure(
          "JOURNAL_UNSAFE",
          "The upgrade journal path is not a real directory.",
        );
      await claimOwner(lockPath, owner);
      ownerClaimed = true;
      const manifestPath = resolve(journal, "manifest.json");
      if (await exists(manifestPath)) {
        initialManifest = await readJson(root, manifestPath);
        validateJournalManifest(initialManifest, plan, root);
      } else {
        const journalEntries = await readdir(journal);
        if (journalEntries.some((name) => name !== "owner.json"))
          throw failure(
            "JOURNAL_INVALID",
            "The incomplete upgrade journal contains recovery files without a manifest.",
          );
        existingJournal = false;
      }
    }
    if (existingJournal) await verifyPlannedSources(root, plan);
    else await verifySourcesAndTargets(root, plan, false);
    if (existingJournal)
      await cleanupRecordedStaging(root, journal, plan, initialManifest);
    if (existingJournal)
      await assertExistingPlanReconstructs(
        root,
        plan,
        journal,
        initialManifest,
        runtime,
      );
    else await assertPlanReconstructs(root, plan, runtime);
    await verifySourcesAndTargets(root, plan, existingJournal);
    const beforeValidation = await validateBefore(root, plan, runtime);
    await verifySourcesAndTargets(root, plan, existingJournal);
    await assertSafeAncestors(root, journal);
    await mkdir(journal, { recursive: true });
    await ensureSafeParents(root, journal);
    if (!ownerClaimed) {
      await claimOwner(lockPath, owner);
      ownerClaimed = true;
    }
    await mkdir(resolve(journal, "preimages"), { recursive: true });
    await ensureSafeParents(root, resolve(journal, "preimages"));
    const manifestPath = resolve(journal, "manifest.json");
    let manifest = existingJournal
      ? await readJson(root, manifestPath)
      : {
          schema: "arcshape/upgrade-journal-v1",
          planId: plan.planId,
          root,
          phase: "prepared",
          owner,
          operations: [],
          validation: null,
        };
    if (existingJournal) {
      validateJournalManifest(manifest, plan, root);
      await assertExistingPlanReconstructs(
        root,
        plan,
        journal,
        manifest,
        runtime,
      );
      await verifySourcesAndTargets(root, plan, true);
      if (
        manifest.phase === "verified" &&
        (await allPostconditionsMatch(root, plan))
      )
        return {
          exitCode: 0,
          status: "already-applied",
          planId: plan.planId,
          validation: {
            historical: true,
            stored: manifest.validation,
          },
        };
    }
    for (const [index, operation] of plan.operations.entries()) {
      const dest = resolve(root, operation.target);
      const current = await safeRead(root, dest, true);
      if (current.exists && digest(current.bytes) === operation.resultDigest) {
        manifest.operations[index] ??= {
          target: operation.target,
          resultDigest: operation.resultDigest,
        };
        manifest.operations[index].phase = "applied";
        manifest.phase = "applied";
        await writeJsonAtomic(manifestPath, manifest);
        continue;
      }
      const expectedOut = buildOutput(operation, current.bytes);
      await verifyOneTarget(operation, current);
      const preimagePath = resolve(journal, `preimages/${index}.json`);
      if (!manifest.operations[index]) {
        const preimageRecord = {
          exists: current.exists,
          bytes: current.exists ? current.bytes.toString("base64") : null,
          digest: current.exists ? digest(current.bytes) : null,
        };
        if (await exists(preimagePath)) {
          const saved = await readJson(root, preimagePath);
          validatePreimageRecord(operation, saved);
          if (!deepEqual(saved, preimageRecord))
            throw failure(
              "PREIMAGE_INVALID",
              `The saved preimage does not match ${operation.target}'s current precondition.`,
            );
        } else await writeJsonCreateSync(preimagePath, preimageRecord);
        manifest.operations[index] = {
          target: operation.target,
          resultDigest: operation.resultDigest,
          phase: "prepared",
        };
        await writeJsonAtomic(manifestPath, manifest);
        await runtime.onCheckpoint?.("prepared", { index, operation });
      }
      await runtime.onCheckpoint?.("before-publish", { index, operation });
      await publishFile(
        root,
        dest,
        expectedOut,
        current,
        async (candidate) => {
          manifest.operations[index].staging = {
            path: slash(relative(root, candidate.path)),
            state: "captured",
            device: String(candidate.identity.device),
            inode: String(candidate.identity.inode),
            mode: candidate.identity.mode,
          };
          await writeJsonAtomic(manifestPath, manifest);
        },
        async (candidate) => {
          manifest.operations[index].staging = {
            path: slash(relative(root, candidate.path)),
            state: "reserved",
          };
          await writeJsonAtomic(manifestPath, manifest);
        },
      );
      await cleanupRecordedStaging(root, journal, plan, manifest);
      await runtime.onCheckpoint?.("published", { index, operation });
      manifest.operations[index].phase = "applied";
      manifest.phase = "applied";
      await writeJsonAtomic(manifestPath, manifest);
    }
    const afterValidation = await validateAfter(root, plan, runtime);
    await verifyPlannedSources(root, plan);
    if (!(await allPostconditionsMatch(root, plan)))
      throw failure(
        "TARGET_CHANGED",
        "A declared target changed during post-validation; the recovery journal was retained.",
      );
    const validation = { ...afterValidation, before: beforeValidation };
    manifest.phase = afterValidation.valid ? "verified" : "applied";
    manifest.validation = validation;
    await writeJsonAtomic(manifestPath, manifest);
    if (!validation.valid)
      return {
        exitCode: 1,
        status: "post-validation-failed",
        planId: plan.planId,
        journal: slash(relative(root, journal)),
        validation,
      };
    return {
      exitCode: 0,
      status: "applied",
      planId: plan.planId,
      validation,
      manualActions: plan.manualActions,
    };
  } finally {
    if (ownerClaimed) await rm(lockPath, { force: true });
  }
}

async function rollbackPlan(root, plan) {
  const journal = resolve(root, `.arcshape/upgrades/${plan.planId}`);
  const journalInfo = await lstat(journal);
  if (!journalInfo.isDirectory() || journalInfo.isSymbolicLink())
    throw failure(
      "JOURNAL_UNSAFE",
      "The upgrade journal path is not a real directory.",
    );
  await ensureSafeParents(root, dirname(journal));
  const manifestPath = resolve(journal, "manifest.json");
  const manifest = await readJson(root, manifestPath);
  validateJournalManifest(manifest, plan, root);
  const lockPath = resolve(journal, "owner.json");
  await claimOwner(lockPath, {
    schema: "arcshape/upgrade-owner-v1",
    host: hostname(),
    pid: process.pid,
    nonce: randomUUID(),
  });
  try {
    if (
      !Array.isArray(manifest.operations) ||
      manifest.operations.length > plan.operations.length
    )
      throw failure(
        "JOURNAL_INVALID",
        "The journal operation list does not match the closed plan.",
      );
    const restorations = [];
    for (let index = plan.operations.length - 1; index >= 0; index--) {
      const operation = plan.operations[index];
      const journalOperation = manifest.operations[index];
      const current = await safeRead(
        root,
        resolve(root, operation.target),
        true,
      );
      if (!journalOperation) {
        const preimagePath = resolve(journal, `preimages/${index}.json`);
        if (await exists(preimagePath)) {
          const preimageRecord = await readJson(root, preimagePath);
          const preimage = validatePreimageRecord(operation, preimageRecord);
          assertOperationMatchesPreimage(operation, preimage);
        }
        const stillAtPrecondition =
          current.exists === operation.expected.exists &&
          (!current.exists ||
            digest(current.bytes) === operation.expected.digest);
        if (!stillAtPrecondition)
          throw failure(
            "JOURNAL_INVALID",
            `The journal has no preimage for changed target ${operation.target}.`,
          );
        continue;
      }
      if (
        journalOperation.target !== operation.target ||
        journalOperation.resultDigest !== operation.resultDigest ||
        !["prepared", "applied"].includes(journalOperation.phase)
      )
        throw failure(
          "JOURNAL_INVALID",
          `The journal operation record does not match ${operation.target}.`,
        );
      const preimageRecord = await readJson(
        root,
        resolve(journal, `preimages/${index}.json`),
      );
      const preimage = validatePreimageRecord(operation, preimageRecord);
      assertOperationMatchesPreimage(operation, preimage);
      const alreadyRestored = preimage.exists
        ? current.exists && digest(current.bytes) === preimage.digest
        : !current.exists;
      if (alreadyRestored) continue;
      if (!current.exists || digest(current.bytes) !== operation.resultDigest)
        throw failure(
          "ROLLBACK_POSTCONDITION_MISMATCH",
          `Rollback preserved ${operation.target}: its owned postcondition no longer matches.`,
        );
      restorations.push({ operation, current, preimage });
    }
    for (const { operation, current, preimage } of restorations) {
      if (preimage.exists) {
        await publishFile(
          root,
          resolve(root, operation.target),
          preimage.bytes,
          current,
        );
      } else {
        const latest = await safeRead(
          root,
          resolve(root, operation.target),
          true,
        );
        if (!latest.exists || digest(latest.bytes) !== operation.resultDigest)
          throw failure(
            "ROLLBACK_POSTCONDITION_MISMATCH",
            `Rollback preserved ${operation.target}: its owned postcondition changed during recovery.`,
          );
        const target = resolve(root, operation.target);
        const removal = removeOwnedRegularFile(target, latest.identity, {
          subject: "upgrade-rollback",
        });
        if (removal.status !== "removed" && removal.status !== "absent")
          throw failure(
            "ROLLBACK_POSTCONDITION_MISMATCH",
            `Rollback preserved ${operation.target}: its owned postcondition changed during recovery (${removal.reason?.code ?? removal.status}).`,
          );
        if (removal.status === "removed") await syncDirectory(dirname(target));
      }
    }
    manifest.phase = "recovered";
    manifest.recovery = "rolled-back";
    await writeJsonAtomic(manifestPath, manifest);
    return { exitCode: 0, status: "rolled-back", planId: plan.planId };
  } finally {
    await rm(lockPath, { force: true });
  }
}

function validatePreimageRecord(operation, record) {
  if (!record || typeof record.exists !== "boolean")
    throw failure(
      "PREIMAGE_INVALID",
      `The preimage record for ${operation.target} is malformed.`,
    );
  if (!record.exists) {
    if (
      record.bytes !== null ||
      record.digest !== null ||
      operation.expected?.exists !== false
    )
      throw failure(
        "PREIMAGE_INVALID",
        `The absent preimage does not match ${operation.target}'s declared precondition.`,
      );
    return { exists: false };
  }
  if (
    typeof record.bytes !== "string" ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      record.bytes,
    ) ||
    !/^sha256:[a-f\d]{64}$/i.test(record.digest ?? "")
  )
    throw failure(
      "PREIMAGE_INVALID",
      `The preimage bytes for ${operation.target} are malformed.`,
    );
  const bytes = Buffer.from(record.bytes, "base64");
  if (
    bytes.toString("base64") !== record.bytes ||
    digest(bytes) !== record.digest ||
    operation.expected?.exists !== true ||
    operation.expected.digest !== record.digest
  )
    throw failure(
      "PREIMAGE_INVALID",
      `The preimage content for ${operation.target} fails its declared digest.`,
    );
  return { exists: true, bytes, digest: record.digest };
}

async function verifySourcesAndTargets(root, plan, hasJournal) {
  if (plan.root.path !== root)
    throw failure(
      "ROOT_MISMATCH",
      "This plan is bound to another physical repository root.",
    );
  for (const item of plan.source.inventory) {
    const current = await safeRead(root, resolve(root, item.path), true);
    if (!current.exists || digest(current.bytes) !== item.rawDigest)
      throw failure(
        "SOURCE_CHANGED",
        `Selected source changed since planning: ${item.path}`,
      );
  }
  for (const operation of plan.operations) {
    const current = await safeRead(root, resolve(root, operation.target), true);
    if (
      hasJournal &&
      current.exists &&
      digest(current.bytes) === operation.resultDigest
    )
      continue;
    await verifyOneTarget(operation, current);
  }
}

async function verifyPlannedSources(root, plan) {
  for (const item of plan.source.inventory) {
    const current = await safeRead(root, resolve(root, item.path), true);
    if (!current.exists || digest(current.bytes) !== item.rawDigest)
      throw failure(
        "SOURCE_CHANGED",
        `Selected source changed during validation: ${item.path}`,
      );
  }
}

async function assertPlanReconstructs(root, plan, runtime) {
  const profile = plan.operations.find(
    (operation) => operation.parameters?.profile,
  )?.parameters.profile;
  const options = {
    root,
    docs: plan.source.docs,
    format: "json",
    ...(profile ? { sectionProfile: profile.join(",") } : {}),
    ...(plan.provider === "explicit-requested" ? { citations: true } : {}),
  };
  const reconstructed = await createUpgradePlan(options, {
    ...runtime,
    skipProvider: true,
  });
  if (reconstructed.plan.planId !== plan.planId)
    throw failure(
      "PLAN_TAMPERED",
      "The closed operation set does not reconstruct from the selected live source and parameters.",
    );
}

async function verifyOneTarget(operation, current) {
  const expected = operation.expected;
  if (
    current.exists !== expected.exists ||
    (expected.exists && digest(current.bytes) !== expected.digest)
  )
    throw failure(
      "TARGET_CHANGED",
      `Target precondition changed: ${operation.target}`,
    );
  buildOutput(operation, current.bytes);
}

function buildOutput(operation, currentBytes) {
  if (operation.id === "create-project-config/v1") {
    const config = { schema: "arcshape/v1" };
    if (operation.parameters.profile)
      config["section-profile"] = operation.parameters.profile;
    const bytes = Buffer.from(`${JSON.stringify(config, null, 2)}\n`);
    if (digest(bytes) !== operation.resultDigest)
      throw failure(
        "PLAN_OPERATION_MISMATCH",
        "The create-config operation does not match its declared result.",
      );
    return bytes;
  }
  if (operation.id === "append-section-profile/v1") {
    const profile = operation.parameters.profile;
    if (
      typeof operation.parameters.suffix !== "string" ||
      !Array.isArray(profile)
    )
      throw failure(
        "PLAN_OPERATION_MISMATCH",
        "The profile operation parameters are malformed.",
      );
    const bytes = Buffer.concat([
      currentBytes,
      Buffer.from(operation.parameters.suffix),
    ]);
    if (digest(bytes) !== operation.resultDigest)
      throw failure(
        "PLAN_OPERATION_MISMATCH",
        "The profile operation does not match its declared result.",
      );
    return bytes;
  }
  throw failure(
    "UNKNOWN_OPERATION",
    `Unsupported operation '${operation.id}'.`,
  );
}

function validateJournalManifest(manifest, plan, root) {
  const allowedManifestFields = new Set([
    "schema",
    "planId",
    "root",
    "phase",
    "owner",
    "operations",
    "validation",
    "recovery",
  ]);
  if (
    !manifest ||
    typeof manifest !== "object" ||
    Array.isArray(manifest) ||
    Object.keys(manifest).some((key) => !allowedManifestFields.has(key)) ||
    manifest.schema !== "arcshape/upgrade-journal-v1" ||
    manifest.planId !== plan.planId ||
    manifest.root !== root ||
    !["prepared", "applied", "verified", "recovered"].includes(
      manifest.phase,
    ) ||
    !Array.isArray(manifest.operations) ||
    manifest.operations.length > plan.operations.length ||
    (manifest.validation !== null &&
      (!manifest.validation || typeof manifest.validation !== "object")) ||
    (manifest.phase === "verified" &&
      (manifest.validation?.valid !== true ||
        manifest.operations.length !== plan.operations.length ||
        manifest.operations.some((item) => item?.phase !== "applied")))
  )
    throw failure(
      "JOURNAL_INVALID",
      "The upgrade journal is outside the recognized journal contract.",
    );
  for (const [index, item] of manifest.operations.entries()) {
    const operation = plan.operations[index];
    if (
      !operation ||
      !item ||
      typeof item !== "object" ||
      Object.keys(item).some(
        (key) => !["target", "resultDigest", "phase", "staging"].includes(key),
      ) ||
      item.target !== operation.target ||
      item.resultDigest !== operation.resultDigest ||
      !["prepared", "applied"].includes(item.phase)
    )
      throw failure(
        "JOURNAL_INVALID",
        `Journal operation ${index} does not match the closed plan.`,
      );
    if (item.staging !== undefined) validateStagingRecord(item.staging);
  }
}

function validateStagingRecord(staging) {
  if (
    !staging ||
    typeof staging !== "object" ||
    Array.isArray(staging) ||
    Object.keys(staging).some(
      (key) => !["path", "state", "device", "inode", "mode"].includes(key),
    ) ||
    typeof staging.path !== "string" ||
    !/^\.arcshape\/\.arcshape-upgrade-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.tmp$/i.test(
      staging.path,
    ) ||
    !["reserved", "captured"].includes(staging.state) ||
    (staging.state === "reserved" &&
      (staging.device !== undefined ||
        staging.inode !== undefined ||
        staging.mode !== undefined)) ||
    (staging.state === "captured" &&
      (typeof staging.device !== "string" ||
        !/^\d+$/.test(staging.device) ||
        String(BigInt(staging.device)) !== staging.device ||
        typeof staging.inode !== "string" ||
        !/^\d+$/.test(staging.inode) ||
        String(BigInt(staging.inode)) !== staging.inode ||
        !Number.isSafeInteger(staging.mode) ||
        staging.mode < 0 ||
        staging.mode > 0o777))
  )
    throw failure(
      "JOURNAL_INVALID",
      "The recorded upgrade staging identity is malformed.",
    );
}

async function cleanupRecordedStaging(root, journal, plan, manifest) {
  for (const [index, record] of manifest.operations.entries()) {
    const staging = record?.staging;
    if (!staging) continue;
    validateStagingRecord(staging);
    const operation = plan.operations[index];
    const preimagePath = resolve(journal, `preimages/${index}.json`);
    if (!operation || !(await exists(preimagePath)))
      throw failure(
        "PREIMAGE_INVALID",
        `The journal cannot bind staged output for ${record.target} to its preimage.`,
      );
    const preimage = validatePreimageRecord(
      operation,
      await readJson(root, preimagePath),
    );
    assertOperationMatchesPreimage(operation, preimage);
    const bytes = buildOutput(
      operation,
      preimage.exists ? preimage.bytes : Buffer.alloc(0),
    );
    const stagePath = resolve(root, staging.path);
    const clearStagingRecord = async () => {
      delete record.staging;
      await writeJsonAtomic(resolve(journal, "manifest.json"), manifest);
    };
    if (!(await exists(stagePath))) {
      await clearStagingRecord();
      continue;
    }

    if (staging.state === "reserved") {
      const current = await safeRead(
        root,
        resolve(root, operation.target),
        true,
      );
      const stillPreimage =
        current.exists === preimage.exists &&
        (!current.exists || digest(current.bytes) === preimage.digest);
      if (!stillPreimage)
        throw failure(
          "TARGET_CHANGED",
          `The target changed before staged output for ${operation.target} was identified.`,
        );
      const reserved = captureRegularFileBinding(stagePath, {
        subject: "upgrade-candidate",
        expectedLinks: 1,
        includeContent: true,
      });
      if (
        reserved.status !== "captured" ||
        (process.platform !== "win32" && reserved.mode !== 0o600) ||
        reserved.content.bytes > bytes.length ||
        !bytes
          .subarray(0, reserved.content.bytes)
          .equals(reserved.content.buffer)
      ) {
        if (reserved.status === "captured")
          releaseRegularFileBinding(reserved.binding);
        throw failure(
          "JOURNAL_INVALID",
          `The reserved staged output for ${operation.target} is not an owned partial or complete write.`,
        );
      }
      try {
        const removed = quarantineRemoveRegularFileBinding(
          reserved.binding,
          stagePath,
          { subject: "upgrade-candidate", expectedLinks: 1 },
        );
        if (removed.status !== "removed" && removed.status !== "absent")
          throw failure(
            "JOURNAL_INVALID",
            `The reserved staged output for ${operation.target} could not be retired safely.`,
          );
      } finally {
        const released = releaseRegularFileBinding(reserved.binding);
        if (released.status !== "released")
          throw failure(
            "JOURNAL_INVALID",
            `The reserved staged output for ${operation.target} could not be released safely.`,
          );
      }
      await clearStagingRecord();
      continue;
    }

    const identity = {
      device: BigInt(staging.device),
      inode: BigInt(staging.inode),
    };
    const captureOptions = {
      subject: "upgrade-candidate",
      expectedIdentity: identity,
      expectedSha256: sha(bytes),
      expectedBytes: bytes.length,
      expectedMode: staging.mode,
    };
    let expectedLinks = 1;
    let captured = captureRegularFileBinding(stagePath, {
      ...captureOptions,
      expectedLinks,
    });
    if (
      captured.status === "unsupported" &&
      captured.reason?.code === "upgrade-candidate-hardlinked" &&
      captured.reason.links === "2"
    ) {
      expectedLinks = 2;
      captured = captureRegularFileBinding(stagePath, {
        ...captureOptions,
        expectedLinks,
      });
    }
    if (captured.status !== "captured")
      throw failure(
        "JOURNAL_INVALID",
        `The recorded staged output for ${operation.target} no longer matches its file identity and bytes.`,
      );

    try {
      if (expectedLinks === 2) {
        const target = captureRegularFileBinding(
          resolve(root, operation.target),
          {
            subject: "upgrade-target",
            expectedIdentity: identity,
            expectedSha256: sha(bytes),
            expectedBytes: bytes.length,
            expectedLinks: 2,
          },
        );
        if (target.status !== "captured")
          throw failure(
            "JOURNAL_INVALID",
            `The staged output for ${operation.target} is linked to an unrecognized target.`,
          );
        const released = releaseRegularFileBinding(target.binding);
        if (released.status !== "released")
          throw failure(
            "JOURNAL_INVALID",
            `The published staged output for ${operation.target} could not be released safely.`,
          );
      } else {
        const current = await safeRead(
          root,
          resolve(root, operation.target),
          true,
        );
        const expectedPreimage =
          current.exists === operation.expected.exists &&
          (!current.exists ||
            digest(current.bytes) === operation.expected.digest);
        const expectedOutput =
          current.exists && digest(current.bytes) === operation.resultDigest;
        if (!expectedPreimage && !expectedOutput)
          throw failure(
            "TARGET_CHANGED",
            `The target changed while staged output for ${operation.target} awaited recovery.`,
          );
      }
      const removed = quarantineRemoveRegularFileBinding(
        captured.binding,
        stagePath,
        { subject: "upgrade-candidate", expectedLinks },
      );
      if (removed.status !== "removed" && removed.status !== "absent")
        throw failure(
          "JOURNAL_INVALID",
          `The recorded staged output for ${operation.target} could not be retired safely.`,
        );
    } finally {
      releaseRegularFileBinding(captured.binding);
    }
    await clearStagingRecord();
  }
}

async function assertExistingPlanReconstructs(
  root,
  plan,
  journal,
  manifest,
  runtime,
) {
  const operations = [];
  let hasSavedPreimage = false;
  for (const [index, operation] of plan.operations.entries()) {
    const preimagePath = resolve(journal, `preimages/${index}.json`);
    const hasOperation = manifest.operations[index] !== undefined;
    const hasPreimage = await exists(preimagePath);
    if (!hasOperation && !hasPreimage) {
      if (manifest.operations.length > index)
        throw failure(
          "JOURNAL_INVALID",
          `The journal omits operation ${index} before a later recorded operation.`,
        );
      continue;
    }
    hasSavedPreimage ||= hasPreimage;
    if (!hasPreimage)
      throw failure(
        "PREIMAGE_INVALID",
        `The journal is missing the guarded preimage for ${operation.target}.`,
      );
    const saved = await readJson(root, preimagePath);
    const preimage = validatePreimageRecord(operation, saved);
    if (hasOperation) {
      const record = manifest.operations[index];
      if (
        record.target !== operation.target ||
        record.resultDigest !== operation.resultDigest
      )
        throw failure(
          "JOURNAL_INVALID",
          `The journal operation does not match ${operation.target}.`,
        );
    } else if (manifest.operations.length !== index) {
      throw failure(
        "JOURNAL_INVALID",
        `The journal preimage ordering does not match ${operation.target}.`,
      );
    }
    operations.push(assertOperationMatchesPreimage(operation, preimage));
  }
  if (
    operations.length === 0 &&
    !hasSavedPreimage &&
    manifest.operations.length === 0
  ) {
    await assertPlanReconstructs(root, plan, runtime);
    return;
  }
  if (operations.length !== plan.operations.length)
    throw failure(
      "PREIMAGE_INVALID",
      "The journal does not contain a guarded preimage for every declared operation.",
    );
  const expectedConfig = operations.length
    ? operations[0].expected.exists
      ? { exists: true, digest: operations[0].expected.digest }
      : { exists: false }
    : undefined;

  const profileOperation = operations.find(
    (operation) => operation.parameters.profile,
  );
  const profile = profileOperation?.parameters.profile;
  let reconstructed;
  try {
    reconstructed = await createUpgradePlan(
      {
        root,
        docs: plan.source.docs,
        format: "json",
        ...(profile ? { sectionProfile: profile.join(",") } : {}),
        ...(plan.provider === "explicit-requested" ? { citations: true } : {}),
      },
      { ...runtime, skipProvider: true },
    );
  } catch (error) {
    if (error.code === "UNRECOGNIZED_LAYOUT") {
      const live = await compileArchitectureGraph(root, {
        readerDocsDir: resolve(root, plan.source.docs),
      });
      const inventory = await currentSelectedSourceInventory(
        root,
        live.scope,
        plan.source.docs,
      );
      if (!deepEqual(inventory, plan.source.inventory))
        throw failure(
          "SOURCE_CHANGED",
          "The selected source inventory changed since this plan was created.",
        );
    }
    throw error;
  }
  if (
    !deepEqual(reconstructed.plan.source.inventory, plan.source.inventory) ||
    !deepEqual(
      reconstructed.plan.source.inventorySummary,
      plan.source.inventorySummary,
    ) ||
    reconstructed.plan.source.docs !== plan.source.docs ||
    reconstructed.plan.source.layout !== plan.source.layout
  )
    throw failure(
      "SOURCE_CHANGED",
      "The selected source inventory changed since this plan was created.",
    );
  if (
    (expectedConfig && !deepEqual(expectedConfig, plan.source.config)) ||
    (!expectedConfig &&
      !deepEqual(reconstructed.plan.source.config, plan.source.config))
  )
    throw failure(
      "PREIMAGE_INVALID",
      "The journal preimage does not match the plan's original configuration state.",
    );
  const expected = structuredClone(reconstructed.plan);
  expected.source.config = plan.source.config;
  expected.operations = operations;
  expected.footprint = footprintFor(operations);
  if (operations.length)
    expected.manualActions = expected.manualActions.filter(
      (item) => item.code !== "NO_CONFIGURATION_CHANGE",
    );
  delete expected.planId;
  if (sha(Buffer.from(stableStringify(expected))) !== plan.planId) {
    const actual = structuredClone(plan);
    delete actual.planId;
    const fields = [
      ...new Set([...Object.keys(expected), ...Object.keys(actual)]),
    ].filter((key) => !deepEqual(expected[key], actual[key]));
    throw failure(
      "PLAN_TAMPERED",
      `The journal preimages and closed operation do not reconstruct this plan (${fields.join(", ")}).`,
    );
  }
}

function reconstructOperationFromPreimage(operation, preimage) {
  const profile = operation.parameters?.profile;
  if (profile !== null && profile !== undefined) {
    if (!Array.isArray(profile))
      throw failure(
        "PLAN_TAMPERED",
        "The requested section profile is malformed.",
      );
    const normalized = parseProfile(profile.join(","));
    if (!deepEqual(normalized, profile))
      throw failure(
        "PLAN_TAMPERED",
        "The requested section profile is not canonical.",
      );
  }
  if (operation.id === "create-project-config/v1") {
    if (preimage.exists)
      throw failure(
        "PREIMAGE_INVALID",
        "The create-config operation requires an originally absent target.",
      );
    const result = buildOutput(
      {
        id: operation.id,
        parameters: { profile: profile ?? null },
        resultDigest: operation.resultDigest,
      },
      Buffer.alloc(0),
    );
    return makeOperation(operation.id, {
      target: CONFIG_PATH,
      expected: { exists: false },
      parameters: { profile: profile ?? null },
      resultDigest: digest(result),
    });
  }
  if (operation.id === "append-section-profile/v1") {
    if (!preimage.exists || !Array.isArray(profile))
      throw failure(
        "PREIMAGE_INVALID",
        "The section-profile append requires an existing configuration and an explicit profile.",
      );
    const suffix = appendProfileText(preimage.bytes, profile);
    const result = Buffer.concat([preimage.bytes, Buffer.from(suffix)]);
    if (digest(result) !== operation.resultDigest)
      throw failure(
        "PLAN_TAMPERED",
        "The section-profile output is not authorized by its guarded preimage.",
      );
    return makeOperation(operation.id, {
      target: CONFIG_PATH,
      expected: { exists: true, digest: preimage.digest },
      parameters: { profile, suffix },
      resultDigest: digest(result),
    });
  }
  throw failure(
    "UNKNOWN_OPERATION",
    "The journal references an unknown operation.",
  );
}

function assertOperationMatchesPreimage(operation, preimage) {
  const reconstructed = reconstructOperationFromPreimage(operation, preimage);
  if (!deepEqual(reconstructed, operation))
    throw failure(
      "PLAN_TAMPERED",
      `The closed operation does not match its saved preimage for ${operation.target}.`,
    );
  return reconstructed;
}

async function validateBefore(root, plan, runtime) {
  const result = await runValidate(
    [
      "--docs",
      plan.source.docs,
      ...(plan.provider === "explicit-requested" ? ["--citations"] : []),
    ],
    {
      cwd: root,
      emit: false,
      ...(runtime.validateRuntime ?? {}),
    },
  );
  if (result.exitCode === 0)
    return { valid: true, exitCode: result.exitCode, result: result.result };
  const repairable = repairableProfilePrecondition(plan, result.result);
  if (!repairable)
    throw failure(
      "PRE_VALIDATION_FAILED",
      "The selected architecture source has validator errors outside this plan's explicit profile transition.",
    );
  return {
    valid: false,
    repairable: true,
    exitCode: result.exitCode,
    result: result.result,
  };
}

function repairableProfilePrecondition(plan, result) {
  const profileOperation = plan.operations.find(
    (operation) =>
      ["create-project-config/v1", "append-section-profile/v1"].includes(
        operation.id,
      ) && Array.isArray(operation.parameters?.profile),
  );
  if (!profileOperation || !result?.checks || result.valid) return false;
  const requested = new Set(profileOperation.parameters.profile);
  const structure = result.checks.structure;
  if (structure?.status !== "invalid" || structure.required !== true)
    return false;
  for (const [name, check] of Object.entries(result.checks)) {
    if (name !== "structure" && check.required && check.status !== "verified")
      return false;
  }
  const diagnostics = structure.diagnostics ?? [];
  if (diagnostics.length === 0) return false;
  return diagnostics.every((item) => {
    const match = /^required arc42 section (\d{2}) is missing$/.exec(
      item.message,
    );
    return match && !requested.has(match[1]);
  });
}
async function validateAfter(root, plan, runtime) {
  const result = await runValidate(
    [
      "--docs",
      plan.source.docs,
      ...(plan.provider === "explicit-requested" ? ["--citations"] : []),
    ],
    {
      cwd: root,
      emit: false,
      ...(runtime.validateRuntime ?? {}),
    },
  );
  return {
    valid: result.exitCode === 0,
    exitCode: result.exitCode,
    result: result.result ?? null,
  };
}

async function allPostconditionsMatch(root, plan) {
  for (const operation of plan.operations) {
    const current = await safeRead(root, resolve(root, operation.target), true);
    if (!current.exists || digest(current.bytes) !== operation.resultDigest)
      return false;
  }
  return true;
}

async function publishFile(
  root,
  target,
  bytes,
  expectedCurrent,
  onCandidateReady,
  onCandidatePlanned,
) {
  const parent = dirname(target);
  await assertSafeAncestors(root, parent);
  await mkdir(parent, { recursive: true });
  await ensureSafeParents(root, parent);
  const temp = resolve(parent, `.arcshape-upgrade-${randomUUID()}.tmp`);
  await onCandidatePlanned?.({ path: temp });
  const handle = await open(temp, "wx", 0o600);
  let candidateBinding;
  let candidateIdentity;
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    const snapshot = captureAtomicOutput(target, {
      requestedEntryPolicy: "regular-or-absent",
    });
    if (snapshot.status !== "captured")
      throw failure(
        "TARGET_CHANGED",
        `Target binding is unavailable before publication: ${slash(relative(root, target))} (${snapshot.reason?.code ?? snapshot.status}).`,
      );
    const targetSnapshot = snapshot.snapshot.target;
    if (expectedCurrent.exists !== (targetSnapshot.kind === "file"))
      throw failure(
        "TARGET_CHANGED",
        `Target existence changed before publication: ${slash(relative(root, target))}.`,
      );
    if (expectedCurrent.exists) {
      const currentBinding = captureRegularFileBinding(target, {
        subject: "upgrade-target",
        expectedIdentity: {
          device: targetSnapshot.device,
          inode: targetSnapshot.inode,
        },
        expectedSha256: sha(expectedCurrent.bytes),
        expectedBytes: expectedCurrent.bytes.length,
        expectedLinks: 1,
      });
      if (currentBinding.status !== "captured")
        throw failure(
          "TARGET_CHANGED",
          `Target binding changed before publication: ${slash(relative(root, target))} (${currentBinding.reason?.code ?? currentBinding.status}).`,
        );
      try {
        const verified = verifyRegularFileBinding(currentBinding.binding, {
          filePath: target,
          expectedLinks: 1,
        });
        if (verified.status !== "match")
          throw failure(
            "TARGET_CHANGED",
            `Target binding changed before publication: ${slash(relative(root, target))}.`,
          );
      } finally {
        releaseRegularFileBinding(currentBinding.binding);
      }
    }
    const candidate = captureRegularFileBinding(temp, {
      subject: "upgrade-candidate",
      expectedSha256: sha(bytes),
      expectedBytes: bytes.length,
      expectedLinks: 1,
    });
    if (candidate.status !== "captured")
      throw failure(
        "CANDIDATE_UNSAFE",
        `Staged upgrade output is unavailable (${candidate.reason?.code ?? candidate.status}).`,
      );
    candidateBinding = candidate.binding;
    candidateIdentity = candidate.identity;
    await onCandidateReady?.({ path: temp, identity: candidateIdentity });
    const publication = publishRegularFileBinding(
      candidateBinding,
      temp,
      snapshot.snapshot,
      { subject: "upgrade-target" },
    );
    if (
      publication.status !== "committed" &&
      publication.status !== "committed-with-warning"
    )
      throw failure(
        "TARGET_CHANGED",
        `Target binding changed during publication: ${slash(relative(root, target))} (${publication.reason?.code ?? publication.status}).`,
      );
    const released = releaseRegularFileBinding(candidateBinding);
    candidateBinding = undefined;
    if (released.status !== "released")
      throw failure(
        "CANDIDATE_UNSAFE",
        `Could not release staged upgrade output (${released.reason?.code ?? released.status}).`,
      );
    candidateIdentity = undefined;
    await syncDirectory(parent);
  } catch (error) {
    throw error;
  } finally {
    if (candidateBinding) releaseRegularFileBinding(candidateBinding);
    if (candidateIdentity)
      removeOwnedRegularFile(temp, candidateIdentity, {
        subject: "upgrade-candidate",
      });
  }
}

async function safeRead(root, target, allowAbsent = false) {
  const rel = relative(root, target);
  if (isAbsolute(rel) || rel === ".." || rel.startsWith(`..${sep}`))
    throw failure("PATH_ESCAPE", `Path escapes repository: ${target}`);
  let current = root;
  for (const part of rel.split(sep).filter(Boolean)) {
    current = resolve(current, part);
    let info;
    try {
      info = await lstat(current);
    } catch (error) {
      if (error.code === "ENOENT" && allowAbsent) return { exists: false };
      throw error;
    }
    if (info.isSymbolicLink())
      throw failure(
        "PATH_SYMLINK",
        `Symlink path is not accepted: ${slash(relative(root, current))}`,
      );
  }
  const info = await lstat(target);
  if (!info.isFile())
    throw failure("PATH_NOT_REGULAR", `Expected a regular file: ${slash(rel)}`);
  const captured = captureRegularFileBinding(target, {
    subject: "upgrade-source",
    expectedLinks: 1,
    includeContent: true,
  });
  if (captured.status !== "captured")
    throw failure(
      "PATH_UNSAFE",
      `Could not safely read ${slash(rel)} (${captured.reason?.code ?? captured.status}).`,
    );
  try {
    const verified = verifyRegularFileBinding(captured.binding, {
      filePath: target,
      expectedLinks: 1,
    });
    if (verified.status !== "match")
      throw failure(
        "PATH_CHANGED",
        `File changed while reading: ${slash(rel)}`,
      );
    const after = await lstat(target);
    if (after.dev !== info.dev || after.ino !== info.ino)
      throw failure(
        "PATH_CHANGED",
        `File changed while reading: ${slash(rel)}`,
      );
    return {
      exists: true,
      bytes: captured.content.buffer,
      identity: captured.identity,
    };
  } finally {
    releaseRegularFileBinding(captured.binding);
  }
}

async function ensureSafeParents(root, parent) {
  const rel = relative(root, parent);
  if (!within(root, parent))
    throw failure("PATH_ESCAPE", "Target parent escapes the repository.");
  let cursor = root;
  for (const part of rel.split(sep).filter(Boolean)) {
    cursor = resolve(cursor, part);
    const info = await lstat(cursor);
    if (info.isSymbolicLink() || !info.isDirectory())
      throw failure(
        "UNSAFE_PARENT",
        `Target parent is not a real directory: ${slash(relative(root, cursor))}`,
      );
  }
}

async function assertSafeAncestors(root, path) {
  if (!within(root, path))
    throw failure("PATH_ESCAPE", "Path escapes the repository.");
  let cursor = root;
  const rel = relative(root, path);
  for (const part of rel.split(sep).filter(Boolean)) {
    cursor = resolve(cursor, part);
    let info;
    try {
      info = await lstat(cursor);
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    if (info.isSymbolicLink() || !info.isDirectory())
      throw failure(
        "UNSAFE_PARENT",
        `Path ancestor is not a real directory: ${slash(relative(root, cursor))}`,
      );
  }
}

async function claimOwner(lockPath, owner) {
  const claimPath = `${lockPath}.claim`;
  let claim;
  try {
    claim = await open(claimPath, "wx", 0o600);
    await claim.writeFile(`${JSON.stringify({ nonce: owner.nonce })}\n`);
    await claim.sync();
  } catch (error) {
    throw failure(
      error.code === "EEXIST" ? "UPGRADE_CLAIMED" : "UPGRADE_CLAIM_FAILED",
      "Another or unrecognized operation is claiming this journal; inspect its claim record before recovery.",
    );
  } finally {
    await claim?.close();
  }
  try {
    try {
      await writeJsonCreateSync(lockPath, owner);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      let existing;
      let ownerBinding;
      try {
        const captured = captureRegularFileBinding(lockPath, {
          subject: "upgrade-owner",
          maxBytes: MAX_OWNER_RECORD_BYTES,
          includeContent: true,
        });
        if (captured.status !== "captured")
          throw new Error(
            "owner is missing, oversized, or not a stable regular file",
          );
        ownerBinding = captured.binding;
        existing = JSON.parse(captured.content.buffer.toString("utf8").trim());
      } catch {
        if (ownerBinding) releaseRegularFileBinding(ownerBinding);
        throw failure(
          "UPGRADE_OWNER_UNKNOWN",
          "The operation owner record is missing, malformed, or unsafe; manual recovery is required.",
        );
      }
      try {
        if (
          existing.schema !== "arcshape/upgrade-owner-v1" ||
          existing.host !== hostname() ||
          !Number.isSafeInteger(existing.pid) ||
          existing.pid < 1
        )
          throw failure(
            "UPGRADE_OWNER_UNKNOWN",
            "The operation owner cannot be proven to be a dead process on this host.",
          );
        let ownerIsAlive = false;
        try {
          process.kill(existing.pid, 0);
          ownerIsAlive = true;
        } catch (probeError) {
          if (probeError.code !== "ESRCH")
            throw failure(
              "UPGRADE_OWNER_UNKNOWN",
              "The recorded operation owner liveness is unknown.",
            );
        }
        if (ownerIsAlive)
          throw failure(
            "UPGRADE_OWNED",
            "The recorded operation owner is still running.",
          );
        const removal = quarantineRemoveRegularFileBinding(
          ownerBinding,
          lockPath,
          { subject: "upgrade-owner" },
        );
        const released = releaseRegularFileBinding(ownerBinding);
        ownerBinding = undefined;
        if (released.status !== "released")
          throw failure(
            "UPGRADE_OWNER_UNKNOWN",
            "The operation owner record could not be safely released; manual recovery is required.",
          );
        if (removal.status !== "removed") {
          if (
            removal.status === "different" ||
            removal.status === "unsupported"
          )
            throw failure(
              "UPGRADE_OWNER_CHANGED",
              "The owner record changed during recovery.",
            );
          throw failure(
            "UPGRADE_OWNER_UNKNOWN",
            "The owner record could not be safely removed; manual recovery is required.",
          );
        }
        await writeJsonCreateSync(lockPath, owner);
      } finally {
        if (ownerBinding) releaseRegularFileBinding(ownerBinding);
      }
    }
  } finally {
    await rm(claimPath, { force: true });
  }
}

async function readBoundedPlan(path) {
  if (!path) throw failure("INVALID_INVOCATION", "A plan path is required.");
  const captured = captureRegularFileBinding(path, {
    subject: "upgrade-plan",
    maxBytes: MAX_PLAN_BYTES,
    includeContent: true,
  });
  if (captured.status !== "captured") {
    const reason = captured.reason ?? {};
    if (
      reason.code === "upgrade-plan-too-large" ||
      reason.code === "upgrade-plan-not-regular-file" ||
      reason.systemCode === "ELOOP"
    )
      throw failure(
        "PLAN_INVALID",
        "Plan must be a regular file no larger than 1 MiB.",
      );
    if (reason.code === "upgrade-plan-changed-during-inspection")
      throw failure("PLAN_CHANGED", "Plan changed while being read.");
    if (reason.message) {
      const error = new Error(reason.message);
      error.code = reason.systemCode ?? "UPGRADE_FAILED";
      throw error;
    }
    throw failure("PLAN_INVALID", "Plan must be a readable regular file.");
  }
  try {
    return Buffer.from(captured.content.buffer);
  } finally {
    releaseRegularFileBinding(captured.binding);
  }
}

function validatePlanShape(plan, root) {
  if (
    !plan ||
    plan.schema !== PLAN_SCHEMA ||
    typeof plan.planId !== "string" ||
    !plan.root ||
    !Array.isArray(plan.operations) ||
    !Array.isArray(plan.source?.inventory)
  )
    throw failure("PLAN_INVALID", "Unsupported or malformed upgrade plan.");
  const { planId, ...base } = plan;
  if (sha(Buffer.from(stableStringify(base))) !== planId)
    throw failure(
      "PLAN_TAMPERED",
      "Plan identity checksum does not match its payload.",
    );
  if (plan.root.path !== root)
    throw failure(
      "ROOT_MISMATCH",
      "Plan is bound to another physical repository root.",
    );
  if (
    typeof plan.source?.docs !== "string" ||
    isAbsolute(plan.source.docs) ||
    !within(root, resolve(root, plan.source.docs)) ||
    slash(relative(root, resolve(root, plan.source.docs))) !== plan.source.docs
  )
    throw failure(
      "PLAN_INVALID",
      "Plan documentation root must be a canonical repository-relative path.",
    );
  for (const item of plan.source.inventory) {
    if (
      !item ||
      typeof item.path !== "string" ||
      isAbsolute(item.path) ||
      !within(root, resolve(root, item.path)) ||
      slash(relative(root, resolve(root, item.path))) !== item.path ||
      !/^sha256:[a-f\d]{64}$/i.test(item.rawDigest ?? "") ||
      !Number.isSafeInteger(item.bytes) ||
      item.bytes < 0
    )
      throw failure(
        "PLAN_INVALID",
        "Plan contains an unsafe or malformed source inventory entry.",
      );
  }
  if (plan.conflicts?.length)
    throw failure(
      "PLAN_CONFLICT",
      "A plan with unresolved conflicts cannot be applied; review and replan after resolving them.",
    );
  for (const operation of plan.operations) {
    if (
      !operation ||
      !["create-project-config/v1", "append-section-profile/v1"].includes(
        operation.id,
      ) ||
      operation.version !== 1 ||
      operation.target !== CONFIG_PATH
    )
      throw failure(
        "UNKNOWN_OPERATION",
        "Plan contains an unsupported operation or target.",
      );
    if (operation.parameters?.profile)
      sectionCoverageFor({ "section-profile": operation.parameters.profile });
  }
}

function parseArgs(args) {
  const options = { mode: "plan", format: "text" };
  const seen = new Set();
  for (let index = 0; index < args.length; index++) {
    const name = args[index];
    if (name === "--help" || name === "-h") {
      options.help = true;
      continue;
    }
    if (
      ![
        "--dry-run",
        "--format",
        "--root",
        "--docs",
        "--section-profile",
        "--apply",
        "--rollback",
        "--citations",
      ].includes(name)
    )
      throw failure("INVALID_INVOCATION", `Unknown option '${name}'.`);
    if (seen.has(name))
      throw failure(
        "INVALID_INVOCATION",
        `Option '${name}' may only be specified once.`,
      );
    if (
      (name === "--apply" && seen.has("--rollback")) ||
      (name === "--rollback" && seen.has("--apply"))
    )
      throw failure(
        "INVALID_INVOCATION",
        "Apply and rollback are mutually exclusive.",
      );
    seen.add(name);
    if (name === "--dry-run") {
      if (options.mode !== "plan")
        throw failure(
          "INVALID_INVOCATION",
          "Planning and execution modes are mutually exclusive.",
        );
      continue;
    }
    if (name === "--citations") {
      options.citations = true;
      continue;
    }
    const value = args[++index];
    if (!value || value.startsWith("--"))
      throw failure("INVALID_INVOCATION", `Option '${name}' requires a value.`);
    if (name === "--format") {
      if (!["text", "json"].includes(value))
        throw failure("INVALID_INVOCATION", "Format must be text or json.");
      options.format = value;
    } else if (name === "--apply" || name === "--rollback") {
      options.mode = name === "--apply" ? "apply" : "rollback";
      options.planFile = value;
    } else if (name === "--root") options.root = value;
    else if (name === "--docs") options.docs = value;
    else if (name === "--section-profile") options.sectionProfile = value;
  }
  if (
    options.mode !== "plan" &&
    (options.docs ||
      options.sectionProfile ||
      options.citations ||
      options.format !== "text")
  )
    throw failure(
      "INVALID_INVOCATION",
      "Apply and rollback accept only --root and a plan path.",
    );
  if (options.mode !== "plan" && seen.has("--dry-run"))
    throw failure(
      "INVALID_INVOCATION",
      "Planning and execution modes are mutually exclusive.",
    );
  return options;
}

function parseProfile(value) {
  const profile = value.split(",").map((item) => item.trim());
  if (profile.some((item) => !item))
    throw failure(
      "INVALID_INVOCATION",
      "Section profile must be a comma-separated list of section codes.",
    );
  try {
    return sectionCoverageFor({
      "section-profile": profile,
    }).expectedSections.filter((section) => profile.includes(section));
  } catch (error) {
    throw failure("INVALID_INVOCATION", error.message);
  }
}

function appendProfileText(existing, profile) {
  const text = existing.toString("utf8");
  if (text.includes("\0") || !Buffer.from(text).equals(existing))
    throw failure(
      "CONFIG_ENCODING_UNSUPPORTED",
      "Configuration must be valid UTF-8 text.",
    );
  const newline = text.endsWith("\n") || text.endsWith("\r") ? "" : "\n";
  return `${newline}section-profile: ${JSON.stringify(profile)}\n`;
}

function classifyLayout(loaded, inventory, hasTypedArtifacts) {
  const paths = inventory.map((item) => item.path);
  const flat = paths.some((path) => /^.+\/\d{2}-[^/]+\.md$/.test(path));
  const directory = paths.some((path) =>
    /^.+\/\d{2}-[^/]+\/README\.md$/.test(path),
  );
  if (flat && directory) return "mixed-v1";
  if (hasTypedArtifacts) return "v1";
  if (directory) return "directory";
  if (flat || loaded.sections.length) return "flat";
  return "unknown";
}

function emit(report, options = {}, runtime = {}) {
  const stdout = runtime.stdout ?? process.stdout;
  const stderr = runtime.stderr ?? process.stderr;
  if (runtime.emit === false) return report;
  if (report.help) {
    stdout.write(
      "Usage: arcshape upgrade [--dry-run] [--format text|json] [--root DIR] [--docs DIR] [--section-profile 01,05,09] | --apply PLAN | --rollback PLAN\n",
    );
    return { exitCode: 0 };
  }
  const format = options?.format ?? "text";
  if (format === "json") stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else {
    const postValidationFailed =
      report.validation &&
      (report.validation.historical === true
        ? report.validation.stored?.valid !== true
        : report.validation.valid !== true);
    const lines = [
      `Upgrade ${report.status ?? "failed"}${report.planId ? ` (${report.planId})` : report.plan?.planId ? ` (${report.plan.planId})` : ""}`,
      ...(report.plan
        ? [
            `Layout: ${report.plan.source.layout}`,
            `Operations: ${report.plan.operations.length}`,
            `Conflicts: ${report.plan.conflicts.length}`,
            `Manual actions: ${report.plan.manualActions.length}`,
          ]
        : []),
      ...(report.diagnostics ?? []).map(
        (item) => `${item.code}: ${item.message}`,
      ),
      ...(report.plan?.conflicts ?? []).map(
        (item) =>
          `Conflict ${item.code}${item.file ? ` in ${item.file}` : ""}: ${item.message}`,
      ),
      ...(report.plan?.manualActions ?? []).map(
        (item) =>
          `Manual ${item.code}: ${item.message}${item.files?.length ? ` (${item.files.join(", ")})` : ""}`,
      ),
      ...(report.providerValidation
        ? [
            `Explicit ProductShape check: ${report.providerValidation.result?.checks?.productCitations?.status ?? `exit ${report.providerValidation.exitCode}`}`,
          ]
        : []),
      ...(postValidationFailed
        ? [
            `Post-validation failed; recovery journal: ${report.journal ?? "see .arcshape/upgrades/<plan-id>"}`,
          ]
        : []),
      "Full plan details: rerun with --format json (maximum report size is not limited).",
    ];
    let output = "";
    let omitted = 0;
    for (const line of lines) {
      const next = `${line}\n`;
      if (Buffer.byteLength(output + next) <= 16 * 1024) output += next;
      else omitted++;
    }
    if (omitted) {
      const note = `Omitted ${omitted} report line(s) to keep text output within 16 KiB; use --format json.\n`;
      while (Buffer.byteLength(output + note) > 16 * 1024)
        output = output.slice(
          0,
          output.lastIndexOf("\n", output.length - 2) + 1,
        );
      output += note;
    }
    (report.exitCode ? stderr : stdout).write(output);
  }
  return report;
}

function failure(code, message) {
  const error = new Error(message);
  error.code = code;
  error.exitCode =
    code === "INVALID_INVOCATION" || code === "PLAN_INVALID" ? 2 : 1;
  return error;
}
function within(root, path) {
  const rel = relative(root, path);
  return !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`);
}
function slash(path) {
  return path.split(sep).join("/");
}
function stableStringify(value) {
  return JSON.stringify(sortObject(value));
}
function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortObject(value[key])]),
  );
}
function deepEqual(a, b) {
  return stableStringify(a) === stableStringify(b);
}
async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
async function readJson(root, path) {
  const file = await safeRead(root, path);
  const bytes = file.bytes;
  if (bytes.length > MAX_PLAN_BYTES)
    throw failure("JOURNAL_INVALID", "Journal record exceeds the size limit.");
  return JSON.parse(bytes.toString("utf8"));
}
async function writeJsonAtomic(path, value) {
  const temp = `${path}.${randomUUID()}.tmp`;
  const handle = await open(temp, "wx", 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`);
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temp, path);
  await syncDirectory(dirname(path));
}
async function writeJsonCreateSync(path, value) {
  const handle = await open(path, "wx", 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`);
    await handle.sync();
  } finally {
    await handle.close();
  }
  await syncDirectory(dirname(path));
}
async function syncDirectory(path) {
  if (process.platform === "win32") return;
  const directory = await open(path, fsConstants.O_RDONLY);
  try {
    await directory.sync();
  } finally {
    await directory.close();
  }
}
