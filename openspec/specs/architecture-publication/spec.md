<!-- pdac-scope: cited -->

# Architecture Publication Specification

## Purpose

Present canonical architecture documentation through shared source-safe publication units, reproducible graph metadata and compatible offline reader routes.

## Requirements

### Requirement: Published metadata derives from the admitted graph
Publication MUST project the shared graph into a versioned dataset retaining selected qualified IDs, typed relations, lifecycle, source provenance and coverage.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Canonical graph parity
- **WHEN** F-CORE is published
- **THEN** the dataset retains every selected qualified identity and authored/derived relation with source provenance, and documented presentation fields do not change graph meaning

#### Scenario: Legacy and diagram coexistence
- **WHEN** legacy narrative and native or Mermaid diagrams are present
- **THEN** they MUST remain readable and linked without inventing typed identities or importing topology from diagram coordinates

#### Scenario: Invalid graph is explicit
- **WHEN** the graph has invalid identities, relationships or unsupported units
- **THEN** the build MUST report located diagnostics and never publishes an apparently complete clean graph

### Requirement: Narrative and artifact routes share source units
Narrative and artifact routes MUST share allowed source units. Folder overview MUST load metadata before bodies; self-contained output MUST retain readable list/detail routes.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Shared detail source
- **WHEN** a reader follows a typed artifact from a narrative page or Explorer
- **THEN** both routes resolve the same publication unit and source digest without separately authored definitions

#### Scenario: Metadata-first large overview
- **WHEN** F-PERF-L folder output opens before any detail selection
- **THEN** all body representations MUST be counted in publication evidence; no complete body corpus is embedded in the overview metadata or loaded automatically, and selecting one unit loads only its required body resources

#### Scenario: Complete publication accounting
- **WHEN** the same body also has a compatibility representation
- **THEN** the build evidence identifies that representation and counts its bytes and duplication instead of reporting only Explorer requests

### Requirement: Stable routes survive source moves and hosting bases
Qualified artifact routes MUST be independent of filenames and hosting bases, preserve existing reader routes and resolve only allowlisted units.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Moved unchanged source
- **WHEN** IF-RESERVE moves unchanged and the site is rebuilt
- **THEN** its artifact route still resolves the same identity and current source mapping

#### Scenario: File and non-root static routes
- **WHEN** folder output opens by local file and under /preview/docs/
- **THEN** artifact, narrative and diagram links resolve through the generated base and stable IDs, including encoded IDs and browser history

#### Scenario: Untrusted route
- **WHEN** a fragment requests an unknown identity, traversal path or script-like value
- **THEN** the view reports a missing route without loading an unlisted resource or executing authored content

### Requirement: Publication uses the allowed source snapshot
Publication MUST use shared scope and lifecycle selection, exclude unintended bodies, expose unsupported coverage and detect observed source changes.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Excluded consumers and proposals
- **WHEN** excluded/private consumers, cache and proposal artifacts exist
- **THEN** their bodies and unexpected source resources MUST be absent from every generated representation

#### Scenario: Explicit lifecycle publication
- **WHEN** site build omits --status or explicitly repeats --status with admitted states
- **THEN** omission MUST publish current only; explicit values MUST select exactly the requested states with authored labels, invalid values MUST fail invocation, and the manifest MUST disclose included states

#### Scenario: Shared roots and partial profiles
- **WHEN** an adopter declares custom architecture roots and a partial section profile
- **THEN** publication uses the same discovered allowed units and coverage contract, without requiring twelve section folders

#### Scenario: Changes during publication
- **WHEN** selected bytes or effective source inventory change during build
- **THEN** the shared snapshot check MUST retry once then report SOURCE_CHANGED if change persists and existing valid publication is preserved

### Requirement: Build observations are content-bound and reproducible
Canonical output MUST be content-bound and reproducible. Citation/provider states MUST be labelled as build observations, never live verification or approval.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Repeatable outputs
- **WHEN** unchanged inputs are built twice
- **THEN** canonical files and manifests MUST be byte-identical and no wall-clock timestamp changes their identity

#### Scenario: Dirty source provenance
- **WHEN** an uncommitted in-scope body changes with the same Git HEAD
- **THEN** the build source identity changes and the result does not claim the old revision proves freshness

#### Scenario: As-of citation observations
- **WHEN** the repository changes after publication
- **THEN** the site still identifies its recorded build and observed citation state without suggesting a live filesystem or provider check

### Requirement: Local resources obey the exact supported CSP
Declared modes MUST work under their emitted CSP in Chromium and Firefox by file and static hosting, using safe rendering and local allowlisted runtime resources.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Required engine and mode matrix
- **WHEN** the generated folder and self-contained output open by file and static hosting in Chromium and Firefox
- **THEN** declared routes and capabilities MUST work under the exact emitted CSP without external runtime requests, backend, CDN, network fallback, unsafe-inline script, eval or script-policy errors; browser versions are recorded

