export const CONTRACT_VERSION = "arcshape/v1";

export const ARTIFACT_TYPES = Object.freeze({
  "context-definition": {
    required: ["category"],
    optional: ["definition", "product-ref"],
  },
  "architecture-view": {
    required: ["includes"],
    optional: [
      "diagrams",
      "view-profile",
      "refines",
      "related-views",
      "notation",
    ],
  },
  stakeholder: { required: ["concerns"] },
  constraint: { required: ["statement"], optional: ["applies-to"] },
  "solution-approach": { required: ["rationale"], optional: ["motivated-by"] },
  participant: { required: ["category", "boundary"] },
  "building-block": {
    required: ["responsibility"],
    optional: ["part-of", "implements-interfaces"],
  },
  interface: { required: ["owner", "interface-contract"] },
  connection: { required: ["source", "destination", "interaction"] },
  "runtime-scenario": { required: [], optional: ["uses-interfaces", "steps"] },
  "deployment-environment": { required: ["purpose"] },
  "infrastructure-node": {
    required: ["responsibility"],
    optional: ["part-of"],
  },
  deployment: { required: ["software", "target", "environment"] },
  "crosscutting-concept": { required: ["statement"], optional: ["applies-to"] },
  "architecture-decision": {
    required: ["decision"],
    optional: ["decides-for", "motivated-by", "supersedes"],
  },
  "quality-scenario": {
    required: ["stimulus", "response", "concerns"],
    optional: ["uses-scenario"],
  },
  risk: { required: ["exposure", "affects"] },
  "technical-debt": { required: ["exposure", "affects"] },
  "technical-term": { required: ["definition"], optional: ["external-ref"] },
});

export const COMMON_REQUIRED_FIELDS = Object.freeze([
  "id",
  "type",
  "title",
  "summary",
  "arc42-section",
  "status",
]);
export const COMMON_FIELDS = Object.freeze([
  ...COMMON_REQUIRED_FIELDS,
  "tags",
  "schema",
  "evidence",
]);

export const CURRENT_STATUSES = Object.freeze([
  "draft",
  "proposed",
  "current",
  "superseded",
  "retired",
]);
export const LEGACY_STATUSES = Object.freeze({
  Accepted: "current",
  accepted: "current",
  Proposed: "proposed",
  Deprecated: "superseded",
});
export const ARC42_SECTIONS = Object.freeze(
  Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0")),
);
export const SECTION_PROFILE_FIELD = "section-profile";
export const SECTION_PROFILE_SCHEMA = Object.freeze({
  type: "array",
  minItems: 1,
  uniqueItems: true,
  items: { enum: ARC42_SECTIONS },
});
export const RELATIONSHIP_ID_PATTERN =
  "^(?:[a-z][a-z0-9-]*:)?[A-Za-z0-9][A-Za-z0-9._-]*$";
export const EVIDENCE_PATH_PATTERN =
  "^(?!/)(?![A-Za-z]:)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//)(?!.*\\\\)(?!\\s*$)[^\\u0000]+$";

