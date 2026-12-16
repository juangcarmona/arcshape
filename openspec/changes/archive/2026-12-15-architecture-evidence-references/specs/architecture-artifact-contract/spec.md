# Spec Delta

<!-- pdac-scope: cited -->

## ADDED Requirements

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
