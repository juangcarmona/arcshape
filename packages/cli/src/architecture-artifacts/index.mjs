import * as yaml from "js-yaml";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export { digestEvidenceBytes } from "./evidence/digest.mjs";
import {
  ARC42_SECTIONS,
  ARTIFACT_TYPES,
  COMMON_REQUIRED_FIELDS,
  COMMON_FIELDS,
  CONTRACT_VERSION,
  EVIDENCE_PATH_PATTERN,
  FIELD_SCHEMAS,
  CURRENT_STATUSES,
  LEGACY_STATUSES,
  RELATIONSHIPS,
  SECTION_PROFILE_FIELD,
} from "./registry.mjs";
let validateArtifactSchema;
let validateProjectSchema;
function getArtifactSchemaValidator() {
  if (!validateArtifactSchema) {
    // Schema compilation is cached and deferred so importing the public registry
    // does not incur validation startup work on discovery-only paths.
    const require = createRequire(import.meta.url);
    const Ajv2020 = require("ajv/dist/2020.js").default;
    const schema = JSON.parse(
      readFileSync(
        new URL("./schemas/v1/artifact.schema.json", import.meta.url),
        "utf8",
      ),
    );
    validateArtifactSchema = new Ajv2020({ allErrors: true }).compile(schema);
  }
  return validateArtifactSchema;
}
function getProjectSchemaValidator() {
  if (!validateProjectSchema) {
    // The generator owns the validator beside the canonical project schema;
    // keep the public validation wrapper lazy and independent of AJV's compiler.
    const require = createRequire(import.meta.url);
    validateProjectSchema = require(
      fileURLToPath(
        new URL("./schemas/v1/project.schema.cjs", import.meta.url),
      ),
    ).default;
  }
  return validateProjectSchema;
}

export {
  ARC42_SECTIONS,
  ARTIFACT_TYPES,
  COMMON_REQUIRED_FIELDS,
  COMMON_FIELDS,
  CONTRACT_VERSION,
  EVIDENCE_PATH_PATTERN,
  FIELD_SCHEMAS,
  CURRENT_STATUSES,
  LEGACY_STATUSES,
  RELATIONSHIPS,
};
export const artifactSchemaPath = new URL(
  "./schemas/v1/artifact.schema.json",
  import.meta.url,
);
export const projectSchemaPath = new URL(
  "./schemas/v1/project.schema.json",
  import.meta.url,
);

function normalizedSectionList(sections, { allowDuplicates }) {
  if (!Array.isArray(sections))
    throw new TypeError("Section coverage values must be arrays.");
  const unique = new Set();
  for (const section of sections) {
    if (!ARC42_SECTIONS.includes(section))
      throw new TypeError(`Unsupported arc42 section '${section}'.`);
    if (!allowDuplicates && unique.has(section))
      throw new TypeError(`Duplicate arc42 section '${section}'.`);
    unique.add(section);
  }
  return ARC42_SECTIONS.filter((section) => unique.has(section));
}

export function sectionCoverageFor(config = {}, observedSections = []) {
  if (!config || typeof config !== "object" || Array.isArray(config))
    throw new TypeError("Project configuration must be a mapping.");
  const isDeclared = Object.hasOwn(config, SECTION_PROFILE_FIELD);
  const expectedSections = isDeclared
    ? normalizedSectionList(config[SECTION_PROFILE_FIELD], {
        allowDuplicates: false,
      })
    : [...ARC42_SECTIONS];
  if (isDeclared && expectedSections.length === 0)
    throw new TypeError("A declared section profile must not be empty.");

  const observed = normalizedSectionList(observedSections, {
    allowDuplicates: true,
  });
  const observedSet = new Set(observed);
  const expectedSet = new Set(expectedSections);
  return {
    profileSource: isDeclared ? "declared" : "legacy-default",
    expectedSections,
    observedSections: observed,
    missingSections: expectedSections.filter(
      (section) => !observedSet.has(section),
    ),
    unlistedSections: observed.filter((section) => !expectedSet.has(section)),
  };
}

export function qualifyIdentity(provider, id) {
  if (
    typeof provider !== "string" ||
    !provider.trim() ||
    typeof id !== "string" ||
    !id.trim()
  )
    throw new TypeError("Identity requires a provider and non-empty ID.");
  return `${provider}:${id}`;
}

export function applicabilityFor(artifact, field = "applies-to") {
  if (!Object.hasOwn(artifact ?? {}, field))
    return { state: "unknown", targets: [] };
  if (
    artifact[field] === "*" ||
    (Array.isArray(artifact[field]) &&
      artifact[field].length === 1 &&
      artifact[field][0] === "*")
  )
    return { state: "explicit-global", targets: ["*"] };
  return {
    state: "explicit",
    targets: Array.isArray(artifact[field])
      ? [...artifact[field]]
      : [artifact[field]],
  };
}

const idPattern = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const commonKeys = new Set(COMMON_FIELDS);
const diagnostic = (code, file, field, message, line) => ({
  code,
  file,
  field,
  ...(Number.isInteger(line) ? { line } : {}),
  message,
});

