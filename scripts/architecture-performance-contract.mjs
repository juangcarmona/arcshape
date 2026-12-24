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

function assertExpectedPage(query, output, records, selectedIds, profile) {
  const expected = query.expectedIdentities.map(qualifiedId);
  const offset = query.pageOffset ?? 0;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset >= expected.length)
    throw new Error(
      `${profile}/${query.id} has an invalid expected page offset.`,
    );
  if (selectedIds.length > expected.length - offset)
    throw new Error(
      `${profile}/${query.id} returned records beyond its fixed oracle.`,
    );
  const expectedPage = expected.slice(offset, offset + selectedIds.length);
  if (selectedIds.some((id, index) => id !== expectedPage[index]))
    throw new Error(
      `${profile}/${query.id} did not return the exact ordered oracle page.`,
    );

  const omitted = expected.length - offset - selectedIds.length;
  const omissions = output.omissions;
  const hasMore = omitted > 0;
  if (
    !Number.isSafeInteger(omissions?.count) ||
    omissions.count !== omitted ||
    output.hasMore !== hasMore ||
    (hasMore &&
      (typeof output.cursor !== "string" || output.cursor.length === 0)) ||
    (!hasMore && Object.hasOwn(output, "cursor"))
  )
    throw new Error(
      `${profile}/${query.id} returned inconsistent omission, hasMore, or cursor accounting.`,
    );
  if (
    hasMore &&
    ![
      "discovery-limit",
      "byte-budget",
      "byte-budget-and-discovery-limit",
    ].includes(omissions.reason)
  )
    throw new Error(
      `${profile}/${query.id} returned an unsupported omission reason.`,
    );
  if (!hasMore && omissions.reason !== undefined)
    throw new Error(
      `${profile}/${query.id} reported an omission reason without omissions.`,
    );

  const expectedArtifacts = new Map(
    (query.expectedArtifacts ?? []).map((artifact) => [
      qualifiedId(artifact.id),
      artifact,
    ]),
  );
  const schemaIssues = [];
  const completenessNotes = [];
  for (const [index, record] of records.entries()) {
    const expectedArtifact = expectedArtifacts.get(selectedIds[index]);
    if (!expectedArtifact) {
      schemaIssues.push(
        `independent artifact type/source oracle is missing for ${selectedIds[index]}`,
      );
      continue;
    }
    if (
      record.type !== expectedArtifact.type ||
      record.source !== expectedArtifact.path
    )
      throw new Error(
        `${profile}/${query.id} returned an unexpected type or source for ${selectedIds[index]}.`,
      );
    if (
      ["bounded-context", "decision-context"].includes(query.category) &&
      (typeof record.title !== "string" ||
        record.title.trim().length === 0 ||
        typeof record.summary !== "string" ||
        record.summary.trim().length === 0 ||
        typeof record.section !== "string" ||
        record.section.trim().length === 0 ||
        typeof record.status !== "string" ||
        !Array.isArray(record.tags) ||
        !record.relations ||
        typeof record.relations !== "object" ||
        Array.isArray(record.relations) ||
        typeof record.body !== "string" ||
        record.body.trim().length === 0 ||
        !Array.isArray(record.evidence) ||
        !Number.isSafeInteger(record.evidenceCount) ||
        !Number.isSafeInteger(record.evidenceOmitted))
    )
      throw new Error(
        `${profile}/${query.id} returned incomplete public artifact metadata for ${selectedIds[index]}.`,
      );
  }
  if (expected.some((id) => !expectedArtifacts.has(id)))
    schemaIssues.push(
      "independent type/source oracle does not cover every returned identity",
    );
  if (omitted > 0)
    completenessNotes.push(
      `the public page omitted ${omitted} independently expected record(s) (${omissions.reason}); latency is observable, while review completeness remains false`,
    );

  return {
    pageOffset: offset,
    expectedCount: expected.length,
    omitted,
    hasMore,
    cursor: hasMore ? output.cursor : null,
    schemaIssues,
    completenessNotes,
  };
}

