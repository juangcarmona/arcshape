#!/usr/bin/env node

import { createHash, randomUUID } from "node:crypto";
import { constants as fsConstants, readFileSync } from "node:fs";
import {
  mkdtemp,
  mkdir,
  lstat,
  open,
  readlink,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { execFileSync, spawnSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatePerformanceSeed } from "./architecture-performance-seed.mjs";
import {
  assertQueryResult,
  compareQueryThreshold,
  minimumReferenceResourcesVerified,
  requiredQueryIssues,
} from "./architecture-performance-contract.mjs";
import {
  expectedReferenceHostBindings,
  probeStorage,
  readProofFileSync,
  verifyStorageObservation,
} from "./reference-host-proof.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageRoot = join(repositoryRoot, "packages/cli");
const DEFAULTS = Object.freeze({
  profiles: ["S", "L"],
  warmups: 5,
  samples: 100,
  buildSamples: 10,
});
const MAX_OUTPUT = 32 * 1024 * 1024;
const PROGRESS_SCHEMA = "arcshape/performance-qualification-progress-v1";
const SUPPLEMENTAL_SCHEMA = "arcshape/performance-supplemental-observations-v1";
export function supplementalCacheRoot({
  xdgCacheHome = process.env.XDG_CACHE_HOME,
  home = homedir(),
} = {}) {
  return xdgCacheHome && isAbsolute(xdgCacheHome)
    ? join(xdgCacheHome, "arcshape-142-supplemental-observations")
    : join(home, ".cache", "arcshape-142-supplemental-observations");
}
const SUPPLEMENTAL_CACHE_ROOT = supplementalCacheRoot();
const REAL_REPOSITORY_EXPECTED_ARTIFACT_IDS = Object.freeze([
  "arcshape:BLK-CITATIONS",
  "arcshape:BLK-CLI",
  "arcshape:BLK-GRAPH",
  "arcshape:BLK-QUERIES",
  "arcshape:BLK-READER",
  "arcshape:BLK-UPGRADE",
  "arcshape:CONN-CLI-QUERY",
  "arcshape:CONN-QUERY-GRAPH",
  "arcshape:CTX-ARCSHAPE",
  "arcshape:IF-ARCH-QUERIES",
  "arcshape:QSC-SELECTED-ARCHITECTURE",
  "arcshape:RISK-SOURCE-DRIFT",
  "arcshape:RUN-SELECT-ARCHITECTURE",
  "arcshape:STK-MAINTAINER",
  "arcshape:VIEW-QUERY-RUNTIME",
]);
const REAL_REPOSITORY_EXPECTED_CONTEXT_IDS = Object.freeze([
  "arcshape:BLK-CLI",
  "arcshape:BLK-GRAPH",
  "arcshape:BLK-QUERIES",
  "arcshape:CONN-CLI-QUERY",
  "arcshape:CONN-QUERY-GRAPH",
  "arcshape:CTX-ARCSHAPE",
  "arcshape:IF-ARCH-QUERIES",
  "arcshape:QSC-SELECTED-ARCHITECTURE",
  "arcshape:RISK-SOURCE-DRIFT",
  "arcshape:RUN-SELECT-ARCHITECTURE",
  "arcshape:VIEW-QUERY-RUNTIME",
]);

// The public graph projection emits both authored relations and their
// registry-defined inverses. Keep this fixed mapping separate from the
// measured response so it remains an independent edge oracle.
const INVERSE_RELATIONSHIPS = Object.freeze({
  owner: "interfaces",
  "applies-to": "applicable-rules",
  "decides-for": "decisions",
  concerns: "concerned-by",
  affects: "affected-by-risk",
});

function expectedContextEdges(authoredEdges) {
  return [
    ...authoredEdges,
    ...authoredEdges.map((edge) => {
      const inverse = INVERSE_RELATIONSHIPS[edge.relation];
      if (!inverse)
        throw new Error(
          `The bounded-decision fixture uses an unqualified relation: ${edge.relation}.`,
        );
      return { from: edge.to, relation: inverse, to: edge.from };
    }),
  ];
}

function parseArgs(args) {
  const options = { profiles: [...DEFAULTS.profiles], ...DEFAULTS };
  let profilesSpecified = false;
  let diagnostic = false;
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (key === "--diagnostic") {
      diagnostic = true;
      continue;
    }
    if (key === "--supplemental-observations") {
      options.supplementalObservations = true;
      continue;
    }
    if (key === "--help" || key === "-h") return { help: true };
    if (
      ![
        "--profile",
        "--warmups",
        "--samples",
        "--build-samples",
        "--seed",
        "--report",
        "--host-proof",
      ].includes(key)
    )
      throw new Error(`Unknown argument: ${key}`);
    const value = args[index + 1];
    if (!value || value.startsWith("--"))
      throw new Error(`Missing value for ${key}`);
    index += 1;
    if (key === "--profile") {
      profilesSpecified = true;
      options.profiles = value === "both" ? ["S", "L"] : value.split(",");
      if (
        !options.profiles.length ||
        options.profiles.some((profile) => !["S", "L"].includes(profile))
      )
        throw new Error("--profile must be S, L, S,L or both.");
      if (new Set(options.profiles).size !== options.profiles.length)
        throw new Error("--profile values must be unique.");
    } else if (key === "--seed") {
      options.seed = value;
    } else if (key === "--report") {
      options.reportPath = resolve(value);
    } else if (key === "--host-proof") {
      options.hostProofPath = resolve(value);
    } else {
      if (!/^\d+$/.test(value))
        throw new Error(`${key} must be a nonnegative integer.`);
      const count = Number(value);
      if (!Number.isSafeInteger(count) || count < 1)
        throw new Error(`${key} must be a positive safe integer.`);
      options[
        {
          "--warmups": "warmups",
          "--samples": "samples",
          "--build-samples": "buildSamples",
        }[key]
      ] = count;
    }
  }
  const reduced =
    options.warmups !== DEFAULTS.warmups ||
    options.samples !== DEFAULTS.samples ||
    options.buildSamples !== DEFAULTS.buildSamples ||
    (profilesSpecified && options.profiles.length !== DEFAULTS.profiles.length);
  if (reduced && !diagnostic)
    throw new Error(
      "Reduced query/build counts or a single profile require --diagnostic; such runs are never qualifying.",
    );
  if (options.supplementalObservations && !diagnostic)
    throw new Error(
      "Supplemental observations require --diagnostic and are never qualifying.",
    );
  if (
    options.supplementalObservations &&
    (profilesSpecified ||
      options.warmups !== DEFAULTS.warmups ||
      options.samples !== DEFAULTS.samples ||
      options.buildSamples !== DEFAULTS.buildSamples ||
      options.seed)
  )
    throw new Error(
      "Supplemental observations use their declared S/L seeds and do not accept profile, sample-count, or seed overrides.",
    );
  return {
    ...options,
    diagnostic,
    qualificationEligible: !diagnostic && !reduced,
  };
}

export function createQualificationProgress({
  runId,
  startedAt,
  source,
  temporaryRoot,
  options,
}) {
  return {
    schema: PROGRESS_SCHEMA,
    runId,
    status: "in-progress",
    qualificationEligible: false,
    startedAt,
    updatedAt: startedAt,
    activePhase: "initializing",
    activeProfile: null,
    activeQuery: null,
    temporaryRoot,
    monitor: {
      revision: source.revision,
      runnerSha256: source.runnerSha256,
    },
    source,
    package: null,
    environment: null,
    protocol: {
      profiles: options.profiles,
      warmups: options.warmups,
      spawnedSamplesPerQuery: options.samples,
      absentCacheBuildSamplesPerProfile: options.buildSamples,
      ...(options.supplementalObservations
        ? {
            executionScope: "supplemental-observations-only",
            fixedQueryProtocolStatus:
              "unrun; this diagnostic scope does not sample the fixed query rows or builds",
          }
        : {}),
    },
    profiles: {},
  };
}

