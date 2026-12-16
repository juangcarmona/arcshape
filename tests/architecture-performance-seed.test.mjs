import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  parseArtifactMarkdown,
  validateParsedArtifact,
  validateRelationships,
} from "@arcshape/cli/architecture-artifacts";
import { computeArchitectureDigestV1 } from "@arcshape/cli/architecture-artifacts/citations/digest-v1";
import { digestEvidenceBytes } from "@arcshape/cli/architecture-artifacts/evidence/digest";
import { generatePerformanceSeed } from "../scripts/architecture-performance-seed.mjs";

const outputRoot = await mkdtemp(join(tmpdir(), "arcshape-a14-seed-"));
afterAll(async () => rm(outputRoot, { recursive: true, force: true }), 120_000);

async function assertConsumerPins(profileDirectory, manifest) {
  const artifactsById = new Map(
    manifest.files
      .filter((file) => file.fileType === "architecture-artifact")
      .map((file) => [file.id, file]),
  );
  const digestById = new Map();
  const consumers = manifest.files.filter(
    (file) => file.fileType === "consumer-document",
  );
  for (const consumer of consumers) {
    const markdown = await readFile(
      join(profileDirectory, consumer.path),
      "utf8",
    );
    const pins = [
      ...markdown.matchAll(
        /<!-- arcshape:cite id="([^"]+)" hash="([^"]+)" -->/g,
      ),
    ];
    expect(pins).toHaveLength(1);
    const [, id, digest] = pins[0];
    expect(id).toBe(consumer.targetId);
    const target = artifactsById.get(id);
    expect(target).toBeDefined();
    if (!digestById.has(id)) {
      const targetBytes = await readFile(join(profileDirectory, target.path));
      digestById.set(id, computeArchitectureDigestV1(targetBytes));
    }
    expect(digest).toBe(digestById.get(id));
  }
}

async function assertRuntimeCallCycle(profileDirectory, manifest) {
  const { participantIds, connectionIds, scenarioId } =
    manifest.runtimeCallCycle;
  const expectedIds = new Set([
    ...participantIds,
    ...connectionIds,
    scenarioId,
  ]);
  const sourceFiles = manifest.files.filter((file) => expectedIds.has(file.id));
  expect(sourceFiles).toHaveLength(expectedIds.size);
  const parsed = new Map();
  for (const file of sourceFiles) {
    const markdown = await readFile(join(profileDirectory, file.path), "utf8");
    const result = parseArtifactMarkdown(markdown, file.path);
    expect(result.diagnostics).toEqual([]);
    expect(validateParsedArtifact(result)).toEqual([]);
    expect(markdown).toContain("café");
    expect(markdown).toContain("東京");
    parsed.set(result.metadata.id, result.metadata);
  }
  const [leftId, rightId] = participantIds;
  const [forwardId, reverseId] = connectionIds;
  expect(parsed.get(forwardId).source.element).toBe(leftId);
  expect(parsed.get(forwardId).destination.element).toBe(rightId);
  expect(parsed.get(reverseId).source.element).toBe(rightId);
  expect(parsed.get(reverseId).destination.element).toBe(leftId);
  expect(parsed.get(scenarioId).steps.map((step) => step.relationship)).toEqual(
    connectionIds,
  );
  expect(validateRelationships([...parsed.values()])).toEqual([]);
}

