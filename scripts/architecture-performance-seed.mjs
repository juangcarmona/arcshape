import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  CONTRACT_VERSION,
  parseArtifactMarkdown,
  validateParsedArtifact,
  validateRelationships,
} from "../packages/cli/src/architecture-artifacts/index.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";
import { digestEvidenceBytes } from "../packages/cli/src/architecture-artifacts/evidence/digest.mjs";

export const DEFAULT_PERFORMANCE_SEED = "arcshape-a14-perf-seed-v1";
export const PERFORMANCE_SEED_GENERATOR_VERSION = "1.2.0";

const MAX_SEED_LENGTH = 128;
const PROFILE_BYTE_RANGES = Object.freeze({
  S: { minimum: 6 * 1024 * 1024, maximum: 8 * 1024 * 1024 },
  L: { minimum: 48 * 1024 * 1024, maximum: 64 * 1024 * 1024 },
});

const SELECTED_EVIDENCE_SOURCES = Object.freeze([
  {
    path: "packages/cli/src/architecture-artifacts/registry.mjs",
    url: new URL(
      "../packages/cli/src/architecture-artifacts/registry.mjs",
      import.meta.url,
    ),
    targetType: "architecture-decision",
    pin: true,
  },
  {
    path: "packages/cli/src/architecture-artifacts/evidence/digest.mjs",
    url: new URL(
      "../packages/cli/src/architecture-artifacts/evidence/digest.mjs",
      import.meta.url,
    ),
    targetType: "constraint",
    pin: false,
  },
]);

const PROFILES = Object.freeze({
  S: {
    artifactCount: 1_000,
    relationshipCount: 5_000,
    consumerCount: 200,
    bodyTargetBytes: 6_600,
  },
  L: {
    artifactCount: 10_000,
    relationshipCount: 50_000,
    consumerCount: 2_000,
    bodyTargetBytes: 5_500,
  },
});

const BOUNDED_DECISION_ROLES = Object.freeze([
  {
    role: "root-interface",
    index: 64,
    id: "A14-INTERFACE-000065",
    type: "interface",
    path: "docs/architecture/05-building-block-view/a14-interface-000065.md",
  },
  {
    role: "owning-building-block",
    index: 196,
    id: "A14-BUILDING-BLOCK-000197",
    type: "building-block",
    path: "docs/architecture/05-building-block-view/a14-building-block-000197.md",
  },
  {
    role: "applicable-constraint",
    index: 193,
    id: "A14-CONSTRAINT-000194",
    type: "constraint",
    path: "docs/architecture/02-constraints/a14-constraint-000194.md",
  },
  {
    role: "decision",
    index: 128,
    id: "A14-ARCHITECTURE-DECISION-000129",
    type: "architecture-decision",
    path: "docs/architecture/09-architecture-decisions/a14-architecture-decision-000129.md",
  },
  {
    role: "quality-scenario",
    index: 34,
    id: "A14-QUALITY-SCENARIO-000035",
    type: "quality-scenario",
    path: "docs/architecture/11-risks-and-technical-debt/a14-quality-scenario-000035.md",
  },
  {
    role: "risk",
    index: 130,
    id: "A14-RISK-000131",
    type: "risk",
    path: "docs/architecture/11-risks-and-technical-debt/a14-risk-000131.md",
  },
]);

const SECTION_NAMES = Object.freeze([
  "01-introduction-and-goals",
  "02-constraints",
  "03-context-and-scope",
  "04-solution-strategy",
  "05-building-block-view",
  "06-runtime-view",
  "07-deployment-view",
  "08-crosscutting-concepts",
  "09-architecture-decisions",
  "10-quality-requirements",
  "11-risks-and-technical-debt",
  "12-glossary",
]);

const TYPE_ORDER = Object.freeze([
  "context-definition",
  "architecture-view",
  "stakeholder",
  "constraint",
  "solution-approach",
  "participant",
  "building-block",
  "interface",
  "connection",
  "runtime-scenario",
  "deployment-environment",
  "infrastructure-node",
  "deployment",
  "crosscutting-concept",
  "architecture-decision",
  "quality-scenario",
  "risk",
  "technical-debt",
  "technical-term",
]);

