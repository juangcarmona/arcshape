import { describe, expect, it } from "vitest";
import {
  assertQueryResult,
  compareQueryThreshold,
  minimumReferenceResourcesVerified,
  requiredQueryIssues,
} from "../scripts/architecture-performance-contract.mjs";

const profile = "S";
const envelope = (kind, extras = {}) => ({
  kind,
  snapshot: "scope:inventory",
  sourceSnapshotFreshness: "verified-before-emission",
  omissions: { count: 0 },
  hasMore: false,
  ...extras,
});

describe("architecture performance acceptance contract", () => {
  it("requires discovery to return the complete fixed identity set", () => {
    const query = {
      id: "fixed-view-list",
      category: "discovery",
      command: ["artifacts", "list"],
      expectedIdentity: "VIEW-1",
      expectedIdentities: ["VIEW-1", "VIEW-2"],
      candidateLimit: 2,
      depth: 0,
    };
    const full = envelope("artifacts", {
      items: [{ id: "arcshape:VIEW-1" }, { id: "arcshape:VIEW-2" }],
      omissions: { count: 3, reason: "discovery-limit" },
      hasMore: true,
    });
    expect(
      assertQueryResult(query, JSON.stringify(full), profile),
    ).toMatchObject({
      selectedIds: ["arcshape:VIEW-1", "arcshape:VIEW-2"],
      candidateCount: 2,
      oracleStatus: "verified",
    });

    const onlyEchoesExpectedId = envelope("artifacts", {
      items: [{ id: "arcshape:UNRELATED" }],
      request: { id: "VIEW-1" },
    });
    expect(() =>
      assertQueryResult(query, JSON.stringify(onlyEchoesExpectedId), profile),
    ).toThrow(/complete fixed identity set/);
  });

  it("rejects empty or echo-only impact responses and missing depth", () => {
    const query = {
      id: "impact-depth-two",
      category: "impact",
      command: ["impact"],
      expectedIdentity: "CONNECTION-1",
      candidateLimit: 500,
      depth: 2,
    };
    const echoOnly = envelope("impact", {
      schema: "arcshape/impact-v1",
      request: { id: "arcshape:CONNECTION-1", depth: 2 },
      candidates: [],
    });
    expect(() =>
      assertQueryResult(query, JSON.stringify(echoOnly), profile),
    ).toThrow(/requested impact report/);

    const missingDepth = envelope("impact", {
      schema: "arcshape/impact-v1",
      request: { id: "arcshape:CONNECTION-1" },
      candidates: [
        { id: "arcshape:CANDIDATE-1", paths: [{ depth: 1, steps: [{}] }] },
      ],
    });
    expect(() =>
      assertQueryResult(query, JSON.stringify(missingDepth), profile),
    ).toThrow(/requested impact report/);
  });

  it("does not treat requested or returned-page depth as observed traversal telemetry", () => {
    const query = {
      id: "bounded-context",
      category: "bounded-context",
      command: ["context"],
      expectedIdentity: "ROOT",
      candidateLimit: 10,
      depth: 2,
    };
    const output = envelope("context", {
      items: [
        { id: "arcshape:ROOT" },
        { id: "arcshape:MIDDLE" },
        { id: "arcshape:TOO-DEEP" },
        { id: "arcshape:FOURTH" },
      ],
      edges: [
        { from: "arcshape:ROOT", to: "arcshape:MIDDLE" },
        { from: "arcshape:MIDDLE", to: "arcshape:TOO-DEEP" },
        { from: "arcshape:TOO-DEEP", to: "arcshape:FOURTH" },
      ],
      edgeOmissions: { count: 0 },
      coverage: { omittedEdges: 0 },
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      maximumDiscoveredDepth: null,
      distinctVisitedIdentities: null,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining(
          "no independently admitted ordered identity oracle",
        ),
      ]),
    });
  });

  it("records explicit page omissions without treating a bounded context as byte-truncated", () => {
    const query = {
      id: "bounded-context",
      category: "bounded-context",
      command: ["context"],
      expectedIdentity: "ROOT",
      candidateLimit: 2,
      depth: 1,
    };
    const output = envelope("context", {
      items: [{ id: "arcshape:ROOT" }, { id: "arcshape:CHILD" }],
      edges: [{ from: "arcshape:ROOT", to: "arcshape:CHILD" }],
      edgeOmissions: { count: 0 },
      coverage: { omittedEdges: 0 },
      omissions: { count: 4, reason: "discovery-limit" },
      hasMore: true,
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      candidateCount: null,
      returnedRecordCount: 2,
      omittedRecordCount: 4,
      maximumDiscoveredDepth: null,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining(
          "no independently admitted ordered identity oracle",
        ),
      ]),
    });
  });

  it("keeps byte-budget-truncated contexts out of qualification comparisons", () => {
    const query = {
      id: "bounded-context",
      category: "bounded-context",
      command: ["context"],
      expectedIdentity: "ROOT",
      candidateLimit: 10,
      depth: 1,
    };
    const output = envelope("context", {
      items: [{ id: "arcshape:ROOT" }, { id: "arcshape:CHILD" }],
      edges: [{ from: "arcshape:ROOT", to: "arcshape:CHILD" }],
      edgeOmissions: { count: 0 },
      coverage: { omittedEdges: 0 },
      omissions: { count: 2, reason: "byte-budget-and-discovery-limit" },
      hasMore: true,
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      returnedRecordCount: 2,
      omittedRecordCount: 2,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining("under its byte budget"),
      ]),
    });
  });

  it("does not infer context depth from requested depth when a byte budget omits the selected root", () => {
    const query = {
      id: "bounded-context",
      category: "bounded-context",
      command: ["context"],
      expectedIdentity: "ROOT",
      candidateLimit: 10,
      depth: 1,
    };
    const output = envelope("context", {
      items: [{ id: "arcshape:CHILD" }],
      edges: [{ from: "arcshape:ROOT", to: "arcshape:CHILD" }],
      edgeOmissions: { count: 0 },
      coverage: { omittedEdges: 0 },
      omissions: { count: 1, reason: "byte-budget" },
      hasMore: true,
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      maximumDiscoveredDepth: null,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining(
          "no independently admitted ordered identity oracle",
        ),
      ]),
    });
  });

  it("keeps an impact row unqualified when the public response lacks traversal counts", () => {
    const query = {
      id: "impact-depth-two",
      category: "impact",
      command: ["impact"],
      expectedIdentity: "CONNECTION-1",
      candidateLimit: 500,
      depth: 2,
    };
    const output = envelope("impact", {
      schema: "arcshape/impact-v1",
      request: { id: "arcshape:CONNECTION-1", depth: 2 },
      candidates: [
        {
          id: "arcshape:CANDIDATE-1",
          paths: [{ depth: 1, steps: [{ from: "arcshape:CONNECTION-1" }] }],
        },
      ],
      coverage: { report: {} },
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      candidateCount: null,
      maximumReturnedCandidatePathDepth: 1,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining("omitted candidate-admission"),
      ]),
    });
  });

  it("validates bounded context pages against independent identities, paths, types, sources, and traversal metrics", () => {
    const query = boundedQuery();
    const output = boundedContextOutput(query);
    const result = assertQueryResult(query, JSON.stringify(output), profile);

    expect(result).toMatchObject({
      selectedIds: query.expectedIdentities.map((id) => `arcshape:${id}`),
      returnedRecordCount: 6,
      expectedIdentityCount: 6,
      distinctVisitedIdentities: 6,
      maximumDiscoveredDepth: 2,
      compactGlobalSelectedCount: 0,
      oracleStatus: "verified",
    });
    expect(result.selectedIds).toContain(`arcshape:${query.expectedIdentity}`);
  });

  it("checks exact page prefixes and continuations without requiring the root on page one", () => {
    const query = boundedQuery();
    const first = boundedContextOutput(query, {
      records: boundedRecords(query).slice(0, 3),
      omissions: { count: 3, reason: "discovery-limit" },
      hasMore: true,
      cursor: "continuation-token",
      reviewComplete: false,
    });
    const firstPage = assertQueryResult(query, JSON.stringify(first), profile);
    expect(firstPage).toMatchObject({
      selectedIds: query.expectedIdentities
        .slice(0, 3)
        .map((id) => `arcshape:${id}`),
      omittedRecordCount: 3,
      hasMore: true,
      cursorPresent: true,
      oracleStatus: "verified",
    });

    const nextQuery = { ...query, pageOffset: 3 };
    const next = boundedContextOutput(nextQuery, {
      records: boundedRecords(query).slice(3),
      pageOffset: 3,
    });
    expect(
      assertQueryResult(nextQuery, JSON.stringify(next), profile),
    ).toMatchObject({
      selectedIds: query.expectedIdentities
        .slice(3)
        .map((id) => `arcshape:${id}`),
      omittedRecordCount: 0,
      hasMore: false,
      cursorPresent: false,
      oracleStatus: "verified",
    });
  });

  it.each([
    ["empty page", (query, output) => ({ ...output, items: [] })],
    [
      "echo-only identity",
      (query, output) => ({
        ...output,
        items: [{ id: `arcshape:${query.expectedIdentity}` }],
      }),
    ],
    [
      "wrong identity order",
      (_query, output) => ({ ...output, items: [...output.items].reverse() }),
    ],
    [
      "incorrect omission count",
      (_query, output) => ({
        ...output,
        omissions: { count: 1, reason: "discovery-limit" },
        hasMore: true,
        cursor: "continuation-token",
      }),
    ],
    [
      "cursor without more results",
      (_query, output) => ({ ...output, cursor: "unexpected" }),
    ],
    [
      "type/source mismatch",
      (_query, output) => ({
        ...output,
        items: output.items.map((item, index) =>
          index === 0 ? { ...item, source: "docs/wrong.md" } : item,
        ),
      }),
    ],
    [
      "incorrect inverse relation",
      (_query, output) => ({
        ...output,
        edges: output.edges.map((edge) =>
          edge.relation === "interfaces"
            ? { ...edge, relation: "owner" }
            : edge,
        ),
      }),
    ],
  ])("rejects bounded context responses with %s", (_label, mutate) => {
    const query = boundedQuery();
    const output = mutate(query, boundedContextOutput(query));
    expect(() =>
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toThrow();
  });

  it.each([
    ["visited-count over bound", { distinctVisitedIdentities: 501 }],
    ["depth over bound", { maximumDiscoveredDepth: 3 }],
    ["unexpected visited count", { distinctVisitedIdentities: 5 }],
    ["unexpected discovered depth", { maximumDiscoveredDepth: 1 }],
  ])("rejects bounded context telemetry with %s", (_label, override) => {
    const query = boundedQuery();
    const output = boundedContextOutput(query, { traversal: override });
    expect(() =>
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toThrow(/traversal/);
  });

  it("keeps missing context traversal telemetry explicitly unqualified", () => {
    const query = boundedQuery();
    const output = boundedContextOutput(query, {
      coverage: {
        traversal: undefined,
        compactGlobalSelectedCount: 0,
        omittedEdges: 0,
        reviewComplete: true,
      },
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      distinctVisitedIdentities: null,
      maximumDiscoveredDepth: null,
      candidateCount: null,
      oracleStatus: "unqualified",
    });
  });

  it("retains bounded latency evidence when the public page reports edge omissions", () => {
    const query = boundedQuery();
    const output = boundedContextOutput(query);
    output.edges = output.edges.slice(0, -1);
    output.edgeOmissions = { count: 1 };
    output.coverage.omittedEdges = 1;
    output.coverage.reviewComplete = false;
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      oracleStatus: "verified",
      reviewComplete: false,
      completenessNotes: expect.arrayContaining([
        expect.stringContaining("omitted 1 expected edge"),
      ]),
    });
  });

  it.each([
    [
      "omission count mismatch",
      (output) => {
        output.edges = output.edges.slice(0, -1);
        output.edgeOmissions = { count: 2 };
        output.coverage.omittedEdges = 2;
        output.coverage.reviewComplete = false;
      },
    ],
    [
      "conflicting omission counts",
      (output) => {
        output.edges = output.edges.slice(0, -1);
        output.edgeOmissions = { count: 1 };
        output.coverage.omittedEdges = 2;
        output.coverage.reviewComplete = false;
      },
    ],
    [
      "duplicate returned edge",
      (output) => {
        output.edges.push({ ...output.edges[0] });
        output.edgeOmissions = { count: 1 };
        output.coverage.omittedEdges = 1;
        output.coverage.reviewComplete = false;
      },
    ],
  ])("rejects context edge accounting with %s", (_label, mutate) => {
    const query = boundedQuery();
    const output = boundedContextOutput(query);
    mutate(output);
    expect(() =>
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toThrow(/edge|omission/i);
  });

  it("qualifies a fixed ordered page with truthful byte-budget omissions for latency only", () => {
    const query = boundedQuery();
    const output = boundedContextOutput(query, {
      records: boundedRecords(query).slice(0, 3),
      omissions: { count: 3, reason: "byte-budget" },
      hasMore: true,
      cursor: "continuation-token",
      reviewComplete: false,
    });
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      selectedIds: query.expectedIdentities
        .slice(0, 3)
        .map((id) => `arcshape:${id}`),
      oracleStatus: "verified",
      reviewComplete: false,
      completenessNotes: expect.arrayContaining([
        expect.stringContaining("omitted 3 independently expected record"),
      ]),
      qualificationIssues: [],
    });
  });

  it("uses authored edges only for the decision-purpose projection", () => {
    const query = boundedQuery({
      id: "bounded-decision-purpose-context",
      category: "decision-context",
      expectedEdges: boundedAuthoredEdges,
    });
    const output = boundedContextOutput(query);
    expect(output.edges).toHaveLength(6);
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      oracleStatus: "verified",
      qualificationIssues: [],
    });

    const injectedInverse = boundedContextOutput(query);
    injectedInverse.edges.push({
      from: `arcshape:${boundedIds[1]}`,
      relation: "interfaces",
      to: `arcshape:${boundedRoot}`,
    });
    injectedInverse.edgeOmissions = { count: 1 };
    injectedInverse.coverage.omittedEdges = 1;
    injectedInverse.coverage.reviewComplete = false;
    expect(() =>
      assertQueryResult(query, JSON.stringify(injectedInverse), profile),
    ).toThrow(/outside its fixed path oracle/);
  });

  it("validates impact identities and actual candidate paths independently", () => {
    const query = impactQuery();
    const output = impactOutput(query);
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      selectedIds: query.expectedIdentities.map((id) => `arcshape:${id}`),
      candidateCount: 6,
      maximumReturnedCandidatePathDepth: 2,
      oracleStatus: "verified",
    });

    const wrongPath = impactOutput(query);
    wrongPath.candidates.at(-1).paths[0].steps[0].relation = "applies-to";
    expect(() =>
      assertQueryResult(query, JSON.stringify(wrongPath), profile),
    ).toThrow(/path|relation/);

    const disconnectedPath = impactOutput(query);
    disconnectedPath.candidates.at(-1).paths[0].steps[1].to =
      "arcshape:A14-INTERFACE-000065";
    expect(() =>
      assertQueryResult(query, JSON.stringify(disconnectedPath), profile),
    ).toThrow(/disconnected|relation|candidate/);
  });

  it("keeps an omitted impact page review incomplete", () => {
    const query = impactQuery();
    const output = impactOutput(query);
    output.candidates = output.candidates.slice(0, 2);
    output.omissions = { count: 3, reason: "byte-budget" };
    output.hasMore = true;
    output.cursor = "next-page";
    output.coverage.report.reviewComplete = false;
    expect(
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toMatchObject({
      hasMore: true,
      reviewComplete: false,
      oracleStatus: "verified",
      completenessNotes: expect.arrayContaining([
        expect.stringContaining("omitted 3 independently expected record"),
      ]),
    });

    output.coverage.report.reviewComplete = true;
    expect(() =>
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toThrow(/marked an omitted impact page review complete/);
  });

  it("requires positive reference CPU capacity evidence", () => {
    const base = {
      platform: "linux",
      architecture: "x64",
      nodeVersion: "v24.0.0",
      availableLogicalCpus: 20,
      totalMemoryBytes: 16 * 1024 ** 3,
      storage: { localSsdVerified: true },
    };
    expect(
      minimumReferenceResourcesVerified({
        ...base,
        cpuQuota: { state: "unlimited" },
      }),
    ).toBe(true);
    expect(
      minimumReferenceResourcesVerified({
        ...base,
        cpuQuota: { state: "unavailable" },
      }),
    ).toBe(false);
    expect(
      minimumReferenceResourcesVerified({
        ...base,
        cpuQuota: { state: "limited", cores: 2 },
      }),
    ).toBe(false);
    expect(
      minimumReferenceResourcesVerified({
        ...base,
        nodeVersion: "v22.22.1",
        cpuQuota: { state: "unlimited" },
      }),
    ).toBe(false);
  });

  it("excludes diagnostic rows from required completeness and threshold comparisons", () => {
    const required = {
      id: "bounded-context",
      qualificationRequired: true,
      oracleStatus: "verified",
      qualificationIssues: [],
    };
    const diagnostic = {
      id: "deep-context-diagnostic",
      qualificationRequired: false,
      oracleStatus: "unqualified",
      qualificationIssues: ["no bounded oracle"],
    };
    expect(requiredQueryIssues([required, diagnostic])).toEqual([]);
    expect(
      compareQueryThreshold({
        protocolEligible: true,
        query: required,
        p95Milliseconds: 240,
        targetMilliseconds: 250,
      }),
    ).toBe("pass");
    expect(
      compareQueryThreshold({
        protocolEligible: true,
        query: diagnostic,
        p95Milliseconds: 1,
        targetMilliseconds: 250,
      }),
    ).toBe("not-compared");
    expect(
      compareQueryThreshold({
        protocolEligible: false,
        query: required,
        p95Milliseconds: 1,
        targetMilliseconds: 250,
      }),
    ).toBe("not-compared");
  });

  it("rejects bounded context records missing public artifact content metadata", () => {
    const query = boundedQuery();
    const output = boundedContextOutput(query);
    delete output.items[0].title;
    expect(() =>
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toThrow(/incomplete public artifact metadata/);
  });
});

const boundedIds = [
  "A14-ARCHITECTURE-DECISION-000129",
  "A14-BUILDING-BLOCK-000197",
  "A14-CONSTRAINT-000194",
  "A14-INTERFACE-000065",
  "A14-QUALITY-SCENARIO-000035",
  "A14-RISK-000131",
];
const boundedRoot = "A14-INTERFACE-000065";
const boundedArtifacts = [
  {
    role: "decision",
    id: boundedIds[0],
    type: "architecture-decision",
    path: "docs/architecture/09-architecture-decisions/ADR-0129.md",
  },
  {
    role: "owning-building-block",
    id: boundedIds[1],
    type: "building-block",
    path: "docs/architecture/05-building-block-view/BLK-owner.md",
  },
  {
    role: "applicable-constraint",
    id: boundedIds[2],
    type: "constraint",
    path: "docs/architecture/02-constraints/CON-194.md",
  },
  {
    role: "root-interface",
    id: boundedRoot,
    type: "interface",
    path: "docs/architecture/05-building-block-view/IF-065.md",
  },
  {
    role: "quality-scenario",
    id: boundedIds[4],
    type: "quality-scenario",
    path: "docs/architecture/10-quality-requirements/QR-035.md",
  },
  {
    role: "risk",
    id: boundedIds[5],
    type: "risk",
    path: "docs/architecture/11-risks-and-technical-debt/RISK-131.md",
  },
];
const boundedPaths = [
  [boundedRoot],
  [boundedRoot, boundedIds[1]],
  [boundedRoot, boundedIds[2]],
  [boundedRoot, boundedIds[0]],
  [boundedRoot, boundedIds[4]],
  [boundedRoot, boundedIds[1], boundedIds[5]],
];
const boundedAuthoredEdges = [
  { from: boundedRoot, relation: "owner", to: boundedIds[1] },
  { from: boundedIds[2], relation: "applies-to", to: boundedRoot },
  { from: boundedIds[0], relation: "decides-for", to: boundedRoot },
  { from: boundedIds[0], relation: "decides-for", to: boundedIds[1] },
  { from: boundedIds[4], relation: "concerns", to: boundedRoot },
  { from: boundedIds[5], relation: "affects", to: boundedIds[1] },
];
const boundedEdges = [
  ...boundedAuthoredEdges,
  { from: boundedIds[1], relation: "interfaces", to: boundedRoot },
  { from: boundedRoot, relation: "applicable-rules", to: boundedIds[2] },
  { from: boundedRoot, relation: "decisions", to: boundedIds[0] },
  { from: boundedIds[1], relation: "decisions", to: boundedIds[0] },
  { from: boundedRoot, relation: "concerned-by", to: boundedIds[4] },
  { from: boundedIds[1], relation: "affected-by-risk", to: boundedIds[5] },
];

function boundedQuery(overrides = {}) {
  return {
    id: "bounded-context-neighborhood",
    category: "bounded-context",
    command: ["context"],
    expectedIdentity: boundedRoot,
    expectedIdentities: boundedIds,
    expectedArtifacts: boundedArtifacts,
    expectedEdges: boundedEdges,
    expectedPaths: boundedPaths,
    expectedVisitedCount: 6,
    expectedMaximumDepth: 2,
    candidateLimit: 500,
    depth: 2,
    maxBytes: 16_384,
    pageOracle: "fixed-identities",
    ...overrides,
  };
}

function boundedRecords(query) {
  const byId = new Map(
    query.expectedArtifacts.map((artifact) => [artifact.id, artifact]),
  );
  return query.expectedIdentities.map((id) => {
    const artifact = byId.get(id);
    return {
      id: `arcshape:${id}`,
      type: artifact.type,
      source: artifact.path,
      title: id,
      summary: `Fixture summary for ${id}`,
      section: "05",
      status: "current",
      tags: [],
      relations: {},
      body: `Body for ${id}`,
      evidence: [],
      evidenceCount: 0,
      evidenceOmitted: 0,
    };
  });
}

function boundedContextOutput(query, options = {}) {
  const { traversal, coverage, reviewComplete, ...response } = options;
  const output = envelope("context", {
    items: response.records ?? boundedRecords(query),
    edges: query.expectedEdges.map((edge) => ({
      from: `arcshape:${edge.from}`,
      relation: edge.relation,
      to: `arcshape:${edge.to}`,
    })),
    edgeOmissions: { count: 0 },
    coverage: coverage ?? {
      traversal: {
        distinctVisitedIdentities: 6,
        maximumDiscoveredDepth: 2,
        ...traversal,
      },
      compactGlobalSelectedCount: 0,
      omittedEdges: 0,
      reviewComplete: reviewComplete ?? true,
    },
    omissions: { count: 0 },
    hasMore: false,
    ...response,
  });
  delete output.records;
  return output;
}

function impactQuery() {
  return boundedQuery({
    id: "bounded-impact-neighborhood",
    category: "impact",
    command: ["impact"],
    expectedIdentities: boundedIds.filter((id) => id !== boundedRoot),
    candidateLimit: 500,
  });
}

function impactOutput(query) {
  const expectedArtifacts = new Map(
    query.expectedArtifacts.map((artifact) => [artifact.id, artifact]),
  );
  const candidates = query.expectedIdentities.map((id) => {
    const artifact = expectedArtifacts.get(id);
    const path = query.expectedPaths.find((item) => item.at(-1) === id);
    const steps = path.slice(1).map((next, index) => {
      const current = path[index];
      const outgoing = query.expectedEdges.find(
        (edge) => edge.from === current && edge.to === next,
      );
      const edge =
        outgoing ??
        query.expectedEdges.find(
          (candidate) => candidate.from === next && candidate.to === current,
        );
      if (!edge)
        throw new Error(`Missing expected edge for ${current} -> ${next}`);
      return {
        from: `arcshape:${edge.from}`,
        to: `arcshape:${edge.to}`,
        relation: edge.relation,
        traversal: outgoing ? "outgoing" : "incoming",
      };
    });
    return {
      id: `arcshape:${id}`,
      type: artifact.type,
      source: artifact.path,
      paths: [{ depth: steps.length, steps }],
    };
  });
  return envelope("impact", {
    schema: "arcshape/impact-v1",
    request: { id: `arcshape:${boundedRoot}`, depth: 2 },
    candidates,
    coverage: {
      report: {
        candidateAdmission: {
          distinctQualifiedIds: 6,
          limit: 500,
        },
        expandedIdentityCount: 6,
        expansionWorkCount: 6,
      },
    },
  });
}