function schemaErrorField(error) {
  const segments = error.instancePath
    .split("/")
    .filter(Boolean)
    .map((segment) => segment.replaceAll("~1", "/").replaceAll("~0", "~"));
  if (error.keyword === "required" && error.params?.missingProperty)
    segments.push(error.params.missingProperty);
  if (
    error.keyword === "additionalProperties" &&
    error.params?.additionalProperty
  )
    segments.push(error.params.additionalProperty);
  if (segments[0] === "evidence" && /^\d+$/.test(segments[1] ?? ""))
    return `evidence[${segments[1]}]${segments.length > 2 ? `.${segments.slice(2).join(".")}` : ""}`;
  return segments.at(-1) ?? "frontmatter";
}

export function parseArtifactMarkdown(markdown, file = "<markdown>") {
  const source = markdown.startsWith("\uFEFF") ? markdown.slice(1) : markdown;
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(source);
  if (!match)
    return {
      metadata: null,
      body: source,
      diagnostics: [
        diagnostic(
          "ARTIFACT_FRONTMATTER_MISSING",
          file,
          "frontmatter",
          "Expected one leading YAML frontmatter block.",
        ),
      ],
      typed: false,
      file,
    };
  let metadata;
  try {
    metadata = yaml.load(match[1], { schema: yaml.JSON_SCHEMA });
  } catch (error) {
    const line = Number.isInteger(error.mark?.line)
      ? error.mark.line + 2
      : undefined;
    return {
      metadata: null,
      body: match[2],
      diagnostics: [
        diagnostic(
          "ARTIFACT_FRONTMATTER_INVALID",
          file,
          "frontmatter",
          error.message,
          line,
        ),
      ],
      typed: false,
      file,
    };
  }
  const fieldLines = Object.fromEntries(
    match[1].split(/\r?\n/).flatMap((line, index) => {
      const key = /^([^#\s][^:]*):(?:\s|$)/.exec(line)?.[1];
      return key ? [[key.trim(), index + 2]] : [];
    }),
  );
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      metadata: null,
      body: match[2],
      diagnostics: [
        diagnostic(
          "ARTIFACT_FRONTMATTER_MAPPING_REQUIRED",
          file,
          "frontmatter",
          "Frontmatter must be one YAML mapping.",
        ),
      ],
      typed: false,
      file,
    };
  }
  const typed =
    Object.hasOwn(metadata, "id") || Object.hasOwn(metadata, "type");
  return { metadata, body: match[2], diagnostics: [], typed, fieldLines, file };
}

export function validateParsedArtifact(parsed, options = {}) {
  return validateArtifact(parsed?.metadata, {
    file: options.file ?? parsed?.file ?? "<artifact>",
    ...options,
    fieldLines: parsed?.fieldLines,
  });
}

