import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  assertReviewedBlob,
  classifySecretScan,
  hasScannerError,
  loadReviewedFindingTuples,
} from "./run-secret-scan.mjs";

const repositoryRoot = process.cwd();
const tuples = loadReviewedFindingTuples(repositoryRoot);

function findingFor(tuple) {
  return {
    SourceMetadata: {
      Data: {
        Git: {
          commit: tuple.commit,
          file: tuple.file,
          line: tuple.line,
          email: "reviewed fixture author",
          repository: "file:///tmp/",
          timestamp: "2026-12-16 17:27:08 +0000",
        },
      },
    },
    SourceID: 1,
    SourceType: 16,
    SourceName: "trufflehog - git",
    DetectorType: 411,
    DetectorName: "ProtocolsIO",
    DetectorDescription:
      "Protocols.io is a platform for developing and sharing reproducible research protocols. The API keys can be used to access and manage protocols and data on the platform.",
    DecoderName: "PLAIN",
    Verified: false,
    VerificationFromCache: false,
    Raw: tuple.raw,
    RawV2: "",
    Redacted: "",
    ExtraData: null,
    StructuredData: null,
    SecretParts: { key: tuple.raw },
  };
}

function evaluate(findings, exitCode, range) {
  const rawOutput = findings
    .map((finding) => JSON.stringify(finding))
    .join("\n");
  return classifySecretScan({ rawOutput, exitCode, repositoryRoot, range });
}

const reviewedRows = tuples.map(findingFor);
assert.equal(tuples.length, 6);
assert.equal(
  tuples.find(
    (tuple) =>
      tuple.file ===
      "docs/delivery/epic-129/evidence/standalone-runtime-network-97827b8.json",
  )?.line,
  30,
);
assert.equal(
  tuples.find(
    (tuple) =>
      tuple.file ===
      "docs/delivery/epic-129/evidence/browser-82454ac7/outcome.json",
  )?.line,
  13,
);
assert.deepEqual(evaluate([], 0), { accepted: true, findingCount: 0 });
assert.deepEqual(evaluate(reviewedRows, 183), {
  accepted: true,
  findingCount: 6,
});

const commitParent = (commit) =>
  execFileSync("git", ["rev-parse", `${commit}^`], {
    cwd: repositoryRoot,
    encoding: "utf8",
  }).trim();
const oldRange = {
  base: commitParent("273b3c42bcaf311724371f70a5d2d06dad51fae5"),
  head: commitParent("bac062b169fd5d62c254583c9140320181a20838"),
};
const protocolRange = {
  base: "273b3c42bcaf311724371f70a5d2d06dad51fae5",
  head: "bac062b169fd5d62c254583c9140320181a20838",
};
const qualificationCommit = "73bd3f10ad50f0920822e18d6d2b7b228aa488da";
const qualificationRange = {
  base: commitParent(qualificationCommit),
  head: qualificationCommit,
};
const browserOutcomeCommit = "c5161e8edd8580a3207d0cf4bc65b385562ee1fe";
const browserOutcomeRange = {
  base: commitParent(browserOutcomeCommit),
  head: browserOutcomeCommit,
};
const navigationDiagnosticCommit = "1876ce86d0a6ba1cba440898d2982bfd6db42e32";
const navigationDiagnosticRange = {
  base: commitParent(navigationDiagnosticCommit),
  head: navigationDiagnosticCommit,
};
const oldRows = reviewedRows.filter(
  (row) =>
    row.SourceMetadata.Data.Git.commit ===
    "273b3c42bcaf311724371f70a5d2d06dad51fae5",
);
const protocolRows = reviewedRows.filter(
  (row) =>
    row.SourceMetadata.Data.Git.commit ===
    "bac062b169fd5d62c254583c9140320181a20838",
);
const qualificationRows = reviewedRows.filter(
  (row) => row.SourceMetadata.Data.Git.commit === qualificationCommit,
);
const browserOutcomeRows = reviewedRows.filter(
  (row) => row.SourceMetadata.Data.Git.commit === browserOutcomeCommit,
);
const navigationDiagnosticRows = reviewedRows.filter(
  (row) => row.SourceMetadata.Data.Git.commit === navigationDiagnosticCommit,
);
assert.equal(oldRows.length, 2);
assert.equal(protocolRows.length, 1);
assert.equal(qualificationRows.length, 1);
assert.equal(browserOutcomeRows.length, 1);
assert.equal(navigationDiagnosticRows.length, 1);
assert.equal(
  navigationDiagnosticRows[0].SourceMetadata.Data.Git.file,
  "docs/delivery/epic-129/evidence/navigation-diagnostic-22b4f1/series.json",
);
assert.equal(navigationDiagnosticRows[0].SourceMetadata.Data.Git.line, 8);
assert.equal(
  qualificationRows[0].SourceMetadata.Data.Git.file,
  "docs/delivery/epic-129/evidence/browser-7049210/outcome.json",
);
assert.equal(qualificationRows[0].SourceMetadata.Data.Git.line, 33);
assert.equal(
  browserOutcomeRows[0].SourceMetadata.Data.Git.file,
  "docs/delivery/epic-129/evidence/browser-82454ac7/outcome.json",
);
assert.equal(browserOutcomeRows[0].SourceMetadata.Data.Git.line, 13);
assert.deepEqual(evaluate(oldRows, 183, oldRange), {
  accepted: true,
  findingCount: 2,
});
assert.deepEqual(evaluate(protocolRows, 183, protocolRange), {
  accepted: true,
  findingCount: 1,
});
assert.deepEqual(evaluate(qualificationRows, 183, qualificationRange), {
  accepted: true,
  findingCount: 1,
});
assert.deepEqual(evaluate(browserOutcomeRows, 183, browserOutcomeRange), {
  accepted: true,
  findingCount: 1,
});
assert.deepEqual(
  evaluate(navigationDiagnosticRows, 183, navigationDiagnosticRange),
  { accepted: true, findingCount: 1 },
);
assert.equal(
  evaluate(navigationDiagnosticRows, 183, browserOutcomeRange).accepted,
  false,
);
assert.equal(
  evaluate(browserOutcomeRows, 183, navigationDiagnosticRange).accepted,
  false,
);
assert.equal(evaluate(reviewedRows, 183, oldRange).accepted, false);
assert.equal(evaluate(oldRows, 183, protocolRange).accepted, false);
assert.equal(evaluate(qualificationRows, 183, protocolRange).accepted, false);
assert.equal(
  evaluate(browserOutcomeRows, 183, qualificationRange).accepted,
  false,
);
assert.equal(evaluate([], 183, { base: "HEAD", head: "HEAD" }).accepted, false);
assert.equal(evaluate(oldRows, 183).accepted, false);
assert.equal(
  evaluate(
    [
      reviewedRows[0],
      reviewedRows[1],
      reviewedRows[2],
      reviewedRows[2],
      reviewedRows[4],
      reviewedRows[5],
    ],
    183,
  ).accepted,
  false,
);