function assertExpectedEdges(query, output, profile) {
  if (!Array.isArray(query.expectedEdges))
    return "independent authored-edge oracle is missing";
  if (!Array.isArray(output.edges))
    return "public context response omitted edges for the independent path oracle";
  const edgeKey = ({ from, relation, to }) => `${from}\0${relation}\0${to}`;
  const actual = output.edges.map(edgeKey).sort();
  const expected = query.expectedEdges
    .map((edge) =>
      edgeKey({
        from: qualifiedId(edge.from),
        relation: edge.relation,
        to: qualifiedId(edge.to),
      }),
    )
    .sort();
  if (actual.some((edge) => !expected.includes(edge)))
    throw new Error(
      `${profile}/${query.id} returned edges outside its fixed path oracle.`,
    );
  if (new Set(actual).size !== actual.length)
    throw new Error(`${profile}/${query.id} returned duplicate context edges.`);
  const edgeOmissionCount = output.edgeOmissions?.count;
  const coverageOmissionCount = output.coverage?.omittedEdges;
  if (
    edgeOmissionCount !== undefined &&
    coverageOmissionCount !== undefined &&
    edgeOmissionCount !== coverageOmissionCount
  )
    throw new Error(
      `${profile}/${query.id} returned conflicting edge omission counts.`,
    );
  const omittedEdges = edgeOmissionCount ?? coverageOmissionCount;
  if (!Number.isSafeInteger(omittedEdges))
    return "public context response omitted edge omission accounting";
  const missingEdges = expected.length - actual.length;
  if (omittedEdges !== missingEdges)
    throw new Error(
      `${profile}/${query.id} returned an edge omission count inconsistent with its fixed oracle.`,
    );
  if (omittedEdges > 0)
    return `public context response omitted ${omittedEdges} expected edge(s); latency is observable but path completeness is unqualified`;
  return undefined;
}

function assertContextPaths(query, output, profile) {
  if (!Array.isArray(query.expectedPaths))
    return "independent context path oracle is missing";
  if (!Array.isArray(output.edges))
    return (output.edgeOmissions?.count ?? output.coverage?.omittedEdges ?? 0) >
      0
      ? "public context response omitted edges from the independent path oracle"
      : "public context response omitted edges for the independent path oracle";
  const actualEdges = new Set(
    output.edges.map(({ from, to }) => `${from}\0${to}`),
  );
  for (const edge of output.edges) actualEdges.add(`${edge.to}\0${edge.from}`);
  const expectedIds = new Set(query.expectedIdentities.map(qualifiedId));
  const covered = new Set([qualifiedId(query.expectedIdentity)]);
  for (const path of query.expectedPaths) {
    const qualifiedPath = path.map(qualifiedId);
    if (
      !qualifiedPath.length ||
      qualifiedPath[0] !== qualifiedId(query.expectedIdentity) ||
      qualifiedPath.length > query.depth + 1 ||
      qualifiedPath.some((id) => !expectedIds.has(id))
    )
      throw new Error(`${profile}/${query.id} has an invalid expected path.`);
    for (let index = 1; index < qualifiedPath.length; index += 1) {
      const previous = qualifiedPath[index - 1];
      const current = qualifiedPath[index];
      if (!actualEdges.has(`${previous}\0${current}`))
        if (
          (output.edgeOmissions?.count ?? output.coverage?.omittedEdges ?? 0) >
          0
        )
          return "public context response omitted an edge in its independent context path oracle";
        else
          throw new Error(
            `${profile}/${query.id} omitted an edge in its independent context path oracle.`,
          );
      covered.add(current);
    }
  }
  if (covered.size !== expectedIds.size)
    throw new Error(
      `${profile}/${query.id} expected paths do not cover the fixed identity set.`,
    );
  return undefined;
}

