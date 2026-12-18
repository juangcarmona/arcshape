import { writeOrCheck } from "./schema-output.mjs";
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
import {
  ARTIFACT_TYPES,
  FIELD_SCHEMAS,
  COMMON_FIELDS,
  COMMON_REQUIRED_FIELDS,
  CONTRACT_VERSION,
  EVIDENCE_PATH_PATTERN,
  RELATIONSHIP_ID_PATTERN,
  SECTION_PROFILE_FIELD,
  SECTION_PROFILE_SCHEMA,
} from "../src/architecture-artifacts/registry.mjs";
const mode = process.argv[2];
if (!mode || !["--check", "--write"].includes(mode))
  throw new Error(
    "Choose --check (read-only verification) or --write (explicit generation). Rerun after changing registry source.",
  );
const base = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://arcshape.dev/schemas/architecture-artifact-v1.json",
  title: "ArcShape Architecture Artifact v1",
  type: "object",
  required: COMMON_REQUIRED_FIELDS,
  properties: FIELD_SCHEMAS,
  patternProperties: { "^x-[a-z0-9]+-[a-z0-9-]+$": {} },
  additionalProperties: false,
  allOf: [
    ...Object.entries(ARTIFACT_TYPES).map(([type, spec]) => {
      const allowed = new Set([
        ...COMMON_FIELDS,
        ...spec.required,
        ...(spec.optional ?? []),
      ]);
      const forbidden = [
        ...new Set(
          Object.values(ARTIFACT_TYPES).flatMap((entry) => [
            ...entry.required,
            ...(entry.optional ?? []),
          ]),
        ),
      ].filter((field) => !allowed.has(field));
      return {
        if: { properties: { type: { const: type } } },
        then: {
          required: spec.required,
          ...(forbidden.length
            ? {
                not: {
                  anyOf: forbidden.map((field) => ({ required: [field] })),
                },
              }
            : {}),
        },
      };
    }),
    {
      if: { required: ["notation"] },
      then: {
        required: ["view-profile"],
        properties: {
          "view-profile": {
            type: "object",
            properties: { perspective: { const: "static" } },
          },
        },
      },
    },
    {
      if: { properties: { type: { const: "context-definition" } } },
      then: {
        properties: {
          category: {
            enum: [
              "purpose",
              "capability",
              "quality-goal",
              "domain-term",
              "actor",
            ],
          },
        },
        oneOf: [
          { required: ["definition"], not: { required: ["product-ref"] } },
          { required: ["product-ref"], not: { required: ["definition"] } },
        ],
      },
    },
    {
      if: { properties: { type: { const: "participant" } } },
      then: {
        properties: { category: { enum: ["actor", "external-system"] } },
      },
    },
    {
      if: { properties: { type: { const: "runtime-scenario" } } },
      then: {
        oneOf: [
          { required: ["steps"], not: { required: ["uses-interfaces"] } },
          { required: ["uses-interfaces"], not: { required: ["steps"] } },
        ],
      },
    },
  ],
  $defs: {
    id: {
      type: "string",
      pattern: RELATIONSHIP_ID_PATTERN,
    },
    idList: { type: "array", uniqueItems: true, items: { $ref: "#/$defs/id" } },
    nonEmptyIdList: {
      type: "array",
      minItems: 1,
      uniqueItems: true,
      items: { $ref: "#/$defs/id" },
    },
    wildcardList: {
      oneOf: [
        { const: ["*"] },
        {
          allOf: [{ $ref: "#/$defs/idList" }, { type: "array", minItems: 1 }],
        },
      ],
    },
    endpoint: {
      type: "object",
      required: ["element"],
      properties: {
        element: { $ref: "#/$defs/id" },
        interface: { $ref: "#/$defs/id" },
      },
      additionalProperties: false,
    },
    providerRef: {
      type: "object",
      required: ["provider", "id"],
      properties: {
        provider: { type: "string", minLength: 1 },
        id: { type: "string", minLength: 1 },
      },
      additionalProperties: false,
    },
    evidenceEntry: {
      type: "object",
      required: ["path"],
      properties: {
        path: { type: "string", minLength: 1, pattern: EVIDENCE_PATH_PATTERN },
        digest: { type: "string", pattern: "^sha256:[0-9a-f]{64}$" },
      },
      additionalProperties: false,
    },
  },
};
writeOrCheck(
  new URL(
    "../src/architecture-artifacts/schemas/v1/artifact.schema.json",
    import.meta.url,
  ),
  `${JSON.stringify(base, null, 2)}\n`,
  mode,
);
const project = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://arcshape.dev/schemas/architecture-project-v1.json",
  title: "ArcShape Architecture Project v1",
  type: "object",
  required: ["schema"],
  properties: {
    schema: { const: CONTRACT_VERSION },
    "architecture-roots": {
      type: "array",
      uniqueItems: true,
      items: { type: "string", minLength: 1 },
    },
    "consumer-roots": {
      type: "array",
      uniqueItems: true,
      items: { type: "string", minLength: 1 },
    },
    exclusions: {
      type: "array",
      uniqueItems: true,
      items: { type: "string", minLength: 1 },
    },
    [SECTION_PROFILE_FIELD]: SECTION_PROFILE_SCHEMA,
    "product-provider": {
      type: "object",
      required: ["enabled"],
      properties: { enabled: { type: "boolean" } },
      additionalProperties: false,
    },
  },
  additionalProperties: false,
};
const projectSchemaPath = new URL(
  "../src/architecture-artifacts/schemas/v1/project.schema.json",
  import.meta.url,
);
// The project JSON Schema and its runtime validator share registry-derived
// inputs and are generated together; use --check to verify both artifacts.
writeOrCheck(projectSchemaPath, `${JSON.stringify(project, null, 2)}\n`, mode);
const projectAjv = new Ajv2020({ allErrors: true, code: { source: true } });
const projectValidator = projectAjv.compile(project);
writeOrCheck(
  new URL(
    "../src/architecture-artifacts/schemas/v1/project.schema.cjs",
    import.meta.url,
  ),
  `/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-unused-vars */\n${standaloneCode(projectAjv, projectValidator)}`,
  mode,
);
