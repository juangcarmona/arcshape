// Reproducible browser qualification for the current packed CLI candidate.
/* eslint no-undef: "error" */
/* global Buffer, URL, URLSearchParams, cancelAnimationFrame, clearTimeout, document, getComputedStyle, innerHeight, innerWidth, location, performance, process, requestAnimationFrame, scrollX, scrollY, setTimeout, structuredClone, window */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  copyFile,
  appendFile,
  readFile,
  readdir,
  rename,
  realpath,
  rm,
  statfs,
  writeFile,
} from "node:fs/promises";
import { createServer } from "node:http";
import {
  basename,
  dirname,
  extname,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";
import {
  expectedReferenceHostBindings,
  probeStorage,
  readProofFileSync,
  verifyStorageObservation,
} from "./reference-host-proof.mjs";

const PROFILES = ["S", "L"];
const MODES = ["folder", "snapshot"];
const BROWSERS = ["chromium", "firefox"];
const TRANSPORTS = ["file", "http"];
const PROTOCOL = Object.freeze({
  schema: "arcshape/browser-qualification-protocol-v1",
  profiles: PROFILES,
  modes: MODES,
  browsers: BROWSERS,
  transports: TRANSPORTS,
  viewports: {
    file: { width: 1440, height: 900 },
    http: { width: 1920, height: 1080 },
  },
  warmups: 5,
  samples: 100,
  thresholdsMs: { hover: 100, focus: 100, detail: 150 },
  readinessMs: { S: 1500, L: 3000 },
  graphCap: { nodes: 120, edges: 300 },
  minimumResources: {
    logicalCpus: 4,
    totalMemoryBytes: 8 * 1024 ** 3,
    availableMemoryBytes: 8 * 1024 ** 3,
  },
});
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function parseArgs(args) {
  const options = {
    outputRoot: process.env.RUNNER_TEMP ?? os.tmpdir(),
    outputRootExplicit: false,
    candidateRootExplicit: false,
    expectedSource: null,
    candidateRoot: process.env.ARCSHAPE_CANDIDATE_ROOT ?? process.cwd(),
  };
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (
      ![
        "--output-root",
        "--candidate-root",
        "--expected-source",
        "--host-proof",
        "--diagnostic",
        "--profile",
        "--mode",
        "--setup-failed",
      ].includes(key)
    )
      throw new Error(`Unknown argument: ${key}`);
    if (key === "--diagnostic") {
      options.diagnostic = true;
      continue;
    }
    const value = args[index + 1];
    if (!value || value.startsWith("--"))
      throw new Error(`Missing value for ${key}`);
    index += 1;
    if (key === "--output-root") {
      options.outputRoot = value;
      options.outputRootExplicit = true;
    } else if (key === "--candidate-root") {
      options.candidateRoot = value;
      options.candidateRootExplicit = true;
    } else if (key === "--expected-source") options.expectedSource = value;
    else if (key === "--host-proof") options.hostProofPath = value;
    else if (key === "--profile") options.profile = value;
    else if (key === "--mode") options.mode = value;
    else options.setupFailure = value;
  }
  if (
    options.diagnostic &&
    (!PROFILES.includes(options.profile) || !MODES.includes(options.mode))
  )
    throw new Error(
      "Diagnostic runs require one --profile S|L and one --mode folder|snapshot.",
    );
  if (!options.diagnostic && (options.profile || options.mode))
    throw new Error(
      "Selecting one profile or mode requires --diagnostic; diagnostic runs are never full qualification.",
    );
  if (options.setupFailure && options.diagnostic)
    throw new Error(
      "Setup-failure receipts always describe the full required matrix.",
    );
  if (
    options.expectedSource &&
    !options.setupFailure &&
    !/^[0-9a-f]{40}$/.test(options.expectedSource)
  )
    throw new Error("--expected-source must be a full Git commit SHA.");
  options.profiles = options.diagnostic ? [options.profile] : PROFILES;
  options.modes = options.diagnostic ? [options.mode] : MODES;
  options.qualificationEligible = !options.diagnostic;
  options.outputRoot = resolve(options.outputRoot);
  options.candidateRoot = resolve(options.candidateRoot);
  return options;
}

function parseCpuList(output) {
  const match = output.match(/affinity list:\s*([^\r\n]+)/i);
  if (!match)
    throw new Error("Could not parse the runner's allowed CPU affinity.");
  const cpus = [];
  for (const part of match[1].trim().split(",")) {
    const range = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!range)
      throw new Error(
        "The runner's allowed CPU list has an unsupported format.",
      );
    const first = Number(range[1]);
    const last = Number(range[2] ?? range[1]);
    for (let cpu = first; cpu <= last; cpu += 1) cpus.push(cpu);
  }
  return [...new Set(cpus)].sort((left, right) => left - right);
}

const options = parseArgs(process.argv.slice(2));
const pinnedCpuMarker = process.env.ARCSHAPE_QUALIFICATION_PINNED_CPUS;
const allowedCpuMarker = process.env.ARCSHAPE_QUALIFICATION_ALLOWED_CPUS;
let cpuPinFailure = process.env.ARCSHAPE_QUALIFICATION_PIN_FAILURE ?? null;
await mkdir(options.outputRoot, { recursive: true });
const runRoot = process.env.ARCSHAPE_QUALIFICATION_RUN_ROOT
  ? resolve(process.env.ARCSHAPE_QUALIFICATION_RUN_ROOT)
  : await mkdtemp(join(options.outputRoot, "arcshape-browser-qualification-"));
if (!pinnedCpuMarker && !cpuPinFailure) {
  try {
    const affinity = execFileSync("taskset", ["-pc", String(process.pid)], {
      encoding: "utf8",
    });
    const selected = parseCpuList(affinity).slice(0, 4);
    if (selected.length !== 4) {
      cpuPinFailure =
        "Fewer than four allowed logical CPUs were available to pin.";
    } else {
      const result = spawnSync(
        "taskset",
        [
          "--cpu-list",
          selected.join(","),
          process.execPath,
          fileURLToPath(import.meta.url),
          ...process.argv.slice(2),
        ],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            ARCSHAPE_QUALIFICATION_PINNED_CPUS: selected.join(","),
            ARCSHAPE_QUALIFICATION_ALLOWED_CPUS:
              parseCpuList(affinity).join(","),
            ARCSHAPE_QUALIFICATION_RUN_ROOT: runRoot,
          },
          maxBuffer: 8 * 1024 * 1024,
          stdio: "inherit",
        },
      );
      if (!result.error && result.status !== null) process.exit(result.status);
      cpuPinFailure = `Could not launch the four-CPU pinned runner: ${result.error?.message ?? "child status unavailable"}`;
    }
  } catch (error) {
    cpuPinFailure = `Could not establish a four-CPU affinity: ${error.message}`;
  }
}
const expectedPinnedCpus = pinnedCpuMarker?.split(",").map(Number) ?? null;
let processAffinity = "unavailable";
let actualAllowedCpus = [];
try {
  processAffinity = execFileSync("taskset", ["-pc", String(process.pid)], {
    encoding: "utf8",
  }).trim();
  actualAllowedCpus = parseCpuList(processAffinity);
} catch {}
const hostAllowedCpus =
  allowedCpuMarker?.split(",").map(Number) ?? actualAllowedCpus;
const selectedProfiles = options.profiles;
const selectedModes = options.modes;
const outputRoot = options.outputRoot;
let runRootForFailure = runRoot;
let partialState = {
  startedAt: new Date().toISOString(),
  status: "preparing",
  scope: {
    profiles: selectedProfiles,
    modes: selectedModes,
    caseCount:
      selectedProfiles.length *
      selectedModes.length *
      BROWSERS.length *
      TRANSPORTS.length,
    fullMatrixCaseCount: 16,
    diagnostic: options.diagnostic === true,
  },
};
const browserRecords = [];
const readinessRecords = [];
const interactionRecords = [];
const transportRecords = [];
const commandRecords = [];
const progressEvents = [];
const plannedCases = [];
const outputReceipts = [];
let checkpointPath = null;
let progressPath = null;
let checkpointSequence = 0;
let checkpointContext = {};
async function checkpoint(event, details = {}) {
  if (!checkpointPath) return;
  const row = {
    sequence: ++checkpointSequence,
    at: new Date().toISOString(),
    event,
    details,
  };
  progressEvents.push(row);
  await appendFile(progressPath, `${JSON.stringify(row)}\n`);
  const snapshot = {
    status: "running",
    runRoot: runRootForFailure,
    scope: partialState.scope,
    source: checkpointContext.source ?? null,
    packageEvidence: checkpointContext.packageEvidence ?? null,
    probe: checkpointContext.probeSha256
      ? {
          scriptSha256: checkpointContext.probeSha256,
          protocolSha256: checkpointContext.protocolSha256,
        }
      : null,
    fixtureInputs: partialState.profiles ?? null,
    environment: checkpointContext.environment ?? null,
    currentEvent: row,
    progressEvents,
    commandRecords,
    browserRecords,
    readinessRecords,
    interactionRecords,
    cases: transportRecords,
    plannedCases,
    outputReceipts:
      outputReceipts.map((receipt) => ({
        profile: receipt.profile,
        mode: receipt.mode,
        removedAfterCases: receipt.removedAfterCases,
        before: {
          files: receipt.before.files.length,
          totalBytes: receipt.before.totalBytes,
          sha256: receipt.before.sha256,
        },
        after: {
          files: receipt.after.files.length,
          totalBytes: receipt.after.totalBytes,
          sha256: receipt.after.sha256,
        },
      })) ?? [],
  };
  const temporary = `${checkpointPath}.tmp-${process.pid}`;
  await writeFile(temporary, `${JSON.stringify(snapshot)}\n`);
  await rename(temporary, checkpointPath);
}
const updatePlannedCase = (profile, mode, browser, transport, status) => {
  const planned = plannedCases.find(
    (item) =>
      item.profile === profile &&
      item.mode === mode &&
      item.browser === browser &&
      item.transport === transport,
  );
  if (!planned) return;
  if (status) planned.status = status;
  for (const metric of ["hover", "focus", "detail"]) {
    const record = interactionRecords.find(
      (item) =>
        item.profile === profile &&
        item.mode === mode &&
        item.browser === browser &&
        item.transport === transport &&
        item.metric === metric,
    );
    if (record) planned.metrics[metric] = record.status;
  }
};
for (const profile of selectedProfiles)
  for (const mode of selectedModes)
    for (const browser of BROWSERS)
      for (const transport of TRANSPORTS) {
        plannedCases.push({
          profile,
          mode,
          browser,
          transport:
            transport === "file" ? "offline-file" : "non-root-static-http",
          status: "unrun",
          metrics: { hover: "unrun", focus: "unrun", detail: "unrun" },
        });
      }