function assertImpactPaths(query, candidates, profile) {
  if (
    !Array.isArray(query.expectedPaths) ||
    !Array.isArray(query.expectedEdges)
  )
    return "independent impact-path oracle is missing";
  const expectedEdges = new Set(
    query.expectedEdges.map(({ from, relation, to }) =>
      JSON.stringify({
        from: qualifiedId(from),
        relation,
        to: qualifiedId(to),
      }),
    ),
  );
  const expectedPaths = query.expectedPaths.map((path) =>
    path.map(qualifiedId),
  );
  const expectedByTarget = new Map();
  for (const path of expectedPaths) {
    if (!path.length || path[0] !== qualifiedId(query.expectedIdentity))
      throw new Error(
        `${profile}/${query.id} has an invalid expected impact path.`,
      );
    if (path.length > query.depth + 1)
      throw new Error(
        `${profile}/${query.id} has an over-depth expected path.`,
      );
    if (path.length === 1) continue;
    const target = path.at(-1);
    const paths = expectedByTarget.get(target) ?? [];
    paths.push(path);
    expectedByTarget.set(target, paths);
  }
  for (const candidate of candidates) {
    const expected = expectedByTarget.get(candidate.id) ?? [];
    const actualPaths = (candidate.paths ?? []).map((path) => {
      if (
        !Number.isSafeInteger(path.depth) ||
        !Array.isArray(path.steps) ||
        path.depth !== path.steps.length ||
        path.depth > query.depth
      )
        throw new Error(
          `${profile}/${query.id} returned a path outside the bounded depth.`,
        );
      const pathIds = [qualifiedId(query.expectedIdentity)];
      let current = pathIds[0];
      for (const step of path.steps) {
        if (
          !["incoming", "outgoing"].includes(step.traversal) ||
          typeof step.from !== "string" ||
          typeof step.to !== "string" ||
          typeof step.relation !== "string"
        )
          throw new Error(
            `${profile}/${query.id} returned an incomplete impact path step.`,
          );
        const from = qualifiedId(step.from);
        const to = qualifiedId(step.to);
        const next = step.traversal === "incoming" ? from : to;
        const expectedCurrent = step.traversal === "incoming" ? to : from;
        if (expectedCurrent !== current)
          throw new Error(
            `${profile}/${query.id} returned a disconnected impact path.`,
          );
        if (
          !expectedEdges.has(
            JSON.stringify({ from, relation: step.relation, to }),
          )
        )
          throw new Error(
            `${profile}/${query.id} returned an impact relation outside its fixed edge oracle.`,
          );
        current = next;
        pathIds.push(current);
      }
      if (current !== candidate.id)
        throw new Error(
          `${profile}/${query.id} returned an impact path ending at the wrong candidate.`,
        );
      return pathIds;
    });
    if (!expected.length || !actualPaths.length)
      throw new Error(
        `${profile}/${query.id} returned a candidate without an expected path.`,
      );
    const expectedKeys = expected.map((path) => JSON.stringify(path)).sort();
    const actualKeys = actualPaths.map((path) => JSON.stringify(path)).sort();
    if (
      actualKeys.length !== expectedKeys.length ||
      actualKeys.some((path, index) => path !== expectedKeys[index])
    )
      throw new Error(
        `${profile}/${query.id} returned a path outside its fixed path oracle.`,
      );
  }
  return undefined;
}

function observedContextTraversal(output, query, profile, qualificationIssues) {
  const traversal = output.coverage?.traversal;
  const distinctVisitedIdentities = traversal?.distinctVisitedIdentities;
  const maximumDiscoveredDepth = traversal?.maximumDiscoveredDepth;
  if (
    !Number.isSafeInteger(distinctVisitedIdentities) ||
    !Number.isSafeInteger(maximumDiscoveredDepth)
  ) {
    qualificationIssues.push(
      "public context response omitted actual distinct-visited identity or maximum discovered-depth telemetry",
    );
  } else {
    if (
      distinctVisitedIdentities > query.candidateLimit ||
      distinctVisitedIdentities > 500 ||
      maximumDiscoveredDepth > query.depth ||
      maximumDiscoveredDepth > 2
    )
      throw new Error(
        `${profile}/${query.id} exceeded its independently declared traversal bound.`,
      );
    if (
      distinctVisitedIdentities !== query.expectedVisitedCount ||
      maximumDiscoveredDepth !== query.expectedMaximumDepth
    )
      throw new Error(
        `${profile}/${query.id} traversal telemetry contradicts the admitted fixture.`,
      );
  }
  const compactGlobalSelectedCount =
    output.coverage?.compactGlobalSelectedCount;
  if (
    query.category === "decision-context" &&
    !Number.isSafeInteger(compactGlobalSelectedCount)
  )
    qualificationIssues.push(
      "decision response omitted its separate compact-global selection count",
    );
  if (
    Number.isSafeInteger(compactGlobalSelectedCount) &&
    compactGlobalSelectedCount < 0
  )
    throw new Error(
      `${profile}/${query.id} returned an invalid compact-global selection count.`,
    );
  if (
    (output.omissions?.count > 0 ||
      (output.edgeOmissions?.count ?? output.coverage?.omittedEdges ?? 0) >
        0) &&
    output.coverage?.reviewComplete !== false
  )
    throw new Error(
      `${profile}/${query.id} marked an omitted page review complete.`,
    );
  return {
    distinctVisitedIdentities: Number.isSafeInteger(distinctVisitedIdentities)
      ? distinctVisitedIdentities
      : null,
    maximumDiscoveredDepth: Number.isSafeInteger(maximumDiscoveredDepth)
      ? maximumDiscoveredDepth
      : null,
    compactGlobalSelectedCount: Number.isSafeInteger(compactGlobalSelectedCount)
      ? compactGlobalSelectedCount
      : null,
  };
}

