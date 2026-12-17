#!/usr/bin/env node

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  CONTRACT_SHA256,
  expectedReferenceHostBindings,
  probeStorage,
  readProviderContract,
  validateReferenceHostProof,
} from "./reference-host-proof.mjs";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const outputValue = process.env.ARCSHAPE_PROOF_OUTPUT;
const outputPath = outputValue ? resolve(outputValue) : "";
const candidateRoot = resolve(
  process.env.ARCSHAPE_CANDIDATE_ROOT ??
    join(process.env.GITHUB_WORKSPACE ?? ".", "candidate"),
);
const harnessRoot = resolve(
  process.env.ARCSHAPE_HARNESS_ROOT ??
    join(process.env.GITHUB_WORKSPACE ?? ".", "harness"),
);
const token = process.env.GH_TOKEN;
const expected = expectedReferenceHostBindings();
const workflowFile = expected.workflowPath;

function gitRevision(root) {
  return execFileSync("git", ["-C", root, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
}

function gitWorkingTreeClean(root) {
  return (
    execFileSync(
      "git",
      ["-C", root, "status", "--porcelain", "--untracked-files=no"],
      { encoding: "utf8" },
    ).trim() === ""
  );
}

async function fetchJson(url) {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  const text = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      `GitHub API returned non-JSON metadata (${response.status}).`,
    );
  }
  if (!response.ok)
    throw new Error(`GitHub API request failed with HTTP ${response.status}.`);
  return { url, status: response.status, text, parsed };
}

async function main() {
  if (!outputPath || outputPath === resolve(".") || !token)
    throw new Error("Proof output path or ephemeral GitHub token is missing.");
  if (!/^[0-9a-f]{40}$/.test(expected.candidateSha ?? ""))
    throw new Error("Candidate SHA must be a full lowercase commit SHA.");
  if (!/^[0-9a-f]{40}$/.test(expected.harnessSha ?? ""))
    throw new Error("Harness SHA must be a full lowercase commit SHA.");
  if (!candidateRoot || !harnessRoot || !workflowFile)
    throw new Error("Candidate, harness, or workflow binding is missing.");
  const { contract } = await readProviderContract();
  const actualHarnessSha = gitRevision(harnessRoot);
  const actualCandidateSha = gitRevision(candidateRoot);
  if (actualHarnessSha !== expected.harnessSha)
    throw new Error(
      "Harness checkout does not match the workflow SHA binding.",
    );
  if (actualCandidateSha !== expected.candidateSha)
    throw new Error("Candidate checkout does not match the requested SHA.");
  if (!gitWorkingTreeClean(harnessRoot) || !gitWorkingTreeClean(candidateRoot))
    throw new Error("Harness or candidate tracked worktree is dirty.");
  if (process.env.GITHUB_REPOSITORY !== contract.repository.fullName)
    throw new Error(
      "Workflow repository is not the pinned public ArcShape repository.",
    );
  if (process.env.ARCSHAPE_CONTEXT_RUNNER_ENVIRONMENT !== "github-hosted")
    throw new Error("Runner context does not identify a GitHub-hosted runner.");

  const base = "https://api.github.com";
  const repository = await fetchJson(
    `${base}/repos/${contract.repository.fullName}`,
  );
  const run = await fetchJson(
    `${base}/repos/${contract.repository.fullName}/actions/runs/${encodeURIComponent(expected.runId)}`,
  );
  const jobs = await fetchJson(
    `${base}/repos/${contract.repository.fullName}/actions/runs/${encodeURIComponent(expected.runId)}/jobs?per_page=100`,
  );
  const matchingJobs = (jobs.parsed.jobs ?? []).filter(
    (job) =>
      job.name === expected.jobName &&
      job.workflow_name === run.parsed.name &&
      job.run_id === Number(expected.runId) &&
      job.run_attempt === Number(expected.runAttempt) &&
      job.head_sha === expected.githubSha &&
      job.runner_name === expected.runnerName &&
      Array.isArray(job.labels) &&
      job.labels.includes(contract.runner.label),
  );
  const job = matchingJobs.length === 1 ? matchingJobs[0] : null;
  const workflowContext = {
    repository: process.env.GITHUB_REPOSITORY,
    repositoryId: Number(
      process.env.ARCSHAPE_CONTEXT_REPOSITORY_ID ??
        process.env.GITHUB_REPOSITORY_ID,
    ),
    runId: process.env.ARCSHAPE_CONTEXT_RUN_ID,
    runAttempt: process.env.ARCSHAPE_CONTEXT_RUN_ATTEMPT,
    eventName: process.env.GITHUB_EVENT_NAME,
    githubSha: process.env.ARCSHAPE_CONTEXT_SHA,
    workflowRef: process.env.ARCSHAPE_CONTEXT_WORKFLOW_REF,
    workflowSha: process.env.ARCSHAPE_CONTEXT_WORKFLOW_SHA,
    jobId: process.env.ARCSHAPE_CONTEXT_JOB_ID,
    runnerName: process.env.ARCSHAPE_CONTEXT_RUNNER_NAME,
    runnerEnvironment: process.env.ARCSHAPE_CONTEXT_RUNNER_ENVIRONMENT,
    runnerOS: process.env.RUNNER_OS,
    runnerArch: process.env.RUNNER_ARCH,
    serverUrl: process.env.GITHUB_SERVER_URL,
  };
  const proof = {
    schema: "arcshape/reference-host-proof-v1",
    status: "verified",
    capturedAt: new Date().toISOString(),
    context: workflowContext,
    binding: {
      candidateSha: actualCandidateSha,
      harnessSha: actualHarnessSha,
      workflowPath: workflowFile,
      expectedJobName: expected.jobName,
    },
    contract: {
      sha256: CONTRACT_SHA256,
      sourceHtmlSha256: contract.sourceHtmlSha256,
      sourceUrl: contract.sourceUrl,
      retrievedAt: contract.retrievedAt,
      runner: contract.runner,
    },
    api: {
      repository,
      run,
      jobs,
      job: job ? { status: jobs.status, text: jobs.text, parsed: job } : null,
      matchingJobCount: matchingJobs.length,
    },
    storageObservations: [
      probeStorage(process.env.RUNNER_TEMP, "runner-temp"),
      probeStorage(tmpdir(), "system-temp"),
    ],
  };
  const validation = validateReferenceHostProof(proof, expected);
  proof.validation = validation;
  proof.status = validation.valid ? "verified" : "blocked";
  await mkdir(dirname(outputPath), { recursive: true });
  const bytes = Buffer.from(`${JSON.stringify(proof, null, 2)}\n`);
  await writeFile(outputPath, bytes, { mode: 0o600 });
  process.stdout.write(
    `${JSON.stringify({ status: proof.status, path: outputPath, sha256: sha256(bytes), failures: validation.failures })}\n`,
  );
  if (!validation.valid) process.exitCode = 1;
}

