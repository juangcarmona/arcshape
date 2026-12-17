import assert from "node:assert/strict";
import { evaluatePerformanceQualification } from "./architecture-performance-qualification-gate.mjs";

const candidateSha = "a".repeat(40);
const requiredIds = [
  "list-architecture-views",
  "show-first-artifact",
  "bounded-decision-neighborhood",
  "bounded-decision-neighborhood-decision",
  "bounded-decision-neighborhood-impact",
];
const diagnosticIds = [
  "bounded-context-architecture-view",
  "decision-context-deep-diagnostic",
  "impact-depth-two",
];
const allIds = [...requiredIds, ...diagnosticIds];
const categories = {
  "list-architecture-views": "discovery",
  "show-first-artifact": "show",
  "bounded-decision-neighborhood": "bounded-context",
  "bounded-decision-neighborhood-decision": "decision-context",
  "bounded-decision-neighborhood-impact": "impact",
  "bounded-context-architecture-view": "bounded-context",
  "decision-context-deep-diagnostic": "decision-context-deep",
  "impact-depth-two": "impact",
};
const samples = (count) =>
  Array.from({ length: count }, () => ({ elapsedMilliseconds: 10 }));

function makeProfile() {
  const queries = allIds.map((id) => {
    const qualificationRequired = requiredIds.includes(id);
    const category = categories[id];
    const p95Milliseconds = 10;
    return {
      id,
      category,
      oracleStatus: qualificationRequired ? "verified" : "unqualified",
      qualificationRequired,
      qualificationIssues: qualificationRequired
        ? []
        : ["diagnostic-only oracle"],
      summary: { count: 100, p95Milliseconds },
      warmups: samples(5),
      rawSamples: samples(100),
    };
  });
  return {
    qualificationIssues: [],
    absentCacheBuild: {
      summary: { count: 10, p95Milliseconds: 10 },
      raw: samples(10),
    },
    queries,
  };
}

function makeReport() {
  const profiles = { S: makeProfile("S"), L: makeProfile("L") };
  const thresholdResults = Object.fromEntries(
    Object.entries(profiles).map(([profile, result]) => [
      profile,
      {
        queryRows: result.queries.map((query) => ({
          id: query.id,
          comparison: query.qualificationRequired ? "pass" : "not-compared",
          p95Milliseconds: query.summary.p95Milliseconds,
          targetMilliseconds: ["decision-context", "impact"].includes(
            query.category,
          )
            ? profile === "S"
              ? 500
              : 1000
            : profile === "S"
              ? 250
              : 750,
        })),
        absentCacheBuild: {
          comparison: "pass",
          p95Milliseconds: 10,
          targetMilliseconds: profile === "S" ? 3000 : 15000,
        },
      },
    ]),
  );
  return {
    schema: "arcshape/performance-qualification-run-v1",
    status: "executed-reference-protocol",
    qualificationEligible: true,
    diagnostic: false,
    run: { status: "complete" },
    monitor: { revision: candidateSha },
    source: {
      repository: "juangcarmona/arcshape",
      revision: candidateSha,
      workingTreeDirty: false,
      workingTreePaths: [],
      packageSource: "packages/cli",
    },
    environment: {
      minimumReferenceResourcesVerified: true,
      platform: "linux",
      architecture: "x64",
      nodeVersion: "v22.23.3",
      availableLogicalCpus: 4,
      cpuQuota: { state: "unlimited" },
      totalMemoryBytes: 8 * 1024 ** 3,
      storage: { localSsdVerified: true },
    },
    protocol: {
      profiles: ["S", "L"],
      profileStatus: {
        S: "executed-full-protocol",
        L: "executed-full-protocol",
      },
      warmups: 5,
      spawnedSamplesPerQuery: 100,
      absentCacheBuildSamplesPerProfile: 10,
    },
    thresholds: {
      qualificationCompared: true,
      discoveryShowBoundedContextP95Milliseconds: { S: 250, L: 750 },
      decisionImpactP95Milliseconds: { S: 500, L: 1000 },
      absentCacheBuildP95Milliseconds: { S: 3000, L: 15000 },
    },
    profiles,
    thresholdResults,
  };
}

const baseline = makeReport();
assert.deepEqual(evaluatePerformanceQualification(baseline, candidateSha), {
  accepted: true,
  failures: [],
});