// Field value constraints are authored here and rendered into the shipped
// JSON Schema. ARTIFACT_TYPES above supplies the per-kind allowed-field matrix.
export const FIELD_SCHEMAS = Object.freeze({
  id: { type: "string", pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" },
  type: { enum: Object.keys(ARTIFACT_TYPES) },
  title: { type: "string", minLength: 1 },
  summary: { type: "string", minLength: 1, maxLength: 240 },
  "arc42-section": { enum: ARC42_SECTIONS },
  status: { enum: [...CURRENT_STATUSES, ...Object.keys(LEGACY_STATUSES)] },
  tags: {
    type: "array",
    uniqueItems: true,
    items: { type: "string", minLength: 1 },
  },
  schema: { const: CONTRACT_VERSION },
  evidence: {
    type: "array",
    minItems: 1,
    items: { $ref: "#/$defs/evidenceEntry" },
  },
  category: { type: "string" },
  definition: { type: "string", minLength: 1 },
  "product-ref": { $ref: "#/$defs/providerRef" },
  includes: { $ref: "#/$defs/idList" },
  notation: {
    type: "object",
    required: ["language", "diagram", "elements", "relationships"],
    additionalProperties: false,
    properties: {
      language: { const: "uml" },
      diagram: { const: "component" },
      elements: {
        type: "object",
        minProperties: 1,
        propertyNames: { pattern: RELATIONSHIP_ID_PATTERN },
        additionalProperties: { enum: ["component", "interface"] },
      },
      relationships: {
        type: "object",
        propertyNames: { pattern: RELATIONSHIP_ID_PATTERN },
        additionalProperties: { const: "usage" },
      },
    },
  },
  "view-profile": {
    type: "object",
    required: ["purpose", "perspective", "scope"],
    additionalProperties: false,
    properties: {
      purpose: { type: "string", minLength: 1, maxLength: 240, pattern: "\\S" },
      perspective: { enum: ["static", "runtime", "deployment"] },
      scope: { $ref: "#/$defs/id" },
      "c4-level": { enum: ["context", "container", "component", "code"] },
    },
    if: { required: ["c4-level"] },
    then: { properties: { perspective: { const: "static" } } },
  },
  refines: { $ref: "#/$defs/id" },
  "related-views": { $ref: "#/$defs/idList" },
  diagrams: {
    type: "array",
    minItems: 1,
    items: {
      type: "object",
      required: ["source", "nodes"],
      additionalProperties: false,
      properties: {
        source: {
          type: "string",
          pattern: "^\\./[A-Za-z0-9_./-]+\\.archify\\.json$",
        },
        nodes: {
          type: "object",
          minProperties: 1,
          propertyNames: { pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" },
          additionalProperties: { $ref: "#/$defs/id" },
        },
      },
    },
  },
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
  "uses-interfaces": { $ref: "#/$defs/nonEmptyIdList" },
  steps: {
    type: "array",
    minItems: 1,
    items: {
      type: "object",
      required: ["order", "relationship"],
      properties: {
        order: { type: "integer", minimum: 1 },
        relationship: { $ref: "#/$defs/id" },
        direction: { enum: ["source-to-destination", "destination-to-source"] },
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
});

export const RELATIONSHIPS = Object.freeze({
  "part-of": {
    sources: ["building-block", "infrastructure-node"],
    targets: {
      "building-block": ["building-block"],
      "infrastructure-node": ["infrastructure-node"],
    },
    cardinality: "0..1",
    inverse: "contains",
    acyclic: true,
  },
  owner: {
    sources: ["interface"],
    targets: ["building-block", "participant", "infrastructure-node"],
    cardinality: "1",
    inverse: "interfaces",
  },
  "implements-interfaces": {
    sources: ["building-block"],
    targets: ["interface"],
    cardinality: "0..*",
    inverse: "implemented-by",
    requiresAncestorOwner: true,
  },
  source: {
    sources: ["connection"],
    targets: ["participant", "building-block", "infrastructure-node"],
    cardinality: "1 endpoint object",
    inverse: "connections",
  },
  destination: {
    sources: ["connection"],
    targets: ["participant", "building-block", "infrastructure-node"],
    cardinality: "1 endpoint object",
    inverse: "connections",
  },
  "uses-interfaces": {
    sources: ["runtime-scenario"],
    targets: ["interface"],
    cardinality: "1..*",
    inverse: "used-by-scenario",
  },
  relationship: {
    sources: ["runtime-scenario"],
    targets: ["connection"],
    cardinality: "1 per step",
    inverse: "used-by-scenario",
  },
  software: {
    sources: ["deployment"],
    targets: ["building-block"],
    cardinality: "1",
    inverse: "deployment-assignments",
  },
  target: {
    sources: ["deployment"],
    targets: ["infrastructure-node"],
    cardinality: "1",
    inverse: "deployed-software",
  },
  environment: {
    sources: ["deployment"],
    targets: ["deployment-environment"],
    cardinality: "1",
    inverse: "assignments",
  },
  "applies-to": {
    sources: ["constraint", "crosscutting-concept"],
    targets: ["*"],
    cardinality: "0..* or sole *",
    inverse: "applicable-rules",
    wildcard: true,
  },
  "decides-for": {
    sources: ["architecture-decision"],
    targets: ["*"],
    cardinality: "0..* or sole *",
    inverse: "decisions",
    wildcard: true,
  },
  "motivated-by": {
    sources: ["solution-approach", "architecture-decision"],
    targets: ["*"],
    cardinality: "0..*",
    inverse: "motivates",
  },
  supersedes: {
    sources: ["architecture-decision"],
    targets: ["architecture-decision"],
    cardinality: "0..*",
    inverse: "superseded-by",
    acyclic: true,
  },
  concerns: {
    sources: ["stakeholder", "quality-scenario"],
    targets: ["*"],
    cardinality: "0..*",
    inverse: "concerned-by",
  },
  "uses-scenario": {
    sources: ["quality-scenario"],
    targets: ["runtime-scenario"],
    cardinality: "0..*",
    inverse: "used-by-quality-scenario",
  },
  affects: {
    sources: ["risk", "technical-debt"],
    targets: ["*"],
    cardinality: "1..*",
    inverse: "affected-by-risk",
  },
  includes: {
    sources: ["architecture-view"],
    targets: ["*"],
    cardinality: "0..*",
    inverse: "included-in-view",
  },
  "view-scope": {
    sources: ["architecture-view"],
    targets: Object.keys(ARTIFACT_TYPES).filter(
      (type) => type !== "architecture-view",
    ),
    cardinality: "1",
    inverse: "scoped-views",
  },
  refines: {
    sources: ["architecture-view"],
    targets: ["architecture-view"],
    cardinality: "0..1",
    inverse: "refined-by",
    acyclic: true,
  },
  "related-views": {
    sources: ["architecture-view"],
    targets: ["architecture-view"],
    cardinality: "0..*",
    inverse: "related-view-from",
  },
  "external-ref": {
    sources: ["technical-term"],
    targets: ["provider-qualified-product-term"],
    cardinality: "0..1",
  },
  "product-ref": {
    sources: ["context-definition"],
    targets: ["provider-qualified-product-artifact"],
    cardinality: "0..1",
  },
});

const INVERSE_RELATIONSHIPS = Object.values(RELATIONSHIPS)
  .map(({ inverse }) => inverse)
  .filter(Boolean);
const ENDPOINT_RELATIONSHIPS = ["source", "destination"].flatMap((endpoint) =>
  ["interface"].map((field) => `${endpoint}.${field}`),
);

/** Graph edge relation names admitted by the artifact contract and compiler. */
export const RELATIONSHIP_FILTERS = Object.freeze([
  ...Object.keys(RELATIONSHIPS),
  ...new Set(INVERSE_RELATIONSHIPS),
  ...ENDPOINT_RELATIONSHIPS,
]);