export function createSupplementalQualificationReport({
  runId,
  startedAt,
  completedAt,
  reportPath,
  source,
  package: installedPackage,
  environment,
  options,
  observations,
}) {
  return {
    schema: "arcshape/performance-qualification-run-v1",
    status: "diagnostic-only",
    qualificationEligible: false,
    diagnostic: true,
    supplementalObservations: observations,
    run: {
      id: runId,
      status: "complete",
      startedAt,
      completedAt,
      reportPath,
      temporaryRootDisposition:
        "removed after supplemental observations completed",
    },
    monitor: { revision: source.revision, runnerSha256: source.runnerSha256 },
    source,
    package: installedPackage,
    environment,
    protocol: {
      scope:
        "supplemental diagnostic observations only; no fixed qualification query or build rows executed",
      profiles: options.profiles,
      profileStatus: Object.fromEntries(
        DEFAULTS.profiles.map((profile) => [
          profile,
          "unrun; omitted by supplemental diagnostic scope",
        ]),
      ),
      timingIncludesProcessStartup: true,
      fixedQueryAndBuildProtocol: {
        status: "unrun",
        profiles: ["S", "L"],
        warmups: DEFAULTS.warmups,
        spawnedSamplesPerQuery: DEFAULTS.samples,
        absentCacheBuildSamplesPerProfile: DEFAULTS.buildSamples,
      },
      supplementalSampling: {
        firstQueryAfterEdit: {
          warmupsPerProfile: 0,
          samplesPerProfile: 1,
          p95Reported: false,
          comparableTo100SampleReference: false,
        },
        representativeRepositoryQueries: {
          warmups: 0,
          samplesPerQuery: 1,
          p95Reported: false,
          thresholdsDefined: false,
        },
      },
      directInProcessLookup: observations.directInProcessLookup,
      smallRepositoryAndFirstQueryAfterEdit: {
        status: "observed-diagnostic",
        observation: "supplementalObservations.firstQueryAfterEdit",
      },
      packageProviderBrowserPlatformSafetyAndReaderRows: {
        status: "unrun by this performance runner",
      },
    },
    thresholds: {
      discoveryShowBoundedContextP95Milliseconds: { S: 250, L: 750 },
      decisionImpactP95Milliseconds: { S: 500, L: 1000 },
      absentCacheBuildP95Milliseconds: { S: 3000, L: 15000 },
      qualificationCompared: false,
    },
    profiles: {},
    thresholdResults: {},
  };
}

