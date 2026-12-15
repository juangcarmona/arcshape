# Spec Delta
<!-- pdac-scope: cited -->

## Purpose

Defines the versioned metadata, identities, artifact kinds, optional project configuration, lifecycle and relationships shared by ArcShape architecture documents and downstream consumers.

## ADDED Requirements

### Requirement: Typed artifact metadata is versioned and unambiguous
Every typed architecture artifact MUST be one Markdown file with exactly one leading frontmatter identity and required common fields. The versioned registry MUST define field types, cardinalities, extension and namespace rules.

#### Scenario: Section mismatch is reported at its source field
- **WHEN** a typed file is contained by section 05 but declares `arc42-section: 06-runtime-view`
- **THEN** conformance reports the file and `arc42-section` field as a mismatch without changing artifact identity

#### Scenario: Examples and narrative do not create identities
- **WHEN** a typed file body contains fenced YAML examples or additional headings
- **THEN** only the leading frontmatter declares the artifact and the remainder is preserved as narrative

#### Scenario: Unsupported schema version is actionable
- **WHEN** a consumer encounters an unsupported artifact contract version
- **THEN** it reports the found version, supported versions and the supported upgrade/documentation path instead of returning a successful empty result

#### Scenario: Section mismatch is located
- **WHEN** a typed file declares a section inconsistent with its canonical containing section
- **THEN** conformance identifies the file and `arc42-section` field as a mismatch

### Requirement: The registry defines artifact kinds and lifecycle semantics
ArcShape MUST publish one registry for the 19 artifact kinds and their family fields. It MUST define lifecycle values and legacy mappings.

#### Scenario: Legacy status remains authored and reviewable
- **WHEN** an existing document uses a status with a documented legacy mapping
- **THEN** conformance preserves the authored status and reports its mapped meaning; an unsupported status receives a located diagnostic

#### Scenario: Unspecified applicability remains unknown
- **WHEN** a legacy ADR, concept or constraint has no applicability declaration
- **THEN** consumers represent applicability as unknown and do not infer global or current coverage

#### Scenario: Product identity is resolver-qualified
- **WHEN** a local architecture term and an optional ProductShape artifact have equal-looking IDs
- **THEN** they remain distinct identities qualified by their resolver/provider, and ProductShape remains optional and authoritative for approved product intent

#### Scenario: Project configuration is optional
- **WHEN** a repository omits `.arcshape/config.yaml` or leaves roots unspecified
- **THEN** the default roots apply and absent directories do not create artifacts

### Requirement: Relationships have typed ownership, endpoints and derived inverses
Each relationship MUST define allowed source and target kinds, cardinality, authored ownership and derived inverse. Composition, deployment and view selection MUST remain distinct. Interface use by a descendant block MUST be explicit.

#### Scenario: One building block identity spans views
- **WHEN** a block appears in a structure, runtime and deployment example
- **THEN** each reference resolves to the same block identity while deployment instances and logical blocks remain distinct

#### Scenario: Interface use requires explicit descendant implementation
- **WHEN** a descendant block uses an interface owned by an ancestor
- **THEN** the use conforms only if the descendant declares that interface in `implements-interfaces`

#### Scenario: Global ADR scope is represented compactly
- **WHEN** an ADR declares `decides-for: ["*"]`
- **THEN** it applies to architecture units in its effective scope without generated per-artifact edges; mixing `*` with explicit IDs is invalid

#### Scenario: Invalid relation fixtures identify source and diagnostic
- **WHEN** a duplicate identity, illegal endpoint, composition cycle or supersession cycle is evaluated
- **THEN** each fixture has a stable diagnostic code and source field, while a legitimate runtime call cycle remains valid

#### Scenario: ADR wildcard remains scoped and compact
- **WHEN** an ADR declares `decides-for: ["*"]`
- **THEN** it covers architecture units within effective scope without materialized per-artifact edges, and the wildcard cannot be mixed with explicit IDs

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BC-ARCHITECTURE-KNOWLEDGE" digest="sha256:015af3e739d6fa59acec0819c4ac8ad083499cf40924917787181addab7da073" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
