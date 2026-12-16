import { describe, expect, it } from "vitest";
import {
  assertQueryResult,
  minimumReferenceResourcesVerified,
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

  it("derives context depth from returned edges instead of the requested depth", () => {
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
    expect(() =>
      assertQueryResult(query, JSON.stringify(output), profile),
    ).toThrow(/outside the requested graph depth/);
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
      returnedGraphMaximumDepth: 1,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining("no total visited-candidate count"),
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

  it("does not infer context depth when a byte budget omits the selected root", () => {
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
      returnedGraphMaximumDepth: null,
      oracleStatus: "unqualified",
      qualificationIssues: expect.arrayContaining([
        expect.stringContaining("root artifact was omitted"),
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
      qualificationIssues: [
        expect.stringContaining("omitted candidate-admission"),
      ],
    });
  });

  it("requires positive reference CPU capacity evidence", () => {
    const base = {
      platform: "linux",
      architecture: "x64",
      nodeVersion: "v22.22.1",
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
  });
});
