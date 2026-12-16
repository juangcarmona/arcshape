import { createHash } from "node:crypto";

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function qualifiedId(id) {
  return id.includes(":") ? id : `arcshape:${id}`;
}

function responseIds(records, profile, query) {
  if (!Array.isArray(records) || records.length === 0)
    throw new Error(`${profile}/${query.id} returned no selected records.`);
  const ids = records.map((record) => record?.id);
  if (ids.some((id) => typeof id !== "string" || id.length === 0))
    throw new Error(
      `${profile}/${query.id} returned a record without an identity.`,
    );
  if (new Set(ids).size !== ids.length)
    throw new Error(
      `${profile}/${query.id} returned duplicate record identities.`,
    );
  return ids;
}

function assertCompleteResponse(output, profile, query) {
  const bodyOmitted =
    query.category === "show" &&
    output.omissions?.count === 1 &&
    output.omissions?.reason === "selected-body-too-large";
  const expectedBoundedRemainder =
    ["discovery", "bounded-context", "decision-context", "impact"].includes(
      query.category,
    ) &&
    Number.isSafeInteger(output.omissions?.count) &&
    output.omissions.count > 0 &&
    output.omissions.reason === "discovery-limit" &&
    output.hasMore === true;
  const explicitByteBudgetRemainder =
    ["bounded-context", "decision-context", "impact"].includes(
      query.category,
    ) &&
    Number.isSafeInteger(output.omissions?.count) &&
    output.omissions.count > 0 &&
    output.omissions.reason?.startsWith("byte-budget") &&
    output.hasMore === true;
  if (
    output.kind !== query.command[0] ||
    typeof output.snapshot !== "string" ||
    output.snapshot.length === 0 ||
    output.sourceSnapshotFreshness !== "verified-before-emission" ||
    Object.hasOwn(output, "error") ||
    (Array.isArray(output.diagnostics) && output.diagnostics.length > 0)
  )
    throw new Error(
      `${profile}/${query.id} returned an error or incomplete response envelope.`,
    );
  if (
    !output.omissions ||
    (output.omissions.count !== 0 &&
      !bodyOmitted &&
      !expectedBoundedRemainder &&
      !explicitByteBudgetRemainder) ||
    (output.hasMore === true &&
      !expectedBoundedRemainder &&
      !explicitByteBudgetRemainder)
  )
    throw new Error(
      `${profile}/${query.id} returned an incomplete selected result.`,
    );
  return explicitByteBudgetRemainder
    ? [
        `public response explicitly omitted ${output.omissions.count} result record(s) under its byte budget (${output.omissions.reason}); this row cannot be considered a complete-result qualification`,
      ]
    : [];
}

function depthFromReturnedGraph(output, rootId, selectedIds, profile, query) {
  if (!Array.isArray(output.edges))
    throw new Error(
      `${profile}/${query.id} did not return graph edges for depth verification.`,
    );
  if (output.edgeOmissions?.count !== 0 || output.coverage?.omittedEdges !== 0)
    throw new Error(
      `${profile}/${query.id} omitted graph edges needed to verify depth.`,
    );

  const adjacency = new Map();
  for (const edge of output.edges) {
    if (
      typeof edge?.from !== "string" ||
      typeof edge?.to !== "string" ||
      !edge.from.length ||
      !edge.to.length
    )
      throw new Error(`${profile}/${query.id} returned an invalid graph edge.`);
    const from = adjacency.get(edge.from) ?? new Set();
    from.add(edge.to);
    adjacency.set(edge.from, from);
    const to = adjacency.get(edge.to) ?? new Set();
    to.add(edge.from);
    adjacency.set(edge.to, to);
  }

  const distances = new Map([[rootId, 0]]);
  const queue = [rootId];
  while (queue.length) {
    const current = queue.shift();
    for (const next of adjacency.get(current) ?? []) {
      if (distances.has(next)) continue;
      distances.set(next, distances.get(current) + 1);
      queue.push(next);
    }
  }
  for (const id of selectedIds) {
    const distance = distances.get(id);
    if (distance === undefined || distance > query.depth)
      throw new Error(
        `${profile}/${query.id} returned ${id} outside the requested graph depth.`,
      );
  }
  return Math.max(...selectedIds.map((id) => distances.get(id)));
}

