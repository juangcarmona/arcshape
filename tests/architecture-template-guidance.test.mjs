import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ARTIFACT_TYPES,
  RELATIONSHIPS,
} from "../packages/cli/src/architecture-artifacts/registry.mjs";
import {
  parseArtifactMarkdown,
  validateParsedArtifact,
  validateRelationships,
} from "../packages/cli/src/architecture-artifacts/index.mjs";
import {
  listTemplateGuidance,
  selectTemplateGuidance,
} from "../packages/cli/src/templates/architecture/guidance.mjs";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const templateRoot = path.join(
  repositoryRoot,
  "packages/cli/src/templates/architecture",
);
const fCoreRoot = path.join(templateRoot, "examples/f-core");
const kindNames = Object.keys(ARTIFACT_TYPES).sort();
const originalFCoreIdentities = [
  "arcshape:CTX-reservation",
  "arcshape:STK-household",
  "arcshape:CONSTRAINT-idempotency",
  "arcshape:SOL-idempotency",
  "arcshape:PTN-client",
  "arcshape:BLK-platform",
  "arcshape:BLK-reservation",
  "arcshape:IF-RESERVE",
  "arcshape:CONN-reservation",
  "arcshape:VIEW-structure",
  "arcshape:RUN-retry",
  "arcshape:VIEW-runtime",
  "arcshape:ENV-production",
  "arcshape:NODE-app",
  "arcshape:DEP-reservation",
  "arcshape:VIEW-deployment",
  "arcshape:CONCEPT-idempotency",
  "arcshape:ADR-0001",
  "arcshape:QSC-reservation",
  "arcshape:RISK-reservation",
  "arcshape:DEBT-retry-window",
  "arcshape:TERM-idempotency",
  "arcshape:CONCEPT-analytics",
].sort();

const readArtifactFiles = async (manifest) =>
  Promise.all(
    manifest.artifactFiles.map(async (relativePath) => {
      const source = await readFile(path.join(fCoreRoot, relativePath), "utf8");
      const parsed = parseArtifactMarkdown(source, relativePath);
      return { relativePath, source, parsed, metadata: parsed.metadata };
    }),
  );

function authoredEdges(artifacts) {
  const edges = [];
  for (const artifact of artifacts) {
    for (const field of Object.keys(RELATIONSHIPS)) {
      const value = artifact[field];
      if (value === undefined) continue;
      if (["source", "destination"].includes(field)) {
        edges.push([artifact.id, `${field}.element`, value.element]);
        if (value.interface)
          edges.push([artifact.id, `${field}.interface`, value.interface]);
      } else if (field === "relationship") {
        edges.push([artifact.id, field, value]);
      } else if (Array.isArray(value)) {
        for (const target of value) edges.push([artifact.id, field, target]);
      } else {
        edges.push([artifact.id, field, value]);
      }
    }
    for (const [index, step] of (artifact.steps ?? []).entries())
      edges.push([
        artifact.id,
        `steps[${index}].relationship`,
        step.relationship,
      ]);
  }
  return edges.sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right)),
  );
}

