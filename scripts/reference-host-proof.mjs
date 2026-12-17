import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONTRACT_PATH = resolve(
  ROOT,
  "docs/delivery/epic-129/evidence/reference-provider/github-hosted-runner-contract.json",
);
export const CONTRACT_SHA256 =
  "67e6a09de7018a0877f7fdc7bc253a6473f2ed883e556098b59432fcb3b4f674";
const SOURCE_HTML_SHA256 =
  "6edbc2c4bb3b776554f1bcf780fc181c2b047772c41c96d268bb803f9f5fec6e";
const REPOSITORY = Object.freeze({
  id: 1421716074,
  fullName: "juangcarmona/arcshape",
  visibility: "public",
});
const RUNNER = Object.freeze({
  label: "ubuntu-latest",
  operatingSystem: "Linux",
  logicalCpus: 4,
  memoryLabel: "16 GB",
  storageLabel: "14 GB SSD",
  architecture: "x64",
});
const ACCEPTED_FILESYSTEMS = new Set(["ext4", "xfs", "btrfs"]);

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

export async function readProviderContract() {
  const bytes = await readFile(CONTRACT_PATH);
  if (sha256(bytes) !== CONTRACT_SHA256)
    throw new Error(
      "The checked-in hosted-runner contract changed from its pin.",
    );
  const contract = JSON.parse(bytes.toString("utf8"));
  if (
    contract.schema !== "arcshape/reference-host-provider-contract-v1" ||
    contract.sourceHtmlSha256 !== SOURCE_HTML_SHA256 ||
    JSON.stringify(contract.repository) !== JSON.stringify(REPOSITORY) ||
    JSON.stringify(contract.runner) !== JSON.stringify(RUNNER)
  )
    throw new Error(
      "The hosted-runner contract does not match the pinned public provider facts.",
    );
  return { contract, sha256: CONTRACT_SHA256 };
}

function parseDeviceTree(node, rows = []) {
  if (!node || typeof node !== "object") return rows;
  rows.push({
    name: node.name,
    path: node.path ?? null,
    type: node.type,
    rota:
      node.rota === undefined || node.rota === null ? null : Number(node.rota),
  });
  for (const child of node.children ?? []) parseDeviceTree(child, rows);
  return rows;
}