async function assertActualInventory(
  profileDirectory,
  manifest,
  minBytes,
  maxBytes,
) {
  let actualBytes = 0;
  let actualArtifactBodyBytes = 0;
  let actualArtifactFrontmatterBytes = 0;
  let actualConsumerBytes = 0;
  let actualEvidenceBytes = 0;
  let actualSyntheticNoteBytes = 0;
  const rows = [];
  const parsedArtifacts = [];
  for (const file of manifest.files) {
    const bytes = await readFile(join(profileDirectory, file.path));
    actualBytes += bytes.byteLength;
    expect(bytes.byteLength).toBe(file.bytes);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(file.sha256);
    rows.push(`${file.path}\0${bytes.byteLength}\0${file.sha256}\n`);
    if (file.fileType === "architecture-artifact") {
      const parsed = parseArtifactMarkdown(bytes.toString("utf8"), file.path);
      expect(parsed.diagnostics).toEqual([]);
      expect(validateParsedArtifact(parsed)).toEqual([]);
      const bodyBytes = Buffer.byteLength(parsed.body, "utf8");
      actualArtifactBodyBytes += bodyBytes;
      actualArtifactFrontmatterBytes += bytes.byteLength - bodyBytes;
      const syntheticNote = /\n## Synthetic evidence note\n[\s\S]*$/.exec(
        parsed.body,
      );
      expect(syntheticNote).not.toBeNull();
      actualSyntheticNoteBytes += Buffer.byteLength(syntheticNote[0], "utf8");
      expect(parsed.body).toContain("does not claim that a person reviewed");
      parsedArtifacts.push(parsed.metadata);
    } else if (file.fileType === "consumer-document") {
      actualConsumerBytes += bytes.byteLength;
    } else if (file.fileType === "selected-source-evidence") {
      actualEvidenceBytes += bytes.byteLength;
    }
  }
  expect(actualBytes).toBe(manifest.authoredUtf8Bytes.total);
  expect(actualBytes).toBeGreaterThanOrEqual(minBytes);
  expect(actualBytes).toBeLessThanOrEqual(maxBytes);
  expect(createHash("sha256").update(rows.join("")).digest("hex")).toBe(
    manifest.inventorySha256,
  );
  expect(actualArtifactBodyBytes).toBe(
    manifest.authoredUtf8Bytes.artifactBodies,
  );
  expect(actualArtifactFrontmatterBytes).toBe(
    manifest.authoredUtf8Bytes.artifactFrontmatter,
  );
  expect(actualConsumerBytes).toBe(
    manifest.authoredUtf8Bytes.consumerDocuments,
  );
  expect(actualEvidenceBytes).toBe(
    manifest.authoredUtf8Bytes.selectedSourceEvidence,
  );
  expect(actualSyntheticNoteBytes).toBe(
    manifest.authoredUtf8Bytes.syntheticEvidenceNoteBytes,
  );

  const sectionById = new Map(
    parsedArtifacts.map((artifact) => [artifact.id, artifact["arc42-section"]]),
  );
  let crossSectionEdges = 0;
  const countTarget = (source, targetId) => {
    if (
      typeof targetId === "string" &&
      sectionById.has(targetId) &&
      sectionById.get(source.id) !== sectionById.get(targetId)
    )
      crossSectionEdges += 1;
  };
  for (const artifact of parsedArtifacts) {
    for (const relation of [
      "includes",
      "concerns",
      "applies-to",
      "motivated-by",
      "decides-for",
      "affects",
    ])
      for (const target of artifact[relation] ?? [])
        countTarget(artifact, target);
    for (const relation of [
      "owner",
      "part-of",
      "software",
      "target",
      "environment",
    ])
      countTarget(artifact, artifact[relation]);
    for (const relation of ["source", "destination"])
      countTarget(artifact, artifact[relation]?.element);
    for (const step of artifact.steps ?? [])
      countTarget(artifact, step.relationship);
  }
  expect(crossSectionEdges).toBeGreaterThan(0);
  expect(crossSectionEdges).toBe(
    manifest.crossSectionAuthoredRelationshipCount,
  );
  assertBoundedDecisionNeighborhood(manifest, parsedArtifacts);
}

async function assertSelectedSourceEvidence(profileDirectory, manifest) {
  expect(manifest.selectedEvidenceReferenceCount).toBe(2);
  expect(manifest.selectedEvidencePinnedReferenceCount).toBe(1);
  const pinnedEvidence = manifest.selectedSourceEvidence.find(
    (item) => item.digestPinPresent,
  );
  const unpinnedEvidence = manifest.selectedSourceEvidence.find(
    (item) => !item.digestPinPresent,
  );
  expect(pinnedEvidence).toBeDefined();
  expect(unpinnedEvidence).toBeDefined();
  for (const evidence of [pinnedEvidence, unpinnedEvidence]) {
    const bytes = await readFile(join(profileDirectory, evidence.path));
    expect(digestEvidenceBytes(bytes)).toBe(evidence.evidenceDigest);
    expect(evidence.evidenceDigest).toBe(`sha256:${evidence.sha256}`);
    const artifactFile = manifest.files.find(
      (file) => file.id === evidence.pinnedByArtifactId,
    );
    const parsed = parseArtifactMarkdown(
      await readFile(join(profileDirectory, artifactFile.path), "utf8"),
      artifactFile.path,
    );
    const reference = parsed.metadata.evidence.find(
      (item) => item.path === evidence.path,
    );
    expect(reference).toBeDefined();
    if (evidence.digestPinPresent) {
      expect(reference.digest).toBe(evidence.evidenceDigest);
      const changedBytes = Buffer.concat([bytes, Buffer.from("changed")]);
      expect(digestEvidenceBytes(changedBytes)).not.toBe(reference.digest);
    } else {
      expect(reference).toEqual({ path: evidence.path });
    }
  }
}

