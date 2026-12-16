<!-- pdac-scope: cited -->

# Architecture export provenance

## Purpose

Preserve repository architecture authority, allowed source scope and readable reference provenance through existing opt-in Markdown, Obsidian and Confluence projections.

## ADDED Requirements

### Requirement: Shared allowed source scope

Exports SHALL share publication scope, exclusions and lifecycle selection; blocked units remain explicit.

<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** External projections SHALL use the same configured source inventory, exclusions and lifecycle selection as architecture publication. Only architecture-role bodies and explicitly requested supplementary Markdown allowed by that inventory policy may export. Default selection is current; untyped legacy narrative remains readable. Caches, excluded files, private consumers and unselected proposals MUST NOT become body output through an independent include walker. Unsupported selected units SHALL produce a located limitation rather than silently disappear.

#### Scenario: Excluded include
- **WHEN** an explicit include intersects exclusions, cache paths or unselected proposal content
- **THEN** the excluded content is absent and the result identifies blocked or unsupported selections without claiming full coverage.

#### Scenario: Typed unit outside old layout
- **WHEN** an allowed current typed artifact lies outside the historical section-folder layout
- **THEN** it is exported through a canonical source mapping or reported as an explicit unsupported unit; authored bytes stay unchanged.

### Requirement: Canonical mapping and readable references

Exports SHALL preserve canonical identity, observed reference states and authority limits.

<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** Every exported source unit SHALL retain its repository source path and typed qualified ID where available. Citation projections SHALL preserve readable labels and actual as-of native or explicitly requested product observations, including stale, missing, unsupported and unavailable states. Marker stripping MUST NOT convert an unverified reference into current. Content signatures SHALL be described as drift evidence, never approval. Export mappings SHALL identify repository Markdown as canonical and SHALL NOT claim verifiable round-trip reconstruction.

#### Scenario: Marker stripped
- **WHEN** a target sanitizes native or PDaC citation comments
- **THEN** a readable source/identity reference and observed state or explicit unchecked/unsupported limitation survive sanitization.

#### Scenario: Target moved
- **WHEN** a native citation has a current content pin but stale navigation after a move
- **THEN** the projection preserves the distinction and maps the canonical ID/path without rewriting the authored citation.

### Requirement: Source preserving Obsidian projection

Obsidian sync SHALL preserve source bytes, owned mapping and destination edit conflicts; dry run is read-only.

<!-- pdac:cite id="UC-SYNC-ARCHITECTURE-DOCS" digest="sha256:eea2764fd67e5e75df376230b55b8ae83eb194be5cea3056b2a0905f31872b9e" -->
<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** Opt-in Obsidian synchronization SHALL copy allowed Markdown bytes without rewriting authored links, frontmatter, ADR filenames or diagram sources. Generated provenance SHALL live in an owned destination sidecar, outside authored source. Existing manifest ownership, local-edit conflicts and non-destructive orphan reporting SHALL continue. A dry run SHALL write neither repository nor destination files.

#### Scenario: Local destination edit
- **WHEN** a previously synced destination file differs from its owned digest
- **THEN** the local edit is preserved and reported as a conflict; no ownership digest is advanced for that file.

#### Scenario: Read-only dry run
- **WHEN** a fixture sync runs with dry-run including previously ignored or untracked sources
- **THEN** repository and vault byte inventories remain unchanged and planned files/provenance are reported.

### Requirement: Readable Confluence projection

Confluence SHALL preserve safe provenance and mappings.

<!-- pdac:cite id="UC-SYNC-ARCHITECTURE-DOCS" digest="sha256:eea2764fd67e5e75df376230b55b8ae83eb194be5cea3056b2a0905f31872b9e" -->
<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** Single-page and multi-page Confluence conversion SHALL consume the allowed source projection and preserve existing source-to-page mapping and local-destination conflict behavior. Sanitized output SHALL retain escaped readable citation provenance or a precise limitation, canonical source identity, ADR links and supported diagram representations. It SHALL distinguish a generated external view from an editable canonical definition. This delivery SHALL exercise mocks and local outputs only.

#### Scenario: Untrusted metadata
- **WHEN** a source title, path or citation label contains script-like markup
- **THEN** sanitized target output is safe while readable identity/provenance remains visible.

#### Scenario: Mocked existing page
- **WHEN** a mocked Confluence page has destination edits or an existing source mapping
- **THEN** the established conflict/version policy and mapping are retained; no real service or credentials are used by the fixture.

### Requirement: Navigation and diagram compatibility

Exports SHALL preserve existing links and diagrams or explicitly report unsupported navigation.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** Ordinary Markdown links, existing section/ADR paths and supported native/Mermaid source contracts SHALL remain useful. External targets unable to implement qualified Explorer routes or interactive diagrams SHALL expose a readable canonical reference and explicit interaction limitation. Generated backlinks SHALL remain derived output. Upgrade results SHALL be interpreted according to actual supported operations; no authored move may be invented from a configuration-only migration.

#### Scenario: Explorer route outside browser reader
- **WHEN** a source references an Explorer artifact route in an external projection
- **THEN** the target provides qualified identity/source navigation where supported and labels unsupported desktop interaction.

#### Scenario: Upgrade fixture
- **WHEN** the supported upgrade changes configuration without moving authored files
- **THEN** existing ADR/diagram/source links remain unchanged; an unsupported localized or out-of-section mapping is an explicit conflict or limitation.

### Requirement: Standalone optional product observations

Exports SHALL preserve standalone and product authority.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** Export SHALL work without ProductShape. Product bodies SHALL NOT be expanded or copied as replacement definitions. Optional product checks SHALL use the shared public provider only when explicitly selected; adapter absence or unsupported navigation SHALL remain visible. Native and product states SHALL retain their separate vocabularies and causes.

#### Scenario: Provider absent
- **WHEN** product references exist but ProductShape is absent or checking was not requested
- **THEN** source references remain readable and unsupported or unchecked observations are labelled without subprocess, installation or fabricated current state.

#### Scenario: Provider selected
- **WHEN** an explicitly selected qualified provider reports a stale or unresolved citation
- **THEN** the export retains that observation and canonical product reference without copying the requirement body.

### Requirement: Coherent source observations and compatibility evidence

Exports SHALL bind coherent observations and prove compatibility through actual fixture evidence.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->

#### Scenario: Complete projection guarantees
- **WHEN** this adapter projects selected repository documentation
- **THEN** The export projection SHALL bind source selection, selected bytes and reported observations to one coherent graph snapshot. Observed source change SHALL retry the whole projection once, then return SOURCE_CHANGED without a successful complete-export claim. Fixtures SHALL verify actual bytes, scope, mapping and limitations across legacy, mixed and typed sources; a zero-citation export SHALL NOT count as citation verification.

#### Scenario: Changed source during projection
- **WHEN** a selected source changes after graph selection
- **THEN** the operation retries once against a fresh snapshot or returns SOURCE_CHANGED; stale observations are not presented as current complete output.

#### Scenario: Fixture matrix
- **WHEN** local Obsidian and mocked Confluence exports consume current, stale and unavailable native/product examples
- **THEN** assertions verify nonempty reference coverage, canonical mappings, unchanged repository bytes and preserved destination edits; unsupported cells remain explicit.
