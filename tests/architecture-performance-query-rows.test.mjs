import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertExpectedSupplementalIds,
  assertFirstAfterEditContract,
  assertSupplementalInventoryPreserved,
  createQualificationProgress,
  createSupplementalQualificationReport,
  queryRows,
  supplementalCacheRoot,
  trackedTreeInventory,
  writeQualificationProgress,
} from "../scripts/architecture-performance-qualification.mjs";

const rootId = "A14-INTERFACE-000065";
const identities = [
  "A14-ARCHITECTURE-DECISION-000129",
  "A14-BUILDING-BLOCK-000197",
  "A14-CONSTRAINT-000194",
  rootId,
  "A14-QUALITY-SCENARIO-000035",
  "A14-RISK-000131",
];
const authoredEdges = [
  { from: rootId, relation: "owner", to: identities[1] },
  { from: identities[2], relation: "applies-to", to: rootId },
  { from: identities[0], relation: "decides-for", to: rootId },
  { from: identities[0], relation: "decides-for", to: identities[1] },
  { from: identities[4], relation: "concerns", to: rootId },
  { from: identities[5], relation: "affects", to: identities[1] },
];
const allGraphEdges = [
  ...authoredEdges,
  { from: identities[1], relation: "interfaces", to: rootId },
  { from: rootId, relation: "applicable-rules", to: identities[2] },
  { from: rootId, relation: "decisions", to: identities[0] },
  { from: identities[1], relation: "decisions", to: identities[0] },
  { from: rootId, relation: "concerned-by", to: identities[4] },
  { from: identities[1], relation: "affected-by-risk", to: identities[5] },
];

function admittedManifest() {
  const expectedArtifacts = identities.map((id) => ({
    id,
    path: `docs/architecture/${id}.md`,
    type:
      id === rootId
        ? "interface"
        : id === identities[0]
          ? "architecture-decision"
          : id === identities[1]
            ? "building-block"
            : id === identities[2]
              ? "constraint"
              : id === identities[4]
                ? "quality-scenario"
                : "risk",
  }));
  return {
    fixedQueries: [
      {
        id: "list-architecture-views",
        input: { type: "architecture-view" },
        expectedArtifactIds: ["A14-ARCHITECTURE-VIEW-000001"],
      },
      {
        id: "show-first-artifact",
        input: { id: "A14-ARCHITECTURE-VIEW-000001" },
      },
    ],
    files: [
      { id: identities[0], type: "architecture-decision" },
      { id: "A14-CONNECTION-000001", type: "connection" },
    ],
    runtimeCallCycle: { connectionIds: ["A14-CONNECTION-000001"] },
    boundedDecisionNeighborhood: {
      queryId: "bounded-decision-neighborhood",
      rootId,
      maxDepth: 2,
      expectedVisitedCount: 6,
      expectedMaximumDepth: 2,
      expectedContextArtifactCount: 6,
      expectedDecisionArtifactCount: 6,
      expectedImpactCandidateCount: 5,
      expectedContextArtifactIds: identities,
      expectedDecisionArtifactIds: identities,
      expectedImpactCandidateIds: identities.filter((id) => id !== rootId),
      expectedArtifacts,
      expectedEdges: authoredEdges,
      expectedPaths: [
        [rootId],
        [rootId, identities[1]],
        [rootId, identities[2]],
        [rootId, identities[0]],
        [rootId, identities[4]],
        [rootId, identities[1], identities[5]],
      ],
    },
  };
}