export function assertQueryResult(query, stdout, profile) {
  let output;
  try {
    output = JSON.parse(stdout);
  } catch (error) {
    throw new Error(
      `${profile}/${query.id} did not return JSON: ${error.message}`,
    );
  }
  const qualificationIssues = assertCompleteResponse(output, profile, query);

  const expectedRootId = qualifiedId(query.expectedIdentity);
  let selectedIds;
  let returnedGraphMaximumDepth = 0;
  let maximumReturnedCandidatePathDepth = 0;
  let candidateCount;

  if (query.category === "impact") {
    if (
      output.schema !== "arcshape/impact-v1" ||
      !output.request ||
      output.request.id !== expectedRootId ||
      output.request.depth !== query.depth ||
      !Array.isArray(output.candidates) ||
      output.candidates.length === 0
    )
      throw new Error(
        `${profile}/${query.id} did not return the requested impact report.`,
      );
    selectedIds = responseIds(output.candidates, profile, query);
    for (const candidate of output.candidates) {
      if (!Array.isArray(candidate.paths) || candidate.paths.length === 0)
        throw new Error(
          `${profile}/${query.id} returned a candidate without a bounded path.`,
        );
      for (const path of candidate.paths) {
        if (
          !Number.isSafeInteger(path.depth) ||
          !Array.isArray(path.steps) ||
          path.depth !== path.steps.length ||
          path.depth > query.depth
        )
          throw new Error(
            `${profile}/${query.id} returned a path outside the requested depth.`,
          );
        maximumReturnedCandidatePathDepth = Math.max(
          maximumReturnedCandidatePathDepth,
          path.depth,
        );
      }
    }
    const admission = output.coverage?.report?.candidateAdmission;
    const expanded = output.coverage?.report?.expandedIdentityCount;
    const work = output.coverage?.report?.expansionWorkCount;
    if (
      !Number.isSafeInteger(admission?.distinctQualifiedIds) ||
      !Number.isSafeInteger(expanded) ||
      !Number.isSafeInteger(work)
    ) {
      qualificationIssues.push(
        "public impact response omitted candidate-admission or expansion-work counts required to prove traversal bounds",
      );
    } else {
      candidateCount = admission.distinctQualifiedIds;
      if (
        admission.limit !== query.candidateLimit ||
        candidateCount < selectedIds.length ||
        candidateCount > query.candidateLimit ||
        expanded > query.candidateLimit ||
        work > query.candidateLimit * 3
      )
        throw new Error(
          `${profile}/${query.id} exceeded or contradicted its reported traversal bounds.`,
        );
    }
  } else {
    selectedIds = responseIds(output.items, profile, query);
    if (query.category === "discovery") {
      const expected = [...query.expectedIdentities].map(qualifiedId).sort();
      const actual = [...selectedIds].sort();
      if (
        actual.length !== expected.length ||
        actual.some((id, index) => id !== expected[index])
      )
        throw new Error(
          `${profile}/${query.id} did not return the complete fixed identity set.`,
        );
      if (selectedIds.length > query.candidateLimit)
        throw new Error(
          `${profile}/${query.id} exceeded its fixed result limit.`,
        );
      returnedGraphMaximumDepth = 0;
    } else if (query.category === "show") {
      if (selectedIds.length !== 1 || selectedIds[0] !== expectedRootId)
        throw new Error(
          `${profile}/${query.id} returned an unexpected selected artifact.`,
        );
      const bodyOmitted =
        output.omissions.count === 1 &&
        output.omissions.reason === "selected-body-too-large";
      if (output.omissions.count !== 0 && !bodyOmitted)
        throw new Error(
          `${profile}/${query.id} reported unexplained body or result omissions.`,
        );
      returnedGraphMaximumDepth = 0;
    } else {
      qualificationIssues.push(
        "public context response exposes returned records and edges but no total visited-candidate count or maximum traversal-depth measurement",
      );
      if (selectedIds.length > query.candidateLimit)
        throw new Error(
          `${profile}/${query.id} returned more nodes than its requested limit.`,
        );
      if (!selectedIds.includes(expectedRootId)) {
        if (!qualificationIssues.length)
          throw new Error(
            `${profile}/${query.id} omitted the selected root artifact.`,
          );
        qualificationIssues.push(
          "the selected root artifact was omitted, so returned graph depth cannot be established",
        );
        returnedGraphMaximumDepth = null;
      } else {
        try {
          returnedGraphMaximumDepth = depthFromReturnedGraph(
            output,
            expectedRootId,
            selectedIds,
            profile,
            query,
          );
        } catch (error) {
          if (
            !qualificationIssues.length ||
            error.message.includes("outside the requested graph depth")
          )
            throw error;
          qualificationIssues.push(
            `returned graph depth could not be established after explicit result omissions: ${error.message}`,
          );
          returnedGraphMaximumDepth = null;
        }
      }
    }
    candidateCount =
      query.category === "bounded-context" ||
      query.category === "decision-context"
        ? null
        : selectedIds.length;
  }

  return {
    resultDigest: digest(Buffer.from(stdout)),
    outputBytes: Buffer.byteLength(stdout, "utf8"),
    sourceFreshness: output.sourceSnapshotFreshness,
    snapshot: output.snapshot,
    selectedIds,
    candidateCount: candidateCount ?? null,
    returnedRecordCount: selectedIds.length,
    omittedRecordCount: output.omissions.count,
    returnedGraphMaximumDepth,
    maximumReturnedCandidatePathDepth,
    oracleStatus: qualificationIssues.length ? "unqualified" : "verified",
    qualificationIssues,
  };
}

export function minimumReferenceResourcesVerified(facts) {
  const quotaSatisfiesMinimum =
    facts.cpuQuota?.state === "unlimited" ||
    (facts.cpuQuota?.state === "limited" &&
      Number.isFinite(facts.cpuQuota.cores) &&
      facts.cpuQuota.cores >= 4);
  return (
    facts.platform === "linux" &&
    facts.architecture === "x64" &&
    typeof facts.nodeVersion === "string" &&
    /^v?22\./.test(facts.nodeVersion) &&
    Number.isFinite(facts.availableLogicalCpus) &&
    facts.availableLogicalCpus >= 4 &&
    quotaSatisfiesMinimum &&
    Number.isFinite(facts.totalMemoryBytes) &&
    facts.totalMemoryBytes >= 8 * 1024 ** 3 &&
    facts.storage?.localSsdVerified === true
  );
}