export function validateArtifact(
  metadata,
  {
    file = "<artifact>",
    containingSection,
    supportedVersions = [CONTRACT_VERSION],
    enabledExtensions = [],
    fieldLines = {},
    legacyStatusAdapter = false,
  } = {},
) {
  const diagnostics = [];
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [
      diagnostic(
        "ARTIFACT_METADATA_INVALID",
        file,
        "frontmatter",
        "Artifact metadata must be a mapping.",
      ),
    ];
  }
  const schemaValid = getArtifactSchemaValidator()(metadata);
  for (const error of schemaValid
    ? []
    : (getArtifactSchemaValidator().errors ?? [])) {
    const field = schemaErrorField(error);
    diagnostics.push(
      diagnostic(
        "ARTIFACT_SCHEMA_INVALID",
        file,
        field,
        error.message ?? "Metadata does not conform to the artifact schema.",
      ),
    );
  }
  if (
    metadata.schema !== undefined &&
    !supportedVersions.includes(metadata.schema)
  )
    diagnostics.push(
      diagnostic(
        "ARTIFACT_VERSION_UNSUPPORTED",
        file,
        "schema",
        `Unsupported schema '${metadata.schema}'. Supported: ${supportedVersions.join(", ")}; see docs/architecture/08-crosscutting-concepts/artifact-contract.md.`,
      ),
    );
  for (const key of COMMON_REQUIRED_FIELDS) {
    if (!Object.hasOwn(metadata, key))
      diagnostics.push(
        diagnostic(
          "ARTIFACT_FIELD_REQUIRED",
          file,
          key,
          `Required field '${key}' is missing.`,
        ),
      );
  }
  if (typeof metadata.id !== "string" || !idPattern.test(metadata.id))
    diagnostics.push(
      diagnostic(
        "ARTIFACT_FIELD_INVALID",
        file,
        "id",
        "ID must be a non-empty stable token using letters, numbers, dot, underscore or hyphen.",
      ),
    );
  if (
    typeof metadata.type !== "string" ||
    !Object.hasOwn(ARTIFACT_TYPES, metadata.type)
  ) {
    diagnostics.push(
      diagnostic(
        "ARTIFACT_TYPE_UNSUPPORTED",
        file,
        "type",
        `Unsupported artifact kind '${metadata.type ?? ""}'.`,
      ),
    );
  } else {
    for (const key of ARTIFACT_TYPES[metadata.type].required) {
      if (!Object.hasOwn(metadata, key))
        diagnostics.push(
          diagnostic(
            "ARTIFACT_FIELD_REQUIRED",
            file,
            key,
            `Kind '${metadata.type}' requires '${key}'.`,
          ),
        );
    }
  }
  if (
    typeof metadata.summary === "string" &&
    [...metadata.summary].length > 240
  )
    diagnostics.push(
      diagnostic(
        "ARTIFACT_SUMMARY_TOO_LONG",
        file,
        "summary",
        "Summary must contain at most 240 Unicode code points.",
      ),
    );
  if (metadata.type === "context-definition") {
    const hasDefinition =
      typeof metadata.definition === "string" &&
      Boolean(metadata.definition.trim());
    const hasProductRef =
      metadata["product-ref"] &&
      typeof metadata["product-ref"].provider === "string" &&
      typeof metadata["product-ref"].id === "string";
    if (hasDefinition === Boolean(hasProductRef))
      diagnostics.push(
        diagnostic(
          "CONTEXT_DEFINITION_SOURCE_INVALID",
          file,
          "definition",
          "Provide exactly one local definition or provider-qualified product-ref.",
        ),
      );
  }
  for (const key of ["title", "summary"]) {
    if (typeof metadata[key] !== "string" || !metadata[key].trim())
      diagnostics.push(
        diagnostic(
          "ARTIFACT_FIELD_INVALID",
          file,
          key,
          `'${key}' must be a non-empty string.`,
        ),
      );
  }
  if (!ARC42_SECTIONS.includes(String(metadata["arc42-section"])))
    diagnostics.push(
      diagnostic(
        "ARTIFACT_SECTION_INVALID",
        file,
        "arc42-section",
        "Section must be a string from 01 through 12.",
      ),
    );
  if (
    containingSection &&
    String(metadata["arc42-section"]) !== String(containingSection)
  )
    diagnostics.push(
      diagnostic(
        "ARTIFACT_SECTION_MISMATCH",
        file,
        "arc42-section",
        `Declared section '${metadata["arc42-section"]}' does not match containing section '${containingSection}'.`,
      ),
    );
  if (
    typeof metadata.status !== "string" ||
    (!CURRENT_STATUSES.includes(metadata.status) &&
      (!legacyStatusAdapter ||
        !Object.hasOwn(LEGACY_STATUSES, metadata.status)))
  )
    diagnostics.push(
      diagnostic(
        "ARTIFACT_STATUS_UNSUPPORTED",
        file,
        "status",
        `Unsupported status '${metadata.status ?? ""}'; authored value is preserved and its meaning is unknown.`,
      ),
    );
  if (
    metadata.tags !== undefined &&
    (!Array.isArray(metadata.tags) ||
      metadata.tags.some((tag) => typeof tag !== "string" || !tag.trim()))
  )
    diagnostics.push(
      diagnostic(
        "ARTIFACT_TAGS_INVALID",
        file,
        "tags",
        "Tags must be a list of non-empty strings.",
      ),
    );
  const familyFields = new Set([
    ...(ARTIFACT_TYPES[metadata.type]?.required ?? []),
    ...(ARTIFACT_TYPES[metadata.type]?.optional ?? []),
  ]);
  const registeredFamilyFields = new Set(
    Object.values(ARTIFACT_TYPES).flatMap((spec) => [
      ...spec.required,
      ...(spec.optional ?? []),
    ]),
  );
  for (const key of Object.keys(metadata)) {
    if (commonKeys.has(key) || familyFields.has(key)) continue;
    if (registeredFamilyFields.has(key)) {
      diagnostics.push(
        diagnostic(
          "ARTIFACT_FIELD_KIND_INVALID",
          file,
          key,
          `Field '${key}' is not defined for kind '${metadata.type}'.`,
        ),
      );
      continue;
    }
    const extension = /^x-([a-z0-9]+)-[a-z0-9-]+$/.exec(key);
    if (!extension || !enabledExtensions.includes(extension[1]))
      diagnostics.push(
        diagnostic(
          "ARTIFACT_FIELD_UNKNOWN",
          file,
          key,
          `Unknown or disabled extension field '${key}'.`,
        ),
      );
  }
  diagnostics.push(...validateFamilyFields(metadata, file));
  for (const issue of diagnostics) {
    const line =
      fieldLines[issue.field] ?? fieldLines[issue.field.split(".")[0]];
    if (Number.isInteger(line)) issue.line = line;
  }
  return diagnostics;
}

export function validateLegacyArtifact(metadata, options = {}) {
  return validateArtifact(metadata, { ...options, legacyStatusAdapter: true });
}