const ARRAY_RELATION_BY_TYPE = Object.freeze({
  "architecture-view": "includes",
  stakeholder: "concerns",
  constraint: "applies-to",
  "solution-approach": "motivated-by",
  "crosscutting-concept": "applies-to",
  "architecture-decision": "decides-for",
  "quality-scenario": "concerns",
  risk: "affects",
  "technical-debt": "affects",
});

const TARGET_TYPES_BY_ARRAY_RELATION = Object.freeze({
  includes: null,
  concerns: null,
  "applies-to": null,
  "motivated-by": null,
  "decides-for": null,
  affects: null,
});

const TYPE_FIELDS = Object.freeze({
  "context-definition": () => ({
    category: "capability",
    definition:
      "A synthetic boundary description used to exercise typed context records.",
  }),
  "architecture-view": () => ({ includes: [] }),
  stakeholder: () => ({ concerns: [] }),
  constraint: () => ({
    statement: "Preserve a stable, reviewable architecture contract.",
    "applies-to": [],
  }),
  "solution-approach": () => ({
    rationale: "A bounded, observable design choice with explicit trade-offs.",
    "motivated-by": [],
  }),
  participant: () => ({
    category: "external-system",
    boundary:
      "Synthetic participant boundary for architecture interaction paths.",
  }),
  "building-block": () => ({
    responsibility: "Owns one bounded synthetic architecture capability.",
  }),
  interface: () => ({
    owner: "",
    "interface-contract":
      "Accepts a validated request and returns a stable, inspectable result.",
  }),
  connection: () => ({
    source: { element: "" },
    destination: { element: "" },
    interaction:
      "Exchanges a bounded request and response over the declared interface.",
  }),
  "runtime-scenario": () => ({ steps: [] }),
  "deployment-environment": () => ({
    purpose: "Hosts the synthetic application for a named deployment profile.",
  }),
  "infrastructure-node": () => ({
    responsibility:
      "Provides a bounded execution boundary for deployed software.",
  }),
  deployment: () => ({ software: "", target: "", environment: "" }),
  "crosscutting-concept": () => ({
    statement:
      "Apply the same observable policy across its declared architecture targets.",
    "applies-to": [],
  }),
  "architecture-decision": () => ({
    decision:
      "Keep the contract explicit and preserve a verifiable source of truth.",
    "decides-for": [],
  }),
  "quality-scenario": () => ({
    stimulus: "A caller requests a representative architecture operation.",
    response: "The system returns a bounded result with traceable sources.",
    concerns: [],
  }),
  risk: () => ({
    exposure:
      "A stale or incomplete relationship could hide a dependent architecture consumer.",
    affects: [],
  }),
  "technical-debt": () => ({
    exposure:
      "A future schema change may require migration of this authored relationship.",
    affects: [],
  }),
  "technical-term": () => ({
    definition:
      "A synthetic domain term used to exercise the typed glossary artifact.",
  }),
});

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function slug(value) {
  return value
    .replaceAll(/[^a-z0-9]+/gi, "-")
    .replaceAll(/^-|-$/g, "")
    .toLowerCase();
}

function yamlScalar(value) {
  return JSON.stringify(value);
}

function renderMetadata(metadata) {
  const lines = Object.entries(metadata).map(([key, value]) => {
    if (Array.isArray(value))
      return `${key}: [${value.map(yamlScalar).join(", ")}]`;
    if (value && typeof value === "object") {
      const entries = Object.entries(value).map(
        ([nestedKey, nestedValue]) =>
          `  ${nestedKey}: ${yamlScalar(nestedValue)}`,
      );
      return `${key}:\n${entries.join("\n")}`;
    }
    return `${key}: ${yamlScalar(value)}`;
  });
  return `---\n${lines.join("\n")}\n---\n`;
}