#### Scenario: Hostile source content
- **WHEN** Markdown includes script-like tags, comment terminators, quotes and unsafe URLs
- **THEN** generated script/data contexts remain safely encoded, rendered content is sanitized, and unrelated files are not included

#### Scenario: Missing local detail
- **WHEN** an allowed detail resource fails to load
- **THEN** selection remains identified and the reader receives a retryable failure without a fabricated body or network fallback

### Requirement: Existing build interfaces and publication ownership remain compatible
Existing build modes, defaults, source/diagram behavior and guarded publication MUST remain compatible. Builds MUST preserve authored files and unrelated output ownership.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Compatible build modes
- **WHEN** an adopter runs the existing site build --format interactive --out directory or --format snapshot --out file
- **THEN** the intended output is produced with its documented capability split and unchanged authored inputs

#### Scenario: Owned publication failure
- **WHEN** building or replacing a site fails after staging
- **THEN** the previously valid publication and unrelated adopter files remain protected by the established publication safeguards

#### Scenario: Readable fallback
- **WHEN** self-contained output opens locally with existing supported narrative and diagram content
- **THEN** artifact/list/detail and existing static diagram representations remain readable without claiming the folder full Explorer interaction

### Requirement: Optional product status does not duplicate authority
Standalone builds MUST need no provider invocation. Explicit product references MUST retain qualified identity and real availability without copied fallback definitions.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Standalone build
- **WHEN** ProductShape is absent or not explicitly requested
- **THEN** native architecture metadata and reader resources build without installing, importing or spawning it

#### Scenario: Product observation failure
- **WHEN** an explicitly requested provider is absent, unsupported or unavailable
- **THEN** the published status records the real outcome and original diagnostics without substituting copied intent or a verified label

### Requirement: Preserve diagram origin through contextual exploration

A bound figure SHALL open its authored-view Explorer scope. Return and history SHALL restore its originating diagram and selection.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Real section to scoped Explorer and back

- **WHEN** a reader opens BLK-CLI from the bound section05 container diagram and then returns
- **THEN** the Explorer uses VIEW-CLI-CONTAINERS and the original figure is selected and reachable again

#### Scenario: Static base and local folder

- **WHEN** the same journey runs under a non-root static base or local folder URL
- **THEN** navigation uses only the generated local allowed resources without an external runtime or provider request

### Requirement: Published view profiles remain body-free and lifecycle-safe

Publication SHALL project declared profile references from the shared graph without preloading their bodies. Unpublished ancestors or related views SHALL remain explicitly unavailable and SHALL NOT widen scope.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Profile projection parity

- **WHEN** the same source graph is queried and published
- **THEN** profile scope, parent, related IDs and authored provenance agree while profile metadata contains no narrative body corpus

#### Scenario: Hidden navigation target

- **WHEN** a valid parent or related view is outside the publication's lifecycle selection
- **THEN** navigation exposes its unavailable state without fetching excluded units, silently skipping levels or replacing the selected view with the global graph

### Requirement: Section filters explain their scope and counts

The Explorer SHALL name section filters, label artifact counts and provide a distinct route to arc42 documentation.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Reader narrows a map by section

- **WHEN** a reader opens the global Explorer and selects a section tile
- **THEN** the tile names the section, identifies its artifact count and indicates filter state; clearing it restores the prior scope without claiming narrative navigation

### Requirement: Inspecting a visible entity preserves the current map

Visible-node inspection SHALL preserve map membership, positions, camera and scroll. Re-anchoring SHALL be explicit.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Reader compares two visible nodes

- **WHEN** a reader selects one rendered entity and then another rendered entity without changing scope, filters or layout
- **THEN** the visible IDs and world positions remain stable, details and highlighting update, and the camera and scroll remain stable for an already visible target

#### Scenario: Reader deliberately explores another neighborhood

- **WHEN** the reader activates the explicit neighborhood action for the selected entity
- **THEN** the map may change its anchor, reports bounded hidden counts and retains the selected canonical identity and history

### Requirement: Workspace reveals actionable detail as needed

The Explorer SHALL fit initial nodes, reveal useful details on selection and keep secondary controls accessible on demand.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: First visit and inspection

- **WHEN** an architect opens the metadata Explorer at 1440x900 or 1920x1080
- **THEN** named actions explain inspection and filtering, displayed nodes are pointer-reachable, and no empty details rail reserves space

#### Scenario: Deeper evidence and accessible navigation

- **WHEN** the architect selects an entity and opens secondary controls with keyboard or pointer
- **THEN** source/evidence states remain truthful and accessible, explicit C4 navigation and return to the originating diagram remain available, and local-file/non-root hosting and appearance/history continue to work
