#!/usr/bin/env node

import assert from "node:assert/strict";
import {
  readProviderContract,
  validateReferenceHostProof,
  verifyStorageObservation,
} from "./reference-host-proof.mjs";
import { compareReferenceHostEvidence } from "./architecture-performance-qualification-gate.mjs";

const expected = {
  runId: "50102707588",
  runAttempt: "1",
  githubSha: "30f57f41452d3d0ba48db3324dd22fc5d4771bb0",
  workflowRef:
    "juangcarmona/arcshape/.github/workflows/architecture-browser-qualification.yml@refs/heads/example",
  workflowSha: "30f57f41452d3d0ba48db3324dd22fc5d4771bb0",
  jobId: "qualify",
  runnerName: "GitHub Actions 1000077037",
  candidateSha: "30f57f41452d3d0ba48db3324dd22fc5d4771bb0",
  harnessSha: "30f57f41452d3d0ba48db3324dd22fc5d4771bb0",
  workflowPath: ".github/workflows/architecture-browser-qualification.yml",
  jobName: "Browser qualification / Linux x64 / Node 24",
};
const contract = {
  sha256: "67e6a09de7018a0877f7fdc7bc253a6473f2ed883e556098b59432fcb3b4f674",
  sourceHtmlSha256:
    "6edbc2c4bb3b776554f1bcf780fc181c2b047772c41c96d268bb803f9f5fec6e",
};

function fixture() {
  const observation = {
    pathLabel: "runner-temp",
    mountSource: "/dev/sda1",
    filesystem: "ext4",
    mountTarget: "/home/runner/work/_temp",
    devices: [
      { name: "sda", path: "/dev/sda", type: "disk", rota: 1 },
      { name: "sda1", path: "/dev/sda1", type: "part", rota: 1 },
    ],
  };
  return {
    observation,
    proof: {
      schema: "arcshape/reference-host-proof-v1",
      status: "verified",
      contract,
      context: {
        repository: "juangcarmona/arcshape",
        repositoryId: 1421716074,
        runId: expected.runId,
        runAttempt: expected.runAttempt,
        eventName: "workflow_dispatch",
        githubSha: expected.githubSha,
        workflowRef: expected.workflowRef,
        workflowSha: expected.workflowSha,
        jobId: expected.jobId,
        runnerName: expected.runnerName,
        runnerEnvironment: "github-hosted",
        runnerOS: "Linux",
        runnerArch: "X64",
        serverUrl: "https://github.com",
      },
      binding: {
        candidateSha: expected.candidateSha,
        harnessSha: expected.harnessSha,
        workflowPath: expected.workflowPath,
        expectedJobName: expected.jobName,
      },
      api: {
        repository: {
          status: 200,
          parsed: {
            id: 1421716074,
            full_name: "juangcarmona/arcshape",
            private: false,
            visibility: "public",
          },
        },
        run: {
          status: 200,
          parsed: {
            id: 50102707588,
            run_attempt: 1,
            head_sha: expected.githubSha,
            path: expected.workflowPath,
            event: "workflow_dispatch",
            name: "Architecture browser qualification",
            workflow_id: 458186493,
            repository: { id: 1421716074 },
          },
        },
        job: {
          status: 200,
          parsed: {
            id: 154478275243,
            run_id: 50102707588,
            run_attempt: 1,
            head_sha: expected.githubSha,
            name: expected.jobName,
            workflow_name: "Architecture browser qualification",
            runner_name: expected.runnerName,
            labels: ["ubuntu-latest"],
          },
        },
        jobs: { status: 200 },
        matchingJobCount: 1,
      },
      storageObservations: [observation],
    },
  };
}

await readProviderContract();
const valid = fixture();
assert.deepEqual(validateReferenceHostProof(valid.proof, expected), {
  valid: true,
  failures: [],
});
const providerBacked = verifyStorageObservation(
  valid.proof,
  valid.observation,
  expected,
);
assert.equal(providerBacked.verified, true);
assert.equal(providerBacked.verificationBasis, "github-hosted-runner-contract");
assert.equal(providerBacked.nonrotationalObserved, false);
const reportStorage = {
  observation: valid.observation,
  localSsdVerified: true,
  verificationBasis: providerBacked.verificationBasis,
  nonrotationalObserved: false,
  providerContract: providerBacked.providerContract,
  referenceHostProof: {
    sha256: "b".repeat(64),
    candidateSha: expected.candidateSha,
    harnessSha: expected.harnessSha,
    runId: expected.runId,
    runAttempt: expected.runAttempt,
    jobId: valid.proof.api.job.parsed.id,
  },
};
const report = { environment: { storage: reportStorage } };
const loaded = {
  proof: valid.proof,
  sha256: reportStorage.referenceHostProof.sha256,
};
assert.equal(
  compareReferenceHostEvidence(report, loaded, expected.candidateSha, expected)
    .accepted,
  true,
);
reportStorage.localSsdVerified = false;
assert.equal(
  compareReferenceHostEvidence(report, loaded, expected.candidateSha, expected)
    .accepted,
  false,
);
reportStorage.localSsdVerified = true;
reportStorage.referenceHostProof.sha256 = "c".repeat(64);
assert.equal(
  compareReferenceHostEvidence(report, loaded, expected.candidateSha, expected)
    .accepted,
  false,
);