describe("architecture performance query row factory", () => {
  it("resolves supplemental evidence under the invoking user's cache", () => {
    const xdgCacheHome = resolve("dev-user-cache");
    const home = resolve("fallback-user-home");
    expect(
      supplementalCacheRoot({
        xdgCacheHome,
        home,
      }),
    ).toBe(join(xdgCacheHome, "arcshape-142-supplemental-observations"));
    expect(
      supplementalCacheRoot({
        xdgCacheHome: "relative/cache",
        home,
      }),
    ).toBe(join(home, ".cache", "arcshape-142-supplemental-observations"));
    expect(
      supplementalCacheRoot({
        xdgCacheHome: "",
        home,
      }),
    ).toBe(join(home, ".cache", "arcshape-142-supplemental-observations"));
  });

  it("inventories regular file bytes and a symlink's literal target", async () => {
    const directory = await mkdtemp(join(tmpdir(), "arcshape-a142-inventory-"));
    const target = "target.txt";
    const link = "alias.txt";
    const contents = "regular source contents";
    try {
      await writeFile(join(directory, target), contents);
      await symlink(target, join(directory, link), "file");

      const inventory = await trackedTreeInventory(directory, [target, link]);

      expect(inventory.fileCount).toBe(2);
      expect(inventory.totalBytes).toBe(
        Buffer.byteLength(contents) + Buffer.byteLength(target),
      );
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("routes authored edges to decision rows and inverse edges to graph rows", () => {
    const rows = queryRows(admittedManifest());
    const context = rows.find(
      (row) => row.id === "bounded-decision-neighborhood",
    );
    const decision = rows.find(
      (row) => row.id === "bounded-decision-neighborhood-decision",
    );
    const impact = rows.find(
      (row) => row.id === "bounded-decision-neighborhood-impact",
    );

    expect(context.expectedEdges).toEqual(allGraphEdges);
    expect(decision.command).toEqual(
      expect.arrayContaining(["--purpose", "decision"]),
    );
    expect(decision.expectedEdges).toEqual(authoredEdges);
    expect(impact.expectedEdges).toEqual(allGraphEdges);
  });

  it("keeps supplemental observations outside qualification rows and thresholds", () => {
    const report = createSupplementalQualificationReport({
      runId: "supplemental-run",
      startedAt: "2026-12-18T00:00:00.000Z",
      completedAt: "2026-12-18T00:01:00.000Z",
      reportPath: "/tmp/supplemental.json",
      source: { revision: "candidate", runnerSha256: "runner" },
      package: { version: "0.4.0" },
      environment: { minimumReferenceResourcesVerified: false },
      options: {
        profiles: ["S", "L"],
        warmups: 5,
        samples: 100,
        buildSamples: 10,
      },
      observations: {
        directInProcessLookup: {
          status: "unrun",
          reason: "operation contract unresolved",
        },
      },
    });

    expect(report.qualificationEligible).toBe(false);
    expect(report.status).toBe("diagnostic-only");
    expect(report.thresholds.qualificationCompared).toBe(false);
    expect(report.profiles).toEqual({});
    expect(report.thresholdResults).toEqual({});
    expect(report.protocol.profileStatus).toEqual({
      S: "unrun; omitted by supplemental diagnostic scope",
      L: "unrun; omitted by supplemental diagnostic scope",
    });
    expect(report.protocol.directInProcessLookup.status).toBe("unrun");
  });

  it("rejects wrong identities, missing samples, stale snapshots, and changed inventories", () => {
    expect(() =>
      assertExpectedSupplementalIds(
        ["arcshape:WRONG"],
        ["arcshape:EXPECTED"],
        "fixture query",
      ),
    ).toThrow(/unexpected identities/);

    const evidence = {
      expectedIdentity: "arcshape:EXPECTED",
      marker: "edited body",
      baselineOutput: "before",
      firstOutput: "after",
      firstResult: {
        sourceSnapshotFreshness: "verified-before-emission",
        items: [{ id: "arcshape:EXPECTED", body: "edited body" }],
      },
      sourceDelta: {
        changedFileCount: 1,
        deltaBytes: 9,
        expectedDeltaBytes: 9,
        beforeSha256: "before-digest",
        afterSha256: "after-digest",
      },
      cacheBefore: { status: "present", bytes: 10, sha256: "cache" },
      cacheAfter: { status: "present", bytes: 10, sha256: "cache" },
      sampleCount: 1,
    };
    expect(assertFirstAfterEditContract(evidence)).toBe(true);
    expect(() =>
      assertFirstAfterEditContract({ ...evidence, sampleCount: 0 }),
    ).toThrow(/exactly one sample/);
    expect(() =>
      assertFirstAfterEditContract({
        ...evidence,
        firstResult: {
          ...evidence.firstResult,
          sourceSnapshotFreshness: "stale",
        },
      }),
    ).toThrow(/verified snapshot/);
    expect(() =>
      assertFirstAfterEditContract({
        ...evidence,
        sourceDelta: { ...evidence.sourceDelta, deltaBytes: 8 },
      }),
    ).toThrow(/exact declared one-file source delta/);
    expect(() =>
      assertSupplementalInventoryPreserved(
        { sha256: "before" },
        { sha256: "after" },
        "source inventory",
      ),
    ).toThrow(/changed during supplemental observations/);
    expect(
      assertSupplementalInventoryPreserved(
        { sha256: "same" },
        { sha256: "same" },
        "source inventory",
      ),
    ).toBe(true);
  });

  it("keeps completed rows in an atomic checkpoint marked in progress", async () => {
    const directory = await mkdtemp(join(tmpdir(), "arcshape-a142-progress-"));
    const reportPath = join(directory, "run.json");
    try {
      const progress = createQualificationProgress({
        runId: "fixture-run",
        startedAt: "2026-12-16T00:00:00.000Z",
        source: { revision: "source-revision", runnerSha256: "runner-hash" },
        temporaryRoot: join(directory, "temporary-run"),
        options: {
          profiles: ["S", "L"],
          warmups: 5,
          samples: 100,
          buildSamples: 10,
        },
      });
      expect(progress.qualificationEligible).toBe(false);
      expect(progress.status).toBe("in-progress");
      expect(progress.monitor.revision).toBe("source-revision");
      expect(progress.source.revision).toBe("source-revision");
      await writeQualificationProgress(reportPath, progress);

      progress.profiles.S = {
        status: "in-progress",
        completedQueries: [
          {
            id: "bounded-context",
            rawSamples: [{ elapsedMilliseconds: 12.5 }],
          },
        ],
      };
      await writeQualificationProgress(reportPath, progress);

      const saved = JSON.parse(await readFile(reportPath, "utf8"));
      expect(saved.status).toBe("in-progress");
      expect(saved.qualificationEligible).toBe(false);
      expect(saved.profiles.S.completedQueries[0].rawSamples).toHaveLength(1);
      expect((await readdir(directory)).sort()).toEqual(["run.json"]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
