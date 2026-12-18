# Architecture Artifact Contract Specification

<!-- pdac-scope: cited -->

## Purpose

Defines the versioned metadata, identities, artifact kinds, optional project configuration, lifecycle and relationships shared by ArcShape architecture documents and downstream consumers.

<!-- pdac:cite id="BC-ARCHITECTURE-KNOWLEDGE" digest="sha256:015af3e739d6fa59acec0819c4ac8ad083499cf40924917787181addab7da073" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->

## Requirements

### Requirement: Typed artifact metadata is versioned and unambiguous
Every typed architecture artifact MUST be one Markdown file with exactly one leading frontmatter identity and required common fields. The versioned registry MUST define field types, cardinalities, extension and namespace rules.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

#### Scenario: Section mismatch is reported at its source field
- **WHEN** a typed file is contained by section 05 but declares `arc42-section: 06-runtime-view`
- **THEN** conformance reports the file and `arc42-section` field as a mismatch without changing artifact identity

#### Scenario: Examples and narrative do not create identities
- **WHEN** a typed file body contains fenced YAML examples or additional headings
- **THEN** only the leading frontmatter declares the artifact and the remainder is preserved as narrative

#### Scenario: Unsupported schema version is actionable
- **WHEN** a consumer encounters an unsupported artifact contract version
- **THEN** it reports the found version, supported versions and the supported upgrade/documentation path instead of returning a successful empty result

### Requirement: The registry defines artifact kinds and lifecycle semantics
ArcShape MUST publish one registry for the 19 artifact kinds and their family fields. It MUST define lifecycle values and legacy mappings.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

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

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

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

### Requirement: Optional evidence references preserve reviewed raw-byte pins
ArcShape MUST accept optional evidence entries with a repository-relative path and optional reviewed raw-byte SHA-256 digest, preserving authored pins.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Canonical optional carrier
- **WHEN** a typed artifact declares `evidence: [{path: src/example.ts, digest: "sha256:<64 lowercase hex>"}]`
- **THEN** the shared registry, generated schema and public conformance helper agree on the optional array of strict path/digest entries, without changing required metadata or artifact identity

#### Scenario: Missing pin stays unverified
- **WHEN** an evidence entry contains a path without a reviewed digest
- **THEN** its declared evidence is unverified and no pin is manufactured by validation or indexing

#### Scenario: Raw-byte evidence hashing
- **WHEN** reviewed evidence bytes change only line endings, BOM or binary content
- **THEN** comparison uses raw bytes without architecture-citation normalization and exposes actual drift

#### Scenario: Invalid carrier is located
- **WHEN** evidence has an invalid cardinality, missing path, malformed digest, unknown property or non-repository-relative path
- **THEN** conformance identifies the evidence field and source rather than throwing or silently dropping the entry

#### Scenario: Optional source boundary
- **WHEN** an artifact has no evidence entries or its declared evidence is not selected by a decision query
- **THEN** the artifact remains usable and no whole-code inventory or implicit evidence-body preload occurs

### Requirement: Hash evidence byte views without normalization

The public evidence digest helper SHALL hash only the supplied Uint8Array view's exact raw bytes as lowercase `sha256:<hex>`, without modifying input or normalizing bytes. Other input types SHALL raise TypeError.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Preserve binary and line-ending distinctions

- **WHEN** inputs differ in BOM, binary values, CRLF versus LF or bytes outside the selected subarray view
- **THEN** only bytes inside the view participate, all raw-byte differences inside it are preserved and the input remains unchanged

#### Scenario: Reject implicit encoding

- **WHEN** a caller supplies a string, DataView or another non-Uint8Array input
- **THEN** the helper rejects it instead of silently encoding or widening the view

### Requirement: Project section profiles define expected coverage
Project configuration MAY declare a non-empty, unique `section-profile` list of section codes 01–12. When omitted, expected coverage MUST be all twelve. The profile only defines expected coverage; it MUST NOT change discovery or require a folder or typed artifact.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

#### Scenario: Omitted profile keeps the legacy complete expectation
- **WHEN** a valid project configuration omits `section-profile`
- **THEN** expected coverage contains sections 01 through 12 and remains distinguishable from an explicitly declared profile

#### Scenario: Declared partial profile narrows expected coverage
- **WHEN** configuration declares `section-profile: ["01", "05", "09"]`
- **THEN** expected coverage contains exactly sections 01, 05 and 09 in canonical order, independent of which section folders exist

#### Scenario: Invalid profile declaration is rejected
- **WHEN** `section-profile` is empty, contains a duplicate, or contains a code outside 01 through 12
- **THEN** project configuration conformance rejects the declaration

#### Scenario: Typed membership does not declare a section
- **WHEN** a discovered typed artifact declares an `arc42-section` outside the configured profile
- **THEN** the artifact remains discovered and the section is reported as unlisted; membership does not silently expand the expected profile or alter the existing containing-section rule

### Requirement: Optional view-owned diagram node bindings

A view MAY bind native nodes to existing members. Consumers SHALL validate mappings and preserve unbound legacy views.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

#### Scenario: Explicit two-figure mapping

- **WHEN** a view includes BLK-CLI and STK-MAINTAINER and explicitly binds their native diagram node IDs
- **THEN** each figure resolves to the same canonical record used by the graph and Explorer

#### Scenario: Invalid mapping shape

- **WHEN** an optional mapping has no source, no nodes, unsupported properties or invalid identifiers
- **THEN** artifact conformance reports the invalid declaration rather than guessing a correspondence

#### Scenario: Legacy view

- **WHEN** a view omits diagram mappings
- **THEN** it retains its existing schema, graph and reader behaviour

### Requirement: Optional profiles declare purpose perspective and scope

Views MAY declare a strict compact profile with purpose, perspective and scope. C4 levels SHALL apply only to static views scoped to a building block. Profileless views SHALL remain valid.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->

#### Scenario: Explicit view intent

- **WHEN** a view declares a nonblank purpose of at most240 characters, static/runtime/deployment perspective and resolvable non-view scope
- **THEN** conformance accepts the bounded profile, qualifies its scope and retains its source field

#### Scenario: Invalid profile

- **WHEN** scope is missing/unresolved/a view, a C4 scope has the wrong kind, purpose is blank/oversized, or C4 level appears on a nonstatic perspective
- **THEN** validation reports a located diagnostic rather than inventing scope or level

### Requirement: Refinements and associations retain typed ownership

A view MAY declare one C4 parent and related-view references. The shared graph SHALL retain authored ownership and derived inverses and reject invalid refinements or duplicate/self associations.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->

#### Scenario: Adjacent refinement with explicit composition

- **WHEN** a context/container pair shares its software-system scope, or component/code scope is a parent member with an explicit composition path to the parent scope
- **THEN** an adjacent static C4 refinement is accepted with scope/refines edges and derived inverses

#### Scenario: Invalid parent

- **WHEN** the parent is missing/wrong-kind/self, levels are skipped, scope is inconsistent, composition is absent or refinement forms a cycle
- **THEN** validation fails with source/field diagnostics and no guessed hierarchy

#### Scenario: Related perspectives

- **WHEN** a view associates runtime/deployment views using local or qualified IDs
- **THEN** associations remain distinct from refinements; canonical duplicate aliases and self references are rejected

#### Scenario: Cache semantics

- **WHEN** the tool introduces the new semantic scope/refinement/association edges
- **THEN** incompatible derived graph caches are invalidated through the compiler identity without changing canonical artifact IDs
