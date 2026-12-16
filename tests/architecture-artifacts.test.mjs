import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import {
  ARTIFACT_TYPES,
  CONTRACT_VERSION,
  applicabilityFor,
  parseArtifactMarkdown,
  qualifyIdentity,
  validateArtifact,
  validateLegacyArtifact,
  validateParsedArtifact,
  validateProjectConfig,
  validateRelationship,
  validateRelationships,
  digestEvidenceBytes,
  sectionCoverageFor,
} from "../packages/cli/src/architecture-artifacts/index.mjs";

const block = (id, fields = {}) => ({
  id,
  type: "building-block",
  "arc42-section": "05",
  responsibility: `${id} responsibility`,
  ...fields,
});
const artifact = (id, type, fields = {}) => ({
  id,
  type,
  title: id,
  summary: `${id} summary`,
  "arc42-section": "05",
  status: "current",
  ...fields,
});

describe("architecture artifact v1 contract", () => {
  it("validates fixture metadata and project config against the published JSON Schemas", () => {
    const ajv = new Ajv2020({ allErrors: true });
    const artifactSchema = JSON.parse(
      readFileSync(
        new URL(
          "../packages/cli/src/architecture-artifacts/schemas/v1/artifact.schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const projectSchema = JSON.parse(
      readFileSync(
        new URL(
          "../packages/cli/src/architecture-artifacts/schemas/v1/project.schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const validArtifact = ajv.compile(artifactSchema);
    const validProject = ajv.compile(projectSchema);
    const fixture = JSON.parse(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/valid-chain.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    for (const item of fixture.artifacts)
      expect(validArtifact(item), JSON.stringify(validArtifact.errors)).toBe(
        true,
      );
    expect(
      validProject(fixture.config),
      JSON.stringify(validProject.errors),
    ).toBe(true);
    expect(validArtifact({ ...fixture.artifacts[0], status: 12 })).toBe(false);
    expect(
      validArtifact({ ...fixture.artifacts[0], schema: CONTRACT_VERSION }),
    ).toBe(true);
    expect(
      validArtifact({
        ...fixture.artifacts[0],
        status: "draft",
        summary: "😀".repeat(241),
      }),
    ).toBe(false);
    const wrongFamily = {
      ...artifact("bad-block", "building-block", {
        responsibility: "owns storage",
        software: "other",
      }),
    };
    expect(validArtifact(wrongFamily)).toBe(false);
    expect(validateArtifact(wrongFamily).map(({ code }) => code)).toContain(
      "ARTIFACT_FIELD_KIND_INVALID",
    );
    const emptyInterfaces = artifact("run", "runtime-scenario", {
      "uses-interfaces": [],
    });
    expect(validArtifact(emptyInterfaces)).toBe(false);
    expect(validateArtifact(emptyInterfaces).map(({ code }) => code)).toContain(
      "ARTIFACT_FIELD_INVALID",
    );
    expect(validProject({ schema: "arcshape/v9" })).toBe(false);
    expect(
      validProject({
        schema: CONTRACT_VERSION,
        "section-profile": ["01", "05", "09"],
      }),
    ).toBe(true);
    const invalidProject = {
      schema: CONTRACT_VERSION,
      "architecture-roots": ["docs", "docs"],
      "section-profile": ["01", "01"],
      "product-provider": { enabled: true, unrecognized: "value" },
    };
    expect(validProject(invalidProject)).toBe(false);
    expect(validateProjectConfig(invalidProject)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "architecture-roots" }),
        expect.objectContaining({ field: "section-profile" }),
        expect.objectContaining({ field: "product-provider.unrecognized" }),
      ]),
    );
    expect(
      validArtifact({
        ...fixture.artifacts[0],
        type: "constraint",
        statement: "Rule",
        "applies-to": [],
      }),
    ).toBe(false);
    expect(
      validArtifact({
        ...artifact("p", "participant", {}),
        type: "participant",
        category: "external-system",
        boundary: "outside",
      }),
    ).toBe(true);
    expect(
      validArtifact({
        ...fixture.artifacts[0],
        type: "participant",
        category: "purpose",
        boundary: "outside",
      }),
    ).toBe(false);
    expect(
      validArtifact({
        ...artifact("run", "runtime-scenario", {
          "uses-interfaces": ["IF-reserve"],
        }),
      }),
    ).toBe(true);
    expect(
      validArtifact({
        ...artifact("run", "runtime-scenario", {
          steps: [],
          "uses-interfaces": ["IF-reserve"],
        }),
      }),
    ).toBe(false);
  });
  it("accepts the checked valid-chain fixture and its single block identity", () => {
    const fixture = JSON.parse(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/valid-chain.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const byId = new Map(fixture.artifacts.map((item) => [item.id, item]));
    expect(fixture.artifacts.map((item) => `arcshape:${item.id}`)).toEqual(
      fixture.expectedIdentities,
    );
    expect(validateRelationships(fixture.artifacts)).toEqual([]);
    expect(byId.get("LINK-reservation").source.element).toBe(
      byId.get("DEP-reservation").software,
    );
    expect(byId.get("RUN-create").steps[0].relationship).toBe(
      "LINK-reservation",
    );
    expect(fixture.derivedEdges).toContainEqual([
      "BLK-reservation",
      "interfaces",
      "IF-reserve",
    ]);
  });

  it("distinguishes section README metadata, nested typed artifacts and body examples", () => {
    const root = parseArtifactMarkdown(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/mixed/README.md",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const section = parseArtifactMarkdown(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/mixed/05-building-block-view/README.md",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const blockReadme = parseArtifactMarkdown(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/mixed/05-building-block-view/BLK-storage/README.md",
          import.meta.url,
        ),
        "utf8",
      ),
      "05-building-block-view/BLK-storage/README.md",
    );
    const narrative = parseArtifactMarkdown(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/mixed/05-building-block-view/example.md",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    expect(root.typed).toBe(false);
    expect(section.typed).toBe(false);
    expect(blockReadme.typed).toBe(true);
    expect(blockReadme.metadata.id).toBe("BLK-storage");
    expect(blockReadme.body).toContain("id: narrative-example");
    expect(narrative.typed).toBe(false);
  });
  it("publishes the full 19-kind vocabulary and parses one leading metadata unit", () => {
    expect(Object.keys(ARTIFACT_TYPES)).toHaveLength(19);
    const schema = JSON.parse(
      readFileSync(
        new URL(
          "../packages/cli/src/architecture-artifacts/schemas/v1/artifact.schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    expect(schema.properties.type.enum).toEqual(Object.keys(ARTIFACT_TYPES));
    expect(
      schema.allOf
        .slice(0, Object.keys(ARTIFACT_TYPES).length)
        .map((entry) => [entry.if.properties.type.const, entry.then.required]),
    ).toEqual(
      Object.entries(ARTIFACT_TYPES).map(([kind, spec]) => [
        kind,
        spec.required,
      ]),
    );
    const parsed = parseArtifactMarkdown(
      '---\nid: api\ntype: interface\ntitle: API\nsummary: Contract\narc42-section: "05"\nstatus: current\nowner: core\ninterface-contract: HTTP\n---\n\n```yaml\nid: body-example\n```\n# More headings\n',
    );
    expect(parsed.typed).toBe(true);
    expect(parsed.metadata.id).toBe("api");
    expect(parsed.body).toContain("id: body-example");
    expect(validateArtifact(parsed.metadata)).toEqual([]);
    expect(parsed.fieldLines.summary).toBe(5);
  });

  it("locates required section mismatches, unsupported statuses and schema versions", () => {
    const diagnostics = validateArtifact(
      artifact("api", "interface", {
        owner: "core",
        "interface-contract": "HTTP",
        "arc42-section": "06",
        status: "Future",
        schema: "arcshape/v9",
      }),
      {
        file: "docs/architecture/05-building-block-view/api.md",
        containingSection: "05",
      },
    );
    expect(diagnostics.map(({ code, field }) => [code, field])).toContainEqual([
      "ARTIFACT_SECTION_MISMATCH",
      "arc42-section",
    ]);
    expect(diagnostics.map(({ code, field }) => [code, field])).toContainEqual([
      "ARTIFACT_STATUS_UNSUPPORTED",
      "status",
    ]);
    expect(diagnostics.map(({ code, field }) => [code, field])).toContainEqual([
      "ARTIFACT_VERSION_UNSUPPORTED",
      "schema",
    ]);
  });

  it("allows explicit descendant interface implementation and rejects implicit ownership", () => {
    const owner = block("service");
    const child = block("store", { "part-of": "service" });
    const api = artifact("api", "interface", {
      owner: "service",
      "interface-contract": "HTTP",
    });
    const byId = new Map([owner, child, api].map((item) => [item.id, item]));
    expect(
      validateRelationship(child, "implements-interfaces", ["api"], {
        artifactById: byId,
      }),
    ).toEqual([]);
    expect(
      validateRelationship(block("other"), "implements-interfaces", ["api"], {
        artifactById: byId,
      }),
    ).toMatchObject([
      {
        code: "INTERFACE_IMPLEMENTATION_NOT_DECLARED_BY_DESCENDANT",
        field: "implements-interfaces",
      },
    ]);
    expect(child["implements-interfaces"]).toBeUndefined();
  });

  it("reports duplicate IDs, wrong endpoints and composition or supersession cycles", () => {
    const blockA = block("a", { "part-of": "b" });
    const blockB = block("b", { "part-of": "a" });
    const duplicate = block("a");
    const connection = artifact("call", "connection", {
      source: { element: "a" },
      destination: { element: "quality" },
      interaction: "calls",
    });
    const quality = artifact("quality", "quality-scenario", {
      stimulus: "load",
      response: "serve",
      concerns: [],
    });
    const adrA = artifact("decision-a", "architecture-decision", {
      decision: "A",
      supersedes: ["decision-b"],
    });
    const adrB = artifact("decision-b", "architecture-decision", {
      decision: "B",
      supersedes: ["decision-a"],
    });
    const diagnostics = validateRelationships([
      blockA,
      blockB,
      duplicate,
      connection,
      quality,
      adrA,
      adrB,
    ]);
    expect(diagnostics.map(({ code }) => code)).toEqual(
      expect.arrayContaining([
        "ARTIFACT_ID_DUPLICATE",
        "RELATIONSHIP_TARGET_KIND_INVALID",
        "COMPOSITION_CYCLE",
        "ADR_SUPERSESSION_CYCLE",
      ]),
    );
  });

  it("keeps call cycles valid and rejects mixed wildcard applicability", () => {
    const actorA = artifact("a", "participant", {
      category: "actor",
      boundary: "caller",
    });
    const actorB = artifact("b", "participant", {
      category: "actor",
      boundary: "callee",
    });
    const a = artifact("call-a", "connection", {
      source: { element: "a" },
      destination: { element: "b" },
      interaction: "calls",
    });
    const b = artifact("call-b", "connection", {
      source: { element: "b" },
      destination: { element: "a" },
      interaction: "calls",
    });
    expect(validateRelationships([actorA, actorB, a, b])).toEqual([]);
    const constraint = artifact("policy", "constraint", {
      statement: "Local rule",
    });
    expect(
      validateRelationship(constraint, "applies-to", ["*", "a"]),
    ).toMatchObject([
      { code: "RELATIONSHIP_WILDCARD_MIXED", field: "applies-to" },
    ]);
    const adr = artifact("global", "architecture-decision", {
      decision: "Decision",
      "decides-for": ["*"],
    });
    expect(validateRelationship(adr, "decides-for", ["*"])).toEqual([]);
    expect(validateRelationship(adr, "decides-for", ["*", "a"])).toMatchObject([
      { code: "RELATIONSHIP_WILDCARD_MIXED", field: "decides-for" },
    ]);
  });

  it("validates optional project configuration and unknown applicability", () => {
    const config = {
      schema: CONTRACT_VERSION,
      "architecture-roots": ["docs/architecture"],
      "consumer-roots": ["docs", "openspec"],
      exclusions: ["**/generated/**"],
      "product-provider": { enabled: false },
    };
    expect(validateProjectConfig(config)).toEqual([]);
    expect(
      validateProjectConfig({
        schema: CONTRACT_VERSION,
        "architecture-roots": ["docs", "docs"],
        "product-provider": { enabled: true, unrecognized: "value" },
      }).map(({ field }) => field),
    ).toEqual(
      expect.arrayContaining([
        "architecture-roots",
        "product-provider.unrecognized",
      ]),
    );
    expect(
      validateProjectConfig({
        schema: "arcshape/v8",
        "architecture-roots": [""],
      }).map(({ code }) => code),
    ).toEqual(
      expect.arrayContaining([
        "ARTIFACT_VERSION_UNSUPPORTED",
        "PROJECT_CONFIG_PATHS_INVALID",
      ]),
    );
    const legacyAdr = artifact("adr-0001", "architecture-decision", {
      decision: "Legacy decision",
      status: "accepted",
    });
    expect(validateArtifact(legacyAdr).map(({ code }) => code)).toContain(
      "ARTIFACT_STATUS_UNSUPPORTED",
    );
    expect(validateLegacyArtifact(legacyAdr)).toEqual([]);
    expect(legacyAdr.status).toBe("accepted");
    expect(
      validateLegacyArtifact({ ...legacyAdr, status: "mystery" }),
    ).not.toEqual([]);
    expect(legacyAdr["decides-for"]).toBeUndefined();
    expect(applicabilityFor(legacyAdr, "decides-for")).toEqual({
      state: "unknown",
      targets: [],
    });
    expect(qualifyIdentity("arcshape", "TERM-FOOD")).not.toBe(
      qualifyIdentity("productshape", "TERM-FOOD"),
    );
    const localContext = artifact("CTX-capability", "context-definition", {
      category: "capability",
      definition: "A locally owned premise.",
    });
    const productContext = artifact(
      "CTX-product-capability",
      "context-definition",
      {
        category: "capability",
        "product-ref": { provider: "productshape", id: "CAP-RESERVATIONS" },
      },
    );
    expect(validateArtifact(localContext)).toEqual([]);
    expect(validateArtifact(productContext)).toEqual([]);
    const qualifiedProductTarget = artifact("policy", "constraint", {
      statement: "Policy",
      "applies-to": ["productshape:CTX-capability"],
    });
    expect(validateArtifact(qualifiedProductTarget)).toEqual([]);
    expect(
      validateRelationship(
        qualifiedProductTarget,
        "applies-to",
        ["productshape:CTX-capability"],
        {
          artifactById: new Map([["CTX-capability", localContext]]),
        },
      ).map(({ code }) => code),
    ).toContain("RELATIONSHIP_TARGET_MISSING");
    expect(
      validateArtifact({
        ...localContext,
        "product-ref": { provider: "productshape", id: "CAP-RESERVATIONS" },
      }).map(({ code }) => code),
    ).toContain("CONTEXT_DEFINITION_SOURCE_INVALID");
    expect(
      validateArtifact({ ...localContext, summary: "😀".repeat(241) }).map(
        ({ code }) => code,
      ),
    ).toContain("ARTIFACT_SUMMARY_TOO_LONG");
    expect(
      validateArtifact({ ...localContext, status: 12 }).map(({ code }) => code),
    ).toContain("ARTIFACT_STATUS_UNSUPPORTED");
    expect(
      validateArtifact({ ...localContext, category: ["capability"] }).map(
        ({ code }) => code,
      ),
    ).toContain("ARTIFACT_FIELD_INVALID");
  });

  it("explains legacy and declared section coverage without mutating inputs", () => {
    const config = {
      schema: CONTRACT_VERSION,
      "section-profile": ["09", "01", "05"],
    };
    const observed = ["12", "05", "09", "05"];
    const coverage = sectionCoverageFor(config, observed);

    expect(coverage).toEqual({
      profileSource: "declared",
      expectedSections: ["01", "05", "09"],
      observedSections: ["05", "09", "12"],
      missingSections: ["01"],
      unlistedSections: ["12"],
    });
    expect(config["section-profile"]).toEqual(["09", "01", "05"]);
    expect(observed).toEqual(["12", "05", "09", "05"]);

    const legacy = sectionCoverageFor({ schema: CONTRACT_VERSION }, ["05"]);
    expect(legacy.profileSource).toBe("legacy-default");
    expect(legacy.expectedSections).toEqual([
      "01",
      "02",
      "03",
      "04",
      "05",
      "06",
      "07",
      "08",
      "09",
      "10",
      "11",
      "12",
    ]);
    expect(legacy.missingSections).toHaveLength(11);
    expect(legacy.unlistedSections).toEqual([]);

    const outsideProfile = artifact("outside-profile", "building-block", {
      "arc42-section": "12",
      responsibility: "Retains discovered content.",
    });
    expect(validateArtifact(outsideProfile)).toEqual([]);
    expect(
      sectionCoverageFor(config, [outsideProfile["arc42-section"]]),
    ).toMatchObject({
      expectedSections: ["01", "05", "09"],
      unlistedSections: ["12"],
    });
  });

  it("preserves exact public project-config diagnostics from the compiler baseline", () => {
    const file = "fixture/config.yml";
    const cases = [
      {
        name: "null root",
        config: null,
        expected: [
          {
            code: "PROJECT_CONFIG_INVALID",
            file,
            field: "config",
            message: "Project configuration must be a mapping.",
          },
        ],
      },
      {
        name: "array root",
        config: [],
        expected: [
          {
            code: "PROJECT_CONFIG_INVALID",
            file,
            field: "config",
            message: "Project configuration must be a mapping.",
          },
        ],
      },
      {
        name: "missing schema and malformed roots",
        config: { "architecture-roots": [""] },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "schema",
            message: "must have required property 'schema'",
          },
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "architecture-roots.0",
            message: "must NOT have fewer than 1 characters",
          },
          {
            code: "ARTIFACT_VERSION_UNSUPPORTED",
            file,
            field: "schema",
            message:
              "Unsupported schema ''. Supported: arcshape/v1; see docs/architecture/08-crosscutting-concepts/artifact-contract.md.",
          },
          {
            code: "PROJECT_CONFIG_PATHS_INVALID",
            file,
            field: "architecture-roots",
            message:
              "'architecture-roots' must be a list of non-empty repository-relative paths or patterns.",
          },
        ],
      },
      {
        name: "unsupported schema, malformed and duplicate roots",
        config: {
          schema: "arcshape/v9",
          "architecture-roots": ["", "docs", "docs"],
        },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "schema",
            message: "must be equal to constant",
          },
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "architecture-roots.0",
            message: "must NOT have fewer than 1 characters",
          },
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "architecture-roots",
            message:
              "must NOT have duplicate items (items ## 2 and 1 are identical)",
          },
          {
            code: "ARTIFACT_VERSION_UNSUPPORTED",
            file,
            field: "schema",
            message:
              "Unsupported schema 'arcshape/v9'. Supported: arcshape/v1; see docs/architecture/08-crosscutting-concepts/artifact-contract.md.",
          },
          {
            code: "PROJECT_CONFIG_PATHS_INVALID",
            file,
            field: "architecture-roots",
            message:
              "'architecture-roots' must be a list of non-empty repository-relative paths or patterns.",
          },
          {
            code: "PROJECT_CONFIG_PATHS_INVALID",
            file,
            field: "architecture-roots",
            message:
              "'architecture-roots' must not contain duplicate paths or patterns.",
          },
        ],
      },
      {
        name: "malformed exclusions",
        config: { schema: "arcshape/v1", exclusions: ["", 3] },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "exclusions.0",
            message: "must NOT have fewer than 1 characters",
          },
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "exclusions.1",
            message: "must be string",
          },
          {
            code: "PROJECT_CONFIG_PATHS_INVALID",
            file,
            field: "exclusions",
            message:
              "'exclusions' must be a list of non-empty repository-relative paths or patterns.",
          },
        ],
      },
      {
        name: "duplicate exclusions",
        config: { schema: "arcshape/v1", exclusions: ["a", "a"] },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "exclusions",
            message:
              "must NOT have duplicate items (items ## 1 and 0 are identical)",
          },
          {
            code: "PROJECT_CONFIG_PATHS_INVALID",
            file,
            field: "exclusions",
            message:
              "'exclusions' must not contain duplicate paths or patterns.",
          },
        ],
      },
      {
        name: "empty, duplicate and unsupported section profiles",
        config: { schema: "arcshape/v1", "section-profile": [] },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "section-profile",
            message: "must NOT have fewer than 1 items",
          },
        ],
      },
      {
        name: "duplicate section profile",
        config: { schema: "arcshape/v1", "section-profile": ["01", "01"] },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "section-profile",
            message:
              "must NOT have duplicate items (items ## 0 and 1 are identical)",
          },
        ],
      },
      {
        name: "unsupported section profile",
        config: { schema: "arcshape/v1", "section-profile": ["13"] },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "section-profile.0",
            message: "must be equal to one of the allowed values",
          },
        ],
      },
      {
        name: "invalid provider and unknown nested property",
        config: {
          schema: "arcshape/v1",
          "product-provider": { enabled: "yes", extra: true },
        },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "product-provider.extra",
            message: "must NOT have additional properties",
          },
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "product-provider.enabled",
            message: "must be boolean",
          },
          {
            code: "PROJECT_CONFIG_PRODUCT_PROVIDER_INVALID",
            file,
            field: "product-provider",
            message: "product-provider requires a boolean enabled field.",
          },
        ],
      },
      {
        name: "unknown property",
        config: { schema: "arcshape/v1", unknown: "x" },
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "unknown",
            message: "must NOT have additional properties",
          },
          {
            code: "PROJECT_CONFIG_FIELD_UNKNOWN",
            file,
            field: "unknown",
            message: "Unknown project configuration field 'unknown'.",
          },
        ],
      },
      {
        name: "prototype-sensitive unknown property",
        config: JSON.parse(
          '{"schema":"arcshape/v1","__proto__":{"polluted":true}}',
        ),
        expected: [
          {
            code: "PROJECT_CONFIG_SCHEMA_INVALID",
            file,
            field: "__proto__",
            message: "must NOT have additional properties",
          },
          {
            code: "PROJECT_CONFIG_FIELD_UNKNOWN",
            file,
            field: "__proto__",
            message: "Unknown project configuration field '__proto__'.",
          },
        ],
      },
      {
        name: "Unicode code-point boundary",
        config: { schema: "arcshape/v1", exclusions: ["😀"] },
        expected: [],
      },
    ];

    for (const example of cases)
      expect(
        validateProjectConfig(example.config, { file }),
        example.name,
      ).toEqual(example.expected);
  });

  it("rejects malformed section profiles in both config validation and the helper", () => {
    const invalidProfiles = [[], ["01", "01"], ["13"]];
    for (const sectionProfile of invalidProfiles) {
      const config = {
        schema: CONTRACT_VERSION,
        "section-profile": sectionProfile,
      };
      const diagnostics = validateProjectConfig(config);
      expect(
        diagnostics.some(
          ({ code, field }) =>
            code === "PROJECT_CONFIG_SCHEMA_INVALID" &&
            field.startsWith("section-profile"),
        ),
      ).toBe(true);
      expect(diagnostics.map(({ code }) => code)).not.toContain(
        "PROJECT_CONFIG_FIELD_UNKNOWN",
      );
      expect(() => sectionCoverageFor(config)).toThrow(TypeError);
    }
    expect(() => sectionCoverageFor({}, ["00"])).toThrow(TypeError);
  });

  it("matches the section-profile conformance fixture against the public schema and helper", () => {
    const schema = JSON.parse(
      readFileSync(
        new URL(
          "../packages/cli/src/architecture-artifacts/schemas/v1/project.schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const validate = new Ajv2020({ allErrors: true }).compile(schema);
    const fixture = JSON.parse(
      readFileSync(
        new URL(
          "./fixtures/architecture-artifacts/section-profile-cases.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    for (const example of fixture.valid) {
      expect(validate(example.config), example.name).toBe(true);
      expect(
        sectionCoverageFor(example.config, example.observedSections),
        example.name,
      ).toEqual(example.expected);
    }
    for (const example of fixture.invalid) {
      expect(validate(example.config), example.name).toBe(false);
      expect(validateProjectConfig(example.config), example.name).not.toEqual(
        [],
      );
    }
  });

  it("keeps qualified ArcShape ancestry and interface ownership in one identity space", () => {
    const owner = block("parent");
    const child = block("child", {
      "part-of": "arcshape:parent",
      "implements-interfaces": ["arcshape:api"],
    });
    const api = artifact("api", "interface", {
      owner: "arcshape:parent",
      "interface-contract": "HTTP",
    });
    expect(validateRelationships([owner, child, api])).toEqual([]);
  });

  it("returns located diagnostics for malformed runtime steps without throwing", () => {
    for (const steps of [{}, 12, []]) {
      const diagnostics = validateRelationships([
        artifact("run", "runtime-scenario", { steps }),
      ]);
      expect(diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ file: "<artifact>", field: "steps" }),
        ]),
      );
    }
  });

  it("rejects malformed relation cardinality safely across relation fields", () => {
    const arrayFields = [
      "implements-interfaces",
      "motivated-by",
      "supersedes",
      "concerns",
      "uses-scenario",
      "affects",
      "includes",
      "applies-to",
      "decides-for",
      "uses-interfaces",
    ];
    for (const value of ["api", null, {}, 12]) {
      const artifactWithBadList = block("bad", {
        "implements-interfaces": value,
      });
      expect(() => validateRelationships([artifactWithBadList])).not.toThrow();
      expect(validateRelationships([artifactWithBadList])).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "ARTIFACT_FIELD_INVALID",
            field: "implements-interfaces",
          }),
        ]),
      );
    }
    for (const field of arrayFields) {
      const item = artifact(`bad-${field}`, "architecture-decision", {
        decision: "Decision",
        [field]: [{ id: "unexpected-object" }],
      });
      expect(() => validateRelationships([item])).not.toThrow();
      expect(validateRelationships([item])).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "ARTIFACT_FIELD_INVALID", field }),
        ]),
      );
    }
  });

  it("rejects prototype-property names as unsupported relationships", () => {
    for (const relation of ["__proto__", "constructor"]) {
      expect(validateRelationship(block("source"), relation, "target")).toEqual(
        [
          expect.objectContaining({
            code: "RELATIONSHIP_UNSUPPORTED",
            field: relation,
          }),
        ],
      );
    }
  });

  it("does not throw when a malformed descendant interface list reaches a connection", () => {
    const owner = block("parent");
    const child = block("child", {
      "part-of": "parent",
      "implements-interfaces": "api",
    });
    const api = artifact("api", "interface", {
      owner: "parent",
      "interface-contract": "HTTP",
    });
    const connection = artifact("call", "connection", {
      source: { element: "child", interface: "api" },
      destination: { element: "parent" },
      interaction: "calls",
    });
    expect(() =>
      validateRelationships([owner, child, api, connection]),
    ).not.toThrow();
    expect(validateRelationships([owner, child, api, connection])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "ARTIFACT_FIELD_INVALID",
          file: "<artifact>",
          field: "implements-interfaces",
        }),
      ]),
    );
  });

  it("reports malformed connection endpoint values without throwing", () => {
    for (const endpoint of [null, 12, {}, [], "child"]) {
      const connection = artifact("bad-call", "connection", {
        source: endpoint,
        destination: { element: "other" },
        interaction: "calls",
      });
      expect(() => validateRelationships([connection])).not.toThrow();
      expect(validateRelationships([connection])).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "CONNECTION_ENDPOINT_INVALID",
            field: "source",
          }),
        ]),
      );
    }
  });

  it("reports parsed field lines and omits invented lines for object input", () => {
    const parsed = parseArtifactMarkdown(
      '---\nid: api\ntype: interface\ntitle: API\nsummary: ""\narc42-section: "05"\nstatus: current\nowner: core\ninterface-contract: HTTP\n---\n',
      "api.md",
    );
    expect(validateParsedArtifact(parsed)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "ARTIFACT_FIELD_INVALID",
          field: "summary",
          line: 5,
        }),
      ]),
    );
    expect(
      validateArtifact(parsed.metadata, { file: "api.md" }).find(
        ({ field }) => field === "summary",
      ),
    ).not.toHaveProperty("line");
    expect(
      validateParsedArtifact(parsed).find(({ field }) => field === "summary"),
    ).toMatchObject({ file: "api.md", line: 5 });
    expect(
      validateParsedArtifact(parsed, { file: "docs/architecture/api.md" }).find(
        ({ field }) => field === "summary",
      ),
    ).toMatchObject({ file: "docs/architecture/api.md", line: 5 });
  });

  it("uses js-yaml source marks and frontmatter offsets for malformed YAML", () => {
    const parsed = parseArtifactMarkdown(
      '---\nid: block\ntype: building-block\ntitle: Block\nsummary: Block\narc42-section: "05"\nstatus: current\nresponsibility: [\n---\n',
      "docs/architecture/05-building-block-view/block.md",
    );
    expect(parsed.diagnostics[0]).toMatchObject({
      code: "ARTIFACT_FRONTMATTER_INVALID",
      file: "docs/architecture/05-building-block-view/block.md",
      field: "frontmatter",
      line: 8,
    });
  });

  it("keeps optional evidence schema and helper validation in agreement", () => {
    const schema = JSON.parse(
      readFileSync(
        new URL(
          "../packages/cli/src/architecture-artifacts/schemas/v1/artifact.schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const validateSchema = new Ajv2020({ allErrors: true }).compile(schema);
    const valid = artifact("evidence-block", "building-block", {
      responsibility: "Stores records.",
      evidence: [
        {
          path: "src/storage.ts",
          digest: `sha256:${"a".repeat(64)}`,
        },
      ],
    });
    const cases = [
      { metadata: valid, field: null },
      { metadata: { ...valid, evidence: "src/storage.ts" }, field: "evidence" },
      { metadata: { ...valid, evidence: null }, field: "evidence" },
      { metadata: { ...valid, evidence: [] }, field: "evidence" },
      { metadata: { ...valid, evidence: [{}] }, field: "evidence[0].path" },
      {
        metadata: { ...valid, evidence: [{ path: "   " }] },
        field: "evidence[0].path",
      },
      {
        metadata: { ...valid, evidence: [{ path: "/etc/passwd" }] },
        field: "evidence[0].path",
      },
      {
        metadata: { ...valid, evidence: [{ path: "C:/private.txt" }] },
        field: "evidence[0].path",
      },
      {
        metadata: { ...valid, evidence: [{ path: "../private.txt" }] },
        field: "evidence[0].path",
      },
      {
        metadata: { ...valid, evidence: [{ path: "src/../private.txt" }] },
        field: "evidence[0].path",
      },
      {
        metadata: { ...valid, evidence: [{ path: "./private.txt" }] },
        field: "evidence[0].path",
      },
      {
        metadata: { ...valid, evidence: [{ path: "src\\private.txt" }] },
        field: "evidence[0].path",
      },
      {
        metadata: {
          ...valid,
          evidence: [{ path: "src/storage.ts", digest: "sha256:ABC" }],
        },
        field: "evidence[0].digest",
      },
      {
        metadata: {
          ...valid,
          evidence: [{ path: "src/storage.ts", unrecognized: true }],
        },
        field: "evidence[0].unrecognized",
      },
    ];

    for (const { metadata, field } of cases) {
      const schemaAccepts = validateSchema(metadata);
      const diagnostics = validateArtifact(metadata, { file: "docs/block.md" });
      expect(schemaAccepts).toBe(diagnostics.length === 0);
      if (field) {
        expect(diagnostics).toContainEqual(
          expect.objectContaining({ file: "docs/block.md", field }),
        );
      }
    }
  });

  it("retains parsed file and nested evidence field without inventing a line", () => {
    const parsed = parseArtifactMarkdown(
      `---\nid: evidence-block\ntype: building-block\ntitle: Block\nsummary: Block summary\narc42-section: "05"\nstatus: current\nresponsibility: Stores records.\nevidence:\n  - path: src/storage.ts\n    digest: sha256:BAD\n---\n`,
      "docs/architecture/05-building-block-view/block.md",
    );
    const issue = validateParsedArtifact(parsed).find(
      ({ field }) => field === "evidence[0].digest",
    );
    expect(issue).toMatchObject({
      file: "docs/architecture/05-building-block-view/block.md",
      field: "evidence[0].digest",
    });
    expect(issue).not.toHaveProperty("line");
  });

  it("hashes exact evidence bytes within the supplied Uint8Array view", () => {
    const vectors = [
      [
        new Uint8Array(),
        "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      ],
      [
        Buffer.from([0x00, 0xff, 0x01, 0x80]),
        "edc81f7e4ee358fb91e94bd9bd74079c3dcba36f40f2c8a36e7ae0567afecc8f",
      ],
      [
        Buffer.from([0xef, 0xbb, 0xbf]),
        "f1945cd6c19e56b3c1c78943ef5ec18116907a4ca1efc40a57d48ab1db7adfc5",
      ],
      [
        Buffer.from("a\r\nb"),
        "18745f36a05e29072709042d6062ce54f1b08ff36c27ba80c39f81fb010c8ce2",
      ],
      [
        Buffer.from("a\nb"),
        "7e18f737311b2dc3b2f269dd78396b0351f14fb66efa879f768cb23181883c78",
      ],
    ];
    for (const [bytes, digest] of vectors)
      expect(digestEvidenceBytes(bytes)).toBe(`sha256:${digest}`);

    const backing = Buffer.from([0x58, 0x00, 0x0a, 0xff, 0x59]);
    const original = Buffer.from(backing);
    expect(digestEvidenceBytes(backing.subarray(1, 4))).toBe(
      "sha256:a0956176ad28cadf4a54b314f9fcd6143d7007957454286ff24580445304b558",
    );
    expect(backing).toEqual(original);
    expect(() => digestEvidenceBytes("bytes")).toThrow(TypeError);
    expect(() => digestEvidenceBytes(new DataView(new ArrayBuffer(1)))).toThrow(
      TypeError,
    );
  });
});