describe("architecture template guidance", () => {
  it("maps every registered kind to one valid focused template", async () => {
    const files = (await readdir(path.join(templateRoot, "families"))).sort();
    expect(files).toEqual(kindNames.map((kind) => `${kind}.md`).sort());

    const descriptors = listTemplateGuidance();
    expect(descriptors.map(({ kind }) => kind).sort()).toEqual(kindNames);
    for (const descriptor of descriptors) {
      expect(descriptor.path).toBe(`families/${descriptor.kind}.md`);
      expect(descriptor.summary.length).toBeGreaterThan(0);
      const markdown = await readFile(
        path.join(templateRoot, descriptor.path),
        "utf8",
      );
      expect(Buffer.byteLength(markdown, "utf8")).toBeLessThanOrEqual(4 * 1024);
      const parsed = parseArtifactMarkdown(markdown, descriptor.path);
      expect(parsed.diagnostics).toEqual([]);
      expect(parsed.metadata.type).toBe(descriptor.kind);
      expect(validateParsedArtifact(parsed)).toEqual([]);
    }
  });

  it("keeps the complete mandatory discovery surface within 2 KiB", async () => {
    const overview = await readFile(path.join(templateRoot, "README.md"));
    const catalog = await readFile(
      path.join(templateRoot, "catalog.md"),
      "utf8",
    );
    const entries = catalog
      .split("\n")
      .filter((line) => line.startsWith("- `"));
    expect(
      overview.byteLength + Buffer.byteLength(catalog, "utf8"),
    ).toBeLessThanOrEqual(2 * 1024);
    expect(entries).toHaveLength(kindNames.length);
  });

  it("documents all twelve optional sections without requiring one artifact per heading", async () => {
    const markdown = await readFile(
      path.join(templateRoot, "arc42-sections.md"),
      "utf8",
    );
    for (const section of [
      "Introduction and Goals",
      "Constraints",
      "Context and Scope",
      "Solution Strategy",
      "Building Block View",
      "Runtime View",
      "Deployment View",
      "Crosscutting Concepts",
      "Architecture Decisions",
      "Quality Requirements",
      "Risks and Technical Debt",
      "Glossary",
    ])
      expect(markdown).toContain(section);
    expect(markdown).toContain(
      "do not require one file or artifact per heading",
    );
    expect(markdown).toContain("README.md` navigation remains compatible");
    expect(markdown).toContain("CC BY-SA 4.0");
    expect(markdown).toContain("Gernot Starke and Peter Hruschka");
  });

  it("preserves legacy narrative bytes and ADR section 09 when extracting an interface and owner", async () => {
    const fixtureRoot = path.join(
      repositoryRoot,
      "tests/fixtures/architecture-template-adoption/legacy",
    );
    const expectation = JSON.parse(
      await readFile(path.join(fixtureRoot, "expected.json"), "utf8"),
    );
    const narrative = await readFile(path.join(fixtureRoot, "architecture.md"));
    expect(createHash("sha256").update(narrative).digest("hex")).toBe(
      expectation.originalNarrativeSha256,
    );
    expect(narrative.toString("utf8")).toContain(expectation.adrHeading);

    const additions = await readdir(path.join(fixtureRoot, "extracted"));
    expect(additions.map((name) => `extracted/${name}`).sort()).toEqual(
      [...expectation.addedArtifacts].sort(),
    );
    const extracted = await Promise.all(
      additions.map(async (name) => {
        const markdown = await readFile(
          path.join(fixtureRoot, "extracted", name),
          "utf8",
        );
        return parseArtifactMarkdown(markdown, name);
      }),
    );
    for (const parsed of extracted)
      expect(validateParsedArtifact(parsed)).toEqual([]);
    expect(
      validateRelationships(extracted.map(({ metadata }) => metadata)),
    ).toEqual([]);
    expect(extracted.map(({ metadata }) => metadata.type).sort()).toEqual([
      "building-block",
      "interface",
    ]);
  });

  it("documents semantic product binding without claiming provider execution or approval", async () => {
    const guidance = await readFile(
      path.join(templateRoot, "product-binding.md"),
      "utf8",
    );
    expect(guidance).toContain("CON-STANDALONE-ARCHITECTURE");
    expect(guidance).toContain("reading its content and consequences");
    expect(guidance).toContain("no second editable copy");
    expect(guidance).toContain(
      "does not claim that a human approval or provider check occurred",
    );
    expect(guidance).toContain("owned by #135");
    expect(guidance).not.toContain("name proves equivalence");
  });

  it("selects and reads only the independently expected IF-RESERVE guidance", async () => {
    const expected = JSON.parse(
      await readFile(
        path.join(
          repositoryRoot,
          "tests/fixtures/architecture-template-routes/if-reserve.expected.json",
        ),
        "utf8",
      ),
    );
    const selection = selectTemplateGuidance(expected.routeId);
    expect(
      selection.templates.map(({ kind, path: filePath }) => ({
        kind,
        path: filePath,
      })),
    ).toEqual(
      expected.selected.map(({ kind, path: filePath }) => ({
        kind,
        path: filePath,
      })),
    );

    const observedReads = [];
    const bodyReader = async (filePath) => {
      observedReads.push(filePath);
      return readFile(path.join(templateRoot, filePath));
    };
    const loaded = await Promise.all(
      selection.templates.map(async ({ path: filePath }) => {
        const content = await bodyReader(filePath);
        return { path: filePath, bytes: content.byteLength };
      }),
    );
    expect(loaded).toEqual(
      expected.selected.map(({ path: filePath, bytes }) => ({
        path: filePath,
        bytes,
      })),
    );
    expect(observedReads).toEqual(
      expected.selected.map(({ path: filePath }) => filePath),
    );
    for (const omitted of expected.omitted)
      expect(observedReads).not.toContain(omitted.path);
    for (const invalidRoute of ["UNKNOWN-ROUTE", "__proto__", "constructor"])
      expect(() => selectTemplateGuidance(invalidRoute)).toThrow(RangeError);
  });
});