function assertCompleteResponse(output, profile, query) {
  const bodyOmitted =
    query.category === "show" &&
    output.omissions?.count === 1 &&
    output.omissions?.reason === "selected-body-too-large";
  const expectedBoundedRemainder =
    [
      "discovery",
      "bounded-context",
      "decision-context",
      "decision-context-deep",
      "impact",
    ].includes(query.category) &&
    Number.isSafeInteger(output.omissions?.count) &&
    output.omissions.count > 0 &&
    output.omissions.reason === "discovery-limit" &&
    output.hasMore === true;
  const explicitByteBudgetRemainder =
    [
      "bounded-context",
      "decision-context",
      "decision-context-deep",
      "impact",
    ].includes(query.category) &&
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

export function assertQueryResult(query, stdout, profile) {
  let output;
  try {
    output = JSON.parse(stdout);
  } catch (error) {
    throw new Error(
      `${profile}/${query.id} did not return JSON: ${error.message}`,
    );
  }
  const expectedPage = query.pageOracle === "fixed-identities";
  const qualificationIssues = [];
  const completenessNotes = [];
  if (
    output.kind !== query.command[0] ||
    typeof output.snapshot !== "string" ||
    output.snapshot.length === 0 ||
    output.sourceSnapshotFreshness !== "verified-before-emission" ||
    Object.hasOwn(output, "error") ||
    (Array.isArray(output.diagnostics) && output.diagnostics.length > 0) ||
    !output.omissions ||
    !Number.isSafeInteger(output.omissions.count) ||
    output.omissions.count < 0
  )
    throw new Error(
      `${profile}/${query.id} returned an error or incomplete response envelope.`,
    );
  if (
    Number.isSafeInteger(query.maxBytes) &&
    Buffer.byteLength(stdout, "utf8") > query.maxBytes
  )
    throw new Error(
      `${profile}/${query.id} exceeded its serialized response byte budget.`,
    );
  if (
    !expectedPage &&
    [
      "bounded-context",
      "decision-context",
      "decision-context-deep",
      "impact",
    ].includes(query.category)
  )
    qualificationIssues.push(
      "this diagnostic query has no independently admitted ordered identity oracle",
    );
  if (expectedPage) {
    // A verified, truthful page prefix remains useful for latency even when
    // the public byte budget leaves review completeness false.
  } else {
    qualificationIssues.push(...assertCompleteResponse(output, profile, query));
  }

  const expectedRootId = qualifiedId(query.expectedIdentity);
  let selectedIds;
  let maximumDiscoveredDepth = null;
  let distinctVisitedIdentities = null;
  let compactGlobalSelectedCount = null;
  let maximumReturnedCandidatePathDepth = 0;
  let candidateCount;
  let page;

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
    if (expectedPage) {
      page = assertExpectedPage(
        query,
        output,
        output.candidates,
        selectedIds,
        profile,
      );
      qualificationIssues.push(...page.schemaIssues);
      completenessNotes.push(...page.completenessNotes);
      const pathIssue = assertImpactPaths(query, output.candidates, profile);
      if (pathIssue) {
        if (output.omissions.count > 0) completenessNotes.push(pathIssue);
        else qualificationIssues.push(pathIssue);
      }
      if (
        output.omissions.count > 0 &&
        output.coverage?.report?.reviewComplete !== false
      )
        throw new Error(
          `${profile}/${query.id} marked an omitted impact page review complete.`,
        );
    }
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
        candidateCount > 500 ||
        expanded > query.candidateLimit ||
        work > query.candidateLimit * 3
      )
        throw new Error(
          `${profile}/${query.id} exceeded or contradicted its reported traversal bounds.`,
        );
    }
  } else {
    selectedIds = responseIds(output.items, profile, query);
    if (expectedPage) {
      page = assertExpectedPage(
        query,
        output,
        output.items,
        selectedIds,
        profile,
      );
      qualificationIssues.push(...page.schemaIssues);
      completenessNotes.push(...page.completenessNotes);
    }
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
      maximumDiscoveredDepth = 0;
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
      maximumDiscoveredDepth = 0;
    } else if (expectedPage) {
      const traversal = observedContextTraversal(
        output,
        query,
        profile,
        qualificationIssues,
      );
      distinctVisitedIdentities = traversal.distinctVisitedIdentities;
      maximumDiscoveredDepth = traversal.maximumDiscoveredDepth;
      compactGlobalSelectedCount = traversal.compactGlobalSelectedCount;
      const edgeIssue = assertExpectedEdges(query, output, profile);
      if (edgeIssue) {
        if (
          (output.edgeOmissions?.count ?? output.coverage?.omittedEdges ?? 0) >
          0
        )
          completenessNotes.push(edgeIssue);
        else qualificationIssues.push(edgeIssue);
      }
      const pathIssue = assertContextPaths(query, output, profile);
      if (pathIssue) {
        if (
          (output.edgeOmissions?.count ?? output.coverage?.omittedEdges ?? 0) >
          0
        )
          completenessNotes.push(pathIssue);
        else qualificationIssues.push(pathIssue);
      }
      if (
        (page.omitted > 0 ||
          (output.edgeOmissions?.count ?? output.coverage?.omittedEdges ?? 0) >
            0) &&
        output.coverage?.reviewComplete !== false
      )
        throw new Error(
          `${profile}/${query.id} marked an omitted page review complete.`,
        );
    } else {
      qualificationIssues.push(
        "deep diagnostic result is not compared with the bounded fixture oracle",
      );
      const traversal = output.coverage?.traversal;
      distinctVisitedIdentities = Number.isSafeInteger(
        traversal?.distinctVisitedIdentities,
      )
        ? traversal.distinctVisitedIdentities
        : null;
      maximumDiscoveredDepth = Number.isSafeInteger(
        traversal?.maximumDiscoveredDepth,
      )
        ? traversal.maximumDiscoveredDepth
        : null;
      compactGlobalSelectedCount = Number.isSafeInteger(
        output.coverage?.compactGlobalSelectedCount,
      )
        ? output.coverage.compactGlobalSelectedCount
        : null;
    }
    candidateCount =
      query.category === "bounded-context" ||
      query.category === "decision-context"
        ? null
        : expectedPage
          ? (page?.expectedCount ?? null)
          : selectedIds.length;
  }

  return {
    resultDigest: digest(Buffer.from(stdout)),
    outputBytes: Buffer.byteLength(stdout, "utf8"),
    sourceFreshness: output.sourceSnapshotFreshness,
    snapshot: output.snapshot,
    selectedIds,
    candidateCount: candidateCount ?? null,
    distinctVisitedIdentities,
    maximumDiscoveredDepth,
    compactGlobalSelectedCount,
    returnedRecordCount: selectedIds.length,
    omittedRecordCount: output.omissions.count,
    pageOffset: page?.pageOffset ?? query.pageOffset ?? 0,
    expectedIdentityCount: page?.expectedCount ?? null,
    hasMore: output.hasMore === true,
    cursorPresent: typeof output.cursor === "string",
    reviewComplete:
      query.category === "impact"
        ? (output.coverage?.report?.reviewComplete ?? null)
        : (output.coverage?.reviewComplete ?? null),
    completenessNotes,
    maximumReturnedCandidatePathDepth,
    oracleStatus: qualificationIssues.length ? "unqualified" : "verified",
    qualificationIssues,
  };
}

export function requiredQueryIssues(queryResults) {
  return queryResults
    .filter((query) => query.qualificationRequired !== false)
    .flatMap((query) =>
      (query.qualificationIssues ?? []).map((issue) => `${query.id}: ${issue}`),
    );
}

export function compareQueryThreshold({
  protocolEligible,
  query,
  p95Milliseconds,
  targetMilliseconds,
}) {
  if (
    !protocolEligible ||
    query.qualificationRequired === false ||
    query.oracleStatus !== "verified"
  )
    return "not-compared";
  return p95Milliseconds <= targetMilliseconds ? "pass" : "fail";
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
    /^v?24\./.test(facts.nodeVersion) &&
    Number.isFinite(facts.availableLogicalCpus) &&
    facts.availableLogicalCpus >= 4 &&
    quotaSatisfiesMinimum &&
    Number.isFinite(facts.totalMemoryBytes) &&
    facts.totalMemoryBytes >= 8 * 1024 ** 3 &&
    facts.storage?.localSsdVerified === true
  );
}