const mutations = [
  (row) => {
    row.DetectorName = "OtherDetector";
  },
  (row) => {
    row.DetectorType += 1;
  },
  (row) => {
    row.SourceName = "trufflehog - filesystem";
  },
  (row) => {
    row.SourceMetadata.Data.Git.file += ".changed";
  },
  (row) => {
    row.SourceMetadata.Data.Git.commit =
      "0000000000000000000000000000000000000000";
  },
  (row) => {
    row.SourceMetadata.Data.Git.line += 1;
  },
  (row) => {
    row.Raw = `${row.Raw}x`;
  },
  (row) => {
    row.Verified = true;
  },
  (row) => {
    row.SecretParts.key = "changed";
  },
];
for (const index of tuples.keys()) {
  for (const mutate of mutations) {
    const changedRows = structuredClone(reviewedRows);
    mutate(changedRows[index]);
    assert.equal(evaluate(changedRows, 183).accepted, false);
  }
}

assert.equal(evaluate(reviewedRows, 0).accepted, false);
assert.equal(evaluate([], 183).accepted, false);
assert.equal(evaluate([], 1).accepted, false);
const malformedSentinel = "SYNTHETIC_RAW_SCANNER_SENTINEL";
assert.throws(
  () =>
    classifySecretScan({
      rawOutput: `{"partial":"${malformedSentinel}`,
      exitCode: 183,
      repositoryRoot,
    }),
  (error) => {
    assert.equal(error.message, "Scanner output contains malformed JSON");
    assert.equal(error.message.includes(malformedSentinel), false);
    return true;
  },
);
assert.equal(hasScannerError('{"level":"error","msg":"scan failed"}'), true);
assert.equal(hasScannerError('{"level":"info","msg":"scan started"}'), false);

assertReviewedBlob({
  path: "reviewed-file",
  historicalBlob: "same-blob",
  currentBlob: "same-blob",
  historicalBytes: Buffer.from("same bytes"),
  currentBytes: Buffer.from("same bytes"),
});
assert.throws(() =>
  assertReviewedBlob({
    path: "reviewed-file",
    historicalBlob: "reviewed-blob",
    currentBlob: "changed-blob",
    historicalBytes: Buffer.from("same bytes"),
    currentBytes: Buffer.from("same bytes"),
  }),
);
assert.throws(() =>
  assertReviewedBlob({
    path: "reviewed-file",
    historicalBlob: "same-blob",
    currentBlob: "same-blob",
    historicalBytes: Buffer.from("reviewed bytes"),
    currentBytes: Buffer.from("changed bytes"),
  }),
);

const actualFixturePath = process.argv[2];
const actualFixtureStatus = Number(process.argv[3]);
if (actualFixturePath) {
  const actualStderr = readFileSync(process.argv[4], "utf8");
  assert.equal(
    actualFixtureStatus,
    183,
    "the synthetic scanner fixture must produce its expected positive exit",
  );
  assert.equal(
    hasScannerError(actualStderr),
    false,
    "the synthetic scan must not report a scanner error",
  );
  const actualSyntheticRows = readFileSync(actualFixturePath, "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  assert.ok(
    actualSyntheticRows.length > 0,
    "the scanner must emit a finding for its positive fixture",
  );
  assert.equal(
    evaluate(actualSyntheticRows, actualFixtureStatus).accepted,
    false,
    "the actual synthetic scanner finding must not match the reviewed repository tuple",
  );
  assert.equal(
    evaluate([reviewedRows[0], ...actualSyntheticRows], 183).accepted,
    false,
    "a reviewed finding mixed with the actual synthetic finding must fail closed",
  );
} else {
  throw new Error(
    "Pass the actual synthetic scanner JSON path and exit status",
  );
}

console.log(
  "Secret scan classifier rejected changed, malformed, mismatched, and synthetic findings.",
);