export function validateProjectConfig(
  config,
  { file = ".arcshape/config.yaml" } = {},
) {
  const diagnostics = [];
  if (!config || typeof config !== "object" || Array.isArray(config))
    return [
      diagnostic(
        "PROJECT_CONFIG_INVALID",
        file,
        "config",
        "Project configuration must be a mapping.",
      ),
    ];
  const schemaValid = getProjectSchemaValidator()(config);
  for (const error of schemaValid
    ? []
    : (getProjectSchemaValidator().errors ?? [])) {
    const path = error.instancePath
      .split("/")
      .filter(Boolean)
      .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
    if (error.params?.additionalProperty)
      path.push(error.params.additionalProperty);
    else if (error.params?.missingProperty)
      path.push(error.params.missingProperty);
    diagnostics.push(
      diagnostic(
        "PROJECT_CONFIG_SCHEMA_INVALID",
        file,
        path.join(".") || "config",
        error.message ??
          "Configuration does not conform to the project schema.",
      ),
    );
  }
  if (config.schema !== CONTRACT_VERSION)
    diagnostics.push(
      diagnostic(
        "ARTIFACT_VERSION_UNSUPPORTED",
        file,
        "schema",
        `Unsupported schema '${config.schema ?? ""}'. Supported: ${CONTRACT_VERSION}; see docs/architecture/08-crosscutting-concepts/artifact-contract.md.`,
      ),
    );
  for (const key of ["architecture-roots", "consumer-roots", "exclusions"])
    if (
      config[key] !== undefined &&
      (!Array.isArray(config[key]) ||
        config[key].some((value) => typeof value !== "string" || !value.trim()))
    )
      diagnostics.push(
        diagnostic(
          "PROJECT_CONFIG_PATHS_INVALID",
          file,
          key,
          `'${key}' must be a list of non-empty repository-relative paths or patterns.`,
        ),
      );
  for (const key of ["architecture-roots", "consumer-roots", "exclusions"])
    if (
      Array.isArray(config[key]) &&
      new Set(config[key]).size !== config[key].length
    )
      diagnostics.push(
        diagnostic(
          "PROJECT_CONFIG_PATHS_INVALID",
          file,
          key,
          `'${key}' must not contain duplicate paths or patterns.`,
        ),
      );
  if (
    config["product-provider"] !== undefined &&
    (typeof config["product-provider"] !== "object" ||
      config["product-provider"] === null ||
      Array.isArray(config["product-provider"]) ||
      typeof config["product-provider"].enabled !== "boolean")
  )
    diagnostics.push(
      diagnostic(
        "PROJECT_CONFIG_PRODUCT_PROVIDER_INVALID",
        file,
        "product-provider",
        "product-provider requires a boolean enabled field.",
      ),
    );
  for (const key of Object.keys(config))
    if (
      ![
        "schema",
        "architecture-roots",
        "consumer-roots",
        "exclusions",
        SECTION_PROFILE_FIELD,
        "product-provider",
      ].includes(key)
    )
      diagnostics.push(
        diagnostic(
          "PROJECT_CONFIG_FIELD_UNKNOWN",
          file,
          key,
          `Unknown project configuration field '${key}'.`,
        ),
      );
  return diagnostics;
}

export function validateRelationship(
  source,
  relation,
  target,
  { file = "<artifact>", field = relation, artifactById = new Map() } = {},
) {
  const spec =
    typeof relation === "string" && Object.hasOwn(RELATIONSHIPS, relation)
      ? RELATIONSHIPS[relation]
      : undefined;
  if (!spec)
    return [
      diagnostic(
        "RELATIONSHIP_UNSUPPORTED",
        file,
        field,
        `Unknown relationship '${relation}'.`,
      ),
    ];
  if (!spec.sources.includes(source?.type))
    return [
      diagnostic(
        "RELATIONSHIP_SOURCE_KIND_INVALID",
        file,
        field,
        `Relationship '${relation}' is not valid on '${source?.type ?? "unknown"}'.`,
      ),
    ];
  if (["source", "destination"].includes(relation))
    return validateEndpoint(source, relation, target, {
      file,
      field,
      artifactById,
    });
  const values = Array.isArray(target) ? target : [target];
  if (spec.wildcard && values.includes("*") && values.length !== 1)
    return [
      diagnostic(
        "RELATIONSHIP_WILDCARD_MIXED",
        file,
        field,
        "'*' must be the sole applicability target.",
      ),
    ];
  if (values.includes("*") && spec.wildcard) return [];
  const diagnostics = [];
  for (const value of values) {
    const targetId = typeof value === "string" ? value : value?.id;
    const resolved =
      typeof value === "object" ? value : resolveRef(targetId, artifactById);
    if (!resolved)
      diagnostics.push(
        diagnostic(
          "RELATIONSHIP_TARGET_MISSING",
          file,
          field,
          `Target '${targetId ?? ""}' does not resolve.`,
        ),
      );
    else {
      const expected =
        typeof spec.targets === "object" && !Array.isArray(spec.targets)
          ? spec.targets[source.type]
          : spec.targets;
      if (!expected?.includes("*") && !expected?.includes(resolved.type))
        diagnostics.push(
          diagnostic(
            "RELATIONSHIP_TARGET_KIND_INVALID",
            file,
            field,
            `Target '${targetId}' has kind '${resolved.type}', expected ${expected?.join(" or ") ?? "no permitted kind"}.`,
          ),
        );
    }
    if (
      artifactIdentity(source?.id) === referenceIdentity(targetId) &&
      ["part-of", "supersedes", "refines", "related-views"].includes(relation)
    )
      diagnostics.push(
        diagnostic(
          "RELATIONSHIP_SELF_REFERENCE",
          file,
          field,
          `Relationship '${relation}' cannot refer to itself.`,
        ),
      );
    if (
      relation === "implements-interfaces" &&
      resolved?.type === "interface"
    ) {
      const owner = resolveRef(resolved.owner, artifactById);
      if (!owner)
        diagnostics.push(
          diagnostic(
            "INTERFACE_OWNER_MISSING",
            file,
            "owner",
            `Interface '${resolved.id}' has no resolvable owner.`,
          ),
        );
      else if (
        artifactIdentity(owner.id) !== artifactIdentity(source.id) &&
        !isAncestor(owner.id, source, artifactById)
      )
        diagnostics.push(
          diagnostic(
            "INTERFACE_IMPLEMENTATION_NOT_DECLARED_BY_DESCENDANT",
            file,
            field,
            `Block '${source.id}' cannot implement ancestor-owned interface '${resolved.id}' without a matching ownership ancestry.`,
          ),
        );
    }
  }
  return diagnostics;
}

