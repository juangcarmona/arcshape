<!-- pdac-scope: cited -->

# Spec Delta

## Purpose

Provides one deterministic, source-grounded graph and disposable lookup index for architecture discovery, validation, review, and publication consumers.

## ADDED Requirements

### Requirement: Shared source inventory

ArcShape MUST derive one normalized, deterministic inventory from configured roots, exclusions, and repository-contained paths, and expose its coverage to graph and publication consumers.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Consistent inventory coverage
- **WHEN** graph compilation and reader/export selection use the same configured scope
- **THEN** they receive the same classified source units or report the typed units they cannot render

#### Scenario: Unsafe source path
- **WHEN** a configured or discovered source escapes the declared roots through traversal or a symlink
- **THEN** ArcShape reports the unsafe path and does not follow it outside the source scope

### Requirement: Deterministic scoped graph

ArcShape MUST compile typed Markdown artifacts into a versioned graph with stable qualified identities, source and field locations, lifecycle, scope, authored relations, derived inverse relations, and diagnostics.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Discovery order does not affect output
- **WHEN** the same source bytes are compiled from different discovery orders and repeated runs
- **THEN** canonical graph bytes, identity ordering, and authored and derived relations are identical

#### Scenario: Move preserves identity
- **WHEN** a typed artifact moves without changing its qualified identity
- **THEN** the graph preserves its identity and resolves existing references to it

#### Scenario: Invalid relation is diagnosed
- **WHEN** a typed relation has an unknown target or a target of the wrong kind
- **THEN** the graph retains located diagnostic provenance and is not reported as a complete valid graph

### Requirement: Typed relation semantics

ArcShape MUST preserve distinct composition, interface ownership and implementation, connection endpoint, runtime usage, deployment assignment, and global applicability semantics without duplicating derived relations.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Runtime references declared topology
- **WHEN** a runtime step references an interface or connection
- **THEN** the graph resolves it against declared topology and records the source field

#### Scenario: Cycles follow relation meaning
- **WHEN** the graph contains a composition cycle and a separate valid runtime call cycle
- **THEN** the composition cycle is diagnosed and the runtime cycle remains representable

#### Scenario: Global applicability stays scoped
- **WHEN** a rule applies globally or applicability is absent
- **THEN** the graph represents one scoped global rule or explicit unknown applicability without expanding all artifacts into synthetic edges

### Requirement: Section and narrative compatibility

ArcShape MUST preserve legacy section and untyped narrative behavior while indexing typed supporting artifacts under their declared section without creating duplicate section declarations.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Typed supporting artifact has section metadata
- **WHEN** a typed supporting artifact declares membership in an existing arc42 section
- **THEN** it is indexed under that section and is not treated as a second section declaration

#### Scenario: Legacy narrative remains readable
- **WHEN** a repository contains untyped legacy section documentation
- **THEN** its narrative remains available to existing reader behavior and is visible in inventory coverage

### Requirement: Explicit disposable index lifecycle

ArcShape MUST provide explicit index construction and checking for derived metadata, relation, and citation lookup data; read-only queries MUST NOT write managed state.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Explicit index construction
- **WHEN** a maintainer runs the index operation
- **THEN** ArcShape writes only declared disposable cache paths and may create a cache-local ignore file without changing repository ignore policy

#### Scenario: Read-only cache miss
- **WHEN** a read-only operation finds the index absent or unusable
- **THEN** it rebuilds in memory or returns an explicit failure without writing the cache

### Requirement: Content-bound freshness

ArcShape MUST bind graph freshness to source bytes, normalized scope, relevant configuration and inventory, and admitted contract and compiler versions; observed source changes MUST never be reported current.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Same-size edit with restored timestamp
- **WHEN** a classified source changes without changing its size and its timestamp is restored
- **THEN** the next freshness check detects the content change or rebuilds from the actual current bytes

#### Scenario: Inventory or cache changes
- **WHEN** a source is added, removed, or reclassified, or the cache is corrupt or deleted
- **THEN** ArcShape rebuilds from current inputs in memory or reports that no fresh snapshot is available

#### Scenario: Concurrent edits are observed
- **WHEN** inventory or source bytes change during snapshot construction or before result emission
- **THEN** ArcShape retries the bounded operation and reports `SOURCE_CHANGED` if the change persists

### Requirement: Read-only guarded proposal overlay

ArcShape MUST evaluate complete-file proposals in a separate virtual graph, requiring explicit expected-base identity and digest for replacements and removals and target absence for additions.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Valid replacement stays virtual
- **WHEN** a proposed file replaces an existing identity and its guard matches the current qualified identity and admitted digest contract
- **THEN** the overlay contains the proposed artifact while the current graph and source bytes remain unchanged

#### Scenario: Stale or missing proposal guard
- **WHEN** a replacement or removal omits its guard or its current source digest differs from the expected digest
- **THEN** ArcShape reports a located non-successful diagnostic, including `PROPOSAL_BASE_STALE` for changed content

#### Scenario: Addition collides with existing identity
- **WHEN** an addition targets an identity already present in the selected current graph
- **THEN** the overlay is rejected with a collision diagnostic

### Requirement: Current and proposed graph separation

ArcShape MUST select current, proposed, and superseded artifacts explicitly and MUST NOT silently substitute a proposal for a current artifact in default graph or publication output.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Default output uses current state
- **WHEN** a proposal replaces a current identity and no proposal overlay is requested
- **THEN** graph and publication consumers continue to expose the selected current artifact

#### Scenario: Overlay output identifies proposal provenance
- **WHEN** a caller explicitly requests a guarded proposal overlay
- **THEN** its graph identifies proposed sources and diagnostics separately from current state
