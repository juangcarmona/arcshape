import { writeFileSync } from "node:fs";
import {
  ARTIFACT_TYPES,
  COMMON_REQUIRED_FIELDS,
  CONTRACT_VERSION,
  CURRENT_STATUSES,
  ARC42_SECTIONS,
} from "../src/architecture-artifacts/registry.mjs";
const base = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://arcshape.dev/schemas/architecture-artifact-v1.json",
  title: "ArcShape Architecture Artifact v1",
  type: "object",
  required: COMMON_REQUIRED_FIELDS,
  properties: {
    id: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" },
    type: { enum: Object.keys(ARTIFACT_TYPES) },
    title: { type: "string", minLength: 1 },
    summary: { type: "string", minLength: 1, maxLength: 240 },
    "arc42-section": { enum: ARC42_SECTIONS },
    status: {
      enum: [...CURRENT_STATUSES, "Accepted", "Proposed", "Deprecated"],
    },
    tags: {
      type: "array",
      uniqueItems: true,
      items: { type: "string", minLength: 1 },
    },
    schema: { const: CONTRACT_VERSION },
    category: { type: "string" },
    definition: { type: "string", minLength: 1 },
    "product-ref": { $ref: "#/$defs/providerRef" },
    includes: { $ref: "#/$defs/idList" },
    concerns: { $ref: "#/$defs/idList" },
    statement: { type: "string", minLength: 1 },
    "applies-to": { $ref: "#/$defs/wildcardList" },
    rationale: { type: "string", minLength: 1 },
    "motivated-by": { $ref: "#/$defs/idList" },
    boundary: { type: "string", minLength: 1 },
    responsibility: { type: "string", minLength: 1 },
    "part-of": { $ref: "#/$defs/id" },
    "implements-interfaces": { $ref: "#/$defs/idList" },
    owner: { $ref: "#/$defs/id" },
    "interface-contract": { type: "string", minLength: 1 },
    source: { $ref: "#/$defs/endpoint" },
    destination: { $ref: "#/$defs/endpoint" },
    interaction: { type: "string", minLength: 1 },
    "uses-interfaces": { $ref: "#/$defs/idList" },
    steps: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["order", "relationship"],
        properties: {
          order: { type: "integer", minimum: 1 },
          relationship: { $ref: "#/$defs/id" },
          direction: {
            enum: ["source-to-destination", "destination-to-source"],
          },
        },
        additionalProperties: false,
      },
    },
    purpose: { type: "string", minLength: 1 },
    software: { $ref: "#/$defs/id" },
    target: { $ref: "#/$defs/id" },
    environment: { $ref: "#/$defs/id" },
    decision: { type: "string", minLength: 1 },
    "decides-for": { $ref: "#/$defs/wildcardList" },
    supersedes: { $ref: "#/$defs/idList" },
    stimulus: { type: "string", minLength: 1 },
    response: { type: "string", minLength: 1 },
    "uses-scenario": { $ref: "#/$defs/idList" },
    exposure: { type: "string", minLength: 1 },
    affects: { $ref: "#/$defs/nonEmptyIdList" },
    "external-ref": { $ref: "#/$defs/providerRef" },
  },
  patternProperties: { "^x-[a-z0-9]+-[a-z0-9-]+$": {} },
  additionalProperties: false,
  allOf: [
    ...Object.entries(ARTIFACT_TYPES).map(([type, spec]) => ({
      if: { properties: { type: { const: type } } },
      then: { required: spec.required },
    })),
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
      pattern: "^(?:arcshape:)?[A-Za-z0-9][A-Za-z0-9._-]*$",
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
        { allOf: [{ $ref: "#/$defs/idList" }, { minItems: 1 }] },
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
  },
};
writeFileSync(
  new URL(
    "../src/architecture-artifacts/schemas/v1/artifact.schema.json",
    import.meta.url,
  ),
  `${JSON.stringify(base, null, 2)}\n`,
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
    "product-provider": {
      type: "object",
      required: ["enabled"],
      properties: { enabled: { type: "boolean" } },
      additionalProperties: false,
    },
  },
  additionalProperties: false,
};
writeFileSync(
  new URL(
    "../src/architecture-artifacts/schemas/v1/project.schema.json",
    import.meta.url,
  ),
  `${JSON.stringify(project, null, 2)}\n`,
);
