import assert from "node:assert/strict";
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

function evaluate(findings, exitCode) {
  const rawOutput = findings
    .map((finding) => JSON.stringify(finding))
    .join("\n");
  return classifySecretScan({ rawOutput, exitCode, repositoryRoot });
}

const reviewedRows = tuples.map(findingFor);
assert.deepEqual(evaluate([], 0), { accepted: true, findingCount: 0 });
assert.deepEqual(evaluate(reviewedRows, 183), {
  accepted: true,
  findingCount: 2,
});

for (const mutate of [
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
    row.Raw = `${row.Raw}x`;
  },
  (row) => {
    row.Verified = true;
  },
  (row) => {
    row.SecretParts.key = "changed";
  },
]) {
  const changedRows = structuredClone(reviewedRows);
  mutate(changedRows[0]);
  assert.equal(evaluate(changedRows, 183).accepted, false);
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