function artifactRelationshipEdges(artifact) {
  const edges = [];
  for (const relation of [
    "includes",
    "concerns",
    "applies-to",
    "motivated-by",
    "decides-for",
    "affects",
  ])
    for (const target of artifact[relation] ?? [])
      edges.push({ from: artifact.id, relation, to: target });
  for (const relation of [
    "owner",
    "part-of",
    "software",
    "target",
    "environment",
  ])
    if (typeof artifact[relation] === "string")
      edges.push({ from: artifact.id, relation, to: artifact[relation] });
  for (const relation of ["source", "destination"])
    if (typeof artifact[relation]?.element === "string")
      edges.push({
        from: artifact.id,
        relation,
        to: artifact[relation].element,
      });
  for (const step of artifact.steps ?? [])
    edges.push({
      from: artifact.id,
      relation: "relationship",
      to: step.relationship,
    });
  return edges;
}

function assertBoundedDecisionNeighborhood(manifest, parsedArtifacts) {
  const expected = {
    queryId: "bounded-decision-neighborhood",
    rootId: "A14-INTERFACE-000065",
    maxDepth: 2,
    expectedVisitedCount: 6,
    expectedMaximumDepth: 2,
    expectedContextArtifactCount: 6,
    expectedDecisionArtifactCount: 6,
    expectedImpactCandidateCount: 5,
    expectedContextArtifactIds: [
      "A14-ARCHITECTURE-DECISION-000129",
      "A14-BUILDING-BLOCK-000197",
      "A14-CONSTRAINT-000194",
      "A14-INTERFACE-000065",
      "A14-QUALITY-SCENARIO-000035",
      "A14-RISK-000131",
    ],
    expectedDecisionArtifactIds: [
      "A14-ARCHITECTURE-DECISION-000129",
      "A14-BUILDING-BLOCK-000197",
      "A14-CONSTRAINT-000194",
      "A14-INTERFACE-000065",
      "A14-QUALITY-SCENARIO-000035",
      "A14-RISK-000131",
    ],
    expectedImpactCandidateIds: [
      "A14-ARCHITECTURE-DECISION-000129",
      "A14-BUILDING-BLOCK-000197",
      "A14-CONSTRAINT-000194",
      "A14-QUALITY-SCENARIO-000035",
      "A14-RISK-000131",
    ],
    expectedArtifacts: [
      {
        role: "decision",
        id: "A14-ARCHITECTURE-DECISION-000129",
        type: "architecture-decision",
        path: "docs/architecture/09-architecture-decisions/a14-architecture-decision-000129.md",
      },
      {
        role: "owning-building-block",
        id: "A14-BUILDING-BLOCK-000197",
        type: "building-block",
        path: "docs/architecture/05-building-block-view/a14-building-block-000197.md",
      },
      {
        role: "applicable-constraint",
        id: "A14-CONSTRAINT-000194",
        type: "constraint",
        path: "docs/architecture/02-constraints/a14-constraint-000194.md",
      },
      {
        role: "root-interface",
        id: "A14-INTERFACE-000065",
        type: "interface",
        path: "docs/architecture/05-building-block-view/a14-interface-000065.md",
      },
      {
        role: "quality-scenario",
        id: "A14-QUALITY-SCENARIO-000035",
        type: "quality-scenario",
        path: "docs/architecture/11-risks-and-technical-debt/a14-quality-scenario-000035.md",
      },
      {
        role: "risk",
        id: "A14-RISK-000131",
        type: "risk",
        path: "docs/architecture/11-risks-and-technical-debt/a14-risk-000131.md",
      },
    ],
    expectedPaths: [
      ["A14-INTERFACE-000065"],
      ["A14-INTERFACE-000065", "A14-BUILDING-BLOCK-000197"],
      ["A14-INTERFACE-000065", "A14-CONSTRAINT-000194"],
      ["A14-INTERFACE-000065", "A14-ARCHITECTURE-DECISION-000129"],
      ["A14-INTERFACE-000065", "A14-QUALITY-SCENARIO-000035"],
      ["A14-INTERFACE-000065", "A14-BUILDING-BLOCK-000197", "A14-RISK-000131"],
    ],
    expectedEdges: [
      {
        from: "A14-INTERFACE-000065",
        relation: "owner",
        to: "A14-BUILDING-BLOCK-000197",
      },
      {
        from: "A14-CONSTRAINT-000194",
        relation: "applies-to",
        to: "A14-INTERFACE-000065",
      },
      {
        from: "A14-ARCHITECTURE-DECISION-000129",
        relation: "decides-for",
        to: "A14-INTERFACE-000065",
      },
      {
        from: "A14-ARCHITECTURE-DECISION-000129",
        relation: "decides-for",
        to: "A14-BUILDING-BLOCK-000197",
      },
      {
        from: "A14-QUALITY-SCENARIO-000035",
        relation: "concerns",
        to: "A14-INTERFACE-000065",
      },
      {
        from: "A14-RISK-000131",
        relation: "affects",
        to: "A14-BUILDING-BLOCK-000197",
      },
    ].sort(compareEdges),
  };
  expect(manifest.manifestVersion).toBe(3);
  expect(manifest.generatorVersion).toBe("1.2.0");
  expect(manifest.boundedDecisionNeighborhood).toEqual(expected);
  for (const artifact of expected.expectedArtifacts) {
    expect(
      manifest.files.find((file) => file.path === artifact.path),
    ).toMatchObject({
      fileType: "architecture-artifact",
      id: artifact.id,
      type: artifact.type,
    });
  }

  const ids = new Set(expected.expectedContextArtifactIds);
  const byId = new Map(
    parsedArtifacts.map((artifact) => [artifact.id, artifact]),
  );
  const actualEdges = parsedArtifacts.flatMap(artifactRelationshipEdges);
  const touchingEdges = actualEdges.filter(
    ({ from, to }) => ids.has(from) || ids.has(to),
  );
  expect(touchingEdges.sort(compareEdges)).toEqual(
    [...expected.expectedEdges].sort(compareEdges),
  );
  expect(byId.get("A14-INTERFACE-000065").owner).toBe(
    "A14-BUILDING-BLOCK-000197",
  );
  expect(byId.get("A14-CONSTRAINT-000194")["applies-to"]).toEqual([
    "A14-INTERFACE-000065",
  ]);
  expect(byId.get("A14-ARCHITECTURE-DECISION-000129")["decides-for"]).toEqual([
    "A14-INTERFACE-000065",
    "A14-BUILDING-BLOCK-000197",
  ]);
  expect(byId.get("A14-QUALITY-SCENARIO-000035").concerns).toEqual([
    "A14-INTERFACE-000065",
  ]);
  expect(byId.get("A14-RISK-000131").affects).toEqual([
    "A14-BUILDING-BLOCK-000197",
  ]);
  expect(
    byId
      .get("A14-ARCHITECTURE-DECISION-000015")
      ["decides-for"].includes("A14-QUALITY-SCENARIO-000016"),
  ).toBe(true);
  expect(
    manifest.files
      .filter((file) => file.fileType === "consumer-document")
      .some((file) => ids.has(file.targetId)),
  ).toBe(false);
  for (const path of expected.expectedPaths) {
    for (let index = 0; index < path.length - 1; index += 1) {
      const current = path[index];
      const next = path[index + 1];
      expect(
        expected.expectedEdges.some(
          ({ from, to }) =>
            (from === current && to === next) ||
            (from === next && to === current),
        ),
      ).toBe(true);
    }
  }
  expect(
    Math.max(...expected.expectedPaths.map((path) => path.length - 1)),
  ).toBe(expected.expectedMaximumDepth);
}