export function validateRelationships(artifacts) {
  artifacts = artifacts.map((artifact) => ({
    ...artifact,
    file: artifact.file ?? "<artifact>",
  }));
  const diagnostics = [];
  const byId = new Map();
  for (const artifact of artifacts) {
    if (byId.has(artifact.id))
      diagnostics.push(
        diagnostic(
          "ARTIFACT_ID_DUPLICATE",
          artifact.file ?? "<artifact>",
          "id",
          `Duplicate local artifact ID '${artifact.id}'.`,
        ),
      );
    else {
      byId.set(artifact.id, artifact);
      byId.set(`arcshape:${artifact.id}`, artifact);
    }
  }
  const edges = { "part-of": [], supersedes: [], refines: [] };
  const relationFields = [
    "part-of",
    "owner",
    "implements-interfaces",
    "motivated-by",
    "supersedes",
    "concerns",
    "uses-scenario",
    "affects",
    "includes",
    "refines",
    "related-views",
    "applies-to",
    "decides-for",
    "uses-interfaces",
    "software",
    "target",
    "environment",
  ];
  const arrayRelations = new Set([
    "implements-interfaces",
    "motivated-by",
    "supersedes",
    "concerns",
    "uses-scenario",
    "affects",
    "includes",
    "related-views",
    "applies-to",
    "decides-for",
    "uses-interfaces",
  ]);
  for (const artifact of artifacts) {
    const profile = artifact["view-profile"];
    if (artifact.type === "architecture-view" && artifact.notation) {
      const notation = artifact.notation;
      const members = new Set(
        (Array.isArray(artifact.includes) ? artifact.includes : []).map(
          referenceIdentity,
        ),
      );
      const elements =
        notation.elements && typeof notation.elements === "object"
          ? Object.entries(notation.elements)
          : [];
      const relationships =
        notation.relationships && typeof notation.relationships === "object"
          ? Object.entries(notation.relationships)
          : [];
      const elementRoles = new Map(
        elements.map(([id, role]) => [referenceIdentity(id), role]),
      );
      const seen = new Set();
      const invalid = (field, message) =>
        diagnostics.push(
          diagnostic("VIEW_NOTATION_INVALID", artifact.file, field, message),
        );
      if (profile?.perspective !== "static")
        invalid(
          "notation",
          "UML Component notation requires an explicitly static view profile.",
        );
      for (const [id, role] of [...elements, ...relationships]) {
        const key = referenceIdentity(id);
        const target = resolveRef(id, byId);
        const expected =
          role === "component"
            ? "building-block"
            : role === "interface"
              ? "interface"
              : role === "usage"
                ? "connection"
                : null;
        if (seen.has(key))
          invalid("notation", `Duplicate notation target '${id}'.`);
        seen.add(key);
        if (!expected || !members.has(key) || target?.type !== expected)
          invalid(
            "notation",
            `'${id}' must be an included ${expected ?? "supported element"}.`,
          );
      }
      for (const [id, role] of elements) {
        if (role !== "interface") continue;
        const target = resolveRef(id, byId);
        const owner = resolveRef(target?.owner, byId);
        if (
          !target?.owner ||
          elementRoles.get(referenceIdentity(target.owner)) !== "component" ||
          owner?.type !== "building-block" ||
          !Array.isArray(owner["implements-interfaces"]) ||
          !owner["implements-interfaces"].some(
            (ref) => referenceIdentity(ref) === referenceIdentity(id),
          )
        )
          invalid(
            "notation",
            `Interface '${id}' must be owned and implemented by an included component.`,
          );
      }
      for (const [id] of relationships) {
        const connection = resolveRef(id, byId);
        if (connection?.source?.interface)
          invalid(
            "notation",
            `Connection '${id}' cannot use a source interface in this notation.`,
          );
        const destination = connection?.destination;
        if (destination?.interface) {
          const owner = resolveRef(destination.interface, byId)?.owner;
          if (
            !owner ||
            referenceIdentity(owner) !== referenceIdentity(destination.element)
          )
            invalid(
              "notation",
              `Connection '${id}' must target the interface's declaring owner in this notation.`,
            );
        }
        for (const endpoint of [connection?.source, connection?.destination]) {
          if (
            !endpoint?.element ||
            elementRoles.get(referenceIdentity(endpoint.element)) !==
              "component" ||
            (endpoint.interface &&
              elementRoles.get(referenceIdentity(endpoint.interface)) !==
                "interface")
          )
            invalid(
              "notation",
              `Connection '${id}' must have its endpoints in the notation.`,
            );
        }
      }
    }
    if (
      artifact.type === "architecture-view" &&
      profile &&
      (typeof profile.purpose !== "string" || !profile.purpose.trim())
    )
      diagnostics.push(
        diagnostic(
          "VIEW_PURPOSE_INVALID",
          artifact.file,
          "view-profile.purpose",
          "View purpose must be non-empty text.",
        ),
      );
    if (artifact.type === "architecture-view" && profile?.scope) {
      diagnostics.push(
        ...validateRelationship(artifact, "view-scope", profile.scope, {
          file: artifact.file,
          field: "view-profile.scope",
          artifactById: byId,
        }),
      );
      const scope = resolveRef(profile.scope, byId);
      if (
        scope &&
        (scope.type === "architecture-view" ||
          (profile["c4-level"] && scope.type !== "building-block"))
      )
        diagnostics.push(
          diagnostic(
            "VIEW_SCOPE_KIND_INVALID",
            artifact.file,
            "view-profile.scope",
            "A C4 scope must be a building block; other view scopes must be non-view architecture artifacts.",
          ),
        );
    }
    if (artifact.type === "architecture-view" && artifact.refines) {
      const parent = resolveRef(artifact.refines, byId);
      const parentProfile = parent?.["view-profile"];
      const level = profile?.["c4-level"];
      const parentLevel = parentProfile?.["c4-level"];
      if (level || parentLevel) {
        const levels = ["context", "container", "component", "code"];
        const childScope = resolveRef(profile?.scope, byId);
        const sameScope =
          profile?.scope &&
          referenceIdentity(profile.scope) ===
            referenceIdentity(parentProfile?.scope);
        const scopeInParent =
          Array.isArray(parent?.includes) &&
          parent.includes.some(
            (id) => referenceIdentity(id) === referenceIdentity(profile?.scope),
          );
        const compatibleScope =
          parentLevel === "context"
            ? sameScope
            : scopeInParent &&
              childScope &&
              isAncestor(parentProfile?.scope, childScope, byId);
        if (
          profile?.perspective !== "static" ||
          parentProfile?.perspective !== "static" ||
          !levels.includes(level) ||
          !levels.includes(parentLevel) ||
          levels.indexOf(level) !== levels.indexOf(parentLevel) + 1 ||
          !compatibleScope
        )
          diagnostics.push(
            diagnostic(
              "C4_REFINEMENT_INVALID",
              artifact.file,
              "refines",
              "C4 refinement requires adjacent static levels and an explicitly composed scope in the parent view.",
            ),
          );
      } else
        diagnostics.push(
          diagnostic(
            "VIEW_REFINEMENT_INVALID",
            artifact.file,
            "refines",
            "Refinement requires adjacent static C4 views.",
          ),
        );
    }
    for (const relation of relationFields) {
      if (artifact[relation] === undefined) continue;
      if (
        (arrayRelations.has(relation) && !Array.isArray(artifact[relation])) ||
        (!arrayRelations.has(relation) &&
          (typeof artifact[relation] !== "string" ||
            !artifact[relation].trim()))
      ) {
        diagnostics.push(
          diagnostic(
            "ARTIFACT_FIELD_INVALID",
            artifact.file,
            relation,
            arrayRelations.has(relation)
              ? `'${relation}' must be a list of artifact references.`
              : `'${relation}' must be one artifact reference string.`,
          ),
        );
        continue;
      }
      if (
        relation === "related-views" &&
        Array.isArray(artifact[relation]) &&
        new Set(artifact[relation].map(referenceIdentity)).size !==
          artifact[relation].length
      )
        diagnostics.push(
          diagnostic(
            "VIEW_REFERENCE_DUPLICATE",
            artifact.file,
            relation,
            "Related views must name distinct artifacts.",
          ),
        );
      const values = Array.isArray(artifact[relation])
        ? artifact[relation]
        : [artifact[relation]];
      if (
        arrayRelations.has(relation) &&
        values.some((value) => typeof value !== "string" || !value.trim())
      ) {
        diagnostics.push(
          diagnostic(
            "ARTIFACT_FIELD_INVALID",
            artifact.file,
            relation,
            `'${relation}' entries must be non-empty artifact reference strings.`,
          ),
        );
        continue;
      }
      if (relation === "uses-interfaces" && values.length === 0)
        diagnostics.push(
          diagnostic(
            "ARTIFACT_FIELD_INVALID",
            artifact.file,
            relation,
            "uses-interfaces must contain at least one interface.",
          ),
        );
      diagnostics.push(
        ...validateRelationship(artifact, relation, values, {
          file: artifact.file,
          field: relation,
          artifactById: byId,
        }),
      );
      if (Object.hasOwn(edges, relation))
        for (const target of values)
          edges[relation].push([
            artifactIdentity(artifact.id),
            typeof target === "string"
              ? referenceIdentity(target)
              : artifactIdentity(target?.id),
            relation,
            artifact.file,
          ]);
    }
    for (const relation of ["source", "destination"])
      if (artifact[relation] !== undefined)
        diagnostics.push(
          ...validateRelationship(artifact, relation, artifact[relation], {
            file: artifact.file,
            field: relation,
            artifactById: byId,
          }),
        );
    if (artifact.steps !== undefined) {
      if (!Array.isArray(artifact.steps)) {
        diagnostics.push(
          diagnostic(
            "ARTIFACT_FIELD_INVALID",
            artifact.file,
            "steps",
            "steps must be a list of runtime-step objects.",
          ),
        );
        continue;
      }
      if (artifact.steps.length === 0)
        diagnostics.push(
          diagnostic(
            "ARTIFACT_FIELD_INVALID",
            artifact.file,
            "steps",
            "steps must contain at least one step.",
          ),
        );
      const orders = artifact.steps.map((step) => step?.order);
      if (
        new Set(orders).size !== orders.length ||
        orders.some((order) => !Number.isInteger(order) || order < 1)
      )
        diagnostics.push(
          diagnostic(
            "RUNTIME_STEP_ORDER_INVALID",
            artifact.file,
            "steps",
            "Runtime step order values must be unique positive integers.",
          ),
        );
      for (const [index, step] of artifact.steps.entries()) {
        if (
          !step ||
          typeof step !== "object" ||
          Array.isArray(step) ||
          typeof step.relationship !== "string" ||
          !step.relationship.trim()
        ) {
          diagnostics.push(
            diagnostic(
              "RUNTIME_STEP_INVALID",
              artifact.file,
              `steps[${index}]`,
              "Runtime step must be an object with order and relationship.",
            ),
          );
          continue;
        }
        diagnostics.push(
          ...validateRelationship(
            artifact,
            "relationship",
            step?.relationship,
            {
              file: artifact.file,
              field: "steps.relationship",
              artifactById: byId,
            },
          ),
        );
      }
    }
    if (
      artifact.type === "runtime-scenario" &&
      (artifact["uses-interfaces"] !== undefined) ===
        (artifact.steps !== undefined)
    )
      diagnostics.push(
        diagnostic(
          "RUNTIME_SCENARIO_FORM_INVALID",
          artifact.file,
          "steps",
          "Declare exactly one of uses-interfaces or steps.",
        ),
      );
    if (Array.isArray(artifact.steps))
      for (const step of artifact.steps)
        if (
          step?.direction !== undefined &&
          !["source-to-destination", "destination-to-source"].includes(
            step.direction,
          )
        )
          diagnostics.push(
            diagnostic(
              "RUNTIME_STEP_DIRECTION_INVALID",
              artifact.file,
              "steps.direction",
              "Direction must be source-to-destination or destination-to-source.",
            ),
          );
    for (const relation of ["source", "destination"])
      if (artifact[relation]?.interface)
        validateEndpointInterface(
          artifact,
          relation,
          artifact[relation],
          byId,
          diagnostics,
        );
  }
  for (const [relation, relations] of Object.entries(edges)) {
    const visiting = new Set();
    const visited = new Set();
    const adjacency = new Map();
    for (const [from, to, field, file] of relations)
      adjacency.set(from, [
        ...(adjacency.get(from) ?? []),
        { to, field, file },
      ]);
    const visit = (id) => {
      if (visiting.has(id)) return true;
      if (visited.has(id)) return false;
      visiting.add(id);
      for (const edge of adjacency.get(id) ?? [])
        if (visit(edge.to)) {
          diagnostics.push(
            diagnostic(
              relation === "part-of"
                ? "COMPOSITION_CYCLE"
                : relation === "refines"
                  ? "VIEW_REFINEMENT_CYCLE"
                  : "ADR_SUPERSESSION_CYCLE",
              edge.file,
              edge.field,
              `Cycle detected in '${relation}' relationships.`,
            ),
          );
          return true;
        }
      visiting.delete(id);
      visited.add(id);
      return false;
    };
    for (const id of adjacency.keys()) visit(id);
  }
  return diagnostics;
}