export async function writeQualificationProgress(path, value) {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = `${path}.${process.pid}.${randomUUID()}.tmp`;
  const file = await open(temporaryPath, "wx", 0o600);
  try {
    await file.writeFile(`${JSON.stringify(value, null, 2)}\n`);
    await file.sync();
  } finally {
    await file.close();
  }
  await rename(temporaryPath, path);
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function run(command, args, { cwd, timeout = 180_000 } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: MAX_OUTPUT,
    timeout,
    windowsHide: true,
  });
  if (result.error) throw result.error;
  return {
    exitCode: result.status,
    signal: result.signal,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function runChecked(command, args, options) {
  const result = run(command, args, options);
  if (result.exitCode !== 0)
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.exitCode ?? result.signal}): ${result.stderr}\n${result.stdout}`,
    );
  return result;
}

function percentile(samples, percentileValue) {
  const sorted = [...samples].sort((left, right) => left - right);
  return sorted[Math.ceil(percentileValue * sorted.length) - 1];
}

function summarize(samples) {
  return {
    count: samples.length,
    rawMilliseconds: samples,
    medianMilliseconds: percentile(samples, 0.5),
    p95Milliseconds: percentile(samples, 0.95),
    maximumMilliseconds: Math.max(...samples),
  };
}

function cgroupCpuQuota() {
  try {
    const entry = readFileSync("/proc/self/cgroup", "utf8")
      .split("\n")
      .find((line) => line.startsWith("0::"));
    if (!entry) return { state: "unavailable" };
    const relative = entry.slice(3).replace(/^\/+/, "");
    let directory = "/sys/fs/cgroup";
    if (relative) directory = join(directory, relative);
    const sourcePath = join(directory, "cpu.max");
    const rawValue = readFileSync(sourcePath, "utf8").trim();
    const [quota, period] = rawValue.split(/\s+/);
    return quota === "max"
      ? {
          state: "unlimited",
          sourcePath,
          rawValue,
          periodMicroseconds: Number(period),
        }
      : {
          state: "limited",
          sourcePath,
          rawValue,
          quotaMicroseconds: Number(quota),
          periodMicroseconds: Number(period),
          cores: Number(quota) / Number(period),
        };
  } catch {
    return { state: "unavailable" };
  }
}

function hostFacts(workloadPath, hostProofPath) {
  const facts = {
    hostname: execFileSync("hostname", { encoding: "utf8" }).trim(),
    platform: process.platform,
    architecture: process.arch,
    osRelease: execFileSync("uname", ["-srmo"], { encoding: "utf8" }).trim(),
    nodeVersion: process.version,
    availableLogicalCpus: null,
    logicalCpus: undefined,
    totalMemoryBytes: undefined,
    availableMemoryBytes: undefined,
    cpuQuota: cgroupCpuQuota(),
    loadAverage: process.getBuiltinModule("node:os").loadavg(),
    hostIsolation:
      "not independently established; concurrent host workloads may affect timings",
    storage: null,
  };
  const os = process.getBuiltinModule("node:os");
  facts.availableLogicalCpus = os.availableParallelism();
  facts.logicalCpus = os.cpus().length;
  facts.totalMemoryBytes = os.totalmem();
  facts.availableMemoryBytes = os.freemem();
  const observation = probeStorage(workloadPath, "system-temp");
  let hostProof = null;
  let hostProofError = null;
  try {
    if (hostProofPath) hostProof = readProofFileSync(hostProofPath);
  } catch (error) {
    hostProofError = error.message;
  }
  const storageCheck = verifyStorageObservation(
    hostProof?.proof ?? null,
    observation,
    expectedReferenceHostBindings(),
  );
  facts.storage = {
    mountSource: observation.mountSource,
    filesystem: observation.filesystem,
    mountTarget: observation.mountTarget,
    observation,
    backingDevices: observation.devices,
    localSsdVerified: storageCheck.localSsdVerified && !hostProofError,
    verificationBasis: hostProofError
      ? "unverified"
      : storageCheck.verificationBasis,
    nonrotationalObserved: storageCheck.nonrotationalObserved,
    verificationFailures: hostProofError
      ? [...storageCheck.failures, hostProofError]
      : storageCheck.failures,
    providerContract: storageCheck.providerContract,
    referenceHostProof: hostProof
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
  facts.minimumReferenceResourcesVerified =
    minimumReferenceResourcesVerified(facts);
  return facts;
}

async function verifyManifestFiles(root, manifest) {
  let total = 0;
  const rows = [];
  for (const file of manifest.files) {
    const bytes = await readFile(join(root, file.path));
    const digest = sha256(bytes);
    if (bytes.byteLength !== file.bytes || digest !== file.sha256)
      throw new Error(`Seed file changed from its manifest: ${file.path}`);
    total += bytes.byteLength;
    rows.push(`${file.path}\0${bytes.byteLength}\0${digest}\n`);
  }
  if (
    total !== manifest.authoredUtf8Bytes.total ||
    sha256(Buffer.from(rows.join(""))) !== manifest.inventorySha256
  )
    throw new Error("Seed inventory differs from the admitted manifest.");
  return {
    sourceBytes: total,
    inventorySha256: manifest.inventorySha256,
    fileCount: manifest.fileCount,
  };
}

export function queryRows(manifest) {
  const list = manifest.fixedQueries.find(
    (query) => query.id === "list-architecture-views",
  );
  const show = manifest.fixedQueries.find(
    (query) => query.id === "show-first-artifact",
  );
  const decision = manifest.files
    .filter((file) => file.type === "architecture-decision")
    .sort((left, right) => left.id.localeCompare(right.id))[0];
  const cycleConnection = manifest.files.find(
    (file) => file.id === manifest.runtimeCallCycle.connectionIds[0],
  );
  const neighborhood = manifest.boundedDecisionNeighborhood;
  if (
    !list ||
    !show ||
    !decision ||
    !cycleConnection ||
    !neighborhood ||
    !Array.isArray(neighborhood.expectedArtifacts) ||
    !Array.isArray(neighborhood.expectedEdges) ||
    !Array.isArray(neighborhood.expectedPaths)
  )
    throw new Error(
      "The admitted seed manifest is missing fixed query identities.",
    );
  const isSortedUniqueIdentityList = (identities) =>
    Array.isArray(identities) &&
    identities.length > 0 &&
    identities.every((identity) => typeof identity === "string") &&
    new Set(identities).size === identities.length &&
    identities.every(
      (identity, index) => index === 0 || identities[index - 1] < identity,
    );
  if (
    typeof neighborhood.queryId !== "string" ||
    typeof neighborhood.rootId !== "string" ||
    !isSortedUniqueIdentityList(neighborhood.expectedContextArtifactIds) ||
    !isSortedUniqueIdentityList(neighborhood.expectedDecisionArtifactIds) ||
    !isSortedUniqueIdentityList(neighborhood.expectedImpactCandidateIds) ||
    neighborhood.expectedContextArtifactCount !==
      neighborhood.expectedContextArtifactIds?.length ||
    neighborhood.expectedDecisionArtifactCount !==
      neighborhood.expectedDecisionArtifactIds?.length ||
    neighborhood.expectedImpactCandidateCount !==
      neighborhood.expectedImpactCandidateIds?.length ||
    !Number.isSafeInteger(neighborhood.expectedVisitedCount) ||
    neighborhood.expectedVisitedCount < 1 ||
    neighborhood.expectedVisitedCount > 500 ||
    !Number.isSafeInteger(neighborhood.maxDepth) ||
    neighborhood.maxDepth < 0 ||
    neighborhood.maxDepth > 2 ||
    !Number.isSafeInteger(neighborhood.expectedMaximumDepth) ||
    neighborhood.expectedMaximumDepth < 0 ||
    neighborhood.expectedMaximumDepth > neighborhood.maxDepth ||
    neighborhood.expectedContextArtifactIds.length !==
      neighborhood.expectedVisitedCount ||
    JSON.stringify(neighborhood.expectedContextArtifactIds) !==
      JSON.stringify(neighborhood.expectedDecisionArtifactIds) ||
    !neighborhood.expectedContextArtifactIds.includes(neighborhood.rootId) ||
    JSON.stringify(neighborhood.expectedImpactCandidateIds) !==
      JSON.stringify(
        neighborhood.expectedContextArtifactIds.filter(
          (identity) => identity !== neighborhood.rootId,
        ),
      ) ||
    neighborhood.expectedArtifacts.length !==
      neighborhood.expectedContextArtifactIds.length ||
    neighborhood.expectedArtifacts.some(
      (artifact) =>
        !artifact ||
        typeof artifact.id !== "string" ||
        typeof artifact.path !== "string" ||
        typeof artifact.type !== "string",
    ) ||
    neighborhood.expectedContextArtifactIds.some(
      (identity) =>
        !neighborhood.expectedArtifacts.some(
          (artifact) => artifact.id === identity,
        ),
    )
  )
    throw new Error(
      "The bounded-decision fixture manifest has inconsistent identity counts or traversal bounds.",
    );
  const boundedQuery = ({
    id,
    category,
    purpose,
    expectedIdentities,
    expectedEdges = expectedContextEdges(neighborhood.expectedEdges),
  }) => ({
    id,
    category,
    command: [
      "context",
      "--id",
      neighborhood.rootId,
      ...(purpose ? ["--purpose", purpose] : []),
      "--depth",
      String(neighborhood.maxDepth),
      "--limit",
      "500",
      "--format",
      "json",
      "--max-bytes",
      "16384",
    ],
    expectedIdentity: neighborhood.rootId,
    expectedIdentities,
    expectedArtifacts: neighborhood.expectedArtifacts,
    expectedEdges,
    expectedPaths: neighborhood.expectedPaths,
    expectedVisitedCount: neighborhood.expectedVisitedCount,
    expectedMaximumDepth: neighborhood.expectedMaximumDepth,
    depth: neighborhood.maxDepth,
    candidateLimit: 500,
    maxBytes: 16_384,
    pageOracle: "fixed-identities",
  });
  const boundedContext = boundedQuery({
    id: neighborhood.queryId,
    category: "bounded-context",
    expectedIdentities: neighborhood.expectedContextArtifactIds,
  });
  const boundedDecision = boundedQuery({
    id: `${neighborhood.queryId}-decision`,
    category: "decision-context",
    purpose: "decision",
    expectedIdentities: neighborhood.expectedDecisionArtifactIds,
    expectedEdges: neighborhood.expectedEdges,
  });
  const boundedImpact = {
    id: `${neighborhood.queryId}-impact`,
    category: "impact",
    command: [
      "impact",
      "--id",
      neighborhood.rootId,
      "--depth",
      String(neighborhood.maxDepth),
      "--limit",
      "500",
      "--format",
      "json",
      "--max-bytes",
      "16384",
    ],
    expectedIdentity: neighborhood.rootId,
    expectedIdentities: neighborhood.expectedImpactCandidateIds,
    expectedArtifacts: neighborhood.expectedArtifacts,
    expectedEdges: expectedContextEdges(neighborhood.expectedEdges),
    expectedPaths: neighborhood.expectedPaths,
    depth: neighborhood.maxDepth,
    candidateLimit: 500,
    maxBytes: 16_384,
    pageOracle: "fixed-identities",
  };
  return [
    {
      id: list.id,
      category: "discovery",
      command: [
        "artifacts",
        "list",
        "--type",
        list.input.type,
        "--limit",
        String(list.expectedArtifactIds.length),
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ],
      expectedIdentity: list.expectedArtifactIds[0],
      expectedIdentities: list.expectedArtifactIds,
      depth: 0,
      candidateLimit: list.expectedArtifactIds.length,
    },
    {
      id: show.id,
      category: "show",
      command: [
        "artifacts",
        "show",
        show.input.id,
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ],
      expectedIdentity: show.input.id,
      depth: 0,
      candidateLimit: 1,
    },
    {
      id: "bounded-context-architecture-view",
      qualificationRequired: false,
      category: "bounded-context",
      command: [
        "context",
        "--id",
        list.expectedArtifactIds[0],
        "--depth",
        "2",
        "--limit",
        "100",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ],
      expectedIdentity: list.expectedArtifactIds[0],
      depth: 2,
      candidateLimit: 100,
    },
    boundedContext,
    boundedDecision,
    {
      id: "decision-context-deep-diagnostic",
      category: "decision-context-deep",
      qualificationRequired: false,
      command: [
        "context",
        "--id",
        decision.id,
        "--purpose",
        "decision",
        "--depth",
        "2",
        "--limit",
        "100",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ],
      expectedIdentity: decision.id,
      depth: 2,
      candidateLimit: 100,
    },
    {
      id: "impact-depth-two",
      qualificationRequired: false,
      category: "impact",
      command: [
        "impact",
        "--id",
        cycleConnection.id,
        "--depth",
        "2",
        "--limit",
        "100",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ],
      expectedIdentity: cycleConnection.id,
      depth: 2,
      candidateLimit: 500,
    },
    boundedImpact,
  ];
}

function cliBinary(consumerRoot) {
  return join(
    consumerRoot,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "arcshape.cmd" : "arcshape",
  );
}

function invokeCli(binary, args, cwd, { allowFailure = false } = {}) {
  const started = process.hrtime.bigint();
  const result = run(binary, args, { cwd, timeout: 180_000 });
  const elapsedMilliseconds = Number(process.hrtime.bigint() - started) / 1e6;
  if (result.exitCode !== 0 && !allowFailure)
    throw new Error(
      `arcshape ${args.join(" ")} failed (${result.exitCode ?? result.signal}): ${result.stderr}\n${result.stdout}`,
    );
  return { ...result, elapsedMilliseconds };
}

async function invokeSupplementalCli(
  binary,
  args,
  cwd,
  evidenceRoot,
  evidenceId,
) {
  const result = invokeCli(binary, args, cwd, { allowFailure: true });
  const safeId = evidenceId.replace(/[^A-Za-z0-9._-]/g, "-");
  const stdoutPath = join(evidenceRoot, `${safeId}.stdout.txt`);
  const stderrPath = join(evidenceRoot, `${safeId}.stderr.txt`);
  await Promise.all([
    writeFile(stdoutPath, result.stdout, { mode: 0o600 }),
    writeFile(stderrPath, result.stderr, { mode: 0o600 }),
  ]);
  const rawEvidence = {
    stdoutPath,
    stdoutBytes: Buffer.byteLength(result.stdout, "utf8"),
    stdoutSha256: sha256(Buffer.from(result.stdout, "utf8")),
    stderrPath,
    stderrBytes: Buffer.byteLength(result.stderr, "utf8"),
    stderrSha256: sha256(Buffer.from(result.stderr, "utf8")),
    exitCode: result.exitCode,
    signal: result.signal,
  };
  if (result.exitCode !== 0)
    throw new Error(
      `arcshape ${args.join(" ")} failed (${result.exitCode ?? result.signal}); raw stdout/stderr retained at ${stdoutPath} and ${stderrPath}.`,
    );
  return { ...result, rawEvidence };
}

async function packAndInstall(temporaryRoot) {
  const tarballDirectory = join(temporaryRoot, "tarball");
  const consumerRoot = join(temporaryRoot, "consumer");
  await Promise.all([mkdir(tarballDirectory), mkdir(consumerRoot)]);
  const packed = runChecked(
    "npm",
    [
      "pack",
      "--json",
      "--silent",
      "--ignore-scripts",
      "--pack-destination",
      tarballDirectory,
    ],
    { cwd: packageRoot, timeout: 120_000 },
  );
  const metadata = JSON.parse(packed.stdout.trim())[0];
  const packageJson = JSON.parse(
    await readFile(join(packageRoot, "package.json"), "utf8"),
  );
  if (
    metadata.name !== "@arcshape/cli" ||
    metadata.version !== packageJson.version
  )
    throw new Error(
      "npm pack returned a package identity different from packages/cli/package.json.",
    );
  const tarballPath = join(tarballDirectory, metadata.filename);
  const tarballBytes = await readFile(tarballPath);
  await runChecked(
    "npm",
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--package-lock=false",
      tarballPath,
    ],
    { cwd: consumerRoot, timeout: 180_000 },
  );
  const binary = cliBinary(consumerRoot);
  const version = invokeCli(binary, ["--version"], consumerRoot);
  if (version.stdout.trim() !== packageJson.version)
    throw new Error(
      "Installed public CLI version differs from the packed package.",
    );
  return {
    binary,
    consumerRoot,
    package: {
      name: metadata.name,
      version: metadata.version,
      tarball: metadata.filename,
      tarballSha256: sha256(tarballBytes),
      unpackedBytes: metadata.unpackedSize,
      fileCount: metadata.files.length,
      installMode:
        "local npm pack tarball; npm install --ignore-scripts --no-audit --no-fund",
      installedCliVersion: version.stdout.trim(),
      npmVersion: runChecked("npm", ["--version"], {
        cwd: consumerRoot,
      }).stdout.trim(),
    },
  };
}

export async function trackedTreeInventory(root, paths) {
  const rows = [];
  let totalBytes = 0;
  for (const path of paths) {
    const absolute = join(root, path);
    const info = await lstat(absolute, { bigint: true });
    const isSymlink = info.isSymbolicLink();
    const bytes = isSymlink
      ? await readStableInventorySymlink(absolute, info)
      : await readStableInventoryFile(absolute, info);
    const digest = sha256(bytes);
    totalBytes += bytes.byteLength;
    rows.push(
      `${path}\0${isSymlink ? "symlink" : "file"}\0${info.mode & 0o777n}\0${bytes.byteLength}\0${digest}\n`,
    );
  }
  return {
    fileCount: rows.length,
    totalBytes,
    sha256: sha256(Buffer.from(rows.join(""))),
  };
}

async function readStableInventoryFile(path, pathInfo) {
  const flags =
    fsConstants.O_RDONLY |
    (fsConstants.O_NOFOLLOW ?? 0) |
    (fsConstants.O_NONBLOCK ?? 0);
  const handle = await open(path, flags);
  try {
    const openedBefore = await handle.stat({ bigint: true });
    assertStableInventoryObject(path, pathInfo, openedBefore, "file");
    const pathBeforeRead = await lstat(path, { bigint: true });
    assertStableInventoryObject(path, pathInfo, pathBeforeRead, "file");

    const bytes = await handle.readFile();

    const openedAfter = await handle.stat({ bigint: true });
    const pathAfterRead = await lstat(path, { bigint: true });
    assertStableInventoryObject(path, openedBefore, openedAfter, "file");
    assertStableInventoryObject(path, openedBefore, pathAfterRead, "file");
    if (BigInt(bytes.byteLength) !== openedAfter.size)
      throw new Error(`File changed while inventorying '${path}'.`);
    return bytes;
  } finally {
    await handle.close();
  }
}

async function readStableInventorySymlink(path, pathInfo) {
  const target = Buffer.from(await readlink(path), "utf8");
  const pathAfterRead = await lstat(path, { bigint: true });
  assertStableInventoryObject(path, pathInfo, pathAfterRead, "symlink");
  return target;
}

function assertStableInventoryObject(path, expected, actual, kind) {
  const expectedKind =
    kind === "symlink" ? expected.isSymbolicLink() : expected.isFile();
  const actualKind =
    kind === "symlink" ? actual.isSymbolicLink() : actual.isFile();
  const sameIdentity =
    expected.dev === actual.dev && expected.ino === actual.ino;
  const sameVersion =
    expected.mode === actual.mode &&
    expected.size === actual.size &&
    expected.mtimeNs === actual.mtimeNs &&
    expected.ctimeNs === actual.ctimeNs;
  if (!expectedKind || !actualKind || !sameIdentity || !sameVersion)
    throw new Error(`File changed while inventorying '${path}'.`);
}

async function verifyDeclaredSeedEdit(
  root,
  manifest,
  changedPath,
  editedBytes,
) {
  const changedPaths = [];
  let totalBytes = 0;
  for (const file of manifest.files) {
    const bytes = await readFile(join(root, file.path));
    totalBytes += bytes.byteLength;
    if (file.path === changedPath) {
      if (!bytes.equals(editedBytes))
        throw new Error("The declared edited source has unexpected bytes.");
      if (
        bytes.byteLength !==
        file.bytes + (editedBytes.byteLength - file.bytes)
      )
        throw new Error(
          "The declared edited source has an inconsistent byte count.",
        );
      changedPaths.push(file.path);
    } else if (bytes.byteLength !== file.bytes || sha256(bytes) !== file.sha256)
      changedPaths.push(file.path);
  }
  if (changedPaths.length !== 1 || changedPaths[0] !== changedPath)
    throw new Error(
      `The edit changed unexpected source files: ${JSON.stringify(changedPaths)}.`,
    );
  return {
    changedFileCount: changedPaths.length,
    changedPaths,
    totalSourceBytesAfter: totalBytes,
  };
}

function parseItems(stdout, label) {
  let result;
  try {
    result = JSON.parse(stdout);
  } catch (error) {
    throw new Error(`${label} did not return JSON: ${error.message}`);
  }
  if (!Array.isArray(result.items))
    throw new Error(`${label} returned no item array.`);
  return result;
}

export function assertExpectedSupplementalIds(actual, expected, label) {
  if (
    actual.length !== expected.length ||
    actual.some((identity, index) => identity !== expected[index])
  )
    throw new Error(
      `${label} returned unexpected identities: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`,
    );
}

function summarizePublicQuery(
  id,
  command,
  result,
  expectedIds,
  maxOutputBytes,
) {
  const parsed = parseItems(result.stdout, id);
  const returnedIds = parsed.items.map((item) => item.id);
  assertExpectedSupplementalIds(returnedIds, expectedIds, id);
  const outputBytes = Buffer.byteLength(result.stdout, "utf8");
  if (
    outputBytes > maxOutputBytes ||
    parsed.omissions?.count > 0 ||
    parsed.hasMore === true
  )
    throw new Error(
      `${id} output was truncated or exceeded its declared byte budget.`,
    );
  return {
    id,
    command: ["arcshape", ...command],
    elapsedMilliseconds: result.elapsedMilliseconds,
    returnedIds,
    returnedCount: parsed.items.length,
    outputBytes,
    maxOutputBytes,
    outputSha256: sha256(Buffer.from(result.stdout, "utf8")),
    sourceSnapshotFreshness: parsed.sourceSnapshotFreshness ?? null,
    omissions: parsed.omissions ?? null,
  };
}

async function cacheDigest(root) {
  const path = join(root, ".arcshape/cache/index-v2.json");
  try {
    const bytes = await readFile(path);
    return {
      status: "present",
      bytes: bytes.byteLength,
      sha256: sha256(bytes),
    };
  } catch (error) {
    if (error.code === "ENOENT") return { status: "absent" };
    throw error;
  }
}

async function fileDigestOrAbsent(root, path) {
  try {
    const bytes = await readFile(join(root, path));
    return {
      path,
      status: "present",
      bytes: bytes.byteLength,
      sha256: sha256(bytes),
    };
  } catch (error) {
    if (error.code === "ENOENT") return { path, status: "absent" };
    throw error;
  }
}

export function assertFirstAfterEditContract({
  expectedIdentity,
  marker,
  baselineOutput,
  firstOutput,
  firstResult,
  sourceDelta,
  cacheBefore,
  cacheAfter,
  sampleCount,
}) {
  if (sampleCount !== 1)
    throw new Error(
      "First-after-edit evidence must contain exactly one sample.",
    );
  assertExpectedSupplementalIds(
    firstResult.items?.map((item) => item.id) ?? [],
    [expectedIdentity],
    "first query after edit",
  );
  if (
    firstResult.sourceSnapshotFreshness !== "verified-before-emission" ||
    !firstResult.items[0]?.body?.includes(marker) ||
    firstOutput === baselineOutput
  )
    throw new Error(
      "First query after edit did not emit the edited source from a verified snapshot.",
    );
  if (
    sourceDelta.changedFileCount !== 1 ||
    sourceDelta.deltaBytes !== sourceDelta.expectedDeltaBytes ||
    sourceDelta.beforeSha256 === sourceDelta.afterSha256
  )
    throw new Error(
      "First query after edit did not preserve the exact declared one-file source delta.",
    );
  if (
    cacheBefore.status !== "present" ||
    cacheBefore.sha256 !== cacheAfter.sha256 ||
    cacheBefore.bytes !== cacheAfter.bytes
  )
    throw new Error(
      "First query after edit unexpectedly mutated or replaced the baseline cache.",
    );
  return true;
}

export function assertSupplementalInventoryPreserved(before, after, label) {
  if (JSON.stringify(before) !== JSON.stringify(after))
    throw new Error(`${label} changed during supplemental observations.`);
  return true;
}

async function measureFirstQueryAfterEdit(
  profile,
  installed,
  temporaryRoot,
  evidenceRoot,
  onSample,
) {
  const preparationStarted = process.hrtime.bigint();
  const seed = `supplemental-first-edit-${profile}`;
  const seedRoot = join(temporaryRoot, `supplemental-first-edit-${profile}`);
  const { manifest, manifestPath } = await generatePerformanceSeed({
    profile,
    outputDir: seedRoot,
    seed,
  });
  const manifestBytes = await readFile(manifestPath);
  const workload = {
    profile,
    seed: manifest.seed,
    generatorVersion: manifest.generatorVersion,
    manifestSha256: sha256(manifestBytes),
    inventorySha256: manifest.inventorySha256,
    authoredSourceBytes: manifest.authoredUtf8Bytes.total,
    sourceFileCount: manifest.fileCount,
    artifactCount: manifest.artifactCount,
    authoredRelationshipCount: manifest.authoredRelationshipCount,
    consumerDocumentCount: manifest.consumerDocumentCount,
  };
  await verifyManifestFiles(seedRoot, manifest);
  runChecked(installed.binary, ["index"], { cwd: seedRoot });
  const currentCheck = runChecked(installed.binary, ["index", "--check"], {
    cwd: seedRoot,
  });
  if (!currentCheck.stdout.includes("current"))
    throw new Error(`${profile} first-edit baseline index is not current.`);
  const cacheBefore = await cacheDigest(seedRoot);
  if (cacheBefore.status !== "present")
    throw new Error(`${profile} first-edit baseline did not create its cache.`);

  const showQuery = manifest.fixedQueries.find(
    (query) => query.id === "show-first-artifact",
  );
  if (!showQuery?.input?.id)
    throw new Error(
      `${profile} manifest has no declared first-artifact query.`,
    );
  const command = [
    "artifacts",
    "show",
    showQuery.input.id,
    "--format",
    "json",
    "--max-bytes",
    "65536",
  ];
  const baseline = await invokeSupplementalCli(
    installed.binary,
    command,
    seedRoot,
    evidenceRoot,
    `first-edit-${profile}-baseline`,
  );
  const baselineResult = parseItems(
    baseline.stdout,
    `${profile} baseline show`,
  );
  assertExpectedSupplementalIds(
    baselineResult.items.map((item) => item.id),
    [`arcshape:${showQuery.input.id}`],
    `${profile} baseline show`,
  );
  const source = manifest.files.find(
    (file) =>
      file.fileType === "architecture-artifact" &&
      file.id === showQuery.input.id,
  );
  if (!source)
    throw new Error(`${profile} show oracle has no matching source file.`);
  const sourcePath = join(seedRoot, source.path);
  const originalBytes = await readFile(sourcePath);
  const marker = `Supplemental first-after-edit observation ${seed}.`;
  const delta = Buffer.from(`\n${marker}\n`, "utf8");
  const editedBytes = Buffer.concat([originalBytes, delta]);
  const beforeEditCache = await cacheDigest(seedRoot);
  await writeFile(sourcePath, editedBytes);
  // Keep the first public query adjacent to the edit: no report write, index,
  // cache check, or other query occurs between the write and this timed call.
  const measured = await invokeSupplementalCli(
    installed.binary,
    command,
    seedRoot,
    evidenceRoot,
    `first-edit-${profile}-first-after-edit`,
  );
  await onSample({
    status: "in-progress",
    workload,
    query: {
      expectedIdentity: `arcshape:${showQuery.input.id}`,
      firstAfterEdit: {
        elapsedMilliseconds: measured.elapsedMilliseconds,
        outputBytes: Buffer.byteLength(measured.stdout, "utf8"),
        outputSha256: sha256(Buffer.from(measured.stdout, "utf8")),
        sampleCount: 1,
        rawEvidence: measured.rawEvidence,
      },
    },
  });
  const afterEditResult = parseItems(
    measured.stdout,
    `${profile} first after edit`,
  );
  assertExpectedSupplementalIds(
    afterEditResult.items.map((item) => item.id),
    [`arcshape:${showQuery.input.id}`],
    `${profile} first after edit`,
  );
  if (
    afterEditResult.sourceSnapshotFreshness !== "verified-before-emission" ||
    !afterEditResult.items[0]?.body?.includes(marker) ||
    measured.stdout === baseline.stdout
  )
    throw new Error(
      `${profile} first-after-edit query did not emit the edited source from a verified snapshot.`,
    );
  const afterBytes = await readFile(sourcePath);
  const afterEditCache = await cacheDigest(seedRoot);
  const sourceInventoryAfterEdit = await verifyDeclaredSeedEdit(
    seedRoot,
    manifest,
    source.path,
    editedBytes,
  );
  const sourceDelta = {
    path: source.path,
    changedFileCount: sourceInventoryAfterEdit.changedFileCount,
    beforeBytes: originalBytes.byteLength,
    afterBytes: afterBytes.byteLength,
    deltaBytes: afterBytes.byteLength - originalBytes.byteLength,
    expectedDeltaBytes: delta.byteLength,
    beforeSha256: sha256(originalBytes),
    afterSha256: sha256(afterBytes),
    sourceBytesAfterEdit: sourceInventoryAfterEdit.totalSourceBytesAfter,
  };
  if (!afterBytes.equals(editedBytes))
    throw new Error(
      `${profile} first-after-edit source does not match the declared edit.`,
    );
  assertFirstAfterEditContract({
    expectedIdentity: `arcshape:${showQuery.input.id}`,
    marker,
    baselineOutput: baseline.stdout,
    firstOutput: measured.stdout,
    firstResult: afterEditResult,
    sourceDelta,
    cacheBefore: beforeEditCache,
    cacheAfter: afterEditCache,
    sampleCount: 1,
  });
  if (
    cacheBefore.sha256 !== beforeEditCache.sha256 ||
    cacheBefore.bytes !== beforeEditCache.bytes
  )
    throw new Error(
      `${profile} baseline public show changed the current index cache.`,
    );

  await writeFile(sourcePath, originalBytes);
  await verifyManifestFiles(seedRoot, manifest);
  runChecked(installed.binary, ["index"], { cwd: seedRoot });
  const restoredCheck = runChecked(installed.binary, ["index", "--check"], {
    cwd: seedRoot,
  });
  if (!restoredCheck.stdout.includes("current"))
    throw new Error(
      `${profile} restored source did not re-establish a current index.`,
    );
  return {
    status: "observed-diagnostic",
    workload,
    query: {
      command: ["arcshape", ...command],
      expectedIdentity: `arcshape:${showQuery.input.id}`,
      cacheStateBeforeEdit: "current verified index",
      cacheBehaviorAfterEdit:
        "existing cache remained byte-identical; query verified and emitted edited source",
      baseline: {
        outputBytes: Buffer.byteLength(baseline.stdout, "utf8"),
        outputSha256: sha256(Buffer.from(baseline.stdout, "utf8")),
        rawEvidence: baseline.rawEvidence,
      },
      firstAfterEdit: {
        elapsedMilliseconds: measured.elapsedMilliseconds,
        outputBytes: Buffer.byteLength(measured.stdout, "utf8"),
        outputSha256: sha256(Buffer.from(measured.stdout, "utf8")),
        sourceSnapshotFreshness: afterEditResult.sourceSnapshotFreshness,
        changedContentObserved: true,
        warmupCount: 0,
        sampleCount: 1,
        p95Milliseconds: null,
        qualificationComparison: "not-defined",
        rawEvidence: measured.rawEvidence,
      },
      sourceDelta,
      cacheBeforeEdit: beforeEditCache,
      cacheAfterEdit: afterEditCache,
    },
    restoration: {
      sourceRestored: true,
      manifestInventoryReverified: true,
      currentIndexReestablished: true,
      workOutsideTimedInterval: true,
    },
    preparation: {
      setupAndRestorationOutsideTimedQueryMilliseconds:
        Number(process.hrtime.bigint() - preparationStarted) / 1e6 -
        measured.elapsedMilliseconds,
      baselineQueryElapsedMilliseconds: baseline.elapsedMilliseconds,
      restorationOutsideTimedQuery: true,
    },
  };
}

async function measureRepresentativeRepository(
  installed,
  temporaryRoot,
  evidenceRoot,
  revision,
  onQuery,
) {
  const preparationStarted = process.hrtime.bigint();
  const exportedRoot = join(temporaryRoot, "tracked-candidate-repository");
  const archivePath = join(temporaryRoot, "tracked-candidate-repository.tar");
  await mkdir(exportedRoot);
  runChecked(
    "git",
    ["archive", "--format=tar", "--output", archivePath, revision],
    { cwd: repositoryRoot, timeout: 120_000 },
  );
  runChecked("tar", ["-xf", archivePath, "-C", exportedRoot], {
    cwd: temporaryRoot,
  });
  const archive = await readFile(archivePath);
  const trackedPaths = runChecked(
    "git",
    ["ls-tree", "-r", "-z", "--name-only", revision],
    { cwd: repositoryRoot },
  )
    .stdout.split("\0")
    .filter(Boolean)
    .sort();
  if (
    !trackedPaths.some((path) => path.startsWith("docs/architecture/")) ||
    trackedPaths.some((path) => path.startsWith("node_modules/"))
  )
    throw new Error(
      "The exported candidate has no tracked architecture sources.",
    );
  const baselineSourceInventory = await trackedTreeInventory(
    exportedRoot,
    trackedPaths,
  );
  const configPaths = [".arcshape/config.yaml"];
  const configBefore = await Promise.all(
    configPaths.map((path) => fileDigestOrAbsent(exportedRoot, path)),
  );
  const cacheBeforeBuild = await cacheDigest(exportedRoot);
  if (cacheBeforeBuild.status !== "absent")
    throw new Error(
      "The tracked repository export unexpectedly contains a cache.",
    );
  runChecked(installed.binary, ["index"], {
    cwd: exportedRoot,
    timeout: 180_000,
  });
  const current = runChecked(installed.binary, ["index", "--check"], {
    cwd: exportedRoot,
    timeout: 180_000,
  });
  if (!current.stdout.includes("current"))
    throw new Error(
      "The representative repository baseline index is not current.",
    );
  const cacheAfterBuild = await cacheDigest(exportedRoot);
  if (cacheAfterBuild.status !== "present")
    throw new Error(
      "The representative repository baseline cache was not written.",
    );
  const querySpecs = [
    {
      id: "representative-artifact-list",
      command: [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "100",
        "--max-bytes",
        "65536",
      ],
      expectedIds: REAL_REPOSITORY_EXPECTED_ARTIFACT_IDS,
    },
    {
      id: "representative-artifact-show",
      command: [
        "artifacts",
        "show",
        "VIEW-QUERY-RUNTIME",
        "--format",
        "json",
        "--max-bytes",
        "65536",
      ],
      expectedIds: ["arcshape:VIEW-QUERY-RUNTIME"],
    },
    {
      id: "representative-artifact-context",
      command: [
        "context",
        "--id",
        "VIEW-QUERY-RUNTIME",
        "--depth",
        "1",
        "--limit",
        "100",
        "--max-bytes",
        "65536",
        "--format",
        "json",
      ],
      expectedIds: REAL_REPOSITORY_EXPECTED_CONTEXT_IDS,
    },
  ];
  const queries = [];
  for (const spec of querySpecs) {
    const result = await invokeSupplementalCli(
      installed.binary,
      spec.command,
      exportedRoot,
      evidenceRoot,
      spec.id,
    );
    const summary = summarizePublicQuery(
      spec.id,
      spec.command,
      result,
      spec.expectedIds,
      65536,
    );
    summary.rawEvidence = result.rawEvidence;
    if (summary.sourceSnapshotFreshness !== "verified-before-emission")
      throw new Error(`${spec.id} did not report a verified source snapshot.`);
    queries.push(summary);
    await onQuery({
      status: "in-progress",
      candidate: {
        revision,
        export: "git archive of complete tracked candidate tree",
        archiveSha256: sha256(archive),
        trackedFileCount: trackedPaths.length,
        observedSourceScope: baselineSourceInventory,
        configPaths,
        configBefore,
      },
      queries: [...queries],
    });
  }
  const finalSourceInventory = await trackedTreeInventory(
    exportedRoot,
    trackedPaths,
  );
  const configAfter = await Promise.all(
    configPaths.map((path) => fileDigestOrAbsent(exportedRoot, path)),
  );
  const cacheAfterQueries = await cacheDigest(exportedRoot);
  assertSupplementalInventoryPreserved(
    baselineSourceInventory,
    finalSourceInventory,
    "Representative repository source inventory",
  );
  assertSupplementalInventoryPreserved(
    configBefore,
    configAfter,
    "Representative repository configuration",
  );
  assertSupplementalInventoryPreserved(
    cacheAfterBuild,
    cacheAfterQueries,
    "Representative repository current cache",
  );
  await rm(archivePath, { force: true });
  return {
    status: "observed-diagnostic",
    candidate: {
      revision,
      export: "git archive of complete tracked candidate tree",
      archiveSha256: sha256(archive),
      trackedFileCount: trackedPaths.length,
      observedSourceScope: baselineSourceInventory,
      configPaths,
      configBefore,
      configAfter,
      temporaryExportRetainedForReportOnly: false,
    },
    expected: {
      artifactIds: REAL_REPOSITORY_EXPECTED_ARTIFACT_IDS,
      artifactCount: REAL_REPOSITORY_EXPECTED_ARTIFACT_IDS.length,
      contextIds: REAL_REPOSITORY_EXPECTED_CONTEXT_IDS,
      contextCount: REAL_REPOSITORY_EXPECTED_CONTEXT_IDS.length,
      maxOutputBytes: 65536,
    },
    cache: {
      beforeBuild: cacheBeforeBuild,
      afterBuild: cacheAfterBuild,
      afterQueries: cacheAfterQueries,
      preservedAcrossQueries: true,
    },
    sourceInventoryPreserved: true,
    preparation: {
      exportAndIndexSetupOutsideQueryMilliseconds:
        Number(process.hrtime.bigint() - preparationStarted) / 1e6 -
        queries.reduce((sum, query) => sum + query.elapsedMilliseconds, 0),
    },
    queries,
  };
}

async function measureSupplementalObservations(
  installed,
  temporaryRoot,
  evidenceRoot,
  revision,
  onProgress,
) {
  const observations = {
    schema: SUPPLEMENTAL_SCHEMA,
    status: "in-progress",
    qualificationEligible: false,
    thresholdComparison: "not-defined-for-these-observations",
    executionScope:
      "supplemental diagnostic only; does not execute or alter the eight fixed query rows, five-warmup/100-sample protocol, or ten-build protocol",
    representativeRepository: { status: "unrun" },
    firstQueryAfterEdit: {
      S: { status: "unrun" },
      L: { status: "unrun" },
    },
    directInProcessLookup: {
      status: "unrun",
      reason:
        "The accepted operation contract and measurement boundary remain unresolved; no private Map.get benchmark is used.",
    },
    olderCandidateCompatibility: {
      status: "unrun",
      reason: "No older candidate package was supplied to this run.",
    },
  };
  await onProgress(observations);
  let activeObservation;
  try {
    activeObservation = "representativeRepository";
    observations.representativeRepository = { status: "in-progress" };
    await onProgress(observations);
    observations.representativeRepository =
      await measureRepresentativeRepository(
        installed,
        temporaryRoot,
        evidenceRoot,
        revision,
        async (partial) => {
          observations.representativeRepository = partial;
          await onProgress(observations);
        },
      );
    await onProgress(observations);
    for (const profile of ["S", "L"]) {
      activeObservation = `firstQueryAfterEdit.${profile}`;
      observations.firstQueryAfterEdit[profile] = { status: "in-progress" };
      await onProgress(observations);
      observations.firstQueryAfterEdit[profile] =
        await measureFirstQueryAfterEdit(
          profile,
          installed,
          temporaryRoot,
          evidenceRoot,
          async (partial) => {
            observations.firstQueryAfterEdit[profile] = partial;
            await onProgress(observations);
          },
        );
      await onProgress(observations);
    }
    observations.status = "complete-diagnostic";
    await onProgress(observations);
    return observations;
  } catch (error) {
    observations.status = "partial-diagnostic";
    observations.failure = { message: error.message };
    if (activeObservation === "representativeRepository")
      observations.representativeRepository = {
        ...observations.representativeRepository,
        status: "failed",
        failure: { message: error.message },
      };
    else if (activeObservation?.startsWith("firstQueryAfterEdit.")) {
      const profile = activeObservation.split(".").at(-1);
      observations.firstQueryAfterEdit[profile] = {
        ...observations.firstQueryAfterEdit[profile],
        status: "failed",
        failure: { message: error.message },
      };
    }
    await onProgress(observations);
    throw error;
  }
}

async function measureProfile(
  profile,
  options,
  binary,
  temporaryRoot,
  onProgress,
) {
  const seedRoot = join(temporaryRoot, `seed-${profile}`);
  await mkdir(seedRoot);
  const { manifest, manifestPath } = await generatePerformanceSeed({
    profile,
    outputDir: seedRoot,
    ...(options.seed ? { seed: options.seed } : {}),
  });
  const manifestBytes = await readFile(manifestPath);
  const manifestIdentity = {
    path: "manifest.json",
    sha256: sha256(manifestBytes),
    generatorVersion: manifest.generatorVersion,
    seed: manifest.seed,
    profile: manifest.profile,
    inventorySha256: manifest.inventorySha256,
    authoredSourceBytes: manifest.authoredUtf8Bytes.total,
    fileCount: manifest.fileCount,
    artifactCount: manifest.artifactCount,
    relationshipCount: manifest.authoredRelationshipCount,
    consumerCount: manifest.consumerDocumentCount,
  };
  const sourceInventoryBefore = await verifyManifestFiles(seedRoot, manifest);
  await onProgress({
    phase: "absent-cache-builds",
    workload: manifestIdentity,
    sourceInventoryBefore,
    completedBuildSamples: [],
    completedQueries: [],
  });
  const binaryArgs = ["--root", seedRoot];
  const cachePath = join(seedRoot, ".arcshape/cache/index-v2.json");
  const buildSamples = [];
  const buildOutputBytes = [];
  const cacheBytes = [];
  const queryResults = [];
  const osCacheState =
    "warm: generator validation and manifest inventory read precede timing; no OS cache flush was attempted";
  for (let sample = 0; sample < options.buildSamples; sample += 1) {
    await rm(cachePath, { force: true });
    const result = invokeCli(binary, ["index", ...binaryArgs], seedRoot);
    buildSamples.push(result.elapsedMilliseconds);
    buildOutputBytes.push(Buffer.byteLength(result.stdout, "utf8"));
    cacheBytes.push((await stat(cachePath)).size);
    const checked = invokeCli(
      binary,
      ["index", "--check", ...binaryArgs],
      seedRoot,
    );
    if (!checked.stdout.includes("current"))
      throw new Error(
        `${profile} cache did not validate after build ${sample + 1}.`,
      );
    await onProgress({
      phase: "absent-cache-builds",
      workload: manifestIdentity,
      sourceInventoryBefore,
      completedBuildSamples: buildSamples.map((milliseconds, index) => ({
        sample: index + 1,
        elapsedMilliseconds: milliseconds,
        commandOutputBytes: buildOutputBytes[index],
        resultingCacheBytes: cacheBytes[index],
        cacheStateBefore: "absent",
        cacheStateAfter: "written",
        osCacheState,
      })),
      completedQueries: queryResults,
    });
  }
  for (const query of queryRows(manifest)) {
    await onProgress({
      phase: "query-samples",
      activeQuery: query.id,
      workload: manifestIdentity,
      sourceInventoryBefore,
      completedBuildSamples: buildSamples.map((milliseconds, index) => ({
        sample: index + 1,
        elapsedMilliseconds: milliseconds,
        commandOutputBytes: buildOutputBytes[index],
        resultingCacheBytes: cacheBytes[index],
        cacheStateBefore: "absent",
        cacheStateAfter: "written",
        osCacheState,
      })),
      completedQueries: queryResults,
    });
    const warmups = [];
    for (let index = 0; index < options.warmups; index += 1) {
      const result = invokeCli(binary, query.command, seedRoot);
      const validated = assertQueryResult(query, result.stdout, profile);
      warmups.push({
        elapsedMilliseconds: result.elapsedMilliseconds,
        ...validated,
      });
    }
    const rawSamples = [];
    for (let index = 0; index < options.samples; index += 1) {
      const result = invokeCli(binary, query.command, seedRoot);
      const validated = assertQueryResult(query, result.stdout, profile);
      rawSamples.push({
        elapsedMilliseconds: result.elapsedMilliseconds,
        ...validated,
      });
    }
    const oracleObservations = [...warmups, ...rawSamples];
    const qualificationIssues = [
      ...new Set(
        oracleObservations.flatMap(
          (observation) => observation.qualificationIssues ?? [],
        ),
      ),
    ];
    const completenessNotes = [
      ...new Set(
        oracleObservations.flatMap(
          (observation) => observation.completenessNotes ?? [],
        ),
      ),
    ];
    queryResults.push({
      id: query.id,
      category: query.category,
      oracleStatus: qualificationIssues.length ? "unqualified" : "verified",
      qualificationRequired: query.qualificationRequired !== false,
      qualificationIssues,
      completenessNotes,
      command: ["arcshape", ...query.command],
      depth: query.depth,
      maximumCandidates: query.candidateLimit,
      expectedIdentity: query.expectedIdentity,
      expectedIdentities: query.expectedIdentities,
      warmups,
      summary: summarize(
        rawSamples.map((sample) => sample.elapsedMilliseconds),
      ),
      rawSamples,
      cacheState:
        "derived index verified current before query batch; unchanged source manifest reverified after batch",
    });
    await onProgress({
      phase: "query-samples",
      activeQuery: null,
      workload: manifestIdentity,
      sourceInventoryBefore,
      completedBuildSamples: buildSamples.map((milliseconds, index) => ({
        sample: index + 1,
        elapsedMilliseconds: milliseconds,
        commandOutputBytes: buildOutputBytes[index],
        resultingCacheBytes: cacheBytes[index],
        cacheStateBefore: "absent",
        cacheStateAfter: "written",
        osCacheState,
      })),
      completedQueries: queryResults,
    });
  }
  const checkedAtEnd = invokeCli(
    binary,
    ["index", "--check", ...binaryArgs],
    seedRoot,
  );
  if (!checkedAtEnd.stdout.includes("current"))
    throw new Error(`${profile} cache became stale during query sampling.`);
  const sourceInventoryAfter = await verifyManifestFiles(seedRoot, manifest);
  if (
    JSON.stringify(sourceInventoryBefore) !==
    JSON.stringify(sourceInventoryAfter)
  )
    throw new Error(`${profile} source inventory changed during measurement.`);
  return {
    workload: manifestIdentity,
    sourceBytes: sourceInventoryAfter.sourceBytes,
    sourceInventoryBefore: sourceInventoryBefore.inventorySha256,
    sourceInventoryAfter: sourceInventoryAfter.inventorySha256,
    osCacheState,
    absentCacheBuild: {
      summary: summarize(buildSamples),
      raw: buildSamples.map((milliseconds, index) => ({
        sample: index + 1,
        elapsedMilliseconds: milliseconds,
        commandOutputBytes: buildOutputBytes[index],
        resultingCacheBytes: cacheBytes[index],
        cacheStateBefore: "absent",
        cacheStateAfter: "written",
        osCacheState,
      })),
    },
    queries: queryResults,
    qualificationIssues: requiredQueryIssues(queryResults),
    cacheBytesAfterQueryBatch: (await stat(cachePath)).size,
    finalIndexCheck: checkedAtEnd.stdout.trim(),
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(
      "Usage: node scripts/architecture-performance-qualification.mjs [--profile S|L|S,L|both] [--seed <seed>] [--report <path>] [--host-proof <path>] [--diagnostic --warmups N --samples N --build-samples N] [--diagnostic --supplemental-observations]\nDefault: both admitted profiles, 5 warmups, 100 spawned samples per query and 10 absent-cache builds. Any reduced or single-profile run requires --diagnostic and is never qualifying. Supplemental observations are a separate diagnostic scope and do not execute fixed query/build rows. A durable progress report is written under docs/delivery/epic-129/evidence/qualification-runs unless --report is supplied.\n",
    );
    return;
  }
  const startedAt = new Date().toISOString();
  const runId = `${Date.now().toString(36)}-${process.pid}`;
  const supplementalRunRoot = join(SUPPLEMENTAL_CACHE_ROOT, `run-${runId}`);
  const reportPath =
    options.reportPath ??
    (options.supplementalObservations
      ? join(supplementalRunRoot, "report.json")
      : join(
          repositoryRoot,
          "docs/delivery/epic-129/evidence/qualification-runs",
          `qualification-${runId}.json`,
        ));
  try {
    await stat(reportPath);
    throw new Error(`Qualification report already exists: ${reportPath}`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const revision = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  }).trim();
  const runnerSha256 = sha256(await readFile(fileURLToPath(import.meta.url)));
  const workingTreePaths = execFileSync(
    "git",
    ["status", "--porcelain", "--untracked-files=all"],
    { cwd: repositoryRoot, encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .filter(Boolean);
  const source = {
    repository: "juangcarmona/arcshape",
    revision,
    workingTreeDirty: workingTreePaths.length > 0,
    workingTreePaths,
    runnerSha256,
    packageSource: "packages/cli",
  };
  let temporaryRoot = null;
  const checkpoint = createQualificationProgress({
    runId,
    startedAt,
    source,
    temporaryRoot,
    options,
  });
  checkpoint.reportPath = reportPath;
  const persist = async () => {
    checkpoint.updatedAt = new Date().toISOString();
    await writeQualificationProgress(reportPath, checkpoint);
  };
  let supplementalEvidenceRoot = null;
  if (options.supplementalObservations) {
    supplementalEvidenceRoot = join(supplementalRunRoot, "raw-cli");
    await mkdir(supplementalEvidenceRoot, { recursive: true, mode: 0o700 });
  }
  await persist();
  process.stderr.write(`Qualification progress: ${reportPath}\n`);
  try {
    checkpoint.activePhase = "prepare-temporary-workspace";
    await persist();
    if (options.supplementalObservations) {
      await mkdir(SUPPLEMENTAL_CACHE_ROOT, { recursive: true, mode: 0o700 });
      temporaryRoot = await mkdtemp(
        join(SUPPLEMENTAL_CACHE_ROOT, "arcshape-a142-perf-"),
      );
    } else {
      temporaryRoot = await mkdtemp(join(tmpdir(), "arcshape-a142-perf-"));
    }
    checkpoint.temporaryRoot = temporaryRoot;
    checkpoint.activePhase = "pack-and-install";
    await persist();
    const installed = await packAndInstall(temporaryRoot);
    const facts = hostFacts(temporaryRoot, options.hostProofPath);
    checkpoint.package = installed.package;
    checkpoint.environment = facts;
    if (options.supplementalObservations) {
      checkpoint.activePhase = "supplemental-observations";
      checkpoint.supplementalObservations = { status: "in-progress" };
      await persist();
      const observations = await measureSupplementalObservations(
        installed,
        temporaryRoot,
        supplementalEvidenceRoot,
        revision,
        async (progress) => {
          checkpoint.supplementalObservations = structuredClone(progress);
          checkpoint.activePhase = "supplemental-observations";
          await persist();
        },
      );
      const report = createSupplementalQualificationReport({
        runId,
        startedAt,
        completedAt: new Date().toISOString(),
        reportPath,
        source,
        package: installed.package,
        environment: facts,
        options,
        observations,
      });
      await rm(temporaryRoot, { recursive: true, force: true });
      await writeQualificationProgress(reportPath, report);
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      return;
    }
    const profiles = {};
    for (const profile of options.profiles) {
      checkpoint.activeProfile = profile;
      checkpoint.activePhase = "profile-start";
      checkpoint.activeQuery = null;
      checkpoint.profiles[profile] = {
        status: "in-progress",
        completedBuildSamples: [],
        completedQueries: [],
      };
      await persist();
      profiles[profile] = await measureProfile(
        profile,
        options,
        installed.binary,
        temporaryRoot,
        async (progress) => {
          checkpoint.activePhase = progress.phase;
          checkpoint.activeQuery = progress.activeQuery ?? null;
          checkpoint.profiles[profile] = {
            status: "in-progress",
            workload: progress.workload,
            sourceInventoryBefore: progress.sourceInventoryBefore,
            completedBuildSamples: progress.completedBuildSamples,
            completedQueries: progress.completedQueries,
          };
          await persist();
        },
      );
      checkpoint.profiles[profile] = {
        status: "complete",
        result: profiles[profile],
      };
      checkpoint.activeProfile = null;
      checkpoint.activeQuery = null;
      await persist();
    }
    const thresholdProtocolEligible =
      options.qualificationEligible && facts.minimumReferenceResourcesVerified;
    const report = {
      schema: "arcshape/performance-qualification-run-v1",
      status:
        options.qualificationEligible &&
        facts.minimumReferenceResourcesVerified &&
        Object.values(profiles).every(
          (profile) => profile.qualificationIssues.length === 0,
        )
          ? "executed-reference-protocol"
          : "diagnostic-only",
      qualificationEligible:
        options.qualificationEligible &&
        facts.minimumReferenceResourcesVerified &&
        Object.values(profiles).every(
          (profile) => profile.qualificationIssues.length === 0,
        ),
      diagnostic: options.diagnostic,
      run: {
        id: runId,
        status: "complete",
        startedAt,
        completedAt: new Date().toISOString(),
        reportPath,
        temporaryRootDisposition: "removed after measurements completed",
      },
      monitor: { revision, runnerSha256 },
      source,
      package: installed.package,
      environment: facts,
      protocol: {
        scope:
          "installed public CLI performance protocol; this is not the complete final qualification matrix",
        profiles: options.profiles,
        profileStatus: Object.fromEntries(
          DEFAULTS.profiles.map((profile) => [
            profile,
            options.profiles.includes(profile)
              ? options.qualificationEligible
                ? "executed-full-protocol"
                : "executed-diagnostic"
              : "unrun; omitted by selected diagnostic scope",
          ]),
        ),
        warmups: options.warmups,
        spawnedSamplesPerQuery: options.samples,
        absentCacheBuildSamplesPerProfile: options.buildSamples,
        timingIncludesProcessStartup: true,
        directInProcessLookup: {
          status: "unrun",
          reason:
            "This runner measures the required end-to-end installed CLI protocol only.",
        },
        smallRepositoryAndFirstQueryAfterEdit: { status: "unrun" },
        packageProviderBrowserPlatformSafetyAndReaderRows: {
          status: "unrun by this performance runner",
        },
      },
      thresholds: {
        discoveryShowBoundedContextP95Milliseconds: { S: 250, L: 750 },
        decisionImpactP95Milliseconds: { S: 500, L: 1000 },
        absentCacheBuildP95Milliseconds: { S: 3000, L: 15000 },
        qualificationCompared: thresholdProtocolEligible,
      },
      profiles,
    };
    report.thresholdResults = Object.fromEntries(
      Object.entries(profiles).map(([profile, result]) => [
        profile,
        {
          queryRows: result.queries.map((query) => ({
            id: query.id,
            category: query.category,
            qualificationRequired: query.qualificationRequired,
            oracleStatus: query.oracleStatus,
            qualificationIssues: query.qualificationIssues,
            completenessNotes: query.completenessNotes,
            candidateCount: query.rawSamples.at(-1)?.candidateCount ?? null,
            returnedRecordCount:
              query.rawSamples.at(-1)?.returnedRecordCount ?? null,
            omittedRecordCount:
              query.rawSamples.at(-1)?.omittedRecordCount ?? null,
            maximumDiscoveredDepth:
              query.rawSamples.at(-1)?.maximumDiscoveredDepth ?? null,
            maximumReturnedCandidatePathDepth:
              query.rawSamples.at(-1)?.maximumReturnedCandidatePathDepth ??
              null,
            p95Milliseconds: query.summary.p95Milliseconds,
            targetMilliseconds:
              query.category === "decision-context" ||
              query.category === "impact"
                ? report.thresholds.decisionImpactP95Milliseconds[profile]
                : report.thresholds.discoveryShowBoundedContextP95Milliseconds[
                    profile
                  ],
            comparison: compareQueryThreshold({
              protocolEligible: report.thresholds.qualificationCompared,
              query,
              p95Milliseconds: query.summary.p95Milliseconds,
              targetMilliseconds:
                query.category === "decision-context" ||
                query.category === "impact"
                  ? report.thresholds.decisionImpactP95Milliseconds[profile]
                  : report.thresholds
                      .discoveryShowBoundedContextP95Milliseconds[profile],
            }),
          })),
          absentCacheBuild: {
            p95Milliseconds: result.absentCacheBuild.summary.p95Milliseconds,
            targetMilliseconds:
              report.thresholds.absentCacheBuildP95Milliseconds[profile],
            comparison: report.thresholds.qualificationCompared
              ? result.absentCacheBuild.summary.p95Milliseconds <=
                report.thresholds.absentCacheBuildP95Milliseconds[profile]
                ? "pass"
                : "fail"
              : "not-compared",
          },
        },
      ]),
    );
    await rm(temporaryRoot, { recursive: true, force: true });
    await writeQualificationProgress(reportPath, report);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } catch (error) {
    checkpoint.status = "failed";
    checkpoint.qualificationEligible = false;
    checkpoint.failedAt = new Date().toISOString();
    checkpoint.failure = { message: error.message };
    checkpoint.temporaryRootDisposition = temporaryRoot
      ? "retained after failure for inspection"
      : "not created before failure";
    try {
      await persist();
    } catch (checkpointError) {
      process.stderr.write(
        `Could not persist failed-run status: ${checkpointError.message}\n`,
      );
    }
    throw error;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    await main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