function makeArtifactBody({ id, type, title, section, seed, targetBytes }) {
  const topics = [
    `The ${title} boundary keeps ownership visible when a reviewer follows a request across section ${section}.`,
    `A caller can identify the responsible record ${id} before changing an interface or deployment relation.`,
    `The expected failure path returns a bounded diagnostic and leaves source files unchanged for review.`,
    `Observed evidence records the selected configuration, the relevant input, and the decision made by the synthetic owner.`,
    `The architecture sample uses UTF-8 text such as café, naïve, and 東京 to exercise authored byte accounting.`,
    `A maintainer can compare the current behavior with the declared contract and locate the matching consumer.`,
    `The ${type} record links a concrete responsibility to a reviewable operational outcome.`,
  ];
  const sections = [
    `# ${title}`,
    "",
    `Synthetic ${type} record ${id} generated from seed ${seed}. This content is representative test input, not a description of a deployed system.`,
    "",
    "## Responsibility and boundaries",
    "",
  ];
  let body = sections.join("\n");
  let note = 0;
  while (Buffer.byteLength(body, "utf8") < targetBytes) {
    const text = topics[(note + id.length + type.length) % topics.length];
    if (note % 7 === 0) body += `\n## Review note ${note + 1}\n\n`;
    body += `- ${text} Evidence item ${note + 1} is retained with the fixture so body bytes carry varied, inspectable meaning.\n`;
    note += 1;
  }
  body += `\n## Synthetic evidence note\n\nThis generated example for ${type} ${id} is synthetic fixture text. It does not claim that a person reviewed or approved this record. Seed ${seed} keeps the example reproducible.\n`;
  return body;
}

function newMetadata(index, type) {
  const section = String((index % SECTION_NAMES.length) + 1).padStart(2, "0");
  const id = `A14-${type.toUpperCase().replaceAll(/[^A-Z0-9]+/g, "-")}-${String(index + 1).padStart(6, "0")}`;
  return {
    id,
    type,
    title: `${type
      .split("-")
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(" ")} ${String(index + 1).padStart(6, "0")}`,
    summary: `Synthetic ${type} fixture for reproducible architecture workload generation.`,
    "arc42-section": section,
    status: "current",
    schema: CONTRACT_VERSION,
    ...TYPE_FIELDS[type](),
  };
}

function relationTargetIds(
  artifacts,
  sourceIndex,
  count,
  excludedTargetIds = new Set(),
) {
  const ids = [];
  for (let offset = 1; ids.length < count; offset += 1) {
    const candidate = artifacts[(sourceIndex + offset) % artifacts.length].id;
    if (
      candidate !== artifacts[sourceIndex].id &&
      !excludedTargetIds.has(candidate) &&
      !ids.includes(candidate)
    )
      ids.push(candidate);
  }
  return ids;
}

function countAuthoredRelationshipEdges(artifact) {
  let count = 0;
  const countsByType = {};
  const add = (relation, amount = 1) => {
    count += amount;
    countsByType[relation] = (countsByType[relation] ?? 0) + amount;
  };
  for (const [relation, value] of Object.entries(artifact)) {
    if (
      Array.isArray(value) &&
      Object.hasOwn(TARGET_TYPES_BY_ARRAY_RELATION, relation)
    )
      add(relation, value.length);
    else if (
      ["owner", "part-of", "software", "target", "environment"].includes(
        relation,
      ) &&
      typeof value === "string"
    )
      add(relation);
    else if (
      ["source", "destination"].includes(relation) &&
      value &&
      typeof value.element === "string"
    )
      add(relation);
  }
  if (Array.isArray(artifact.steps)) add("relationship", artifact.steps.length);
  return { count, countsByType };
}