const thresholdMiss = structuredClone(baseline);
thresholdMiss.thresholdResults.L.queryRows.find(
  (row) => row.id === requiredIds[0],
).comparison = "fail";
assert.equal(
  evaluatePerformanceQualification(thresholdMiss, candidateSha).accepted,
  false,
);

const relabeledQuery = structuredClone(baseline);
relabeledQuery.profiles.S.queries.find(
  (row) => row.id === "bounded-decision-neighborhood",
).category = "decision-context";
relabeledQuery.thresholdResults.S.queryRows.find(
  (row) => row.id === "bounded-decision-neighborhood",
).targetMilliseconds = 500;
assert.equal(
  evaluatePerformanceQualification(relabeledQuery, candidateSha).accepted,
  false,
);

const rawQueryThresholdMiss = structuredClone(baseline);
const rawQuery = rawQueryThresholdMiss.profiles.S.queries.find(
  (row) => row.id === requiredIds[0],
);
rawQuery.rawSamples = samples(100).map(() => ({ elapsedMilliseconds: 1000 }));
assert.equal(
  evaluatePerformanceQualification(rawQueryThresholdMiss, candidateSha)
    .accepted,
  false,
);

const rawBuildThresholdMiss = structuredClone(baseline);
rawBuildThresholdMiss.profiles.L.absentCacheBuild.raw = samples(10).map(() => ({
  elapsedMilliseconds: 16000,
}));
assert.equal(
  evaluatePerformanceQualification(rawBuildThresholdMiss, candidateSha)
    .accepted,
  false,
);

const missingProfile = structuredClone(baseline);
delete missingProfile.profiles.L;
assert.equal(
  evaluatePerformanceQualification(missingProfile, candidateSha).accepted,
  false,
);

const missingRequiredRow = structuredClone(baseline);
missingRequiredRow.profiles.S.queries =
  missingRequiredRow.profiles.S.queries.filter(
    (row) => row.id !== requiredIds[0],
  );
assert.equal(
  evaluatePerformanceQualification(missingRequiredRow, candidateSha).accepted,
  false,
);

const duplicateRequiredRow = structuredClone(baseline);
duplicateRequiredRow.profiles.S.queries.push(
  structuredClone(duplicateRequiredRow.profiles.S.queries[0]),
);
assert.equal(
  evaluatePerformanceQualification(duplicateRequiredRow, candidateSha).accepted,
  false,
);

const extraRow = structuredClone(baseline);
extraRow.thresholdResults.S.queryRows.push({ id: "unexpected-query" });
assert.equal(
  evaluatePerformanceQualification(extraRow, candidateSha).accepted,
  false,
);

const unrunRequiredRow = structuredClone(baseline);
unrunRequiredRow.profiles.S.queries[0].rawSamples = [];
assert.equal(
  evaluatePerformanceQualification(unrunRequiredRow, candidateSha).accepted,
  false,
);

const duplicateThresholdRow = structuredClone(baseline);
duplicateThresholdRow.thresholdResults.S.queryRows.push(
  structuredClone(duplicateThresholdRow.thresholdResults.S.queryRows[0]),
);
assert.equal(
  evaluatePerformanceQualification(duplicateThresholdRow, candidateSha)
    .accepted,
  false,
);

const requiredRowMarkedDiagnostic = structuredClone(baseline);
requiredRowMarkedDiagnostic.profiles.S.queries[0].qualificationRequired = false;
assert.equal(
  evaluatePerformanceQualification(requiredRowMarkedDiagnostic, candidateSha)
    .accepted,
  false,
);

const diagnosticCountedAsPass = structuredClone(baseline);
diagnosticCountedAsPass.thresholdResults.S.queryRows.find(
  (row) => row.id === diagnosticIds[0],
).comparison = "pass";
assert.equal(
  evaluatePerformanceQualification(diagnosticCountedAsPass, candidateSha)
    .accepted,
  false,
);

const dirtySource = structuredClone(baseline);
dirtySource.source.workingTreeDirty = true;
dirtySource.source.workingTreePaths = ["untracked-file"];
assert.equal(
  evaluatePerformanceQualification(dirtySource, candidateSha).accepted,
  false,
);

const mismatchedSource = structuredClone(baseline);
mismatchedSource.source.revision = "b".repeat(40);
assert.equal(
  evaluatePerformanceQualification(mismatchedSource, candidateSha).accepted,
  false,
);

console.log(
  "Performance qualification gate accepts only complete exact-source S/L passes and rejects misses, gaps, diagnostics, and dirty source.",
);