function isAncestor(ownerId, block, artifactById) {
  const visited = new Set();
  let current = resolveRef(block?.["part-of"], artifactById);
  while (current && !visited.has(current.id)) {
    if (artifactIdentity(current.id) === artifactIdentity(ownerId)) return true;
    visited.add(current.id);
    current = resolveRef(current["part-of"], artifactById);
  }
  return false;
}

function unqualify(id) {
  return typeof id === "string" && id.startsWith("arcshape:")
    ? id.slice(9)
    : id;
}
function artifactIdentity(id) {
  return typeof id === "string" ? `arcshape:${unqualify(id)}` : id;
}
function referenceIdentity(id) {
  return typeof id === "string" && id.includes(":") ? id : artifactIdentity(id);
}
function resolveRef(id, artifactById) {
  if (typeof id !== "string") return undefined;
  const identity = referenceIdentity(id);
  if (!identity.startsWith("arcshape:")) return artifactById.get(identity);
  return artifactById.get(identity) ?? artifactById.get(identity.slice(9));
}

function validateEndpoint(
  source,
  relation,
  endpoint,
  { file, field, artifactById },
) {
  if (
    !endpoint ||
    typeof endpoint !== "object" ||
    Array.isArray(endpoint) ||
    typeof endpoint.element !== "string"
  )
    return [
      diagnostic(
        "CONNECTION_ENDPOINT_INVALID",
        file,
        field,
        "Connection endpoint must be {element, interface?}.",
      ),
    ];
  const resolved = resolveRef(endpoint.element, artifactById);
  if (!resolved)
    return [
      diagnostic(
        "RELATIONSHIP_TARGET_MISSING",
        file,
        `${field}.element`,
        `Target '${endpoint.element}' does not resolve.`,
      ),
    ];
  if (!RELATIONSHIPS[relation].targets.includes(resolved.type))
    return [
      diagnostic(
        "RELATIONSHIP_TARGET_KIND_INVALID",
        file,
        `${field}.element`,
        `Target '${endpoint.element}' has kind '${resolved.type}', expected ${RELATIONSHIPS[relation].targets.join(" or ")}.`,
      ),
    ];
  return [];
}