function countCrossSectionAuthoredRelationships(artifacts) {
  const sectionById = new Map(
    artifacts.map((artifact) => [artifact.id, artifact["arc42-section"]]),
  );
  let count = 0;
  const countTarget = (source, targetId) => {
    if (
      typeof targetId === "string" &&
      sectionById.has(targetId) &&
      sectionById.get(source.id) !== sectionById.get(targetId)
    )
      count += 1;
  };
  for (const artifact of artifacts) {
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
  return count;
}

function setFixedRelationships(artifacts) {
  const byType = new Map(
    TYPE_ORDER.map((type) => [
      type,
      artifacts.filter((item) => item.type === type),
    ]),
  );
  const blocks = byType.get("building-block");
  const interfaces = byType.get("interface");
  const participants = byType.get("participant");
  const connections = byType.get("connection");
  const scenarios = byType.get("runtime-scenario");
  const infrastructures = byType.get("infrastructure-node");
  const environments = byType.get("deployment-environment");
  const deployments = byType.get("deployment");
  if (
    !blocks.length ||
    interfaces.length < 1 ||
    participants.length < 2 ||
    connections.length < 2 ||
    !scenarios.length ||
    !infrastructures.length ||
    !environments.length ||
    !deployments.length
  )
    throw new Error(
      "The requested profile is too small to contain all required typed relationship targets.",
    );

  for (const item of interfaces) item.owner = blocks[0].id;
  const [left, right] = participants;
  for (const [index, item] of connections.entries()) {
    if (index === 0) {
      item.source = { element: left.id };
      item.destination = { element: right.id };
    } else if (index === 1) {
      item.source = { element: right.id };
      item.destination = { element: left.id };
    } else {
      item.source = { element: left.id };
      item.destination = { element: right.id };
    }
  }
  for (const [index, item] of scenarios.entries()) {
    item.steps =
      index === 0
        ? [connections[0], connections[1]].map((connection, step) => ({
            order: step + 1,
            relationship: connection.id,
          }))
        : [
            {
              order: 1,
              relationship: connections[index % connections.length].id,
            },
          ];
  }
  for (const item of deployments) {
    item.software = blocks[0].id;
    item.target = infrastructures[0].id;
    item.environment = environments[0].id;
  }
}

function addCountedArrayRelationships(artifacts, excludedIds) {
  for (const [index, artifact] of artifacts.entries()) {
    const relation = ARRAY_RELATION_BY_TYPE[artifact.type];
    if (!relation || excludedIds.has(artifact.id)) continue;
    artifact[relation] = [
      relationTargetIds(artifacts, index, 1, excludedIds)[0],
    ];
  }
}

function distributeRemainingRelationships(artifacts, targetCount, excludedIds) {
  const extensible = artifacts.filter(
    (artifact) =>
      ARRAY_RELATION_BY_TYPE[artifact.type] && !excludedIds.has(artifact.id),
  );
  const indexById = new Map(
    artifacts.map((artifact, index) => [artifact.id, index]),
  );
  let current = artifacts.reduce(
    (sum, item) => sum + countAuthoredRelationshipEdges(item).count,
    0,
  );
  if (current > targetCount)
    throw new Error(
      `Generated relationship baseline ${current} exceeds target ${targetCount}.`,
    );
  let cursor = 0;
  while (current < targetCount) {
    const artifact = extensible[cursor % extensible.length];
    const relation = ARRAY_RELATION_BY_TYPE[artifact.type];
    const values = artifact[relation];
    const sourceIndex = indexById.get(artifact.id);
    let targetIndex = (sourceIndex + values.length + 1) % artifacts.length;
    while (
      targetIndex === sourceIndex ||
      excludedIds.has(artifacts[targetIndex].id) ||
      values.includes(artifacts[targetIndex].id)
    )
      targetIndex = (targetIndex + 1) % artifacts.length;
    values.push(artifacts[targetIndex].id);
    cursor += 1;
    current += 1;
  }
  return current;
}

function boundedDecisionRoles(artifacts) {
  const roles = new Map(
    BOUNDED_DECISION_ROLES.map(({ role, index }) => [role, artifacts[index]]),
  );
  for (const [role, artifact] of roles) {
    const expected = BOUNDED_DECISION_ROLES.find((item) => item.role === role);
    if (
      !artifact ||
      artifact.id !== expected.id ||
      artifact.type !== expected.type
    )
      throw new Error(`The profile is missing bounded decision role ${role}.`);
  }
  return roles;
}

function setBoundedDecisionRelationships(roles) {
  const root = roles.get("root-interface");
  const owner = roles.get("owning-building-block");
  root.owner = owner.id;
  roles.get("applicable-constraint")["applies-to"] = [root.id];
  roles.get("decision")["decides-for"] = [root.id, owner.id];
  roles.get("quality-scenario").concerns = [root.id];
  roles.get("risk").affects = [owner.id];
}

function boundedDecisionManifest(artifactSources) {
  const roleFiles = new Map(
    BOUNDED_DECISION_ROLES.map(({ role, index }) => [
      role,
      artifactSources[index],
    ]),
  );
  const expectedArtifacts = BOUNDED_DECISION_ROLES.map(
    ({ role, id, type, path }) => ({ role, id, type, path }),
  ).sort((left, right) => left.id.localeCompare(right.id));
  const artifactByRole = new Map(
    expectedArtifacts.map((artifact) => [artifact.role, artifact]),
  );
  for (const [role, source] of roleFiles) {
    const expected = artifactByRole.get(role);
    if (
      source.metadata.id !== expected.id ||
      source.metadata.type !== expected.type ||
      source.filePath.split(sep).join("/") !== expected.path
    )
      throw new Error(
        `The generated source does not match bounded role ${role}.`,
      );
  }
  const roleId = (role) => artifactByRole.get(role).id;
  const rootId = roleId("root-interface");
  const ownerId = roleId("owning-building-block");
  const decisionId = roleId("decision");
  const constraintId = roleId("applicable-constraint");
  const qualityId = roleId("quality-scenario");
  const riskId = roleId("risk");
  const expectedArtifactIds = expectedArtifacts.map((artifact) => artifact.id);
  const expectedImpactCandidateIds = expectedArtifactIds.filter(
    (id) => id !== rootId,
  );
  return {
    queryId: "bounded-decision-neighborhood",
    rootId,
    maxDepth: 2,
    expectedVisitedCount: 6,
    expectedMaximumDepth: 2,
    expectedContextArtifactCount: 6,
    expectedDecisionArtifactCount: 6,
    expectedImpactCandidateCount: 5,
    expectedContextArtifactIds: expectedArtifactIds,
    expectedDecisionArtifactIds: expectedArtifactIds,
    expectedImpactCandidateIds,
    expectedArtifacts,
    expectedPaths: [
      [rootId],
      [rootId, ownerId],
      [rootId, constraintId],
      [rootId, decisionId],
      [rootId, qualityId],
      [rootId, ownerId, riskId],
    ],
    expectedEdges: [
      { from: rootId, relation: "owner", to: ownerId },
      { from: constraintId, relation: "applies-to", to: rootId },
      { from: decisionId, relation: "decides-for", to: rootId },
      { from: decisionId, relation: "decides-for", to: ownerId },
      { from: qualityId, relation: "concerns", to: rootId },
      { from: riskId, relation: "affects", to: ownerId },
    ].sort((left, right) =>
      `${left.from}\0${left.relation}\0${left.to}`.localeCompare(
        `${right.from}\0${right.relation}\0${right.to}`,
      ),
    ),
  };
}

function makeConsumerBody({ index, target, targetPath, digest, seed }) {
  const label = target.title;
  const context = `Consumer ${String(index + 1).padStart(4, "0")} reviews ${target.id} as part of the ${target.type} architecture decision path. The observation records its ownership boundary and the expected behavior if that source changes.`;
  return `# Architecture consumer ${String(index + 1).padStart(4, "0")}\n\n${context}\n\nUses [${label}](${targetPath}) as reviewed architecture evidence.\n\n<!-- arcshape:cite id="${target.id}" hash="${digest}" -->\n\nSeed ${seed} identifies this as synthetic workload data.\n`;
}

function queryContract(artifacts) {
  const views = artifacts
    .filter((item) => item.type === "architecture-view")
    .map((item) => item.id);
  const firstArtifact = artifacts[0];
  const cycleScenario = artifacts.find(
    (item) => item.type === "runtime-scenario",
  );
  const connections = artifacts
    .filter((item) => item.type === "connection")
    .slice(0, 2)
    .map((item) => item.id);
  return [
    {
      id: "list-architecture-views",
      input: { operation: "list", type: "architecture-view" },
      expectedArtifactIds: views.slice(0, 20),
    },
    {
      id: "show-first-artifact",
      input: { operation: "show", id: firstArtifact.id },
      expectedArtifactIds: [firstArtifact.id],
    },
    {
      id: "runtime-cycle",
      input: { operation: "scenario", id: cycleScenario.id },
      expectedArtifactIds: [cycleScenario.id, ...connections],
    },
  ];
}

async function assertOutputDirectoryIsEmpty(outputDir) {
  await mkdir(outputDir, { recursive: true });
  const existing = await readdir(outputDir);
  if (existing.length)
    throw new Error(
      `Refusing to overwrite non-empty output directory: ${outputDir}`,
    );
}

async function writeSourceFile(outputDir, path, text, fileType, extra = {}) {
  return writeSourceBytes(
    outputDir,
    path,
    Buffer.from(text, "utf8"),
    fileType,
    extra,
  );
}

async function writeSourceBytes(outputDir, path, bytes, fileType, extra = {}) {
  const absolute = join(outputDir, path);
  await mkdir(dirname(absolute), { recursive: true });
  await writeFile(absolute, bytes, { flag: "wx" });
  return {
    path: path.split(sep).join("/"),
    fileType,
    bytes: bytes.byteLength,
    sha256: sha256(bytes),
    ...extra,
  };
}

function buildArtifacts(profile, seed, selectedEvidence) {
  const { artifactCount, relationshipCount } = PROFILES[profile];
  const artifacts = Array.from({ length: artifactCount }, (_, index) => {
    const type = TYPE_ORDER[index % TYPE_ORDER.length];
    return newMetadata(index, type);
  });
  for (const source of selectedEvidence) {
    const target = artifacts.find(
      (artifact) => artifact.type === source.targetType,
    );
    if (!target)
      throw new Error(
        `No ${source.targetType} is available for selected evidence.`,
      );
    target.evidence = [source.reference];
  }
  setFixedRelationships(artifacts);
  const decisionRoles = boundedDecisionRoles(artifacts);
  const boundedIds = new Set(
    [...decisionRoles.values()].map((artifact) => artifact.id),
  );
  addCountedArrayRelationships(artifacts, boundedIds);
  setBoundedDecisionRelationships(decisionRoles);
  distributeRemainingRelationships(artifacts, relationshipCount, boundedIds);

  const artifactSources = artifacts.map((metadata) => {
    const section = metadata["arc42-section"];
    const directory = SECTION_NAMES[Number(section) - 1];
    const fileName = `${slug(metadata.id)}.md`;
    const filePath = join("docs", "architecture", directory, fileName);
    const frontmatter = renderMetadata(metadata);
    const body = makeArtifactBody({
      id: metadata.id,
      type: metadata.type,
      title: metadata.title,
      section,
      seed,
      targetBytes: PROFILES[profile].bodyTargetBytes,
    });
    const markdown = frontmatter + body;
    const parsed = parseArtifactMarkdown(markdown, filePath);
    const parseErrors = parsed.diagnostics;
    const validationErrors = validateParsedArtifact(parsed, { file: filePath });
    if (parseErrors.length || validationErrors.length)
      throw new Error(
        `Generated invalid ${metadata.type} ${metadata.id}: ${JSON.stringify([...parseErrors, ...validationErrors].slice(0, 3))}`,
      );
    const edgeCounts = countAuthoredRelationshipEdges(metadata);
    return {
      metadata,
      filePath,
      markdown,
      bodyBytes: Buffer.byteLength(body),
      frontmatterBytes: Buffer.byteLength(frontmatter),
      edgeCounts,
    };
  });
  const relationErrors = validateRelationships(
    artifacts.map((artifact, index) => ({
      ...artifact,
      file: artifactSources[index].filePath,
    })),
  );
  if (relationErrors.length)
    throw new Error(
      `Generated invalid relationship graph: ${JSON.stringify(relationErrors.slice(0, 5))}`,
    );
  return {
    artifacts,
    artifactSources,
    boundedDecisionNeighborhood: boundedDecisionManifest(artifactSources),
  };
}

export async function generatePerformanceSeed({
  profile,
  outputDir,
  seed = DEFAULT_PERFORMANCE_SEED,
} = {}) {
  const selected = typeof profile === "string" ? profile.toUpperCase() : "";
  if (!Object.hasOwn(PROFILES, selected))
    throw new TypeError("profile must be 'S' or 'L'.");
  if (typeof outputDir !== "string" || !outputDir.trim())
    throw new TypeError("outputDir must be a non-empty path.");
  if (typeof seed !== "string" || !seed.trim())
    throw new TypeError("seed must be a non-empty string.");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(seed))
    throw new TypeError(
      `seed must be a 1-${MAX_SEED_LENGTH} character ASCII identifier using letters, numbers, dot, underscore or hyphen.`,
    );
  const resolvedOutputDir = resolve(outputDir);
  await assertOutputDirectoryIsEmpty(resolvedOutputDir);

  const spec = PROFILES[selected];
  const selectedEvidence = await Promise.all(
    SELECTED_EVIDENCE_SOURCES.map(async (source) => {
      const bytes = await readFile(source.url);
      return {
        ...source,
        bytes,
        reference: {
          path: source.path,
          ...(source.pin ? { digest: digestEvidenceBytes(bytes) } : {}),
        },
      };
    }),
  );
  const { artifacts, artifactSources, boundedDecisionNeighborhood } =
    buildArtifacts(selected, seed, selectedEvidence);
  const runtimeCallCycle = {
    participantIds: artifacts
      .filter((artifact) => artifact.type === "participant")
      .slice(0, 2)
      .map((artifact) => artifact.id),
    connectionIds: artifacts
      .filter((artifact) => artifact.type === "connection")
      .slice(0, 2)
      .map((artifact) => artifact.id),
    scenarioId: artifacts.find(
      (artifact) => artifact.type === "runtime-scenario",
    ).id,
  };
  const files = [];
  let artifactFrontmatterBytes = 0;
  let artifactBodyBytes = 0;
  let syntheticEvidenceNoteBytes = 0;
  for (const source of artifactSources) {
    const item = await writeSourceFile(
      resolvedOutputDir,
      source.filePath,
      source.markdown,
      "architecture-artifact",
      {
        id: source.metadata.id,
        type: source.metadata.type,
        section: source.metadata["arc42-section"],
        authoredRelationshipCount: source.edgeCounts.count,
      },
    );
    files.push(item);
    artifactFrontmatterBytes += source.frontmatterBytes;
    artifactBodyBytes += source.bodyBytes;
    syntheticEvidenceNoteBytes += Buffer.byteLength(
      `\n## Synthetic evidence note\n\nThis generated example for ${source.metadata.type} ${source.metadata.id} is synthetic fixture text. It does not claim that a person reviewed or approved this record. Seed ${seed} keeps the example reproducible.\n`,
    );
  }

  const selectedEvidenceFiles = [];
  for (const source of selectedEvidence) {
    const item = await writeSourceBytes(
      resolvedOutputDir,
      source.path,
      source.bytes,
      "selected-source-evidence",
      {
        evidenceDigest: digestEvidenceBytes(source.bytes),
        pinnedByArtifactId: artifacts.find(
          (artifact) => artifact.type === source.targetType,
        ).id,
        digestPinPresent: source.pin,
      },
    );
    files.push(item);
    selectedEvidenceFiles.push(item);
  }

  const consumers = [];
  const boundedIds = new Set(
    boundedDecisionNeighborhood.expectedArtifacts.map(({ id }) => id),
  );
  const consumerTargets = artifactSources.filter(
    (source) => !boundedIds.has(source.metadata.id),
  );
  for (let index = 0; index < spec.consumerCount; index += 1) {
    const targetSource = consumerTargets[(index * 37) % consumerTargets.length];
    const targetBytes = Buffer.from(targetSource.markdown, "utf8");
    const digest = computeArchitectureDigestV1(targetBytes);
    const consumerPath = join(
      "docs",
      "consumers",
      `consumer-${String(index + 1).padStart(4, "0")}.md`,
    );
    const targetPath = relative(dirname(consumerPath), targetSource.filePath)
      .split(sep)
      .join("/");
    const markdown = makeConsumerBody({
      index,
      target: targetSource.metadata,
      targetPath,
      digest,
      seed,
    });
    const consumer = await writeSourceFile(
      resolvedOutputDir,
      consumerPath,
      markdown,
      "consumer-document",
      {
        targetId: targetSource.metadata.id,
        citationDigest: digest,
      },
    );
    files.push(consumer);
    consumers.push(consumer);
  }

  files.sort((left, right) => left.path.localeCompare(right.path));
  const relationshipCounts = {};
  for (const source of artifactSources)
    for (const [relation, count] of Object.entries(
      source.edgeCounts.countsByType,
    ))
      relationshipCounts[relation] =
        (relationshipCounts[relation] ?? 0) + count;
  const totalSourceBytes = files.reduce((total, file) => total + file.bytes, 0);
  const { minimum, maximum } = PROFILE_BYTE_RANGES[selected];
  if (totalSourceBytes < minimum || totalSourceBytes > maximum)
    throw new Error(
      `Generated ${selected} profile has ${totalSourceBytes} authored bytes; expected ${minimum}-${maximum} bytes before publishing the manifest.`,
    );
  const inventoryBytes = Buffer.from(
    files
      .map((file) => `${file.path}\0${file.bytes}\0${file.sha256}\n`)
      .join(""),
  );
  const manifest = {
    manifestVersion: 3,
    profile: selected,
    seed,
    generatorVersion: PERFORMANCE_SEED_GENERATOR_VERSION,
    registryContract: CONTRACT_VERSION,
    registryApi: {
      module: "@arcshape/cli/architecture-artifacts",
      exports: [
        "parseArtifactMarkdown",
        "validateParsedArtifact",
        "validateRelationships",
        "CONTRACT_VERSION",
        "digestEvidenceBytes",
      ],
    },
    outputRoot: ".",
    artifactCount: artifacts.length,
    authoredRelationshipCount: Object.values(relationshipCounts).reduce(
      (sum, count) => sum + count,
      0,
    ),
    crossSectionAuthoredRelationshipCount:
      countCrossSectionAuthoredRelationships(artifacts),
    authoredRelationshipsByType: Object.fromEntries(
      Object.entries(relationshipCounts).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
    derivedRelationshipCount: 0,
    consumerDocumentCount: consumers.length,
    architectureCitationCount: consumers.length,
    selectedEvidenceReferenceCount: selectedEvidence.length,
    selectedEvidencePinnedReferenceCount: selectedEvidence.filter(
      (source) => source.pin,
    ).length,
    authoredUtf8Bytes: {
      total: totalSourceBytes,
      architectureArtifacts: files
        .filter((file) => file.fileType === "architecture-artifact")
        .reduce((sum, file) => sum + file.bytes, 0),
      consumerDocuments: consumers.reduce((sum, file) => sum + file.bytes, 0),
      selectedSourceEvidence: selectedEvidenceFiles.reduce(
        (sum, file) => sum + file.bytes,
        0,
      ),
      artifactFrontmatter: artifactFrontmatterBytes,
      artifactBodies: artifactBodyBytes,
      syntheticEvidenceNoteBytes,
      syntheticEvidenceNoteIsIncludedInArtifactBodies: true,
    },
    fileCount: files.length,
    selectedSourceEvidence: selectedEvidenceFiles.map((file) => ({
      path: file.path,
      bytes: file.bytes,
      sha256: file.sha256,
      evidenceDigest: file.evidenceDigest,
      pinnedByArtifactId: file.pinnedByArtifactId,
      digestPinPresent: file.digestPinPresent,
    })),
    inventorySha256: sha256(inventoryBytes),
    files,
    runtimeCallCycle,
    fixedQueries: queryContract(artifacts),
    boundedDecisionNeighborhood,
    projectConfigHint: {
      schema: CONTRACT_VERSION,
      "architecture-roots": ["docs/architecture"],
      "consumer-roots": ["docs/consumers"],
    },
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
  const manifestPath = join(resolvedOutputDir, "manifest.json");
  await writeFile(manifestPath, manifestText, { flag: "wx" });
  return { manifest, manifestPath };
}

function parseArgs(args) {
  const values = {};
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (!["--profile", "--out", "--seed"].includes(key))
      throw new Error(`Unknown argument: ${key}`);
    const value = args[index + 1];
    if (!value || value.startsWith("--"))
      throw new Error(`Missing value for ${key}`);
    values[key] = value;
    index += 1;
  }
  if (!values["--profile"] || !values["--out"])
    throw new Error(
      "Usage: node scripts/architecture-performance-seed.mjs --profile S|L --out <empty-directory> [--seed <seed>]",
    );
  return {
    profile: values["--profile"],
    outputDir: values["--out"],
    seed: values["--seed"] ?? DEFAULT_PERFORMANCE_SEED,
  };
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath && import.meta.url === pathToFileURL(invokedPath).href) {
  try {
    const { manifest, manifestPath } = await generatePerformanceSeed(
      parseArgs(process.argv.slice(2)),
    );
    process.stdout.write(
      `${JSON.stringify({ profile: manifest.profile, artifactCount: manifest.artifactCount, authoredRelationshipCount: manifest.authoredRelationshipCount, consumerDocumentCount: manifest.consumerDocumentCount, authoredUtf8Bytes: manifest.authoredUtf8Bytes, inventorySha256: manifest.inventorySha256, manifestPath }, null, 2)}\n`,
    );
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