async function recordCommand(label, executable, args, cwd) {
  const startedAt = new Date().toISOString();
  const result = spawnSync(executable, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const stdout = result.stdout ?? "";
  const stderr = result.stderr ?? "";
  const logRoot = join(runRoot, "commands");
  await mkdir(logRoot, { recursive: true });
  const stdoutPath = join(logRoot, `${label}.stdout.txt`);
  const stderrPath = join(logRoot, `${label}.stderr.txt`);
  await Promise.all([
    writeFile(stdoutPath, stdout),
    writeFile(stderrPath, stderr),
  ]);
  const record = {
    label,
    executable,
    args,
    cwd,
    exitCode: result.status,
    signal: result.signal ?? null,
    error: result.error ? result.error.message : null,
    status: result.status === 0 ? "passed" : "failed",
    startedAt,
    finishedAt: new Date().toISOString(),
    stdout: {
      path: stdoutPath,
      bytes: Buffer.byteLength(stdout),
      sha256: sha256(Buffer.from(stdout)),
    },
    stderr: {
      path: stderrPath,
      bytes: Buffer.byteLength(stderr),
      sha256: sha256(Buffer.from(stderr)),
    },
  };
  commandRecords.push(record);
  await checkpoint(
    result.status === 0 ? "command-complete" : "command-failed",
    {
      label,
      exitCode: result.status,
      signal: record.signal,
      stdout: record.stdout,
      stderr: record.stderr,
    },
  );
  if (result.error || result.status !== 0)
    throw new Error(
      `${label} failed (exit ${result.status ?? "null"}, signal ${record.signal ?? "none"}); see its command log artifacts.`,
    );
  return stdout;
}

async function prepareOfflineAdopter({
  adopterRoot,
  archivePath,
  packRecord,
  cliPackage,
  repositoryLock,
  repositoryOverrides,
  peerCacheRecords,
}) {
  const packageName = "arcshape-browser-qualification";
  const tarballSpecifier = `file:${relative(adopterRoot, archivePath)
    .split(sep)
    .join("/")}`;
  const rootIntegrityByPath = Object.fromEntries(
    Object.entries(repositoryLock.packages)
      .filter(([, record]) => record.integrity)
      .map(([path, record]) => [path, record.integrity]),
  );
  const lock = structuredClone(repositoryLock);
  lock.packages = Object.fromEntries(
    Object.entries(lock.packages).filter(([, record]) => !record.dev),
  );
  const manifest = {
    name: packageName,
    version: "1.0.0",
    private: true,
    dependencies: { [cliPackage.name]: tarballSpecifier },
    overrides: repositoryOverrides,
  };
  lock.name = packageName;
  lock.packages[""] = manifest;
  delete lock.packages["packages/cli"];
  lock.packages[`node_modules/${cliPackage.name}`] = {
    version: cliPackage.version,
    resolved: tarballSpecifier,
    integrity: packRecord.integrity,
    dependencies: cliPackage.dependencies,
    bin: cliPackage.bin,
    engines: cliPackage.engines,
  };
  lock.packages["node_modules/tailwindcss"] = peerCacheRecords.tailwindcss;

  for (const [path, record] of Object.entries(lock.packages)) {
    if (!record.integrity || path === `node_modules/${cliPackage.name}`)
      continue;
    if (path === "node_modules/tailwindcss") {
      assert.equal(
        record.integrity,
        peerCacheRecords.tailwindcss.integrity,
        `offline adopter lock changed the pinned Tailwind peer at ${path}`,
      );
    } else {
      assert.equal(
        rootIntegrityByPath[path],
        record.integrity,
        `offline adopter lock changed dependency integrity at ${path}`,
      );
    }
  }

  await Promise.all([
    writeFile(
      join(adopterRoot, "package.json"),
      `${JSON.stringify(manifest, null, 2)}\n`,
    ),
    writeFile(
      join(adopterRoot, "package-lock.json"),
      `${JSON.stringify(lock, null, 2)}\n`,
    ),
  ]);
  const manifestBytes = await readFile(join(adopterRoot, "package.json"));
  const lockBytes = await readFile(join(adopterRoot, "package-lock.json"));
  return {
    manifest,
    manifestSha256: sha256(manifestBytes),
    lock,
    lockPath: join(adopterRoot, "package-lock.json"),
    lockSha256: sha256(lockBytes),
    lockBytes: lockBytes.length,
    lockVersion: lock.lockfileVersion,
    lockPackageCount: Object.keys(lock.packages).length,
    tarballSpecifier,
  };
}

function capCandidates(manifest) {
  const neighbors = new Map(manifest.nodes.map((node) => [node.id, new Set()]));
  const outgoing = new Map(manifest.nodes.map((node) => [node.id, []]));
  for (const edge of manifest.edges) {
    if (!neighbors.has(edge.from) || !neighbors.has(edge.to)) continue;
    neighbors.get(edge.from).add(edge.to);
    neighbors.get(edge.to).add(edge.from);
    outgoing.get(edge.from).push(edge.to);
  }
  const degree = new Map([...neighbors].map(([id, set]) => [id, set.size]));
  const ordered = (ids) =>
    [...ids].sort(
      (left, right) =>
        degree.get(right) - degree.get(left) || left.localeCompare(right, "en"),
    );
  const candidates = [];
  for (const node of [...manifest.nodes].sort(
    (left, right) =>
      degree.get(right.id) - degree.get(left.id) ||
      left.id.localeCompare(right.id, "en"),
  )) {
    const visible = new Set([node.id]);
    let frontier = [node.id];
    for (let depth = 0; depth < 2 && visible.size < 120; depth += 1) {
      const next = [];
      for (const id of frontier)
        for (const neighbor of ordered(neighbors.get(id) ?? [])) {
          if (visible.size === 120) break;
          if (!visible.has(neighbor)) {
            visible.add(neighbor);
            next.push(neighbor);
          }
        }
      frontier = next;
    }
    if (visible.size !== 120) continue;
    let visibleEdges = 0;
    for (const id of visible)
      visibleEdges += outgoing
        .get(id)
        .filter((target) => visible.has(target)).length;
    if (visibleEdges >= 300)
      candidates.push({ id: node.id, predictedEdges: visibleEdges });
  }
  return candidates;
}

async function graphState(page) {
  return page.evaluate(() => ({
    nodeCount: document.querySelectorAll(".explorer-node").length,
    edgeCount: document.querySelectorAll(".explorer-edge").length,
    visibleEdgeCount: document.querySelectorAll(
      ".explorer-edge:not(.is-hidden)",
    ).length,
    centerId:
      document.querySelector(".explorer-node.is-selected")?.dataset.id ?? null,
    relationships:
      new URLSearchParams(location.hash.split("?")[1] ?? "").get(
        "relationships",
      ) ?? "focused",
  }));
}

function capHasRequiredGraph(state, centerId) {
  return (
    state.nodeCount === 120 &&
    state.edgeCount === 300 &&
    state.visibleEdgeCount === 300 &&
    state.centerId === centerId &&
    state.relationships === "all"
  );
}

try {
  const sourceCheckout = options.candidateRoot;
  const sourceRoot = sourceCheckout;
  const observationCheckout = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "..",
  );
  const observationRevision = execFileSync(
    "git",
    ["-C", observationCheckout, "rev-parse", "HEAD"],
    { encoding: "utf8" },
  ).trim();
  const scriptPath = fileURLToPath(import.meta.url);
  const scriptBytes = await readFile(scriptPath);
  const scriptSha256 = sha256(scriptBytes);
  const protocolSha256 = sha256(Buffer.from(JSON.stringify(PROTOCOL)));
  const gitBlobOid = (bytes) =>
    createHash("sha1")
      .update(`blob ${bytes.length}\0`)
      .update(bytes)
      .digest("hex");
  const runnerPath = relative(observationCheckout, scriptPath)
    .split(sep)
    .join("/");
  let runnerGitBlobOid = null;
  try {
    runnerGitBlobOid = execFileSync(
      "git",
      [
        "-C",
        observationCheckout,
        "rev-parse",
        `${observationRevision}:${runnerPath}`,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
  } catch (error) {
    if (!options.setupFailure) throw error;
  }
  const computedRunnerBlobOid = gitBlobOid(scriptBytes);
  const runnerMatchesCommit = runnerGitBlobOid === computedRunnerBlobOid;
  if (!options.setupFailure)
    assert.equal(
      runnerGitBlobOid,
      computedRunnerBlobOid,
      "runner bytes differ from the checked-out harness Git blob",
    );
  const harnessIdentity = {
    checkout: observationCheckout,
    revision: observationRevision,
    runnerPath,
    runnerGitBlobOid,
    runnerMatchesCommit,
    runnerSha256: scriptSha256,
    protocolSha256,
  };
  if (options.setupFailure) {
    partialState.source = {
      harness: harnessIdentity,
      candidate: {
        checkout: sourceCheckout,
        requestedRevision:
          options.expectedSource ??
          process.env.ARCSHAPE_REQUESTED_CANDIDATE ??
          null,
        status:
          "not-checked; workflow setup did not reach candidate validation",
      },
    };
    partialState.setupOutcomes = process.env.ARCSHAPE_SETUP_OUTCOMES ?? null;
    throw new Error(
      "Workflow setup failed before browser qualification began.",
    );
  }
  if (!options.expectedSource)
    throw new Error(
      "--expected-source must bind the full candidate commit SHA.",
    );
  assert.match(options.expectedSource, /^[0-9a-f]{40}$/);
  const sourceRevision = execFileSync(
    "git",
    ["-C", sourceCheckout, "rev-parse", "HEAD"],
    { encoding: "utf8" },
  ).trim();
  assert.equal(
    sourceRevision,
    options.expectedSource,
    "candidate checkout differs from the requested source revision",
  );
  assert.match(sourceRevision, /^[0-9a-f]{40}$/);
  const candidateChanges = execFileSync(
    "git",
    ["-C", sourceCheckout, "status", "--porcelain", "--untracked-files=all"],
    { encoding: "utf8" },
  );
  assert.equal(
    candidateChanges,
    "",
    "candidate checkout must be clean before qualification",
  );
  const sourceCliTree = execFileSync(
    "git",
    ["-C", sourceCheckout, "rev-parse", `${sourceRevision}:packages/cli`],
    { encoding: "utf8" },
  ).trim();
  const sha1 = (bytes) => createHash("sha1").update(bytes).digest("hex");
  const sha512Integrity = (bytes) =>
    `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
  const expectedShellPath = "packages/cli/src/arc42-site/shell.mjs";
  const generatorPath = join(
    sourceRoot,
    "scripts/architecture-performance-seed.mjs",
  );
  const generatorBytes = await readFile(generatorPath);
  const generatorSha256 = sha256(generatorBytes);
  const expectedShellSha256 = sha256(
    await readFile(join(sourceRoot, expectedShellPath)),
  );
  const packagePath = join(sourceRoot, "packages/cli");
  const cliPackageBytes = await readFile(join(packagePath, "package.json"));
  const rootPackageBytes = await readFile(join(sourceRoot, "package.json"));
  const rootPackage = JSON.parse(rootPackageBytes);
  const repoLockBytes = await readFile(join(sourceRoot, "package-lock.json"));
  const repoLock = JSON.parse(repoLockBytes);
  const sourcePackageLockSha256 = sha256(repoLockBytes);
  const sourceFileIdentities = {};
  for (const repositoryPath of [
    "package.json",
    "package-lock.json",
    "scripts/prepare-offline-export-cache.mjs",
    "tests/fixtures/export-compatibility/offline-peer-cache-records.json",
    "scripts/architecture-performance-seed.mjs",
    expectedShellPath,
    "packages/cli/package.json",
  ]) {
    const bytes = await readFile(join(sourceRoot, repositoryPath));
    const pinnedOid = execFileSync(
      "git",
      [
        "-C",
        sourceCheckout,
        "rev-parse",
        `${sourceRevision}:${repositoryPath}`,
      ],
      { encoding: "utf8" },
    ).trim();
    assert.equal(
      gitBlobOid(bytes),
      pinnedOid,
      `candidate file differs from its committed Git blob: ${repositoryPath}`,
    );
    sourceFileIdentities[repositoryPath] = {
      gitBlobOid: pinnedOid,
      sha256: sha256(bytes),
      bytes: bytes.length,
    };
  }
  partialState.source = {
    harness: harnessIdentity,
    candidate: {
      checkout: sourceCheckout,
      revision: sourceRevision,
      cliTree: sourceCliTree,
      files: sourceFileIdentities,
    },
  };
  const requireFromCandidate = createRequire(
    join(sourceCheckout, "package.json"),
  );
  const { chromium, firefox } = requireFromCandidate("@playwright/test");
  const { generatePerformanceSeed } = await import(
    pathToFileURL(generatorPath).href
  );
  const estimatedBytes = {
    sourceProfilesMaximum: 72_000_000,
    packageArchiveAndExtraction: 40_000_000,
    screenshots: 64_000_000,
    rawSamplesAndLogs: 96_000_000,
    buildScratchAndFilesystemOverhead: 500_000_000,
    conservativePeakBytes: 800_000_000,
    requiredFreeBytes: 1_000_000_000,
  };
  const resourceEvidence = {
    checkedAt: new Date().toISOString(),
    platform: os.platform(),
    arch: os.arch(),
    node: process.version,
    allowedAffinity: hostAllowedCpus,
    selectedCpuIds: expectedPinnedCpus,
    pinnedAffinity: processAffinity,
    availableParallelism: os.availableParallelism(),
    totalMemoryBytes: os.totalmem(),
    availableMemoryBytes: null,
    outputFilesystem: {
      mount: null,
      source: null,
      devices: null,
      availableBytes: null,
    },
    estimates: estimatedBytes,
    preflight: "pending",
    blockers: [],
    probeErrors: {},
  };
  partialState.preflight = resourceEvidence;
  let diskStatBefore = null;
  let availableBytes = null;
  let memoryAvailableBeforeBytes = null;
  let mountEvidence = null;
  let storageSource = null;
  let storageDeviceDetails = null;
  let storageObservation = null;
  let hostProof = null;
  let osRelease = "unavailable";
  let loadAverageBefore = "unavailable";
  try {
    diskStatBefore = await statfs(runRoot);
    availableBytes = diskStatBefore.bavail * diskStatBefore.bsize;
  } catch (error) {
    resourceEvidence.probeErrors.outputFilesystemStat = error.message;
  }
  try {
    const memInfoBefore = await readFile("/proc/meminfo", "utf8");
    memoryAvailableBeforeBytes =
      Number(memInfoBefore.match(/^MemAvailable:\s+(\d+)\s+kB/m)?.[1]) * 1024;
    if (!Number.isFinite(memoryAvailableBeforeBytes))
      throw new Error("MemAvailable was not reported");
  } catch (error) {
    resourceEvidence.probeErrors.availableMemory = error.message;
  }
  try {
    osRelease = (await readFile("/etc/os-release", "utf8")).trim();
  } catch (error) {
    resourceEvidence.probeErrors.osRelease = error.message;
  }
  try {
    loadAverageBefore = (await readFile("/proc/loadavg", "utf8")).trim();
  } catch (error) {
    resourceEvidence.probeErrors.loadAverage = error.message;
  }
  const totalMemoryBytes = os.totalmem();
  storageObservation = probeStorage(runRoot, "runner-temp");
  if (storageObservation.error)
    resourceEvidence.probeErrors.outputFilesystemBacking =
      storageObservation.error;
  storageSource = storageObservation.mountSource ?? null;
  mountEvidence = [
    storageObservation.mountSource,
    storageObservation.filesystem,
    storageObservation.mountOptions,
  ]
    .filter(Boolean)
    .join(" ");
  storageDeviceDetails = (storageObservation.devices ?? [])
    .map(
      ({ name, path, type, rota }) =>
        `${name} ${path ?? "-"} ${type} ${rota ?? "unknown"}`,
    )
    .join("\n");
  let storageVerification = null;
  try {
    if (options.hostProofPath)
      hostProof = readProofFileSync(options.hostProofPath);
    storageVerification = verifyStorageObservation(
      hostProof?.proof ?? null,
      storageObservation,
      expectedReferenceHostBindings(),
    );
  } catch (error) {
    resourceEvidence.probeErrors.hostProof = error.message;
  }
  resourceEvidence.totalMemoryBytes = totalMemoryBytes;
  resourceEvidence.availableMemoryBytes = memoryAvailableBeforeBytes;
  resourceEvidence.outputFilesystem = {
    mount: mountEvidence,
    source: storageSource,
    devices: storageDeviceDetails,
    availableBytes,
    observation: storageObservation,
    verification: storageVerification,
    proof: hostProof
      ? {
          sha256: hostProof.sha256,
          status: hostProof.proof.status,
          runId: hostProof.proof.context?.runId,
          runAttempt: hostProof.proof.context?.runAttempt,
          jobId: hostProof.proof.api?.job?.parsed?.id,
          candidateSha: hostProof.proof.binding?.candidateSha,
          harnessSha: hostProof.proof.binding?.harnessSha,
        }
      : null,
  };
  if (!options.outputRootExplicit)
    resourceEvidence.blockers.push(
      "--output-root must explicitly select an owned location outside the source checkout",
    );
  if (!options.candidateRootExplicit)
    resourceEvidence.blockers.push(
      "--candidate-root must explicitly identify the requested candidate checkout",
    );
  const outputRelativeToSource = relative(sourceCheckout, options.outputRoot);
  const outputIsInsideSource =
    outputRelativeToSource === "" ||
    (outputRelativeToSource !== ".." &&
      !outputRelativeToSource.startsWith(`..${sep}`));
  const canonicalSourceCheckout = await realpath(sourceCheckout);
  const canonicalOutputRoot = await realpath(options.outputRoot);
  const canonicalOutputRelativeToSource = relative(
    canonicalSourceCheckout,
    canonicalOutputRoot,
  );
  const canonicalOutputIsInsideSource =
    canonicalOutputRelativeToSource === "" ||
    (canonicalOutputRelativeToSource !== ".." &&
      !canonicalOutputRelativeToSource.startsWith(`..${sep}`));
  if (outputIsInsideSource || canonicalOutputIsInsideSource)
    resourceEvidence.blockers.push(
      "output root must be outside the candidate source checkout",
    );
  if (cpuPinFailure) resourceEvidence.blockers.push(cpuPinFailure);
  if (Object.keys(resourceEvidence.probeErrors).length)
    resourceEvidence.blockers.push(
      "one or more required environment probes could not be completed",
    );
  if (process.platform !== "linux" || os.arch() !== "x64")
    resourceEvidence.blockers.push(
      "reference environment requires Linux x86_64",
    );
  if (process.versions.node.split(".")[0] !== "24")
    resourceEvidence.blockers.push("reference environment requires Node 24.x");
  if (
    !expectedPinnedCpus ||
    expectedPinnedCpus.length !== 4 ||
    os.availableParallelism() !== 4 ||
    actualAllowedCpus.length !== 4
  )
    resourceEvidence.blockers.push(
      "exactly four selected CPUs must be visible to the runner",
    );
  if (
    expectedPinnedCpus &&
    actualAllowedCpus.length &&
    JSON.stringify(actualAllowedCpus) !== JSON.stringify(expectedPinnedCpus)
  )
    resourceEvidence.blockers.push(
      "the process CPU affinity differs from the selected four-CPU set",
    );
  if (totalMemoryBytes < PROTOCOL.minimumResources.totalMemoryBytes)
    resourceEvidence.blockers.push("host total memory is below 8 GiB");
  if (
    memoryAvailableBeforeBytes < PROTOCOL.minimumResources.availableMemoryBytes
  )
    resourceEvidence.blockers.push("available memory is below 8 GiB");
  if (
    !Number.isFinite(availableBytes) ||
    availableBytes < estimatedBytes.requiredFreeBytes
  )
    resourceEvidence.blockers.push(
      "output filesystem has unknown or insufficient free space",
    );
  if (!storageVerification?.verified)
    resourceEvidence.blockers.push(
      `output filesystem host proof failed: ${storageVerification?.failures?.join("; ") ?? "proof unavailable"}`,
    );
  resourceEvidence.preflight = resourceEvidence.blockers.length
    ? "blocked"
    : "pass";
  partialState.preflight = resourceEvidence;
  if (resourceEvidence.blockers.length)
    throw new Error(
      `Reference environment preflight blocked: ${resourceEvidence.blockers.join("; ")}`,
    );

  const ownedTempRoot = join(runRoot, "tmp");
  await mkdir(ownedTempRoot, { recursive: true });
  process.env.TMPDIR = ownedTempRoot;
  resourceEvidence.tempDirectory = ownedTempRoot;

  const archiveRoot = join(runRoot, "package");
  const packRoot = join(runRoot, "pack");
  const installedRuntimeRoot = join(runRoot, "adopter");
  const installedPackageRoot = join(
    installedRuntimeRoot,
    "node_modules/@arcshape/cli",
  );
  const installedBin = join(installedPackageRoot, "src/bin/arcshape.mjs");
  const archiveExtractRoot = join(archiveRoot, "package");
  await Promise.all([
    mkdir(packRoot, { recursive: true }),
    mkdir(archiveRoot, { recursive: true }),
    mkdir(installedRuntimeRoot, { recursive: true }),
  ]);
  await checkpoint("preparation-start", {
    sourceRevision,
    sourceCliTree,
    profiles: selectedProfiles,
    modes: selectedModes,
    resourcePreflight: resourceEvidence.preflight,
  });

  const packageEvidence = {
    archive: null,
    extractedInventory: null,
    runtimeDependencies: [],
    install: null,
  };
  partialState.packageEvidence = packageEvidence;
  checkpointContext.packageEvidence = packageEvidence;
  checkpointContext.source = {
    harness: harnessIdentity,
    candidate: {
      checkout: sourceCheckout,
      revision: sourceRevision,
      cliTree: sourceCliTree,
      files: sourceFileIdentities,
    },
  };
  checkpointContext.environment = resourceEvidence;
  checkpointContext.probeSha256 = scriptSha256;
  checkpointContext.protocolSha256 = protocolSha256;
  checkpointPath = join(runRoot, "ui-performance-checkpoint.json");
  progressPath = join(runRoot, "progress.jsonl");
  const npmVersion = (
    await recordCommand("npm-version", "npm", ["--version"], sourceRoot)
  ).trim();
  const packCommand = await recordCommand(
    "candidate-npm-pack",
    "npm",
    ["pack", "--json", "--pack-destination", packRoot],
    packagePath,
  );
  const packRecord = JSON.parse(packCommand)[0];
  const archivePath = join(packRoot, packRecord.filename);
  const archiveBytes = await readFile(archivePath);
  const archiveSha256 = sha256(archiveBytes);
  const archiveSha1 = sha1(archiveBytes);
  const archiveIntegrity = sha512Integrity(archiveBytes);
  assert.equal(
    packRecord.shasum,
    archiveSha1,
    "npm pack SHA-1 differs from archive bytes",
  );
  assert.equal(
    packRecord.integrity,
    archiveIntegrity,
    "npm pack integrity differs from archive bytes",
  );
  await recordCommand(
    "candidate-archive-extract",
    "tar",
    ["-xzf", archivePath, "-C", archiveRoot],
    packagePath,
  );
  const peerCacheRecords = JSON.parse(
    await readFile(
      join(
        sourceRoot,
        "tests/fixtures/export-compatibility/offline-peer-cache-records.json",
      ),
      "utf8",
    ),
  );
  const offlineAdopter = await prepareOfflineAdopter({
    adopterRoot: installedRuntimeRoot,
    archivePath,
    packRecord,
    cliPackage: JSON.parse(
      await readFile(join(archiveExtractRoot, "package.json"), "utf8"),
    ),
    repositoryLock: repoLock,
    repositoryOverrides: rootPackage.overrides,
    peerCacheRecords,
  });
  await recordCommand(
    "candidate-offline-install",
    "npm",
    ["ci", "--offline", "--ignore-scripts", "--no-audit", "--no-fund"],
    installedRuntimeRoot,
  );
  const packageInventory = await (async () => {
    const files = [];
    async function visit(directory) {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await visit(path);
        else if (entry.isFile()) {
          const bytes = await readFile(path);
          files.push({
            path: relative(archiveExtractRoot, path).split(sep).join("/"),
            bytes: bytes.length,
            sha256: sha256(bytes),
          });
        }
      }
    }
    await visit(archiveExtractRoot);
    return files.sort((a, b) => a.path.localeCompare(b.path, "en"));
  })();
  const installedInventory = await (async () => {
    const files = [];
    async function visit(directory) {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await visit(path);
        else if (entry.isFile()) {
          const bytes = await readFile(path);
          files.push({
            path: relative(installedPackageRoot, path).split(sep).join("/"),
            bytes: bytes.length,
            sha256: sha256(bytes),
          });
        }
      }
    }
    await visit(installedPackageRoot);
    return files.sort((a, b) => a.path.localeCompare(b.path, "en"));
  })();
  assert.deepEqual(
    installedInventory,
    packageInventory,
    "offline-installed package bytes differ from the packed archive",
  );
  const trackedFiles = execFileSync(
    "git",
    [
      "-C",
      sourceCheckout,
      "ls-tree",
      "-rz",
      "--full-tree",
      sourceRevision,
      "--",
      "packages/cli",
    ],
    { encoding: "buffer" },
  )
    .toString("utf8")
    .split("\0")
    .filter(Boolean)
    .map((record) => {
      const tab = record.indexOf("\t");
      const [mode, type, oid] = record.slice(0, tab).split(" ");
      return {
        mode,
        type,
        oid,
        path: record.slice(tab + 1).slice("packages/cli/".length),
      };
    })
    .filter(
      ({ type, path }) =>
        type === "blob" &&
        (path === "package.json" ||
          path.startsWith("src/") ||
          path.startsWith("assets/") ||
          ["ADOPTION.md", "README.md", "LICENSE"].includes(path)),
    )
    .sort((left, right) => left.path.localeCompare(right.path, "en"));
  assert.deepEqual(
    packageInventory.map(({ path }) => path),
    trackedFiles.map(({ path }) => path),
    "packed package paths differ from candidate Git package paths",
  );
  const payloadComparisons = [];
  for (const item of trackedFiles) {
    const sourceBytes = await readFile(join(packagePath, item.path));
    const archiveFile = await readFile(join(archiveExtractRoot, item.path));
    const installedFile = await readFile(join(installedPackageRoot, item.path));
    assert.equal(
      gitBlobOid(sourceBytes),
      item.oid,
      `candidate source differs from committed Git blob: ${item.path}`,
    );
    assert.deepEqual(
      archiveFile,
      sourceBytes,
      `packed file differs from candidate source: ${item.path}`,
    );
    assert.deepEqual(
      installedFile,
      sourceBytes,
      `installed file differs from candidate source: ${item.path}`,
    );
    payloadComparisons.push({
      path: item.path,
      bytes: sourceBytes.length,
      sha256: sha256(sourceBytes),
      gitBlobOid: item.oid,
    });
  }
  const installedCliPackage = JSON.parse(
    await readFile(join(installedPackageRoot, "package.json"), "utf8"),
  );
  const runtimeDependencies = [];
  for (const [name, wantedVersion] of Object.entries(
    installedCliPackage.dependencies ?? {},
  )) {
    const dependencyPath = join(installedRuntimeRoot, "node_modules", name);
    const manifestBytes = await readFile(join(dependencyPath, "package.json"));
    const dependencyManifest = JSON.parse(manifestBytes);
    const lockVersion = repoLock.packages[`node_modules/${name}`]?.version;
    assert.equal(
      lockVersion,
      wantedVersion,
      `candidate lockfile does not bind package dependency ${name}`,
    );
    assert.equal(
      dependencyManifest.version,
      wantedVersion,
      `offline installation has an unexpected ${name} version`,
    );
    runtimeDependencies.push({
      name,
      version: wantedVersion,
      lockResolved: repoLock.packages[`node_modules/${name}`]?.resolved ?? null,
      lockIntegrity:
        repoLock.packages[`node_modules/${name}`]?.integrity ?? null,
      manifestSha256: sha256(manifestBytes),
    });
  }
  Object.assign(packageEvidence, {
    archive: {
      path: archivePath,
      filename: packRecord.filename,
      bytes: archiveBytes.length,
      sha256: archiveSha256,
      sha1: archiveSha1,
      integrity: archiveIntegrity,
      fileCount: packageInventory.length,
    },
    extractedInventory: {
      files: packageInventory,
      totalBytes: packageInventory.reduce((sum, item) => sum + item.bytes, 0),
      sha256: sha256(Buffer.from(JSON.stringify(packageInventory))),
      exactPathCount: packageInventory.length,
      allArchiveAndInstalledBytesMatchCandidateGit: true,
      payloadComparisons,
    },
    runtimeDependencies,
    install: {
      path: installedRuntimeRoot,
      publicBin: installedBin,
      mode: "candidate archive installed with repository-filtered npm lock and pinned peer, offline; scripts/audit/funding disabled",
      adopterManifest: {
        path: join(installedRuntimeRoot, "package.json"),
        sha256: offlineAdopter.manifestSha256,
      },
      adopterLock: {
        path: offlineAdopter.lockPath,
        sha256: offlineAdopter.lockSha256,
        bytes: offlineAdopter.lockBytes,
        packageCount: offlineAdopter.lockPackageCount,
        lockfileVersion: offlineAdopter.lockVersion,
      },
      dependencyVerification:
        "candidate lock and offline peer record bind the adopter lock; installed direct CLI dependency versions verified",
      exitCode: 0,
    },
  });
  partialState.packageEvidence = packageEvidence;
  checkpointContext.packageEvidence = packageEvidence;
  await checkpoint("candidate-package-verified", {
    archiveSha256,
    fileCount: packageInventory.length,
    bytes: packageEvidence.extractedInventory.totalBytes,
  });

  async function runBuild(label, cwd, args) {
    await checkpoint("build-command-start", { label, args, cwd });
    const commandName = `cli-${label.replace(/[^A-Za-z0-9._-]+/g, "-")}`;
    const stdout = await recordCommand(
      commandName,
      process.execPath,
      [installedBin, ...args],
      cwd,
    );
    await checkpoint("build-command-complete", { label, exitCode: 0 });
    return stdout;
  }

  const fixtureIdentities = {};
  for (const profile of selectedProfiles) {
    const root = join(runRoot, `seed-source-${profile}`);
    await mkdir(root, { recursive: true });
    const { manifest, manifestPath } = await generatePerformanceSeed({
      profile,
      outputDir: root,
    });
    const manifestBytes = await readFile(manifestPath);
    fixtureIdentities[profile] = {
      profile,
      root,
      manifestPath,
      manifest,
      manifestSha256: sha256(manifestBytes),
      manifestBytes: manifestBytes.length,
      seed: manifest.seed,
      generatorSha256,
      sourceBytes: manifest.authoredUtf8Bytes,
    };
  }
  const fixtureIdentitiesSummary = Object.fromEntries(
    Object.entries(fixtureIdentities).map(([profile, seed]) => [
      profile,
      {
        root: seed.root,
        manifestPath: seed.manifestPath,
        manifestSha256: seed.manifestSha256,
        seed: seed.seed,
        generatorSha256,
        sourceBytes: seed.sourceBytes,
      },
    ]),
  );
  const profiles = {};
  partialState.profiles = fixtureIdentitiesSummary;
  for (const profile of selectedProfiles) {
    const seed = fixtureIdentities[profile];
    const manifestBytes = await readFile(seed.manifestPath);
    const manifest = JSON.parse(manifestBytes);
    assert.equal(sha256(manifestBytes), seed.manifestSha256);
    const root = join(runRoot, `seed-${profile}`);
    await mkdir(root, { recursive: true });
    for (const file of manifest.files) {
      const sourceFile = resolve(seed.root, file.path);
      assert.equal(
        sha256(await readFile(sourceFile)),
        file.sha256,
        `retained authored fixture changed: ${profile}/${file.path}`,
      );
      const target = join(root, file.path);
      await mkdir(resolve(target, ".."), { recursive: true });
      await copyFile(sourceFile, target);
    }
    await writeFile(join(root, "manifest.json"), manifestBytes, { flag: "wx" });
    const sections = [
      ...new Set(
        manifest.files
          .map(
            (file) =>
              file.path.match(/^(docs\/architecture\/\d{2}-[^/]+)\//)?.[1],
          )
          .filter(Boolean),
      ),
    ].sort();
    assert.equal(
      sections.length,
      12,
      "retained fixture must identify all twelve architecture sections",
    );
    const scaffoldFiles = [];
    const addScaffold = async (path, contents) => {
      await mkdir(join(root, path, ".."), { recursive: true });
      await writeFile(join(root, path), contents, { flag: "wx" });
      const bytes = Buffer.from(contents);
      scaffoldFiles.push({ path, bytes: bytes.length, sha256: sha256(bytes) });
    };
    await addScaffold(
      "docs/architecture/README.md",
      "# Architecture fixture\n\nSynthetic reader scaffold; retained generated files are copied byte-for-byte into this private build root.\n",
    );
    for (const section of sections) {
      const number = section.match(/\/(\d{2})-/)[1];
      await addScaffold(
        `${section}/README.md`,
        `---\ntitle: Section ${number}\narc42-section: "${number}"\ndescription: Synthetic reader scaffold.\n---\n\n# Section ${number}\n`,
      );
    }
    await addScaffold(
      ".arcshape/config.yaml",
      'schema: arcshape/v1\narchitecture-roots: ["docs/architecture"]\nconsumer-roots: ["docs/consumers"]\n',
    );
    profiles[profile] = {
      root,
      manifest,
      manifestSha256: seed.manifestSha256,
      canonicalFiles: manifest.files.map(({ path, sha256: digest }) => ({
        path,
        sha256: digest,
      })),
      scaffold: {
        kind: "synthetic-reader-scaffold",
        files: scaffoldFiles,
        sha256: sha256(Buffer.from(JSON.stringify(scaffoldFiles))),
      },
      fixture: {
        root: seed.root,
        manifestPath: seed.manifestPath,
        manifestSha256: seed.manifestSha256,
        generatorSha256,
      },
    };
    partialState.profiles[profile].scaffoldSha256 =
      profiles[profile].scaffold.sha256;
    partialState.profiles[profile].stagedFixtureRoot = root;
    await checkpoint("fixture-staged", {
      profile,
      manifestSha256: seed.manifestSha256,
      fileCount: manifest.files.length,
      scaffoldSha256: profiles[profile].scaffold.sha256,
    });
  }
  const activeRoots = new Map();
  const unitRequests = [];
  const loadAverageAtTimingStart = (
    await readFile("/proc/loadavg", "utf8")
  ).trim();
  const memoryAvailableAtTimingStartBytes =
    Number(
      (await readFile("/proc/meminfo", "utf8")).match(
        /^MemAvailable:\s+(\d+)\s+kB/m,
      )?.[1],
    ) * 1024;
  if (
    memoryAvailableAtTimingStartBytes <
    PROTOCOL.minimumResources.availableMemoryBytes
  ) {
    resourceEvidence.preflight = "blocked";
    resourceEvidence.blockers.push(
      "available memory fell below 8 GiB immediately before timing",
    );
    partialState.preflight = resourceEvidence;
    throw new Error(
      "available memory fell below the required 8 GiB before timing began",
    );
  }
  const contentTypes = new Map([
    [".css", "text/css"],
    [".html", "text/html"],
    [".js", "text/javascript"],
    [".json", "application/json"],
    [".svg", "image/svg+xml"],
    [".webp", "image/webp"],
  ]);
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    if (url.pathname.endsWith("/favicon.ico")) {
      response.writeHead(204).end();
      return;
    }
    const [base, profile, mode, ...parts] = url.pathname
      .split("/")
      .filter(Boolean);
    const root =
      base === "arcshape-qualification"
        ? activeRoots.get(`${profile}/${mode}`)
        : null;
    if (!root) {
      response.writeHead(404).end();
      return;
    }
    const file = resolve(
      root,
      decodeURIComponent(parts.join("/")) || "index.html",
    );
    if (file !== root && !file.startsWith(`${root}${sep}`)) {
      response.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(file);
      const path = relative(root, file).split(sep).join("/");
      if (/^reader\/units\/[a-f0-9]+\.js$/.test(path))
        unitRequests.push({ profile, mode, path });
      response
        .writeHead(200, {
          "Content-Type": `${contentTypes.get(extname(file)) ?? "application/octet-stream"}; charset=utf-8`,
          "Cache-Control": "no-store",
        })
        .end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  let baseUrl;

  async function treeReceipt(root) {
    const files = [];
    async function visit(directory) {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await visit(path);
        else if (entry.isFile()) {
          const bytes = await readFile(path);
          files.push({
            path: relative(root, path).split(sep).join("/"),
            bytes: bytes.length,
            sha256: sha256(bytes),
          });
        }
      }
    }
    await visit(root);
    files.sort((a, b) => a.path.localeCompare(b.path, "en"));
    return {
      files,
      totalBytes: files.reduce((total, file) => total + file.bytes, 0),
      sha256: sha256(Buffer.from(JSON.stringify(files))),
    };
  }

  async function buildMode(profile, mode) {
    const data = profiles[profile];
    const modeRoot = join(runRoot, `output-${profile}-${mode}`);
    await mkdir(modeRoot, { recursive: true });
    let manifest;
    if (mode === "snapshot") {
      const referencePath = data.folderReference?.path;
      assert.ok(
        referencePath,
        `${profile} folder reference must be generated before snapshot mode`,
      );
      const referenceBytes = await readFile(referencePath);
      const referenceSha256 = sha256(referenceBytes);
      const reference = JSON.parse(referenceBytes);
      assert.equal(reference.schema, "arcshape-ui-folder-reference/v1");
      assert.equal(reference.profile, profile);
      assert.deepEqual(
        reference.binding,
        {
          sourceRevision,
          sourceCliTree,
          expectedShellSha256,
          generatorSha256,
          probeSha256: scriptSha256,
          protocolSha256,
          packageArchiveSha256: packageEvidence.archive.sha256,
          seedManifestSha256: data.manifestSha256,
          scaffoldSha256: data.scaffold.sha256,
        },
        "folder reference identities differ from this snapshot block",
      );
      data.interactiveManifest = reference.interactiveManifest;
      data.interactiveSemanticManifest = reference.semanticManifest;
      data.candidates = reference.candidates;
      data.edgeInventory = reference.edgeInventory;
      data.folderReference = { path: referencePath, sha256: referenceSha256 };
      partialState.profiles[profile].folderReference = data.folderReference;
      await checkpoint("folder-reference-verified", data.folderReference);
    }
    if (mode === "folder") {
      const output = join(modeRoot, "reader");
      await runBuild(`${profile} interactive folder`, data.root, [
        "site",
        "build",
        "--format",
        "interactive",
        "--out",
        output,
      ]);
      manifest = JSON.parse(
        await readFile(join(output, "publication.json"), "utf8"),
      );
      data.interactiveManifest ??= manifest;
      assert.deepEqual(
        manifest,
        data.interactiveManifest,
        `${profile} folder build manifest changed between transports`,
      );
      data.edgeInventory = {
        authored: manifest.edges.filter((edge) => edge.authored === true)
          .length,
        total: manifest.edges.length,
      };
      data.candidates ??= capCandidates(manifest);
      const reference = {
        schema: "arcshape-ui-folder-reference/v1",
        profile,
        binding: {
          sourceRevision,
          sourceCliTree,
          expectedShellSha256,
          generatorSha256,
          probeSha256: scriptSha256,
          protocolSha256,
          packageArchiveSha256: packageEvidence.archive.sha256,
          seedManifestSha256: data.manifestSha256,
          scaffoldSha256: data.scaffold.sha256,
        },
        interactiveManifest: manifest,
        semanticManifest: Object.fromEntries(
          Object.entries(manifest).filter(([key]) => key !== "capability"),
        ),
        candidates: data.candidates,
        edgeInventory: data.edgeInventory,
      };
      const referenceBytes = Buffer.from(`${JSON.stringify(reference)}\n`);
      const referenceFile = join(runRoot, `folder-reference-${profile}.json`);
      const referenceTemporary = `${referenceFile}.tmp`;
      await writeFile(referenceTemporary, referenceBytes, { flag: "wx" });
      await rename(referenceTemporary, referenceFile);
      data.folderReference = {
        path: referenceFile,
        sha256: sha256(referenceBytes),
      };
      partialState.profiles[profile].folderReference = data.folderReference;
      await checkpoint("folder-reference-persisted", data.folderReference);
    } else {
      const output = join(modeRoot, "snapshot.html");
      await runBuild(`${profile} self-contained snapshot`, data.root, [
        "site",
        "build",
        "--format",
        "snapshot",
        "--out",
        output,
      ]);
      const html = await readFile(output, "utf8");
      const match = html.match(
        /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
      );
      assert.ok(match, `${profile} snapshot publication data missing`);
      manifest = JSON.parse(match[1]).publication;
      assert.ok(
        data.interactiveManifest,
        "build interactive mode first to establish exact graph parity",
      );
      data.snapshotSha256 = sha256(await readFile(output));
    }
    const expectedCapability =
      mode === "folder" ? "folder-interactive" : "self-contained";
    assert.equal(
      manifest.capability,
      expectedCapability,
      `${profile} ${mode} publication capability differs`,
    );
    const semanticManifest = { ...manifest };
    delete semanticManifest.capability;
    if (mode === "folder") {
      data.interactiveSemanticManifest ??= semanticManifest;
      assert.deepEqual(
        semanticManifest,
        data.interactiveSemanticManifest,
        `${profile} folder semantic manifest changed between transports`,
      );
    } else {
      assert.deepEqual(
        semanticManifest,
        data.interactiveSemanticManifest,
        `${profile} snapshot and folder semantic publication manifests differ`,
      );
    }
    data.outputMode = mode;
    data.outputRoot = modeRoot;
    data.outputManifest = manifest;
    data.outputReceiptBefore = await treeReceipt(modeRoot);
    await checkpoint("build-complete-output-receipt", {
      profile,
      mode,
      files: data.outputReceiptBefore.files.length,
      totalBytes: data.outputReceiptBefore.totalBytes,
      sha256: data.outputReceiptBefore.sha256,
    });
    activeRoots.set(`${profile}/${mode}`, modeRoot);
    return modeRoot;
  }

  for (const [profile, data] of Object.entries(profiles)) {
    data.stagedFixtureReceiptBefore = await treeReceipt(data.root);
    partialState.profiles[profile].stagedFixtureReceipt = {
      files: data.stagedFixtureReceiptBefore.files.length,
      totalBytes: data.stagedFixtureReceiptBefore.totalBytes,
      sha256: data.stagedFixtureReceiptBefore.sha256,
    };
  }

  partialState.browserRecords = browserRecords;
  partialState.readinessRecords = readinessRecords;
  partialState.interactionRecords = interactionRecords;
  partialState.transportRecords = transportRecords;
  const thresholds = { hover: 100, focus: 100, detail: 150 };
  const p95 = (values) =>
    [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
  const median = (values) =>
    [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
  const twoFrames = (page) =>
    page.evaluate(
      () =>
        new Promise((resolveFrames) =>
          requestAnimationFrame(() => requestAnimationFrame(resolveFrames)),
        ),
    );

  async function measure(
    page,
    metric,
    targetId,
    action,
    { sourceId = null, localId = targetId } = {},
  ) {
    await page.evaluate(
      ({ metric, targetId, sourceId, localId }) => {
        window.__arcshapeUiSample = new Promise((resolveSample) => {
          const eventName =
            metric === "hover"
              ? "pointerover"
              : metric === "focus"
                ? "keydown"
                : "click";
          let timeout;
          let frame = 0;
          let settled = false;
          let observedArrowRight = null;
          const finish = (result) => {
            if (settled) return;
            settled = true;
            if (frame) cancelAnimationFrame(frame);
            clearTimeout(timeout);
            document.removeEventListener(eventName, onEvent, true);
            resolveSample(result);
          };
          const onEvent = (event) => {
            const node = event.target.closest?.(".explorer-node");
            if (
              metric === "focus" &&
              event.key === "ArrowRight" &&
              observedArrowRight === null
            )
              observedArrowRight = {
                trusted: event.isTrusted,
                sourceNodeId: node?.dataset.id ?? null,
              };
            if (
              metric === "focus"
                ? event.key !== "ArrowRight" || node?.dataset.id !== sourceId
                : !node || node.dataset.id !== targetId
            )
              return;
            document.removeEventListener(eventName, onEvent, true);
            const startedAt = performance.now();
            const input =
              metric === "focus"
                ? "trusted-ArrowRight-from-tab-reached-node"
                : `${eventName}-to-render`;
            const ready = () => {
              const current = [
                ...document.querySelectorAll(".explorer-node"),
              ].find((item) => item.dataset.id === targetId);
              const detail = document.querySelector(".explorer-detail");
              const focusTargetVisible = () => {
                const nodeRect = current?.getBoundingClientRect();
                const svgRect = current
                  ?.closest("svg")
                  ?.getBoundingClientRect();
                const canvas = current?.closest(".explorer-canvas");
                const center = current?.closest(".explorer-center");
                const clientBounds = (element) => {
                  if (!element) return null;
                  const rect = element.getBoundingClientRect();
                  return {
                    left: rect.left + element.clientLeft,
                    top: rect.top + element.clientTop,
                    right: rect.left + element.clientLeft + element.clientWidth,
                    bottom: rect.top + element.clientTop + element.clientHeight,
                  };
                };
                const canvasBounds = clientBounds(canvas);
                const centerBounds = clientBounds(center);
                const visible =
                  nodeRect && svgRect && canvasBounds && centerBounds
                    ? {
                        left: Math.max(
                          0,
                          svgRect.left,
                          canvasBounds.left,
                          centerBounds.left,
                        ),
                        top: Math.max(
                          0,
                          svgRect.top,
                          canvasBounds.top,
                          centerBounds.top,
                        ),
                        right: Math.min(
                          innerWidth,
                          svgRect.right,
                          canvasBounds.right,
                          centerBounds.right,
                        ),
                        bottom: Math.min(
                          innerHeight,
                          svgRect.bottom,
                          canvasBounds.bottom,
                          centerBounds.bottom,
                        ),
                      }
                    : null;
                const contained = Boolean(
                  nodeRect &&
                  visible &&
                  nodeRect.left >= visible.left &&
                  nodeRect.top >= visible.top &&
                  nodeRect.right <= visible.right &&
                  nodeRect.bottom <= visible.bottom,
                );
                const hit = contained
                  ? document.elementFromPoint(
                      (nodeRect.left + nodeRect.right) / 2,
                      (nodeRect.top + nodeRect.bottom) / 2,
                    )
                  : null;
                return Boolean(contained && hit && current.contains(hit));
              };
              const complete =
                metric === "hover"
                  ? current?.classList.contains("is-preview")
                  : metric === "focus"
                    ? document.activeElement?.matches(".explorer-node") &&
                      document.activeElement.dataset.id === targetId &&
                      current?.classList.contains("is-preview") &&
                      Boolean(document.activeElement.querySelector("rect")) &&
                      getComputedStyle(
                        document.activeElement.querySelector("rect"),
                      ).strokeWidth === "3px" &&
                      focusTargetVisible()
                    : detail
                        ?.querySelector(".detail-id")
                        ?.textContent.trim() === targetId &&
                      detail
                        .querySelector(".detail-body .doc-body")
                        ?.textContent.includes(`record ${localId}`) &&
                      current?.classList.contains("is-selected") &&
                      document.querySelectorAll(".explorer-node").length ===
                        120 &&
                      document.querySelectorAll(".explorer-edge").length ===
                        300 &&
                      document.querySelectorAll(
                        ".explorer-edge:not(.is-hidden)",
                      ).length === 300 &&
                      new URLSearchParams(
                        location.hash.split("?")[1] ?? "",
                      ).get("relationships") === "all";
              if (settled) return;
              if (!complete) {
                frame = requestAnimationFrame(ready);
                return;
              }
              frame = requestAnimationFrame(() => {
                frame = requestAnimationFrame(() =>
                  finish({
                    status: "measured",
                    milliseconds: performance.now() - startedAt,
                    event: eventName,
                    input,
                    eventTrusted: event.isTrusted,
                  }),
                );
              });
            };
            frame = requestAnimationFrame(ready);
          };
          document.addEventListener(eventName, onEvent, true);
          timeout = setTimeout(() => {
            let timeoutObservation;
            if (metric === "focus") {
              const current = [
                ...document.querySelectorAll(".explorer-node"),
              ].find((item) => item.dataset.id === targetId);
              const active = document.activeElement;
              const activeIsExplorerNode = Boolean(
                active?.matches(".explorer-node"),
              );
              const activeNodeId = active?.dataset?.id ?? null;
              const previewClassPresent = Boolean(
                current?.classList.contains("is-preview"),
              );
              const activeRect = active?.querySelector("rect") ?? null;
              const strokeWidth = activeRect
                ? getComputedStyle(activeRect).strokeWidth
                : null;
              const nodeRect = current?.getBoundingClientRect() ?? null;
              const svgRect =
                current?.closest("svg")?.getBoundingClientRect() ?? null;
              const clientBounds = (element) => {
                if (!element) return null;
                const rect = element.getBoundingClientRect();
                return {
                  left: rect.left + element.clientLeft,
                  top: rect.top + element.clientTop,
                  right: rect.left + element.clientLeft + element.clientWidth,
                  bottom: rect.top + element.clientTop + element.clientHeight,
                };
              };
              const canvasBounds = clientBounds(
                current?.closest(".explorer-canvas"),
              );
              const centerBounds = clientBounds(
                current?.closest(".explorer-center"),
              );
              const visibleBounds =
                nodeRect && svgRect && canvasBounds && centerBounds
                  ? {
                      left: Math.max(
                        0,
                        svgRect.left,
                        canvasBounds.left,
                        centerBounds.left,
                      ),
                      top: Math.max(
                        0,
                        svgRect.top,
                        canvasBounds.top,
                        centerBounds.top,
                      ),
                      right: Math.min(
                        innerWidth,
                        svgRect.right,
                        canvasBounds.right,
                        centerBounds.right,
                      ),
                      bottom: Math.min(
                        innerHeight,
                        svgRect.bottom,
                        canvasBounds.bottom,
                        centerBounds.bottom,
                      ),
                    }
                  : null;
              const fullyContained = Boolean(
                nodeRect &&
                visibleBounds &&
                nodeRect.left >= visibleBounds.left &&
                nodeRect.top >= visibleBounds.top &&
                nodeRect.right <= visibleBounds.right &&
                nodeRect.bottom <= visibleBounds.bottom,
              );
              const hitTestPoint = nodeRect
                ? {
                    x: (nodeRect.left + nodeRect.right) / 2,
                    y: (nodeRect.top + nodeRect.bottom) / 2,
                  }
                : null;
              const hit =
                fullyContained && hitTestPoint
                  ? document.elementFromPoint(hitTestPoint.x, hitTestPoint.y)
                  : null;
              const hitNode = hit?.closest?.(".explorer-node") ?? null;
              const hitTestWithinTarget = Boolean(
                hit && current?.contains(hit),
              );
              const visibilityHitTest = {
                targetFound: Boolean(current),
                viewportBounds: {
                  left: 0,
                  top: 0,
                  right: innerWidth,
                  bottom: innerHeight,
                },
                nodeRect: nodeRect
                  ? {
                      left: nodeRect.left,
                      top: nodeRect.top,
                      right: nodeRect.right,
                      bottom: nodeRect.bottom,
                    }
                  : null,
                svgRect: svgRect
                  ? {
                      left: svgRect.left,
                      top: svgRect.top,
                      right: svgRect.right,
                      bottom: svgRect.bottom,
                    }
                  : null,
                canvasBounds,
                centerBounds,
                visibleBounds,
                fullyContained,
                hitTestPoint,
                hitNodeId: hitNode?.dataset?.id ?? null,
                hitTestWithinTarget,
              };
              timeoutObservation = {
                observationMoment: "timeout-callback",
                inputEvent: {
                  observed: observedArrowRight !== null,
                  trusted: observedArrowRight?.trusted ?? null,
                  key: "ArrowRight",
                  sourceNodeId: observedArrowRight?.sourceNodeId ?? null,
                  expectedSourceId: sourceId,
                  sourceMatched: observedArrowRight?.sourceNodeId === sourceId,
                },
                completion: {
                  observationMoment: "timeout-callback",
                  expectedTargetId: targetId,
                  activeNodeId,
                  activeIsExplorerNode,
                  previewClassPresent,
                  strokeWidth,
                  visibilityHitTest,
                  completionSatisfied: Boolean(
                    activeIsExplorerNode &&
                    activeNodeId === targetId &&
                    previewClassPresent &&
                    activeRect &&
                    strokeWidth === "3px" &&
                    fullyContained &&
                    hitTestWithinTarget,
                  ),
                },
              };
            }
            finish({
              status: "timeout",
              milliseconds: null,
              event: eventName,
              input:
                metric === "focus"
                  ? "trusted-ArrowRight-from-tab-reached-node"
                  : `${eventName}-to-render`,
              ...(timeoutObservation ? { timeoutObservation } : {}),
            });
          }, 5000);
          window.__arcshapeCancelUiSample = (reason) =>
            finish({
              status: "failed",
              milliseconds: null,
              event: eventName,
              reason,
            });
        });
      },
      { metric, targetId, sourceId, localId },
    );
    try {
      await action();
      return await page.evaluate(() => window.__arcshapeUiSample);
    } catch (error) {
      await page
        .evaluate(
          (message) =>
            window.__arcshapeCancelUiSample?.(`action error: ${message}`),
          error.message,
        )
        .catch(() => {});
      const result = await page
        .evaluate(() => window.__arcshapeUiSample)
        .catch(() => null);
      return {
        ...(result ?? {}),
        status: "failed",
        reason: error.message,
        actionError: error.message,
      };
    } finally {
      await page
        .evaluate(() => {
          delete window.__arcshapeCancelUiSample;
          delete window.__arcshapeUiSample;
        })
        .catch(() => {});
    }
  }

  async function nodeGeometry(page, id) {
    return page.evaluate((wantedId) => {
      const node = [...document.querySelectorAll(".explorer-node")].find(
        (item) => item.dataset.id === wantedId,
      );
      const rect = node?.getBoundingClientRect();
      const canvas = node?.closest(".explorer-canvas");
      const center = node?.closest(".explorer-center");
      const bounds = (element) => {
        const rect = element?.getBoundingClientRect();
        return rect
          ? {
              left: rect.left + element.clientLeft,
              top: rect.top + element.clientTop,
              right: rect.left + element.clientLeft + element.clientWidth,
              bottom: rect.top + element.clientTop + element.clientHeight,
            }
          : null;
      };
      const svgRect = node?.closest("svg")?.getBoundingClientRect();
      const canvasBounds = bounds(canvas);
      const centerBounds = bounds(center);
      const viewport = {
        left: 0,
        top: 0,
        right: innerWidth,
        bottom: innerHeight,
      };
      const visible =
        rect && svgRect && canvasBounds && centerBounds
          ? {
              left: Math.max(
                svgRect.left,
                canvasBounds.left,
                centerBounds.left,
                viewport.left,
              ),
              top: Math.max(
                svgRect.top,
                canvasBounds.top,
                centerBounds.top,
                viewport.top,
              ),
              right: Math.min(
                svgRect.right,
                canvasBounds.right,
                centerBounds.right,
                viewport.right,
              ),
              bottom: Math.min(
                svgRect.bottom,
                canvasBounds.bottom,
                centerBounds.bottom,
                viewport.bottom,
              ),
            }
          : null;
      const point =
        rect &&
        visible &&
        visible.right > visible.left &&
        visible.bottom > visible.top
          ? { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 }
          : null;
      const hit = point ? document.elementFromPoint(point.x, point.y) : null;
      const fullyVisible = Boolean(
        rect &&
        visible &&
        rect.left >= visible.left &&
        rect.top >= visible.top &&
        rect.right <= visible.right &&
        rect.bottom <= visible.bottom,
      );
      return {
        id: wantedId,
        bounds: rect
          ? {
              left: rect.left,
              top: rect.top,
              right: rect.right,
              bottom: rect.bottom,
            }
          : null,
        visible,
        point,
        hitNodeId: hit?.closest?.(".explorer-node")?.dataset.id ?? null,
        hitInsideTarget: Boolean(node && hit && node.contains(hit)),
        fullyVisible,
        scroll: {
          windowX: scrollX,
          windowY: scrollY,
          centerLeft: center?.scrollLeft ?? null,
          centerTop: center?.scrollTop ?? null,
          canvasLeft: canvas?.scrollLeft ?? null,
          canvasTop: canvas?.scrollTop ?? null,
        },
        eligible: Boolean(fullyVisible && node && point && node.contains(hit)),
      };
    }, id);
  }

  async function eligibleNode(page, ids, excluded = new Set()) {
    const checks = [];
    for (const id of [...ids].sort((a, b) => a.localeCompare(b, "en"))) {
      if (excluded.has(id)) continue;
      const geometry = await nodeGeometry(page, id);
      checks.push(geometry);
      if (geometry.eligible) return { id, geometry, checks };
    }
    return { id: null, geometry: null, checks };
  }

  async function qualifyPage(profile, browserType, viewport, transport) {
    const entry = {
      profile,
      mode: transport.mode,
      browser: browserType.name(),
      viewport,
      transport: transport.name,
      status: "unrun",
    };
    transportRecords.push(entry);
    updatePlannedCase(
      profile,
      transport.mode,
      entry.browser,
      transport.name,
      "running",
    );
    await checkpoint("case-launched", {
      profile,
      mode: transport.mode,
      browser: entry.browser,
      transport: transport.name,
    });
    let browser;
    let page;
    let cspViolations = [];
    let pageRequests = [];
    let pageResponses = [];
    let bodyRequestStart = unitRequests.length;
    let readPageHealth = () => ({
      pageErrors: [],
      consoleErrors: [],
      requestFailures: [],
      httpFailures: [],
      externalRequests: [],
    });
    entry.requests = pageRequests;
    entry.responses = pageResponses;
    entry.health = readPageHealth();
    try {
      browser = await browserType.launch({
        headless: true,
        args: browserType === chromium ? ["--no-sandbox"] : [],
      });
    } catch (error) {
      entry.status = "unrun";
      entry.reason = error.message;
      readinessRecords.push({
        profile,
        mode: transport.mode,
        browser: entry.browser,
        viewport,
        transport: transport.name,
        status: "failed",
        reason: `browser launch failed: ${error.message}`,
      });
      await checkpoint("readiness-failed", {
        profile,
        mode: transport.mode,
        browser: entry.browser,
        transport: transport.name,
        reason: error.message,
      });
      for (const metric of ["hover", "focus", "detail"]) {
        interactionRecords.push({
          profile,
          mode: transport.mode,
          browser: entry.browser,
          viewport,
          transport: transport.name,
          metric,
          targetMs: thresholds[metric],
          status: "unrun",
          reason: error.message,
          warmups: Array.from({ length: 5 }, (_, index) => ({
            status: "unrun",
            index,
            reason: error.message,
          })),
          rawSamples: Array.from({ length: 100 }, (_, index) => ({
            status: "unrun",
            index,
            reason: error.message,
          })),
        });
        updatePlannedCase(
          profile,
          transport.mode,
          entry.browser,
          transport.name,
        );
        await checkpoint("metric-complete", {
          profile,
          mode: transport.mode,
          browser: entry.browser,
          transport: transport.name,
          metric,
          status: "unrun",
          reason: error.message,
        });
      }
      entry.status = "failed";
      updatePlannedCase(
        profile,
        transport.mode,
        entry.browser,
        transport.name,
        entry.status,
      );
      await checkpoint("case-finalized", {
        profile,
        mode: transport.mode,
        browser: entry.browser,
        transport: transport.name,
        status: entry.status,
      });
      return;
    }
    entry.browserVersion = browser.version();
    browserRecords.push({ name: entry.browser, version: entry.browserVersion });
    try {
      page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      pageRequests = [];
      pageResponses = [];
      const pageErrors = [];
      const consoleErrors = [];
      const requestFailures = [];
      cspViolations = [];
      const blockedExternalRequests = [];
      bodyRequestStart = unitRequests.length;
      page.on("request", (request) => pageRequests.push(request.url()));
      const allowedOrigin =
        transport.kind === "http" ? new URL(transport.url).origin : null;
      await page.route(/^https?:\/\//, async (route) => {
        const requestUrl = route.request().url();
        if (allowedOrigin && new URL(requestUrl).origin === allowedOrigin)
          await route.continue();
        else {
          blockedExternalRequests.push(requestUrl);
          await route.abort();
        }
      });
      page.on("response", (response) =>
        pageResponses.push({ url: response.url(), status: response.status() }),
      );
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });
      page.on("requestfailed", (request) =>
        requestFailures.push({
          url: request.url(),
          error: request.failure()?.errorText ?? "unknown",
        }),
      );
      const pageHealth = () => ({
        pageErrors,
        consoleErrors,
        requestFailures,
        httpFailures: pageResponses.filter(
          (response) =>
            response.status >= 400 && !response.url.endsWith("/favicon.ico"),
        ),
        externalRequests: [
          ...blockedExternalRequests,
          ...pageRequests.filter((requestUrl) => {
            if (!/^https?:/.test(requestUrl)) return false;
            return (
              !allowedOrigin || new URL(requestUrl).origin !== allowedOrigin
            );
          }),
        ],
        cspViolations,
      });
      entry.requests = pageRequests;
      entry.responses = pageResponses;
      readPageHealth = pageHealth;
      await page.addInitScript(() => {
        window.__arcshapeCspViolations = [];
        document.addEventListener("securitypolicyviolation", (event) =>
          window.__arcshapeCspViolations.push({
            directive: event.violatedDirective,
            blockedURI: event.blockedURI,
            sourceFile: event.sourceFile,
            lineNumber: event.lineNumber,
          }),
        );
        window.__arcshapeReadiness = new Promise(
          (resolveReady, rejectReady) => {
            const deadline = performance.now() + 10000;
            const inspect = () => {
              if (
                document.querySelector(".explorer-workspace") &&
                document.querySelector(".explorer-node") &&
                document.querySelector(".explorer-center .explorer-canvas") &&
                document.querySelector('[aria-label="Layout"]')
              ) {
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => resolveReady(performance.now())),
                );
              } else if (performance.now() > deadline)
                rejectReady(new Error("in-page UI readiness timed out"));
              else requestAnimationFrame(inspect);
            };
            requestAnimationFrame(inspect);
          },
        );
      });
      await page.goto(transport.url, { waitUntil: "domcontentloaded" });
      const readinessMark = await page.evaluate(
        () => window.__arcshapeReadiness,
      );
      cspViolations.push(
        ...(await page.evaluate(() => window.__arcshapeCspViolations)),
      );
      const readyMs = readinessMark;
      const readyLimit = profile === "S" ? 1500 : 3000;
      const readiness = {
        profile,
        mode: transport.mode,
        browser: entry.browser,
        browserVersion: entry.browserVersion,
        viewport,
        transport: transport.name,
        milliseconds: readyMs,
        observation:
          "one navigation-start to workspace, graph node, center canvas, and Layout control attached, settled through two animation frames; readiness is one observation per case, not a p95",
        targetMs: readyLimit,
        status: readyMs <= readyLimit ? "pass" : "failed",
      };
      readinessRecords.push(readiness);
      await checkpoint("readiness-complete", {
        profile,
        mode: transport.mode,
        browser: entry.browser,
        transport: transport.name,
        status: readiness.status,
        milliseconds: readyMs,
        targetMs: readyLimit,
      });

      const data = profiles[profile];
      let cap = null;
      const capAttempts = [];
      entry.capAttempts = capAttempts;
      for (const candidate of data.candidates) {
        await page.evaluate((id) => {
          location.hash =
            window.arcshapePublication.artifactRoute(id) +
            "?relationships=all&a=light";
        }, candidate.id);
        await page.waitForFunction(
          (id) =>
            document.querySelector(".explorer-node.is-selected")?.dataset.id ===
            id,
          candidate.id,
          { timeout: 5000 },
        );
        await page.getByRole("button", { name: "Expand neighborhood" }).click();
        await page.waitForFunction(
          (id) =>
            document.querySelector(".explorer-node.is-selected")?.dataset.id ===
              id &&
            [...document.querySelectorAll("button")].some(
              (button) => button.textContent.trim() === "Show one hop",
            ),
          candidate.id,
          { timeout: 5000 },
        );
        const stateExpanded = await page.evaluate(
          () =>
            new URLSearchParams(location.hash.split("?")[1] ?? "").get(
              "expanded",
            ) === "1",
        );
        assert.equal(
          stateExpanded,
          true,
          "Expand neighborhood must set expanded=1 in actual shell state",
        );
        const observed = await page.evaluate(() => ({
          nodeIds: [...document.querySelectorAll(".explorer-node")].map(
            (node) => node.dataset.id,
          ),
          edgeCount: document.querySelectorAll(".explorer-edge").length,
          visibleEdgeCount: document.querySelectorAll(
            ".explorer-edge:not(.is-hidden)",
          ).length,
          nodeCount: document.querySelectorAll(".explorer-node").length,
          relationships: new URLSearchParams(
            location.hash.split("?")[1] ?? "",
          ).get("relationships"),
        }));
        const exactCap =
          observed.nodeCount === 120 &&
          observed.edgeCount === 300 &&
          observed.visibleEdgeCount === 300 &&
          observed.relationships === "all";
        const attempt = {
          centerId: candidate.id,
          predictedEdges: candidate.predictedEdges,
          observed,
          exactCap,
          focusTargetId: null,
          focusTargetGeometry: null,
          status: exactCap ? "cap-observed" : "cap-mismatch",
        };
        capAttempts.push(attempt);
        if (exactCap) {
          await twoFrames(page);
          const focusTargetId = await page.evaluate((centerId) => {
            const nodes = [...document.querySelectorAll(".explorer-node")];
            const index = nodes.findIndex(
              (node) => node.dataset.id === centerId,
            );
            return index >= 0
              ? (nodes[(index + 1) % nodes.length]?.dataset.id ?? null)
              : null;
          }, candidate.id);
          const focusTargetGeometry =
            focusTargetId && focusTargetId !== candidate.id
              ? await nodeGeometry(page, focusTargetId)
              : null;
          Object.assign(attempt, {
            focusTargetId,
            focusTargetGeometry,
            status:
              focusTargetId && focusTargetId !== candidate.id
                ? "cap-and-arrow-destination-observed"
                : "cap-without-arrow-destination",
          });
          if (focusTargetId && focusTargetId !== candidate.id) {
            cap = {
              centerId: candidate.id,
              focusTargetId,
              focusTargetGeometry,
              ...observed,
            };
            break;
          }
        }
      }
      entry.cap = cap;
      if (!cap) {
        const observedAnyExactCap = capAttempts.some(
          (attempt) => attempt.exactCap,
        );
        const reason = observedAnyExactCap
          ? "an exact 120/300 center was rendered but no ArrowRight destination was present"
          : "no candidate center rendered exactly 120 nodes and 300 visible edges";
        for (const metric of ["hover", "focus", "detail"]) {
          interactionRecords.push({
            profile,
            browser: entry.browser,
            browserVersion: entry.browserVersion,
            viewport,
            transport: transport.name,
            mode: transport.mode,
            metric,
            targetMs: thresholds[metric],
            readinessStatus: readiness.status,
            warmups: [],
            rawSamples: [],
            status: "ineligible",
            ineligibility: {
              reason,
              candidateCenters: data.candidates,
              capAttempts,
            },
            seedManifestSha256: data.manifestSha256,
          });
          updatePlannedCase(
            profile,
            transport.mode,
            entry.browser,
            transport.name,
          );
          await checkpoint("metric-complete", {
            profile,
            mode: transport.mode,
            browser: entry.browser,
            transport: transport.name,
            metric,
            status: "ineligible",
            reason,
          });
        }
        entry.health = pageHealth();
        entry.status =
          readiness.status !== "pass" ||
          Object.values(entry.health).some((items) => items.length > 0)
            ? "failed"
            : "ineligible";
        entry.reason = observedAnyExactCap
          ? "exact cap rendered but no ArrowRight destination was present"
          : data.candidates.length
            ? "unchanged manifest did not render exactly 120 nodes and 300 visible edges"
            : "unchanged manifest has no two-hop center reaching the 120/300 cap";
        return;
      }
      assert.ok(
        cap.nodeIds.every((id) =>
          data.interactiveManifest.nodes.some((node) => node.id === id),
        ),
      );
      const hidden = {
        nodes: data.interactiveManifest.nodes.length - cap.nodeCount,
        edges: data.interactiveManifest.edges.length - cap.edgeCount,
      };
      entry.cap.hidden = hidden;
      const ids = cap.nodeIds;
      const localIdFor = (id) => {
        const localId = data.interactiveManifest.nodes.find(
          (node) => node.id === id,
        )?.localId;
        assert.ok(localId, `publication node lacks a local metadata ID: ${id}`);
        return localId;
      };
      const waitForLoadedDetail = async (id) =>
        page.waitForFunction(
          ({ wantedId, localId }) =>
            document
              .querySelector(".explorer-detail .detail-id")
              ?.textContent.trim() === wantedId &&
            document
              .querySelector(".explorer-detail .detail-body .doc-body")
              ?.textContent.includes(`record ${localId}`),
          { wantedId: id, localId: localIdFor(id) },
          { timeout: 10000 },
        );
      const restoreCenter = async (centerId) => {
        await page.evaluate((id) => {
          location.hash =
            window.arcshapePublication.artifactRoute(id) +
            "?expanded=1&relationships=all&a=light";
        }, centerId);
        await page.waitForFunction(
          (id) =>
            document.querySelectorAll(".explorer-node").length === 120 &&
            document.querySelectorAll(".explorer-edge").length === 300 &&
            document.querySelectorAll(".explorer-edge:not(.is-hidden)")
              .length === 300 &&
            document.querySelector(".explorer-node.is-selected")?.dataset.id ===
              id &&
            new URLSearchParams(location.hash.split("?")[1] ?? "").get(
              "relationships",
            ) === "all" &&
            [...document.querySelectorAll("button")].some(
              (button) => button.textContent.trim() === "Show one hop",
            ),
          centerId,
          { timeout: 5000 },
        );
        await waitForLoadedDetail(centerId);
        await twoFrames(page);
        const state = await graphState(page);
        assert.ok(
          capHasRequiredGraph(state, centerId),
          `restored graph cap mismatch: ${JSON.stringify(state)}`,
        );
      };
      let detailTargetId = null;
      let detailTargetNodeIds = null;
      let detailTargetGeometry = null;
      const detailGeometryCandidates = [];
      const scrollState = async () =>
        page.evaluate(() => {
          const canvas = document.querySelector(".explorer-canvas");
          const center = document.querySelector(".explorer-center");
          return {
            windowX: scrollX,
            windowY: scrollY,
            centerLeft: center?.scrollLeft ?? null,
            centerTop: center?.scrollTop ?? null,
            canvasLeft: canvas?.scrollLeft ?? null,
            canvasTop: canvas?.scrollTop ?? null,
          };
        });
      let detailTargetQualificationPhase = null;
      const qualifyDetailTarget = async () => {
        detailTargetId = null;
        detailTargetNodeIds = null;
        detailTargetGeometry = null;
        detailGeometryCandidates.length = 0;
        for (const candidateId of [...ids].sort((a, b) =>
          a.localeCompare(b, "en"),
        )) {
          if (candidateId === cap.centerId) continue;
          await restoreCenter(cap.centerId);
          const beforeState = await graphState(page);
          if (!capHasRequiredGraph(beforeState, cap.centerId)) continue;
          const geometryBefore = await nodeGeometry(page, candidateId);
          if (!geometryBefore.eligible) {
            detailGeometryCandidates.push({
              id: candidateId,
              status: "ineligible",
              phase: "center-before-trial",
              geometry: geometryBefore,
            });
            continue;
          }
          const scrollBeforeClick = await scrollState();
          try {
            const clickGeometry = await nodeGeometry(page, candidateId);
            if (
              !clickGeometry.eligible ||
              JSON.stringify(clickGeometry.scroll) !==
                JSON.stringify(scrollBeforeClick)
            ) {
              detailGeometryCandidates.push({
                id: candidateId,
                status: "ineligible",
                reason:
                  "pointer target changed or is no longer visible before coordinate click",
                geometryBefore,
                clickGeometry,
                scrollBeforeClick,
              });
              continue;
            }
            await page.mouse.click(
              clickGeometry.point.x,
              clickGeometry.point.y,
            );
            await page.waitForFunction(
              (id) =>
                document.querySelector(".explorer-node.is-selected")?.dataset
                  .id === id,
              candidateId,
              { timeout: 5000 },
            );
            await waitForLoadedDetail(candidateId);
            const selectedState = await graphState(page);
            const selectedIds = await page
              .locator(".explorer-node")
              .evaluateAll((nodes) => nodes.map((node) => node.dataset.id));
            const selectedGeometry = await nodeGeometry(page, candidateId);
            const selectedScroll = await scrollState();
            const capPreserved =
              capHasRequiredGraph(selectedState, candidateId) &&
              selectedIds.every((id) =>
                data.interactiveManifest.nodes.some((node) => node.id === id),
              );
            await restoreCenter(cap.centerId);
            const returnState = await graphState(page);
            const returnGeometry = await nodeGeometry(page, candidateId);
            const returnScroll = await scrollState();
            const candidateRecord = {
              id: candidateId,
              status:
                capPreserved &&
                capHasRequiredGraph(returnState, cap.centerId) &&
                returnGeometry.eligible
                  ? "eligible"
                  : "ineligible",
              input: "trusted-coordinate-mouse-click",
              inputPoint: clickGeometry.point,
              geometryBefore,
              geometryWhenSelected: selectedGeometry,
              selectedScroll,
              geometryAfterReturnToCenter: returnGeometry,
              returnScroll,
              selectedIds,
              selectedState,
              returnState,
              capPreserved,
            };
            detailGeometryCandidates.push(candidateRecord);
            if (candidateRecord.status === "eligible") {
              detailTargetId = candidateId;
              detailTargetNodeIds = selectedIds;
              detailTargetGeometry = candidateRecord;
              break;
            }
          } catch (error) {
            detailGeometryCandidates.push({
              id: candidateId,
              status: "failed",
              reason: error.message,
              geometryBefore,
              scrollBeforeClick,
              scrollAfterFailure: await scrollState(),
            });
            await restoreCenter(cap.centerId).catch(() => {});
          }
        }
        await restoreCenter(cap.centerId);
        entry.detailTargetQualification = detailTargetGeometry;
        entry.detailTargetGeometryCandidates = detailGeometryCandidates;
      };
      const metricSetup = {};
      const screenshotRoot = join(
        runRoot,
        "screenshots",
        profile,
        transport.mode,
        entry.browser,
        transport.name,
      );
      await mkdir(screenshotRoot, { recursive: true });
      const focusPath = async () => {
        await page.getByRole("combobox", { name: "Layout" }).focus();
        const cameraControlLabels = await page
          .locator(".explorer-camera-controls button:not(:disabled)")
          .evaluateAll((buttons) =>
            buttons.map((button) => button.getAttribute("aria-label")),
          );
        entry.focusCameraControls = cameraControlLabels;
        if (cameraControlLabels.length > 0)
          assert.deepEqual(
            cameraControlLabels,
            [
              "Zoom out",
              "Zoom in",
              "Fit visible graph",
              "Fit selection",
              "Reset camera",
            ],
            "enabled camera controls changed before the natural Tab path",
          );
        const path = [];
        let nextCameraControl = 0;
        const tabPressLimit = 5 + cameraControlLabels.length;
        for (let index = 0; index < tabPressLimit; index += 1) {
          await page.keyboard.press("Tab");
          await twoFrames(page);
          const active = await page.evaluate(() => {
            const element = document.activeElement;
            return {
              tag: element?.tagName ?? null,
              role: element?.getAttribute("role") ?? null,
              label:
                element?.getAttribute("aria-label") ??
                element?.textContent?.trim().slice(0, 40) ??
                null,
              nodeId: element?.dataset?.id ?? null,
              isExplorerNode: Boolean(element?.matches?.(".explorer-node")),
              cameraControlLabel: element?.matches?.(
                ".explorer-camera-controls button:not(:disabled)",
              )
                ? element.getAttribute("aria-label")
                : null,
              classes: element?.getAttribute("class") ?? null,
            };
          });
          path.push(active);
          if (active.nodeId) {
            assert.equal(
              nextCameraControl,
              cameraControlLabels.length,
              "natural Tab reached a graph node before traversing enabled camera controls",
            );
            assert.equal(
              active.isExplorerNode,
              true,
              "natural Tab reached an element with a node ID that is not itself a graph node",
            );
            assert.equal(
              active.nodeId,
              cap.centerId,
              "natural Layout Tab path did not focus the selected graph center",
            );
            return path;
          }
          if (cameraControlLabels.length === 0) continue;
          assert.equal(
            active.cameraControlLabel,
            cameraControlLabels[nextCameraControl],
            "natural Layout Tab path stopped or changed order before the selected graph node",
          );
          nextCameraControl += 1;
        }
        throw new Error(
          "browser did not reach the selected graph node through the recorded natural Tab path",
        );
      };
      await restoreCenter(cap.centerId);
      const screenshotPath = join(screenshotRoot, "capped-overview.png");
      await page.screenshot({ path: screenshotPath });
      entry.screenshot = {
        path: screenshotPath,
        sha256: sha256(await readFile(screenshotPath)),
      };
      let initialFocusPath = null;
      for (const metric of ["hover", "focus", "detail"]) {
        const samples = [];
        let targetId = null;
        let targetGeometry = null;
        let ineligibility = null;
        let focusEntryPath = null;
        let focusTabScrollBefore = null;
        let focusTabScrollAfter = null;
        try {
          if (metric === "hover") {
            const choice = await eligibleNode(
              page,
              ids,
              new Set([cap.centerId]),
            );
            targetId = choice.id;
            targetGeometry = choice.geometry;
            if (!targetId)
              ineligibility = {
                reason:
                  "no noncenter graph node is wholly visible in viewport, center, canvas and SVG and hit-tests to itself",
                geometryChecks: choice.checks,
              };
          } else if (metric === "focus") {
            initialFocusPath = await focusPath();
            const initialFocusSource = await nodeGeometry(page, cap.centerId);
            const initialFocusTarget = await nodeGeometry(
              page,
              cap.focusTargetId,
            );
            assert.ok(
              initialFocusSource.eligible,
              "selected graph source is not fully visible and hit-testable after natural Layout Tab entry",
            );
            assert.ok(
              initialFocusTarget.bounds,
              "ArrowRight destination is not rendered before keyboard input",
            );
            assert.deepEqual(await graphState(page), {
              nodeCount: 120,
              edgeCount: 300,
              visibleEdgeCount: 300,
              centerId: cap.centerId,
              relationships: "all",
            });
            entry.keyboardTabPath = initialFocusPath;
            entry.focusArrow = {
              sourceId: cap.centerId,
              sourceGeometryAfterNaturalTab: initialFocusSource,
              destinationId: cap.focusTargetId,
              destinationGeometryBeforeInput: initialFocusTarget,
              input:
                "trusted ArrowRight after natural Layout Tab entry; product focus reveal and scrolling are inside the measured interval",
            };
            targetId = cap.focusTargetId;
            targetGeometry = cap.focusTargetGeometry;
            focusEntryPath = initialFocusPath;
            if (
              !targetId ||
              targetId === cap.centerId ||
              !targetGeometry?.bounds
            )
              ineligibility = {
                reason:
                  "no rendered deterministic noncenter ArrowRight destination",
                targetId,
                targetGeometry,
              };
          } else {
            detailTargetQualificationPhase =
              "after-focus-before-detail-sampling";
            entry.detailTargetQualificationPhase =
              detailTargetQualificationPhase;
            entry.detailTargetGeometryCandidates = detailGeometryCandidates;
            await qualifyDetailTarget();
            if (!detailTargetId)
              ineligibility = {
                reason:
                  "no fully visible noncenter click target preserved the 120/300 cap",
                geometryCandidates: detailGeometryCandidates,
              };
            else {
              targetId = detailTargetId;
              targetGeometry = await nodeGeometry(page, detailTargetId);
              if (!targetGeometry.eligible)
                ineligibility = {
                  reason:
                    "detail target is not wholly visible/hit-testable after restoring center",
                  geometry: targetGeometry,
                };
            }
          }
          if (ineligibility) {
            interactionRecords.push({
              profile,
              mode: transport.mode,
              browser: entry.browser,
              browserVersion: entry.browserVersion,
              viewport,
              transport: transport.name,
              metric,
              targetMs: thresholds[metric],
              readinessStatus: readiness.status,
              warmups: [],
              rawSamples: [],
              status: "ineligible",
              ineligibility,
              detailTargetQualificationPhase:
                metric === "detail" ? detailTargetQualificationPhase : null,
              cap: {
                nodes: cap.nodeCount,
                edges: cap.edgeCount,
                visibleEdges: cap.visibleEdgeCount,
                centerId: cap.centerId,
              },
              seedManifestSha256: data.manifestSha256,
            });
            metricSetup[metric] = ineligibility;
            updatePlannedCase(
              profile,
              transport.mode,
              entry.browser,
              transport.name,
            );
            await checkpoint("metric-complete", {
              profile,
              mode: transport.mode,
              browser: entry.browser,
              transport: transport.name,
              metric,
              status: "ineligible",
              reason: ineligibility.reason,
            });
            continue;
          }
          for (let index = 0; index < 105; index += 1) {
            await restoreCenter(cap.centerId);
            const graphBefore = await graphState(page);
            if (!capHasRequiredGraph(graphBefore, cap.centerId))
              throw new Error(
                `graph cap changed before ${metric}: ${JSON.stringify(graphBefore)}`,
              );
            let geometryBefore = await nodeGeometry(page, targetId);
            if (metric !== "focus" && !geometryBefore.eligible)
              throw new Error(
                `${metric} pointer target clipped or not hit-testable before input: ${JSON.stringify(geometryBefore)}`,
              );
            let scrollBefore = await scrollState();
            let sourceGeometryBefore = null;
            if (metric === "hover") {
              await page.mouse.move(4, 4);
              geometryBefore = await nodeGeometry(page, targetId);
              if (!geometryBefore.eligible)
                throw new Error(
                  `hover pointer target became clipped or missed after pointer reset: ${JSON.stringify(geometryBefore)}`,
                );
              scrollBefore = await scrollState();
            } else if (metric === "detail") {
              const clickGeometry = await nodeGeometry(page, targetId);
              if (!clickGeometry.eligible)
                throw new Error(
                  `detail pointer target became clipped before coordinate input: ${JSON.stringify(clickGeometry)}`,
                );
              geometryBefore = clickGeometry;
              scrollBefore = await scrollState();
            } else {
              focusTabScrollBefore = await scrollState();
              const path = await focusPath();
              focusTabScrollAfter = await scrollState();
              if (JSON.stringify(path) !== JSON.stringify(initialFocusPath))
                throw new Error(
                  `browser Tab predecessor path changed: ${JSON.stringify(path)}`,
                );
              const active = await page.evaluate(
                () => document.activeElement?.dataset?.id ?? null,
              );
              if (active !== cap.centerId)
                throw new Error(
                  `natural Tab path did not focus center before ArrowRight: ${active}`,
                );
              focusEntryPath = path;
              sourceGeometryBefore = await nodeGeometry(page, cap.centerId);
              if (!sourceGeometryBefore.eligible)
                throw new Error(
                  `ArrowRight source center is not fully visible after natural Layout Tab entry: ${JSON.stringify(sourceGeometryBefore)}`,
                );
              geometryBefore = await nodeGeometry(page, targetId);
              scrollBefore = await scrollState();
            }
            const inputPoint = metric === "focus" ? null : geometryBefore.point;
            const sourceId = metric === "focus" ? cap.centerId : null;
            const result = await measure(
              page,
              metric,
              targetId,
              async () => {
                if (metric === "hover")
                  await page.mouse.move(inputPoint.x, inputPoint.y);
                else if (metric === "focus")
                  await page.keyboard.press("ArrowRight");
                else await page.mouse.click(inputPoint.x, inputPoint.y);
              },
              {
                sourceId,
                localId: metric === "detail" ? localIdFor(targetId) : targetId,
              },
            );
            await twoFrames(page);
            const graphAfter = await graphState(page);
            const expectedCenter =
              metric === "detail" ? targetId : cap.centerId;
            const graphValidAfter = capHasRequiredGraph(
              graphAfter,
              expectedCenter,
            );
            const scrollAfter = await scrollState();
            const geometryAfter = await nodeGeometry(page, targetId);
            const focusAfter =
              metric === "focus"
                ? await page.evaluate(() => ({
                    id: document.activeElement?.dataset?.id ?? null,
                    isExplorerNode: Boolean(
                      document.activeElement?.matches?.(".explorer-node"),
                    ),
                    stroke: getComputedStyle(
                      document.activeElement?.querySelector("rect") ??
                        document.body,
                    ).strokeWidth,
                  }))
                : null;
            const scrollValid =
              metric === "detail" ||
              metric === "focus" ||
              JSON.stringify(scrollBefore) === JSON.stringify(scrollAfter);
            const sampleValid =
              result.status === "measured" &&
              result.eventTrusted === true &&
              graphValidAfter &&
              geometryAfter.eligible &&
              scrollValid &&
              (metric !== "focus" ||
                (focusAfter?.isExplorerNode === true &&
                  focusAfter.id === targetId &&
                  focusAfter.stroke === "3px"));
            const sample = {
              ...result,
              index,
              warmup: index < 5,
              targetId,
              sourceId,
              sourceGeometryBefore,
              geometryBefore,
              inputPoint,
              geometryAfter,
              focusAfter,
              focusEntryPath,
              focusTabScrollBefore,
              focusTabScrollAfter,
              scrollBefore,
              scrollAfter,
              scrollValid,
              graphBefore,
              graphAfter,
              graphValidAfter,
              sampleValid,
            };
            samples.push(sample);
            if (!sampleValid) break;
            if (metric === "focus") {
              await page.keyboard.press("ArrowLeft");
              await twoFrames(page);
              const resetId = await page.evaluate(
                () => document.activeElement?.dataset?.id ?? null,
              );
              if (resetId !== cap.centerId) {
                samples[samples.length - 1].sampleValid = false;
                samples[samples.length - 1].resetFailure = {
                  resetId,
                  expected: cap.centerId,
                };
                break;
              }
            }
          }
        } catch (error) {
          metricSetup[metric] = {
            reason: error.message,
            cleanup:
              "attempted input rows remain in rawSamples; remaining slots are retained as unrun rather than omitted",
          };
          samples.push({
            status: "failed",
            reason: error.message,
            sampleIndex: samples.length,
          });
        } finally {
          await page
            .evaluate(() =>
              window.__arcshapeCancelUiSample?.("metric finalized"),
            )
            .catch(() => {});
          await page
            .evaluate(() => {
              delete window.__arcshapeCancelUiSample;
              delete window.__arcshapeUiSample;
            })
            .catch(() => {});
        }
        while (samples.length < 105)
          samples.push({
            status: "unrun",
            reason:
              metricSetup[metric]?.reason ??
              "an earlier sample failed; remaining inputs were not attempted",
            sampleIndex: samples.length,
          });
        const warmups = samples.slice(0, 5);
        const rawSamples = samples.slice(5);
        const timing = rawSamples
          .filter((sample) => sample.status === "measured")
          .map((sample) => sample.milliseconds);
        const complete =
          warmups.length === 5 &&
          rawSamples.length === 100 &&
          samples.length === 105 &&
          samples.every((sample) => sample.sampleValid === true);
        const targetMs = thresholds[metric];
        const p95Ms = timing.length === 100 ? p95(timing) : null;
        const status = !complete
          ? samples.some((sample) => sample.status === "ineligible")
            ? "ineligible"
            : "failed"
          : readiness.status !== "pass"
            ? "failed"
            : p95Ms <= targetMs
              ? "pass"
              : "failed";
        interactionRecords.push({
          profile,
          mode: transport.mode,
          browser: entry.browser,
          browserVersion: entry.browserVersion,
          viewport,
          transport: transport.name,
          metric,
          operation:
            metric === "focus"
              ? "trusted ArrowRight after natural Layout Tab entry; source reset with trusted ArrowLeft outside the measured interval"
              : metric,
          targetMs,
          readinessStatus: readiness.status,
          warmups,
          rawSamples,
          medianMs: timing.length ? median(timing) : null,
          p95Ms,
          maxMs: timing.length === 100 ? Math.max(...timing) : null,
          status,
          targetId,
          targetGeometry,
          focusEntryPath,
          cap: {
            nodes: cap.nodeCount,
            edges: cap.edgeCount,
            visibleEdges: cap.visibleEdgeCount,
            nodeIds: cap.nodeIds,
            hidden,
            centerId: cap.centerId,
            detailTargetId,
            detailTargetNodeIds,
          },
          detailTargetQualification: detailTargetGeometry,
          detailTargetQualificationPhase:
            metric === "detail" ? detailTargetQualificationPhase : null,
          totalRequests: pageRequests.length,
          bodyRequests: unitRequests
            .slice(bodyRequestStart)
            .filter(
              (request) =>
                request.profile === profile && request.mode === transport.mode,
            ).length,
          seedManifestSha256: data.manifestSha256,
          screenshot: entry.screenshot,
        });
        if (status !== "pass")
          metricSetup[metric] ??= {
            reason: `metric status ${status}`,
            attemptedSamples: samples.length,
          };
        updatePlannedCase(
          profile,
          transport.mode,
          entry.browser,
          transport.name,
        );
        await checkpoint("metric-complete", {
          profile,
          mode: transport.mode,
          browser: entry.browser,
          transport: transport.name,
          metric,
          status,
          samples: samples.length,
          p95Ms,
          targetMs,
        });
      }
      entry.metricSetup = metricSetup;
      cspViolations.splice(
        0,
        cspViolations.length,
        ...(await page
          .evaluate(() => window.__arcshapeCspViolations)
          .catch(() => [])),
      );
      entry.health = pageHealth();
      const unhealthy = Object.values(entry.health).some(
        (items) => items.length > 0,
      );
      if (unhealthy)
        for (const record of interactionRecords.filter(
          (item) =>
            item.profile === profile &&
            item.mode === transport.mode &&
            item.browser === entry.browser &&
            item.transport === transport.name,
        )) {
          record.health = entry.health;
          record.status = "failed";
        }
      const caseMetrics = interactionRecords.filter(
        (record) =>
          record.profile === profile &&
          record.mode === transport.mode &&
          record.browser === entry.browser &&
          record.transport === transport.name,
      );
      entry.status =
        readiness.status !== "pass" ||
        unhealthy ||
        caseMetrics.some((record) => record.status === "failed")
          ? "failed"
          : caseMetrics.some((record) => record.status === "ineligible")
            ? "ineligible"
            : "pass";
      entry.totalRequests = pageRequests.length;
      entry.requests = pageRequests;
      entry.responses = pageResponses;
      entry.bodyRequests = unitRequests
        .slice(bodyRequestStart)
        .filter((request) => request.profile === profile).length;
    } catch (error) {
      entry.status = "failed";
      entry.reason = error.message;
      entry.health = readPageHealth();
    } finally {
      entry.requests = pageRequests;
      entry.responses = pageResponses;
      if (page)
        cspViolations.splice(
          0,
          cspViolations.length,
          ...(await page
            .evaluate(() => window.__arcshapeCspViolations)
            .catch(() => [])),
        );
      entry.health = readPageHealth();
      entry.totalRequests = pageRequests.length;
      entry.bodyRequests = unitRequests
        .slice(bodyRequestStart)
        .filter((request) => request.profile === profile).length;
      if (
        !readinessRecords.some(
          (record) =>
            record.profile === profile &&
            record.mode === transport.mode &&
            record.browser === entry.browser &&
            record.transport === transport.name,
        )
      )
        readinessRecords.push({
          profile,
          mode: transport.mode,
          browser: entry.browser,
          browserVersion: entry.browserVersion ?? null,
          viewport,
          transport: transport.name,
          status: "failed",
          reason: entry.reason ?? "case ended before readiness observation",
        });
      for (const metric of ["hover", "focus", "detail"]) {
        if (
          !interactionRecords.some(
            (record) =>
              record.profile === profile &&
              record.mode === transport.mode &&
              record.browser === entry.browser &&
              record.transport === transport.name &&
              record.metric === metric,
          )
        ) {
          const unrun = (count, reason) =>
            Array.from({ length: count }, (_, index) => ({
              status: "unrun",
              index,
              reason,
            }));
          interactionRecords.push({
            profile,
            mode: transport.mode,
            browser: entry.browser,
            browserVersion: entry.browserVersion ?? null,
            viewport,
            transport: transport.name,
            metric,
            targetMs: thresholds[metric],
            status: "failed",
            reason: entry.reason ?? "case ended before metric setup",
            warmups: unrun(5, entry.reason ?? "metric not reached"),
            rawSamples: unrun(100, entry.reason ?? "metric not reached"),
          });
          updatePlannedCase(
            profile,
            transport.mode,
            entry.browser,
            transport.name,
          );
          await checkpoint("metric-complete", {
            profile,
            mode: transport.mode,
            browser: entry.browser,
            transport: transport.name,
            metric,
            status: "failed",
            reason: entry.reason ?? "case ended before metric setup",
          });
        }
      }
      await browser.close();
      updatePlannedCase(
        profile,
        transport.mode,
        entry.browser,
        transport.name,
        entry.status,
      );
      await checkpoint("case-finalized", {
        profile,
        mode: transport.mode,
        browser: entry.browser,
        transport: transport.name,
        status: entry.status,
      });
    }
  }

  let orchestrationFailure = null;
  partialState.outputReceipts = outputReceipts;
  checkpointContext.outputReceipts = outputReceipts;
  try {
    await new Promise((resolveListen, rejectListen) => {
      server.once("error", rejectListen);
      server.listen(0, "127.0.0.1", () => {
        server.off("error", rejectListen);
        resolveListen();
      });
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    for (const profile of selectedProfiles) {
      const data = profiles[profile];
      for (const mode of selectedModes) {
        const modeRoot = await buildMode(profile, mode);
        for (const browserType of [chromium, firefox]) {
          for (const transportKind of ["file", "http"]) {
            const viewport =
              transportKind === "file"
                ? { width: 1440, height: 900 }
                : { width: 1920, height: 1080 };
            const filePath =
              mode === "folder"
                ? join(modeRoot, "reader/index.html")
                : join(modeRoot, "snapshot.html");
            const basePath = `/arcshape-qualification/${profile}/${mode}`;
            const url =
              transportKind === "file"
                ? `${pathToFileURL(filePath).href}#/explorer?a=light`
                : `${baseUrl}${basePath}/${mode === "folder" ? "reader/index.html" : "snapshot.html"}#/explorer?a=light`;
            const transport = {
              name:
                transportKind === "file"
                  ? "offline-file"
                  : "non-root-static-http",
              kind: transportKind,
              mode,
              url,
            };
            updatePlannedCase(
              profile,
              mode,
              browserType.name(),
              transport.name,
              "running",
            );
            await checkpoint("case-start", {
              profile,
              mode,
              browser: browserType.name(),
              transport: transport.name,
              viewport,
            });
            await qualifyPage(profile, browserType, viewport, transport);
            const caseRecord = transportRecords.at(-1);
            updatePlannedCase(
              profile,
              mode,
              browserType.name(),
              transport.name,
              caseRecord.status,
            );
            await checkpoint("case-complete", {
              profile,
              mode,
              browser: browserType.name(),
              transport: transport.name,
              status: caseRecord.status,
            });
          }
        }
        const outputReceiptAfter = await treeReceipt(modeRoot);
        assert.deepEqual(
          outputReceiptAfter,
          data.outputReceiptBefore,
          `${profile}/${mode} generated output changed during its browser cases`,
        );
        const outputArchivePath = join(
          runRoot,
          "outputs",
          `${profile}-${mode}.tar.gz`,
        );
        await mkdir(dirname(outputArchivePath), { recursive: true });
        await recordCommand(
          `archive-output-${profile}-${mode}`,
          "tar",
          [
            "-czf",
            outputArchivePath,
            "-C",
            dirname(modeRoot),
            basename(modeRoot),
          ],
          runRoot,
        );
        const outputArchiveBytes = await readFile(outputArchivePath);
        const outputReceipt = {
          profile,
          mode,
          root: modeRoot,
          before: data.outputReceiptBefore,
          after: outputReceiptAfter,
          archivedGeneratedOutput: {
            path: outputArchivePath,
            bytes: outputArchiveBytes.length,
            sha256: sha256(outputArchiveBytes),
          },
          removedAfterCases: false,
        };
        outputReceipts.push(outputReceipt);
        await checkpoint("output-integrity-verified", {
          profile,
          mode,
          files: outputReceiptAfter.files.length,
          totalBytes: outputReceiptAfter.totalBytes,
          sha256: outputReceiptAfter.sha256,
        });
        activeRoots.delete(`${profile}/${mode}`);
        await rm(modeRoot, { recursive: true, force: true });
        outputReceipt.removedAfterCases = true;
        await checkpoint("output-removed-after-receipt", { profile, mode });
        delete data.outputRoot;
        delete data.outputMode;
        delete data.outputManifest;
      }
    }
  } catch (error) {
    orchestrationFailure = {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  } finally {
    if (server.listening) {
      await new Promise((resolveClose, rejectClose) => {
        server.close((error) => (error ? rejectClose(error) : resolveClose()));
      });
    }
  }

  for (const [profile, data] of Object.entries(profiles))
    for (const file of data.manifest.files) {
      const sourceFile = join(fixtureIdentities[profile].root, file.path);
      assert.equal(
        sha256(await readFile(sourceFile)),
        file.sha256,
        `retained authored fixture changed after replay: ${file.path}`,
      );
    }
  const stagedFixtureAfter = {};
  for (const [profile, data] of Object.entries(profiles)) {
    const after = await treeReceipt(data.root);
    assert.deepEqual(
      after,
      data.stagedFixtureReceiptBefore,
      `${profile} staged authored fixture changed during browser cases`,
    );
    stagedFixtureAfter[profile] = after;
  }
  const postRunFixtureCheck =
    "all retained seed files and staged fixture trees rehashed after matrix";
  assert.equal(
    execFileSync("git", ["-C", sourceCheckout, "rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim(),
    sourceRevision,
    "candidate revision changed during qualification",
  );
  assert.equal(
    execFileSync(
      "git",
      ["-C", sourceCheckout, "status", "--porcelain", "--untracked-files=all"],
      { encoding: "utf8" },
    ),
    "",
    "candidate checkout changed during qualification",
  );
  for (const item of payloadComparisons) {
    assert.equal(
      sha256(await readFile(join(packagePath, item.path))),
      item.sha256,
      `candidate package source changed during qualification: ${item.path}`,
    );
    assert.equal(
      sha256(await readFile(join(archiveExtractRoot, item.path))),
      item.sha256,
      `packed package file changed during qualification: ${item.path}`,
    );
    assert.equal(
      sha256(await readFile(join(installedPackageRoot, item.path))),
      item.sha256,
      `installed package file changed during qualification: ${item.path}`,
    );
  }
  assert.equal(
    sha256(await readFile(archivePath)),
    archiveSha256,
    "packed archive changed during qualification",
  );
  const matrixComplete =
    !orchestrationFailure &&
    !options.diagnostic &&
    plannedCases.length === 16 &&
    plannedCases.every((item) => item.status === "pass") &&
    transportRecords.length === 16 &&
    transportRecords.every((item) => item.status === "pass") &&
    interactionRecords.length === 48 &&
    interactionRecords.every((record) => record.status === "pass") &&
    readinessRecords.length === 16 &&
    readinessRecords.every((record) => record.status === "pass") &&
    outputReceipts.length === 4 &&
    outputReceipts.every(
      (receipt) =>
        receipt.removedAfterCases && receipt.archivedGeneratedOutput?.sha256,
    );
  const diagnosticComplete =
    !orchestrationFailure &&
    options.diagnostic === true &&
    plannedCases.length === 4 &&
    plannedCases.every((item) => item.status === "pass") &&
    transportRecords.length === 4 &&
    transportRecords.every((item) => item.status === "pass") &&
    interactionRecords.length === 12 &&
    interactionRecords.every((record) => record.status === "pass") &&
    readinessRecords.length === 4 &&
    readinessRecords.every((record) => record.status === "pass") &&
    outputReceipts.length === 1 &&
    outputReceipts.every(
      (receipt) =>
        receipt.removedAfterCases && receipt.archivedGeneratedOutput?.sha256,
    );

  const summary = {
    qualification: {
      kind: options.diagnostic
        ? "selected diagnostic block; never full qualification"
        : "full requested browser matrix against the offline-installed candidate package",
      qualificationEligible: matrixComplete,
      sourceCandidate: sourceRevision,
      matrix:
        "S/L x Chromium/Firefox x folder/snapshot x (1440x900 offline file, 1920x1080 static HTTP under /arcshape-qualification/)",
      casesPlanned: plannedCases.length,
      casesRun: transportRecords.length,
      metrics: ["hover", "focus", "detail"],
      warmupsPerMetric: 5,
      samplesPerMetric: 100,
      sampleAttemptsPlanned: plannedCases.length * 3 * 105,
      thresholdsMs: thresholds,
      readiness:
        "one initial usable-workspace observation per case, separately recorded; no readiness p95",
      focusOperation:
        "trusted ArrowRight after natural Layout Tab entry from a visible selected source; ordinary focus reveal/scroll is measured; destination must be visible and focus-highlighted after two frames; trusted ArrowLeft reset happens outside measured interval",
      excluded: [
        "Safari/WebKit",
        "any performance claim until full qualified outputs are interpreted",
      ],
    },
    capturedAt: new Date().toISOString(),
    status: matrixComplete
      ? "matrix-passed"
      : diagnosticComplete
        ? "diagnostic-complete-not-qualification"
        : "failed-or-incomplete",
    unrunCaseSlots: plannedCases.filter((item) => item.status === "unrun"),
    plannedCases,
    progressEvents,
    checkpointPath,
    progressPath,
    source: {
      root: sourceRoot,
      sourceCheckout,
      observationCheckoutRevision: observationRevision,
      revisionAtPreparation: sourceRevision,
      expectedRevision: options.expectedSource,
      cliTree: sourceCliTree,
      shellSha256: expectedShellSha256,
      cliPackageManifestSha256: sha256(cliPackageBytes),
      repositoryLockSha256: sourcePackageLockSha256,
      seedGeneratorPath: generatorPath,
      seedGeneratorSha256: generatorSha256,
      dependencyMode:
        "candidate package packed locally and installed offline; browser dependencies loaded from candidate checkout",
      package: packageEvidence,
    },
    npmVersion,
    fixturePreservation: {
      seedCheck: postRunFixtureCheck,
      stagedBefore: Object.fromEntries(
        Object.entries(profiles).map(([name, item]) => [
          name,
          item.stagedFixtureReceiptBefore,
        ]),
      ),
      stagedAfter: stagedFixtureAfter,
    },
    probe: {
      scriptSha256,
      protocolSha256,
      protocol: PROTOCOL,
      harness: harnessIdentity,
    },
    seeds: Object.fromEntries(
      Object.entries(profiles).map(([name, item]) => [
        name,
        {
          seed: item.manifest.seed,
          generatorVersion: item.manifest.generatorVersion,
          manifestSha256: item.manifestSha256,
          inventorySha256: item.manifest.inventorySha256,
          artifactCount: item.manifest.artifactCount,
          authoredRelationshipCount: item.manifest.authoredRelationshipCount,
          consumerDocumentCount: item.manifest.consumerDocumentCount,
          authoredUtf8Bytes: item.manifest.authoredUtf8Bytes.total,
          canonicalFiles: item.canonicalFiles,
          readerScaffold: item.scaffold,
          folderReference: item.folderReference ?? null,
          edgeInventory: item.edgeInventory ?? null,
          candidateCentersFor120x300: item.candidates?.length ?? null,
        },
      ]),
    ),
    outputs: outputReceipts,
    storagePlan: {
      freeBytesBefore: availableBytes,
      minimumFreeBytesRequired: estimatedBytes.requiredFreeBytes,
      estimatedBytes,
      staging:
        "task-owned authored inputs are generated from the candidate seed generator; each output is byte-inventoried before/after its four cases, archived, then removed from the working tree",
      conservativePeakBytes: estimatedBytes.conservativePeakBytes,
      requiredFreeHeadroomBytesBeforeRun:
        estimatedBytes.conservativePeakBytes + 150_000_000,
    },
    host: {
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      cpu: os.cpus()[0]?.model,
      logicalCpus: os.availableParallelism(),
      totalMemoryBytes: os.totalmem(),
      node: process.version,
      uid: process.getuid?.() ?? null,
      environment: {
        GITHUB_ACTIONS: process.env.GITHUB_ACTIONS ?? null,
        PUPPETEER_SKIP_DOWNLOAD: process.env.PUPPETEER_SKIP_DOWNLOAD ?? null,
        LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH ?? null,
      },
      affinity: processAffinity,
      selectedCpuIds: expectedPinnedCpus,
      allowedCpuIds: hostAllowedCpus,
      hostname: os.hostname(),
      osRelease,
      mount: mountEvidence,
      storageDevices: { source: storageSource, details: storageDeviceDetails },
      loadAverageBefore,
      loadAverageAtTimingStart,
      loadAverageAfter: (await readFile("/proc/loadavg", "utf8")).trim(),
      memoryAvailableBeforeBytes,
      memoryAvailableAtTimingStartBytes,
      memoryAvailableAfterBytes:
        Number(
          (await readFile("/proc/meminfo", "utf8")).match(
            /^MemAvailable:\s+(\d+)\s+kB/m,
          )?.[1],
        ) * 1024,
      diskFreeAfterBytes:
        (await statfs(outputRoot)).bavail * diskStatBefore.bsize,
      sharedHostNote:
        "workflow job is serial and CPU-affined; the hosted runner does not guarantee exclusive physical-host use",
    },
    cache: {
      staticHttp: "Cache-Control: no-store; browser context fresh per case",
      fileMode: "file://; HTTP(S) requests blocked and recorded",
      interactionSequence:
        "five warmups then 100 raw samples per metric, with exact attempts retained",
      operatingSystemPageCache:
        "warm repeated interactions; no cold-cache claim",
    },
    readinessRecords,
    interactionRecords,
    cases: transportRecords,
    unitBodyRequests: unitRequests,
    commandRecords,
    postRunFixtureCheck,
    orchestrationFailure,
    runRoot,
  };
  const summaryBytes = Buffer.from(`${JSON.stringify(summary, null, 2)}\n`);
  const summaryPath = join(runRoot, "ui-performance.json");
  await writeFile(summaryPath, summaryBytes);
  await checkpoint("summary-written", {
    summaryPath,
    bytes: summaryBytes.length,
    sha256: sha256(summaryBytes),
    status: summary.status,
  });
  process.stdout.write(
    `${JSON.stringify({ summaryPath, bytes: summaryBytes.length, sha256: sha256(summaryBytes), status: summary.status, cases: transportRecords.length, readinessRecords: readinessRecords.length, metricRecords: interactionRecords.length, passingMetrics: interactionRecords.filter((record) => record.status === "pass").length })}\n`,
  );
  if (
    summary.status !== "matrix-passed" &&
    summary.status !== "diagnostic-complete-not-qualification"
  )
    process.exitCode = 1;
} catch (error) {
  await checkpoint("process-caught-failure", {
    name: error?.name ?? "Error",
    message: error?.message ?? String(error),
  }).catch(() => {});
  for (const planned of plannedCases)
    if (planned.status === "running") planned.status = "failed";
  const failureReceipt = {
    schema: "arcshape/browser-qualification-result-v1",
    status:
      options.setupFailure || partialState.preflight?.preflight === "blocked"
        ? "blocked"
        : "failed",
    startedAt: partialState.startedAt,
    failedAt: new Date().toISOString(),
    error: {
      name: error?.name ?? "Error",
      message: error?.message ?? String(error),
      stack: error?.stack ?? null,
    },
    partial: partialState,
    scope: partialState.scope,
    preflight: partialState.preflight ?? null,
    plannedCases,
    unrunCaseSlots: plannedCases.filter((item) => item.status === "unrun"),
    cases: transportRecords,
    readinessRecords,
    interactionRecords,
    commandRecords,
    outputReceipts,
    runRoot: runRootForFailure,
  };
  const failurePath = join(runRootForFailure ?? runRoot, "ui-performance.json");
  await writeFile(
    failurePath,
    `${JSON.stringify(failureReceipt, null, 2)}\n`,
  ).catch(() => {});
  process.stderr.write(
    `${JSON.stringify({ summaryPath: failurePath, status: failureReceipt.status, error: failureReceipt.error })}\n`,
  );
  process.exitCode = 1;
}
