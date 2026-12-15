export const CONTRACT_VERSION = "arcshape/v1";

export const ARTIFACT_TYPES = Object.freeze({
  "context-definition": {
    required: ["category"],
    optional: ["definition", "product-ref"],
  },
  "architecture-view": { required: ["includes"] },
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

export const CURRENT_STATUSES = Object.freeze([
  "draft",
  "proposed",
  "current",
  "superseded",
  "retired",
]);
export const LEGACY_STATUSES = Object.freeze({
  Accepted: "current",
  Proposed: "proposed",
  Deprecated: "superseded",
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
  },
  destination: {
    sources: ["connection"],
    targets: ["participant", "building-block", "infrastructure-node"],
    cardinality: "1 endpoint object",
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
  "external-ref": {
    sources: ["technical-term"],
    targets: ["provider-qualified-product-term"],
    cardinality: "0..1",
  },
});

export const ARC42_SECTIONS = Object.freeze(
  Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0")),
);