describe("canonical F-CORE example", () => {
  it("matches its independent identity and relation manifest through #130 validators", async () => {
    const manifest = JSON.parse(
      await readFile(path.join(fCoreRoot, "expected-relations.json"), "utf8"),
    );
    const records = await readArtifactFiles(manifest);
    const artifacts = records.map(({ metadata }) => metadata);
    expect(records.map(({ parsed }) => parsed.diagnostics)).toEqual(
      records.map(() => []),
    );
    for (const { parsed } of records)
      expect(validateParsedArtifact(parsed)).toEqual([]);
    for (const { relativePath, source } of records) {
      const links = [...source.matchAll(/\]\(([^)]+\.md)\)/g)].map(([, href]) =>
        path.resolve(fCoreRoot, path.dirname(relativePath), href),
      );
      expect(links.length, relativePath).toBeGreaterThan(0);
      for (const link of links)
        await expect(
          readFile(link, "utf8"),
          relativePath,
        ).resolves.toBeTruthy();
    }
    expect(artifacts.map(({ id }) => `arcshape:${id}`).sort()).toEqual(
      [...manifest.expectedIdentities].sort(),
    );
    expect(manifest.expectedIdentities).toEqual(
      expect.arrayContaining(originalFCoreIdentities),
    );
    expect(artifacts).toHaveLength(25);
    expect(new Set(artifacts.map(({ type }) => type)).size).toBe(19);
    expect(authoredEdges(artifacts)).toEqual(
      [...manifest.authoredEdges].sort((left, right) =>
        JSON.stringify(left).localeCompare(JSON.stringify(right)),
      ),
    );
    expect(validateRelationships(artifacts)).toEqual([]);
    expect(manifest.derivedEdgeExpectationScope).toMatch(
      /representative examples only.*not an exhaustive edge oracle/i,
    );
    expect(manifest.expectedDerivedEdgeExamples).toEqual([
      ["BLK-platform", RELATIONSHIPS.owner.inverse, "IF-RESERVE"],
      [
        "IF-RESERVE",
        RELATIONSHIPS["implements-interfaces"].inverse,
        "BLK-reservation",
      ],
      ["PTN-client", "connections", "CONN-reservation"],
      ["BLK-reservation", "connections", "CONN-reservation"],
      ["IF-RESERVE", "connections", "CONN-reservation"],
    ]);

    const byId = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
    const interfaceArtifact = byId.get("IF-RESERVE");
    const descendant = byId.get("BLK-reservation");
    expect(descendant["part-of"]).toBe(interfaceArtifact.owner);
    expect(descendant["implements-interfaces"]).toContain(interfaceArtifact.id);
    expect(byId.get("CTX-reservation").definition).not.toMatch(
      /replace|placeholder|todo/i,
    );
    for (const viewId of ["VIEW-structure", "VIEW-runtime", "VIEW-deployment"])
      expect(byId.get(viewId).includes).toContain("BLK-reservation");
    expect(byId.get("ADR-0001").status).toBe("proposed");
    expect(byId.get("ADR-0000").status).toBe("superseded");
    expect(byId.get("ADR-0002").status).toBe("current");
    expect(byId.get("ADR-0002").supersedes).toEqual(["ADR-0000"]);
    expect(byId.get("ADR-0002")["decides-for"]).toEqual([
      "BLK-reservation",
      "IF-RESERVE",
    ]);
    const adr0Source = records.find(
      ({ metadata }) => metadata.id === "ADR-0000",
    ).source;
    const adr2Source = records.find(
      ({ metadata }) => metadata.id === "ADR-0002",
    ).source;
    for (const source of [adr0Source, adr2Source]) {
      expect(source).toMatch(/synthetic qualification fixture/i);
      expect(source).toMatch(/no real human approval/i);
      expect(source).toMatch(/runtime conformance/i);
    }
    for (const relatedId of [
      "BLK-reservation",
      "IF-RESERVE",
      "QSC-reservation",
      "RISK-reservation",
    ]) {
      const source = records.find(
        ({ metadata }) => metadata.id === relatedId,
      ).source;
      expect(source).toContain("[ADR-0002](ADR-0002.md)");
    }
    expect(byId.has("CONCEPT-analytics")).toBe(true);
    const retryNarrative = records.find(
      ({ metadata }) => metadata.id === "RUN-retry",
    ).source;
    for (const outcome of [
      "commits the reservation",
      "response is lost",
      "retries with the same key",
      "recovers the original outcome",
      "without creating a second reservation",
    ])
      expect(retryNarrative).toContain(outcome);
  });

  it("rejects the deliberate mutation that removes the descendant interface declaration", async () => {
    const manifest = JSON.parse(
      await readFile(path.join(fCoreRoot, "expected-relations.json"), "utf8"),
    );
    const records = await readArtifactFiles(manifest);
    const mutated = records.map(({ metadata }) => ({ ...metadata }));
    const child = mutated.find(({ id }) => id === "BLK-reservation");
    delete child["implements-interfaces"];
    const diagnostics = validateRelationships(mutated);
    expect(diagnostics.map(({ code }) => code)).toContain(
      manifest.deliberateMutations[0].expectedDiagnostic,
    );
  });

  it("rejects a cycle in the synthetic ADR supersession chain", async () => {
    const manifest = JSON.parse(
      await readFile(path.join(fCoreRoot, "expected-relations.json"), "utf8"),
    );
    const records = await readArtifactFiles(manifest);
    const mutated = records.map(({ metadata }) => ({ ...metadata }));
    const superseded = mutated.find(({ id }) => id === "ADR-0000");
    superseded.supersedes = ["ADR-0002"];
    const diagnostics = validateRelationships(mutated);
    expect(diagnostics.map(({ code }) => code)).toContain(
      "ADR_SUPERSESSION_CYCLE",
    );
  });
});