export function probeStorage(path, pathLabel) {
  try {
    const mountResult = JSON.parse(
      execFileSync(
        "findmnt",
        [
          "--json",
          "--target",
          path,
          "--output",
          "SOURCE,FSTYPE,TARGET,OPTIONS",
        ],
        { encoding: "utf8" },
      ),
    );
    const mount = mountResult.filesystems?.[0];
    if (!mount) throw new Error("findmnt returned no filesystem row");
    const source = String(mount.source ?? "").replace(/\[.*$/, "");
    const blockResult = JSON.parse(
      execFileSync(
        "lsblk",
        [
          "--json",
          "--paths",
          "--inverse",
          "--output",
          "NAME,PATH,TYPE,ROTA",
          source,
        ],
        { encoding: "utf8" },
      ),
    );
    const devices = (blockResult.blockdevices ?? []).flatMap((node) =>
      parseDeviceTree(node),
    );
    return {
      pathLabel,
      mountSource: source,
      filesystem: mount.fstype ?? null,
      mountTarget: mount.target ?? null,
      mountOptions: mount.options ?? null,
      devices,
    };
  } catch (error) {
    return { pathLabel, error: error.message };
  }
}

function stableStorageShape(observation) {
  return {
    pathLabel: observation?.pathLabel,
    mountSource: observation?.mountSource,
    filesystem: observation?.filesystem,
    mountTarget: observation?.mountTarget,
    devices: observation?.devices,
  };
}

function equalJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function validateReferenceHostProof(proof, expected) {
  const failures = [];
  const require = (condition, message) => {
    if (!condition) failures.push(message);
  };
  require(proof?.schema ===
    "arcshape/reference-host-proof-v1", "proof schema is unsupported");
  require(proof?.status === "verified", "proof capture did not verify");
  require(proof?.contract?.sha256 ===
    CONTRACT_SHA256, "provider contract digest is missing or mismatched");
  require(proof?.contract?.sourceHtmlSha256 ===
    SOURCE_HTML_SHA256, "provider source digest is missing or mismatched");
  require(equalJson(
    proof?.api?.repository?.parsed && {
      id: proof.api.repository.parsed.id,
      fullName: proof.api.repository.parsed.full_name,
      private: proof.api.repository.parsed.private,
      visibility: proof.api.repository.parsed.visibility,
    },
    {
      id: REPOSITORY.id,
      fullName: REPOSITORY.fullName,
      private: false,
      visibility: REPOSITORY.visibility,
    },
  ), "API repository identity is not the expected public repository");
  require(proof?.api?.repository?.status ===
    200, "API repository response was not successful");
  require(proof?.api?.run?.status ===
    200, "API workflow-run response was not successful");
  require(proof?.api?.jobs?.status ===
    200, "API workflow-jobs response was not successful");

  const context = proof?.context ?? {};
  const run = proof?.api?.run?.parsed ?? {};
  const job = proof?.api?.job?.parsed ?? {};
  require(String(context.repository) ===
    REPOSITORY.fullName, "GitHub context repository mismatches");
  require(Number(context.repositoryId) ===
    REPOSITORY.id, "GitHub context repository ID mismatches");
  require(String(context.runId) ===
    String(expected?.runId), "GitHub context run ID mismatches");
  require(String(context.runAttempt) ===
    String(expected?.runAttempt), "GitHub context run attempt mismatches");
  require(context.eventName ===
    "workflow_dispatch", "GitHub context event is not workflow_dispatch");
  require(context.serverUrl ===
    "https://github.com", "workflow is not running on github.com");
  require(context.githubSha ===
    expected?.githubSha, "GitHub context SHA mismatches");
  require(context.workflowRef ===
    expected?.workflowRef, "workflow ref mismatches");
  require(context.workflowSha ===
    expected?.workflowSha, "workflow SHA mismatches");
  require(context.jobId ===
    expected?.jobId, "workflow job identity mismatches");
  require(context.runnerName ===
    expected?.runnerName, "runner name mismatches");
  require(context.runnerEnvironment ===
    "github-hosted", "runner is not reported as GitHub-hosted");
  require(context.runnerOS === "Linux" &&
    context.runnerArch === "X64", "runner context is not Linux x64");
  require(proof?.binding?.candidateSha ===
    expected?.candidateSha, "candidate SHA mismatches");
  require(proof?.binding?.harnessSha ===
    expected?.harnessSha, "harness SHA mismatches");
  require(proof?.binding?.workflowPath ===
    expected?.workflowPath, "workflow path mismatches");
  require(proof?.binding?.expectedJobName ===
    expected?.jobName, "expected job name mismatches");

  require(run.id === Number(expected?.runId), "API run ID mismatches");
  require(run.run_attempt ===
    Number(expected?.runAttempt), "API run attempt mismatches");
  require(run.head_sha ===
    expected?.githubSha, "API run head SHA mismatches workflow context");
  require(run.path ===
    expected?.workflowPath, "API run workflow path mismatches");
  require(run.event ===
    "workflow_dispatch", "API run was not manually dispatched");
  require(typeof run.name === "string" &&
    run.name.length > 0, "API run workflow name is missing");
  require(Number.isSafeInteger(run.workflow_id) &&
    run.workflow_id > 0, "API run workflow ID is invalid");
  require(run.repository?.id ===
    REPOSITORY.id, "API run repository ID mismatches");
  require(job.run_id === Number(expected?.runId), "API job run ID mismatches");
  require(job.run_attempt ===
    Number(expected?.runAttempt), "API job attempt mismatches");
  require(job.head_sha === expected?.githubSha, "API job head SHA mismatches");
  require(job.name === expected?.jobName, "API job name mismatches");
  require(job.workflow_name ===
    run.name, "API job workflow name differs from the run");
  require(job.runner_name ===
    expected?.runnerName, "API job runner name mismatches");
  require(Array.isArray(job.labels) &&
    job.labels.includes(
      "ubuntu-latest",
    ), "API job lacks the ubuntu-latest label");
  require(Number.isSafeInteger(job.id) && job.id > 0, "API job ID is invalid");
  require(proof?.api?.matchingJobCount === 1, "API job match is not unique");

  return { valid: failures.length === 0, failures };
}

export function verifyStorageObservation(proof, observation, expected) {
  const proofCheck = proof
    ? validateReferenceHostProof(proof, expected)
    : { valid: false, failures: [] };
  const failures = [...proofCheck.failures];
  if (proof) {
    const sameProbe = proof.storageObservations?.find(
      (row) => row.pathLabel === observation?.pathLabel,
    );
    if (
      !sameProbe ||
      !equalJson(stableStorageShape(sameProbe), stableStorageShape(observation))
    )
      failures.push(
        "live output-filesystem observation differs from the captured host proof",
      );
  }
  if (observation?.error) failures.push("output-filesystem observation failed");
  if (!String(observation?.mountSource ?? "").startsWith("/dev/"))
    failures.push("output filesystem is not backed by a local device path");
  if (!ACCEPTED_FILESYSTEMS.has(observation?.filesystem))
    failures.push("output filesystem is not ext4, xfs, or btrfs");
  const disks = (observation?.devices ?? []).filter(
    (device) => device.type === "disk",
  );
  if (!disks.length)
    failures.push("output filesystem has no observed backing disk");
  if (disks.some((device) => ![0, 1].includes(device.rota)))
    failures.push("backing disk rotational state is unknown");
  const allNonrotational =
    disks.length > 0 && disks.every((device) => device.rota === 0);
  const allRotational =
    disks.length > 0 && disks.every((device) => device.rota === 1);
  if (!allNonrotational && !allRotational)
    failures.push("backing disks have mixed rotational observations");
  if (allRotational && !proof)
    failures.push(
      "provider proof is required when the guest reports rotational storage",
    );

  return {
    verified: failures.length === 0,
    failures,
    verificationBasis:
      failures.length > 0
        ? "unverified"
        : allNonrotational
          ? "guest-block-observation"
          : "github-hosted-runner-contract",
    localSsdVerified: failures.length === 0,
    nonrotationalObserved: allNonrotational,
    providerContract: {
      sha256: CONTRACT_SHA256,
      sourceHtmlSha256: SOURCE_HTML_SHA256,
      provider: "GitHub Actions",
      runnerLabel: "ubuntu-latest",
      storageLabel: "14 GB SSD",
    },
  };
}

export function readProofFileSync(path) {
  const bytes = readFileSync(path);
  return { proof: JSON.parse(bytes.toString("utf8")), sha256: sha256(bytes) };
}

export function expectedReferenceHostBindings(env = process.env) {
  return {
    runId: env.ARCSHAPE_CONTEXT_RUN_ID ?? env.GITHUB_RUN_ID,
    runAttempt: env.ARCSHAPE_CONTEXT_RUN_ATTEMPT ?? env.GITHUB_RUN_ATTEMPT,
    githubSha: env.ARCSHAPE_CONTEXT_SHA ?? env.GITHUB_SHA,
    workflowRef: env.ARCSHAPE_CONTEXT_WORKFLOW_REF ?? env.GITHUB_WORKFLOW_REF,
    workflowSha: env.ARCSHAPE_CONTEXT_WORKFLOW_SHA ?? env.GITHUB_WORKFLOW_SHA,
    jobId: env.ARCSHAPE_CONTEXT_JOB_ID ?? env.GITHUB_JOB,
    runnerName: env.ARCSHAPE_CONTEXT_RUNNER_NAME ?? env.RUNNER_NAME,
    runnerOS: env.ARCSHAPE_CONTEXT_RUNNER_OS ?? env.RUNNER_OS,
    runnerArch: env.ARCSHAPE_CONTEXT_RUNNER_ARCH ?? env.RUNNER_ARCH,
    candidateSha: env.ARCSHAPE_CANDIDATE_SHA,
    harnessSha: env.ARCSHAPE_HARNESS_SHA,
    workflowPath: env.ARCSHAPE_WORKFLOW_PATH,
    jobName: env.ARCSHAPE_JOB_NAME,
  };
}