main().catch(async (error) => {
  const failed = {
    schema: "arcshape/reference-host-proof-v1",
    status: "blocked",
    capturedAt: new Date().toISOString(),
    binding: {
      candidateSha: expected.candidateSha ?? null,
      harnessSha: expected.harnessSha ?? null,
      workflowPath: workflowFile ?? null,
      expectedJobName: expected.jobName ?? null,
    },
    context: {
      repository: process.env.GITHUB_REPOSITORY ?? null,
      repositoryId:
        process.env.ARCSHAPE_CONTEXT_REPOSITORY_ID ??
        process.env.GITHUB_REPOSITORY_ID ??
        null,
      runId: process.env.ARCSHAPE_CONTEXT_RUN_ID ?? null,
      runAttempt: process.env.ARCSHAPE_CONTEXT_RUN_ATTEMPT ?? null,
      githubSha: process.env.ARCSHAPE_CONTEXT_SHA ?? null,
      workflowRef: process.env.ARCSHAPE_CONTEXT_WORKFLOW_REF ?? null,
      workflowSha: process.env.ARCSHAPE_CONTEXT_WORKFLOW_SHA ?? null,
      jobId: process.env.ARCSHAPE_CONTEXT_JOB_ID ?? null,
      runnerName: process.env.ARCSHAPE_CONTEXT_RUNNER_NAME ?? null,
      runnerEnvironment:
        process.env.ARCSHAPE_CONTEXT_RUNNER_ENVIRONMENT ?? null,
      runnerOS: process.env.RUNNER_OS ?? null,
      runnerArch: process.env.RUNNER_ARCH ?? null,
    },
    error: error.message,
  };
  try {
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(failed, null, 2)}\n`, {
      mode: 0o600,
    });
  } catch {
    // The shell step still fails if evidence storage itself is unavailable.
  }
  process.stderr.write(`Hosted runner proof blocked: ${error.message}\n`);
  process.exitCode = 1;
});