function validateEndpointInterface(
  connection,
  relation,
  endpoint,
  byId,
  diagnostics,
) {
  const element = resolveRef(endpoint.element, byId);
  const iface = resolveRef(endpoint.interface, byId);
  if (!iface || iface.type !== "interface")
    diagnostics.push(
      diagnostic(
        "CONNECTION_INTERFACE_INVALID",
        connection.file,
        `${relation}.interface`,
        "Endpoint interface must resolve to an interface.",
      ),
    );
  else if (
    !element ||
    (artifactIdentity(iface.owner) !== artifactIdentity(element.id) &&
      !(
        Array.isArray(element["implements-interfaces"])
          ? element["implements-interfaces"]
          : []
      )
        .map(referenceIdentity)
        .includes(artifactIdentity(iface.id)))
  )
    diagnostics.push(
      diagnostic(
        "CONNECTION_INTERFACE_NOT_IMPLEMENTED",
        connection.file,
        `${relation}.interface`,
        "Endpoint element must own or explicitly implement the interface.",
      ),
    );
}

function validateFamilyFields(m, file) {
  const out = [];
  if (
    m.type === "runtime-scenario" &&
    (m.steps !== undefined) === (m["uses-interfaces"] !== undefined)
  ) {
    out.push(
      diagnostic(
        "RUNTIME_SCENARIO_FORM_INVALID",
        file,
        "steps",
        "Declare exactly one of uses-interfaces or steps.",
      ),
    );
  }
  const str = (key) => {
    if (typeof m[key] !== "string" || !m[key].trim())
      out.push(
        diagnostic(
          "ARTIFACT_FIELD_INVALID",
          file,
          key,
          `'${key}' must be a non-empty string.`,
        ),
      );
  };
  const list = (key, min = 0) => {
    if (
      !Array.isArray(m[key]) ||
      m[key].length < min ||
      m[key].some((x) => typeof x !== "string" || !x.trim()) ||
      new Set(m[key]).size !== m[key].length
    )
      out.push(
        diagnostic(
          "ARTIFACT_FIELD_INVALID",
          file,
          key,
          `'${key}' must be a list of ${min ? "one or more " : ""}unique non-empty strings.`,
        ),
      );
  };
  for (const key of [
    "statement",
    "rationale",
    "boundary",
    "responsibility",
    "interface-contract",
    "interaction",
    "purpose",
    "decision",
    "stimulus",
    "response",
    "exposure",
    "definition",
  ])
    if (m[key] !== undefined) str(key);
  for (const key of [
    "includes",
    "concerns",
    "motivated-by",
    "implements-interfaces",
    "uses-interfaces",
    "supersedes",
    "uses-scenario",
    "affects",
  ])
    if (m[key] !== undefined)
      list(key, key === "affects" || key === "uses-interfaces" ? 1 : 0);
  for (const key of ["part-of", "owner", "software", "target", "environment"])
    if (m[key] !== undefined && typeof m[key] !== "string")
      out.push(
        diagnostic(
          "ARTIFACT_FIELD_INVALID",
          file,
          key,
          `'${key}' must be one artifact reference.`,
        ),
      );
  if (m.category !== undefined) {
    const enums =
      m.type === "context-definition"
        ? ["purpose", "capability", "quality-goal", "domain-term", "actor"]
        : m.type === "participant"
          ? ["actor", "external-system"]
          : null;
    if (
      typeof m.category !== "string" ||
      (enums && !enums.includes(m.category))
    )
      out.push(
        diagnostic(
          "ARTIFACT_FIELD_INVALID",
          file,
          "category",
          `'category' is invalid for ${m.type}.`,
        ),
      );
  }
  if (m["product-ref"] !== undefined && !validProviderRef(m["product-ref"]))
    out.push(
      diagnostic(
        "ARTIFACT_FIELD_INVALID",
        file,
        "product-ref",
        "product-ref requires provider and id strings.",
      ),
    );
  if (m["external-ref"] !== undefined && !validProviderRef(m["external-ref"]))
    out.push(
      diagnostic(
        "ARTIFACT_FIELD_INVALID",
        file,
        "external-ref",
        "external-ref requires provider and id strings.",
      ),
    );
  if (
    m.steps !== undefined &&
    (!Array.isArray(m.steps) ||
      m.steps.some(
        (step) =>
          !step ||
          typeof step !== "object" ||
          !Number.isInteger(step.order) ||
          typeof step.relationship !== "string",
      ))
  )
    out.push(
      diagnostic(
        "ARTIFACT_FIELD_INVALID",
        file,
        "steps",
        "steps must contain {order, relationship, direction?} entries.",
      ),
    );
  return out;
}
function validProviderRef(ref) {
  return (
    ref &&
    typeof ref === "object" &&
    typeof ref.provider === "string" &&
    !!ref.provider.trim() &&
    typeof ref.id === "string" &&
    !!ref.id.trim()
  );
}