const local = fixture();
local.observation.devices[0].rota = 0;
local.observation.devices[1].rota = 0;
const guestObserved = verifyStorageObservation(
  null,
  local.observation,
  expected,
);
assert.equal(guestObserved.verified, true);
assert.equal(guestObserved.verificationBasis, "guest-block-observation");
assert.equal(guestObserved.nonrotationalObserved, true);
const nativeStorage = {
  observation: local.observation,
  localSsdVerified: guestObserved.localSsdVerified,
  verificationBasis: guestObserved.verificationBasis,
  nonrotationalObserved: guestObserved.nonrotationalObserved,
  providerContract: guestObserved.providerContract,
  referenceHostProof: null,
};
const nativeReport = { environment: { storage: nativeStorage } };
assert.equal(
  compareReferenceHostEvidence(
    nativeReport,
    null,
    expected.candidateSha,
    expected,
  ).accepted,
  true,
);
const rotationalStorage = structuredClone(nativeStorage);
rotationalStorage.observation = valid.observation;
const rotationalReport = { environment: { storage: rotationalStorage } };
assert.equal(
  compareReferenceHostEvidence(
    rotationalReport,
    null,
    expected.candidateSha,
    expected,
  ).accepted,
  false,
);
nativeStorage.verificationBasis = "github-hosted-runner-contract";
assert.equal(
  compareReferenceHostEvidence(
    nativeReport,
    null,
    expected.candidateSha,
    expected,
  ).accepted,
  false,
);
nativeStorage.verificationBasis = guestObserved.verificationBasis;
nativeStorage.referenceHostProof = {};
assert.equal(
  compareReferenceHostEvidence(
    nativeReport,
    null,
    expected.candidateSha,
    expected,
  ).accepted,
  false,
);
nativeStorage.referenceHostProof = null;
assert.equal(
  verifyStorageObservation(null, valid.observation, expected).verified,
  false,
);

const malformedProof = fixture();
malformedProof.proof.status = "captured";
assert.equal(
  compareReferenceHostEvidence(
    report,
    { proof: malformedProof.proof, sha256: "d".repeat(64) },
    expected.candidateSha,
    expected,
  ).accepted,
  false,
);
assert.equal(
  compareReferenceHostEvidence(
    nativeReport,
    { proof: null, sha256: "e".repeat(64) },
    expected.candidateSha,
    expected,
  ).accepted,
  false,
);

for (const mutate of [
  (proof) => {
    proof.api.repository.parsed.private = true;
  },
  (proof) => {
    proof.context.runnerEnvironment = "self-hosted";
  },
  (proof) => {
    proof.api.run.parsed.run_attempt = 2;
  },
  (proof) => {
    proof.api.job.parsed.id = 0;
  },
  (proof) => {
    proof.api.job.parsed.labels = ["self-hosted"];
  },
  (proof) => {
    proof.binding.candidateSha = "f".repeat(40);
  },
  (proof) => {
    proof.binding.workflowPath = ".github/workflows/other.yml";
  },
  (proof) => {
    proof.contract.sha256 = "0".repeat(64);
  },
]) {
  const altered = fixture();
  mutate(altered.proof);
  assert.equal(
    validateReferenceHostProof(altered.proof, expected).valid,
    false,
  );
}

for (const filesystem of ["overlay", "tmpfs", "nfs4"]) {
  const altered = fixture();
  altered.observation.filesystem = filesystem;
  altered.proof.storageObservations[0] = altered.observation;
  assert.equal(
    verifyStorageObservation(altered.proof, altered.observation, expected)
      .verified,
    false,
  );
}

const noProof = verifyStorageObservation(null, valid.observation, expected);
assert.equal(noProof.verified, false);
process.env.ARCSHAPE_LOCAL_SSD_VERIFIED = "true";
assert.equal(
  verifyStorageObservation(null, valid.observation, expected).verified,
  false,
);
process.stdout.write("Reference-host proof contract tests passed.\n");
