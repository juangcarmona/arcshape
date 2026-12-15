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
