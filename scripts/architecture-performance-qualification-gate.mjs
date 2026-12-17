#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { minimumReferenceResourcesVerified } from "./architecture-performance-contract.mjs";
import {
  expectedReferenceHostBindings,
  readProofFileSync,
  validateReferenceHostProof,
  verifyStorageObservation,
} from "./reference-host-proof.mjs";

const QUERY_CONTRACT = {
  "list-architecture-views": { required: true, category: "discovery" },
  "show-first-artifact": { required: true, category: "show" },
  "bounded-decision-neighborhood": {
    required: true,
    category: "bounded-context",
  },
  "bounded-decision-neighborhood-decision": {
    required: true,
    category: "decision-context",
  },
  "bounded-decision-neighborhood-impact": {
    required: true,
    category: "impact",
  },
  "bounded-context-architecture-view": {
    required: false,
    category: "bounded-context",
  },
  "decision-context-deep-diagnostic": {
    required: false,
    category: "decision-context-deep",
  },
  "impact-depth-two": { required: false, category: "impact" },
};
const REQUIRED_QUERY_IDS = Object.keys(QUERY_CONTRACT).filter(
  (id) => QUERY_CONTRACT[id].required,
);
const DIAGNOSTIC_QUERY_IDS = Object.keys(QUERY_CONTRACT).filter(
  (id) => !QUERY_CONTRACT[id].required,
);
const ALL_QUERY_IDS = Object.keys(QUERY_CONTRACT);
const PROFILES = ["S", "L"];
const THRESHOLDS = {
  discovery: { S: 250, L: 750 },
  decision: { S: 500, L: 1000 },
  build: { S: 3000, L: 15000 },
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasExpectedIds(rows, expectedIds, label, failures) {
  if (!Array.isArray(rows)) {
    failures.push(`${label} is missing.`);
    return new Map();
  }
  if (rows.some((row) => typeof row?.id !== "string"))
    failures.push(`${label} contains a row without an ID.`);
  const counts = new Map();
  for (const row of rows) {
    if (typeof row?.id === "string")
      counts.set(row.id, (counts.get(row.id) ?? 0) + 1);
  }
  for (const id of expectedIds) {
    if (counts.get(id) !== 1)
      failures.push(`${label} must contain ${id} exactly once.`);
  }
  for (const id of counts.keys()) {
    if (!expectedIds.includes(id))
      failures.push(`${label} contains unexpected row ${id}.`);
  }
  return new Map(
    rows
      .filter((row) => typeof row?.id === "string")
      .map((row) => [row.id, row]),
  );
}

function expectedTarget(profile, id) {
  return [
    "bounded-decision-neighborhood-decision",
    "bounded-decision-neighborhood-impact",
  ].includes(id)
    ? THRESHOLDS.decision[profile]
    : THRESHOLDS.discovery[profile];
}

function validSamples(samples, count) {
  return (
    Array.isArray(samples) &&
    samples.length === count &&
    samples.every(
      (sample) =>
        Number.isFinite(sample?.elapsedMilliseconds) &&
        sample.elapsedMilliseconds > 0,
    )
  );
}

function nearestRankP95(samples) {
  const sorted = samples
    .map((sample) => sample.elapsedMilliseconds)
    .sort((left, right) => left - right);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

export function compareReferenceHostEvidence(
  report,
  loaded,
  candidateSha,
  expected,
) {
  const failures = [];
  const require = (condition, message) => {
    if (!condition) failures.push(message);
  };
  const proofSupplied = loaded != null;
  const proof = proofSupplied ? loaded.proof : null;
  if (proofSupplied)
    failures.push(...validateReferenceHostProof(proof, expected).failures);
  const storage = report?.environment?.storage;
  const observation = storage?.observation;
  const verification = verifyStorageObservation(proof, observation, expected);
  require(verification.verified, `Hosted-runner storage proof failed: ${verification.failures.join("; ")}`);
  if (proofSupplied) {
    require(storage?.referenceHostProof?.sha256 ===
      loaded.sha256, "Report proof digest differs from the retained proof file.");
    require(storage?.referenceHostProof?.candidateSha ===
      candidateSha, "Report proof candidate differs from the requested candidate.");
    require(storage?.referenceHostProof?.harnessSha ===
      expected?.harnessSha, "Report proof harness revision differs from the workflow harness.");
    require(storage?.referenceHostProof?.runId ===
      proof?.context
        ?.runId, "Report proof run ID differs from the retained proof.");
    require(storage?.referenceHostProof?.runAttempt ===
      proof?.context
        ?.runAttempt, "Report proof run attempt differs from the retained proof.");
    require(storage?.referenceHostProof?.jobId ===
      proof?.api?.job?.parsed
        ?.id, "Report proof job ID differs from the retained proof.");
  } else {
    require(storage?.referenceHostProof ==
      null, "Report unexpectedly claims a provider proof without a retained proof file.");
    require(verification.verified &&
      verification.verificationBasis === "guest-block-observation" &&
      verification.nonrotationalObserved &&
      verification.localSsdVerified, "A proof-free report requires verified native nonrotational block storage.");
  }
  require(storage?.providerContract?.sha256 ===
    verification.providerContract
      .sha256, "Report provider-contract digest differs from the verified storage contract.");
  require(storage?.localSsdVerified ===
    verification.localSsdVerified, "Report SSD result differs from the verified host proof.");
  require(storage?.verificationBasis ===
    verification.verificationBasis, "Report storage verification basis differs from the verified host proof.");
  require(storage?.nonrotationalObserved ===
    verification.nonrotationalObserved, "Report rotational observation differs from the verified host proof.");
  return { accepted: failures.length === 0, failures };
}

export function evaluateReferenceHostEvidence(
  report,
  proofFile,
  candidateSha,
  expected,
) {
  try {
    return compareReferenceHostEvidence(
      report,
      proofFile == null ? null : readProofFileSync(proofFile),
      candidateSha,
      expected,
    );
  } catch (error) {
    return {
      accepted: false,
      failures: [`Could not read the hosted-runner proof: ${error.message}`],
    };
  }
}

export function evaluatePerformanceQualification(report, candidateSha) {
  const failures = [];
  const require = (condition, message) => {
    if (!condition) failures.push(message);
  };

  require(/^[0-9a-f]{40}$/.test(
    candidateSha ?? "",
  ), "The requested candidate must be a full lowercase commit SHA.");
  if (!isRecord(report)) {
    failures.push("The qualification report is not an object.");
    return { accepted: false, failures };
  }

  require(report.schema ===
    "arcshape/performance-qualification-run-v1", "The report schema is not the supported qualification report.");
  require(report.status ===
    "executed-reference-protocol", "The report did not complete the reference protocol.");
  require(report.run?.status ===
    "complete", "The qualification run is incomplete.");
  require(report.qualificationEligible ===
    true, "The runner did not mark this run qualification-eligible.");
  require(report.diagnostic === false, "Diagnostic runs cannot qualify.");
  require(report.source?.repository ===
    "juangcarmona/arcshape", "The report is not bound to the ArcShape repository.");
  require(report.source?.revision ===
    candidateSha, "The report source does not match the requested candidate.");
  require(report.monitor?.revision ===
    candidateSha, "The monitored source does not match the requested candidate.");
  require(report.source?.workingTreeDirty === false &&
    Array.isArray(report.source?.workingTreePaths) &&
    report.source.workingTreePaths.length ===
      0, "The candidate source tree was dirty.");
  require(isRecord(report.environment) &&
    report.environment.minimumReferenceResourcesVerified === true &&
    minimumReferenceResourcesVerified(
      report.environment,
    ), "The host did not satisfy the existing minimum reference-resource predicate.");
  require(JSON.stringify(report.protocol?.profiles) ===
    JSON.stringify(PROFILES) &&
    report.protocol?.warmups === 5 &&
    report.protocol?.spawnedSamplesPerQuery === 100 &&
    report.protocol?.absentCacheBuildSamplesPerProfile ===
      10, "The report did not use the complete S/L 5+100+10 protocol.");
  for (const profile of PROFILES)
    require(report.protocol?.profileStatus?.[profile] ===
      "executed-full-protocol", `${profile} is not recorded as a full-protocol run.`);

  require(report.thresholds?.qualificationCompared ===
    true, "Thresholds were not compared.");
  require(JSON.stringify(
    report.thresholds?.discoveryShowBoundedContextP95Milliseconds,
  ) === JSON.stringify(THRESHOLDS.discovery) &&
    JSON.stringify(report.thresholds?.decisionImpactP95Milliseconds) ===
      JSON.stringify(THRESHOLDS.decision) &&
    JSON.stringify(report.thresholds?.absentCacheBuildP95Milliseconds) ===
      JSON.stringify(
        THRESHOLDS.build,
      ), "The report thresholds differ from the accepted protocol.");

  const profiles = isRecord(report.profiles) ? report.profiles : {};
  const profileKeys = Object.keys(profiles).sort();
  require(JSON.stringify(profileKeys) ===
    JSON.stringify(
      [...PROFILES].sort(),
    ), "The report must contain exactly the S and L profiles.");
  const thresholdResults = isRecord(report.thresholdResults)
    ? report.thresholdResults
    : {};
  require(JSON.stringify(Object.keys(thresholdResults).sort()) ===
    JSON.stringify(
      [...PROFILES].sort(),
    ), "The threshold report must contain exactly the S and L profiles.");

  for (const profile of PROFILES) {
    const result = profiles[profile];
    require(isRecord(result), `${profile} profile data is missing.`);
    if (!isRecord(result)) continue;
    require(Array.isArray(result.qualificationIssues) &&
      result.qualificationIssues.length ===
        0, `${profile} has required-query qualification issues.`);

    const queries = hasExpectedIds(
      result.queries,
      ALL_QUERY_IDS,
      `${profile} query results`,
      failures,
    );
    const thresholdRows = hasExpectedIds(
      thresholdResults[profile]?.queryRows,
      ALL_QUERY_IDS,
      `${profile} threshold results`,
      failures,
    );

    for (const id of REQUIRED_QUERY_IDS) {
      const query = queries.get(id);
      const comparison = thresholdRows.get(id);
      require(query?.qualificationRequired ===
        true, `${profile}/${id} is not marked required.`);
      require(query?.category ===
        QUERY_CONTRACT[id]
          .category, `${profile}/${id} has an unexpected category.`);
      require(query?.oracleStatus ===
        "verified", `${profile}/${id} oracle is not verified.`);
      require(Array.isArray(query?.qualificationIssues) &&
        query.qualificationIssues.length ===
          0, `${profile}/${id} has qualification issues.`);
      require(query?.summary?.count === 100 &&
        validSamples(query?.warmups, 5) &&
        validSamples(
          query?.rawSamples,
          100,
        ), `${profile}/${id} does not contain five warmups and 100 valid samples.`);
      const observedP95 = validSamples(query?.rawSamples, 100)
        ? nearestRankP95(query.rawSamples)
        : NaN;
      const target = expectedTarget(profile, id);
      require(query?.summary?.p95Milliseconds ===
        observedP95, `${profile}/${id} summary p95 differs from its raw samples.`);
      require(comparison?.comparison === "pass" &&
        comparison.targetMilliseconds === target &&
        comparison.p95Milliseconds === observedP95 &&
        observedP95 <=
          target, `${profile}/${id} did not pass its exact p95 threshold.`);
    }

    for (const id of DIAGNOSTIC_QUERY_IDS) {
      const query = queries.get(id);
      const comparison = thresholdRows.get(id);
      require(query?.qualificationRequired ===
        false, `${profile}/${id} is not kept diagnostic-only.`);
      require(query?.category ===
        QUERY_CONTRACT[id]
          .category, `${profile}/${id} has an unexpected diagnostic category.`);
      require(validSamples(query?.warmups, 5) &&
        validSamples(
          query?.rawSamples,
          100,
        ), `${profile}/${id} does not retain its 5+100 diagnostic observations.`);
      require(comparison?.comparison ===
        "not-compared", `${profile}/${id} diagnostic row was treated as a threshold pass.`);
    }

    const build = result.absentCacheBuild;
    const buildComparison = thresholdResults[profile]?.absentCacheBuild;
    require(build?.summary?.count === 10 &&
      validSamples(
        build?.raw,
        10,
      ), `${profile} does not contain ten absent-cache build samples.`);
    const observedBuildP95 = validSamples(build?.raw, 10)
      ? nearestRankP95(build.raw)
      : NaN;
    require(build?.summary?.p95Milliseconds ===
      observedBuildP95, `${profile} build summary p95 differs from its raw samples.`);
    require(buildComparison?.comparison === "pass" &&
      buildComparison.targetMilliseconds === THRESHOLDS.build[profile] &&
      buildComparison.p95Milliseconds === observedBuildP95 &&
      observedBuildP95 <=
        THRESHOLDS.build[
          profile
        ], `${profile} did not pass its absent-cache build p95 threshold.`);
  }

  return { accepted: failures.length === 0, failures };
}

function main() {
  const args = process.argv.slice(2);
  const [reportPath, candidateSha, verdictPath, proofPath] = args;
  if (
    (args.length !== 3 && args.length !== 4) ||
    !reportPath ||
    !candidateSha ||
    !verdictPath ||
    (args.length === 4 && !proofPath)
  ) {
    process.stderr.write(
      "Usage: node architecture-performance-qualification-gate.mjs <report.json> <candidate-sha> <verdict.json> [reference-host-proof.json]\n",
    );
    process.exitCode = 2;
    return;
  }

  let result;
  try {
    const report = JSON.parse(readFileSync(reportPath, "utf8"));
    result = evaluatePerformanceQualification(report, candidateSha);
    const hostResult = evaluateReferenceHostEvidence(
      report,
      proofPath,
      candidateSha,
      expectedReferenceHostBindings(),
    );
    result = {
      accepted: result.accepted && hostResult.accepted,
      failures: [...result.failures, ...hostResult.failures],
    };
  } catch (error) {
    result = {
      accepted: false,
      failures: [`Could not read the qualification report: ${error.message}`],
    };
  }
  const verdict = {
    schema: "arcshape/performance-qualification-gate-v1",
    status: result.accepted ? "passed" : "failed",
    candidateSha,
    failures: result.failures,
  };
  writeFileSync(verdictPath, `${JSON.stringify(verdict, null, 2)}\n`, {
    mode: 0o600,
  });
  if (result.accepted) {
    process.stdout.write(
      "Full S/L CLI performance qualification gate passed.\n",
    );
  } else {
    process.stderr.write(`${result.failures.join("\n")}\n`);
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  main();