function compareEdges(left, right) {
  return `${left.from}\0${left.relation}\0${left.to}`.localeCompare(
    `${right.from}\0${right.relation}\0${right.to}`,
  );
}

describe("architecture performance seed", () => {
  it.each([
    {
      profile: "S",
      artifacts: 1_000,
      edges: 5_000,
      consumers: 200,
      minBytes: 6 * 1024 * 1024,
      maxBytes: 8 * 1024 * 1024,
    },
    {
      profile: "L",
      artifacts: 10_000,
      edges: 50_000,
      consumers: 2_000,
      minBytes: 48 * 1024 * 1024,
      maxBytes: 64 * 1024 * 1024,
    },
  ])(
    "generates deterministic, schema-valid $profile data and truthful manifests",
    async ({ profile, artifacts, edges, consumers, minBytes, maxBytes }) => {
      const firstDirectory = join(outputRoot, `${profile}-first`);
      const secondDirectory = join(outputRoot, `${profile}-second`);
      const first = await generatePerformanceSeed({
        profile,
        outputDir: firstDirectory,
      });
      const second = await generatePerformanceSeed({
        profile,
        outputDir: secondDirectory,
      });

      expect(first.manifest.artifactCount).toBe(artifacts);
      expect(first.manifest.authoredRelationshipCount).toBe(edges);
      expect(
        first.manifest.crossSectionAuthoredRelationshipCount,
      ).toBeGreaterThan(0);
      expect(first.manifest.derivedRelationshipCount).toBe(0);
      expect(first.manifest.consumerDocumentCount).toBe(consumers);
      expect(first.manifest.architectureCitationCount).toBe(consumers);
      expect(first.manifest.fileCount).toBe(artifacts + consumers + 2);
      expect(first.manifest.authoredUtf8Bytes.total).toBeGreaterThanOrEqual(
        minBytes,
      );
      expect(first.manifest.authoredUtf8Bytes.total).toBeLessThanOrEqual(
        maxBytes,
      );
      expect(first.manifest.authoredUtf8Bytes.artifactBodies).toBeGreaterThan(
        artifacts * 5_000,
      );
      expect(
        first.manifest.authoredUtf8Bytes.syntheticEvidenceNoteBytes,
      ).toBeGreaterThan(0);
      expect(
        first.manifest.authoredUtf8Bytes
          .syntheticEvidenceNoteIsIncludedInArtifactBodies,
      ).toBe(true);
      expect(
        first.manifest.authoredUtf8Bytes.selectedSourceEvidence,
      ).toBeGreaterThan(0);
      expect(first.manifest.registryApi.exports).toEqual(
        expect.arrayContaining([
          "parseArtifactMarkdown",
          "validateParsedArtifact",
          "validateRelationships",
        ]),
      );
      expect(first.manifest.authoredRelationshipsByType.source).toBeGreaterThan(
        0,
      );
      expect(
        first.manifest.authoredRelationshipsByType.destination,
      ).toBeGreaterThan(0);
      expect(first.manifest.authoredRelationshipsByType.owner).toBeGreaterThan(
        0,
      );
      expect(
        first.manifest.authoredRelationshipsByType.relationship,
      ).toBeGreaterThan(0);
      expect(
        new Set(
          first.manifest.files
            .filter((file) => file.fileType === "architecture-artifact")
            .map((file) => file.type),
        ).size,
      ).toBeGreaterThan(10);
      expect(
        [
          ...new Set(
            first.manifest.files
              .filter((file) => file.fileType === "architecture-artifact")
              .map((file) => file.type),
          ),
        ].sort(),
      ).toEqual(
        [
          "architecture-decision",
          "architecture-view",
          "building-block",
          "connection",
          "constraint",
          "context-definition",
          "crosscutting-concept",
          "deployment",
          "deployment-environment",
          "infrastructure-node",
          "interface",
          "participant",
          "quality-scenario",
          "risk",
          "runtime-scenario",
          "solution-approach",
          "stakeholder",
          "technical-debt",
          "technical-term",
        ].sort(),
      );
      expect(
        new Set(
          first.manifest.files
            .filter((file) => file.fileType === "architecture-artifact")
            .map((file) => file.section),
        ).size,
      ).toBe(12);
      expect(first.manifest.fixedQueries).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: "list-architecture-views",
            expectedArtifactIds: expect.any(Array),
          }),
          expect.objectContaining({
            id: "show-first-artifact",
            expectedArtifactIds: expect.any(Array),
          }),
          expect.objectContaining({
            id: "runtime-cycle",
            expectedArtifactIds: expect.any(Array),
          }),
        ]),
      );
      expect(second.manifest).toEqual(first.manifest);
      expect(second.manifestPath).toBe(join(secondDirectory, "manifest.json"));
      await assertConsumerPins(firstDirectory, first.manifest);
      await assertRuntimeCallCycle(firstDirectory, first.manifest);
      await assertSelectedSourceEvidence(firstDirectory, first.manifest);
      await assertActualInventory(
        firstDirectory,
        first.manifest,
        minBytes,
        maxBytes,
      );
    },
    120_000,
  );

  it("refuses to write into a populated output directory", async () => {
    const populatedDirectory = join(outputRoot, "preserve-me");
    await mkdir(populatedDirectory);
    await writeFile(join(populatedDirectory, "keep.txt"), "owner data");
    await expect(
      generatePerformanceSeed({ profile: "S", outputDir: populatedDirectory }),
    ).rejects.toThrow("Refusing to overwrite non-empty output directory");
    await expect(
      readFile(join(populatedDirectory, "keep.txt"), "utf8"),
    ).resolves.toBe("owner data");
  });

  it("rejects an oversized seed before creating the output root", async () => {
    const outputDirectory = join(outputRoot, "oversized-seed");
    await expect(
      generatePerformanceSeed({
        profile: "S",
        outputDir: outputDirectory,
        seed: "s".repeat(5_000),
      }),
    ).rejects.toThrow("seed must be a 1-128 character ASCII identifier");
    await expect(readFile(outputDirectory)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });
});
