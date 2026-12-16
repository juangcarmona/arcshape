<!-- pdac-scope: cited -->

# Spec Delta

## Purpose

Provides one deterministic, source-grounded graph and disposable lookup index for architecture discovery, validation, review, and publication consumers.

## ADDED Requirements

### Requirement: Shared source inventory

ArcShape MUST derive one normalized, deterministic inventory from configured roots, effective exclusions, and repository-contained paths, and expose its coverage to graph and publication consumers. Git status and ignore rules MUST NOT exclude an in-scope authored source unless the effective declared exclusions do so.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Consistent inventory coverage

- **WHEN** graph compilation and reader/export selection use the same configured scope
- **THEN** they receive the same classified source units or report the typed units they cannot render

#### Scenario: Unsafe source path

- **WHEN** a configured or discovered source escapes the declared roots through traversal or a symlink
- **THEN** ArcShape reports the unsafe path and does not follow it outside the source scope

#### Scenario: Ignored and untracked sources remain in scope

- **WHEN** an authored source is inside the effective configured roots but Git marks it ignored or untracked
- **THEN** ArcShape includes and fingerprints it unless an effective declared exclusion selects it out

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

#### Scenario: Runtime interfaces and connection steps use distinct fields

- **WHEN** a runtime scenario declares `uses-interfaces` and a step declares `steps[].relationship`
- **THEN** `uses-interfaces` resolves to interface identities and each `steps[].relationship` resolves to a connection (`LINK`) identity with its source field recorded

#### Scenario: Cycles follow relation meaning

- **WHEN** the graph contains a composition cycle and a separate valid runtime call cycle
- **THEN** the composition cycle is diagnosed and the runtime cycle remains representable

#### Scenario: Global applicability stays scoped

- **WHEN** a rule applies globally or applicability is absent
- **THEN** the graph represents one scoped global rule or explicit unknown applicability without expanding all artifacts into synthetic edges

#### Scenario: Endpoint inverse reasons

- **WHEN** a connection declares source/destination elements and optional endpoint interfaces
- **THEN** the shared graph derives the documented `connections` reverse edges from those exact targets to the connection, retaining each authored field, endpoint and source line without inferring interface delegation

#### Scenario: Product binding remains visible without provider access

- **WHEN** a context artifact declares a valid `product-ref` and the optional provider is absent or not requested
- **THEN** the shared graph and native context preserve that qualified external relationship and its source location; checking remains unavailable or unrequested, with no copied product body, external-owned inverse or inferred approval

<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

#### Scenario: Complete relationships invalidate older projections

- **WHEN** a cache was produced by a compiler that omitted declared endpoint inverses or product binding edges
- **THEN** the updated compiler rejects that cache as its current projection and rebuilds in memory for read-only callers or reports an explicit failure without writing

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

ArcShape MUST provide an explicit `index` build for derived metadata, relation, and citation lookup data and a strictly read-only `index --check`; read-only operations MUST NOT write managed state.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Explicit index construction

- **WHEN** a maintainer runs the index operation
- **THEN** ArcShape writes only declared disposable cache paths and may create a cache-local ignore file without changing repository ignore policy

#### Scenario: Compact version-2 cache serialization

- **WHEN** ArcShape writes the existing version-2 index envelope
- **THEN** it uses compact JSON followed by one LF, preserving the envelope fields and order, graph and citation-reference digests, and all parsed values without changing public graph or query output

#### Scenario: Existing pretty version-2 cache remains readable

- **WHEN** a valid version-2 cache uses the prior pretty-printed JSON representation
- **THEN** `index --check` and cached read-only queries accept it without rewriting its bytes

#### Scenario: Read-only cache miss

- **WHEN** a read-only operation finds the index absent or unusable
- **THEN** it rebuilds in memory or returns an explicit failure without writing the cache

#### Scenario: Index check has no side effects

- **WHEN** a maintainer runs `index --check` with a missing, corrupt, stale, or current cache and with or without a cache-local `.gitignore`
- **THEN** ArcShape reports the cache state without creating, changing, or deleting any cache file or ignore file

#### Scenario: Located citation lookup remains derived data

- **WHEN** an explicit index is built from architecture and consumer Markdown
- **THEN** its versioned lookup records every covered source and each live native citation's source-bound identity, original position and syntax state without copying narrative bodies or treating syntax as pin freshness or approval

#### Scenario: Incomplete citation lookup cache

- **WHEN** disposable lookup metadata is missing, incompatible, corrupt or inconsistent with the observed source inventory
- **THEN** read-only operations reject that cache and rebuild in memory or report an explicit failure without repairing it or invoking ProductShape

### Requirement: Content-bound freshness

ArcShape MUST bind graph freshness to source bytes, normalized scope, relevant configuration and inventory, and admitted contract and compiler versions; observed source changes MUST never be reported current.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Same-size edit with restored timestamp

- **WHEN** a classified source changes without changing its size and its timestamp is restored
- **THEN** the next freshness check detects the content change or rebuilds from the actual current bytes

#### Scenario: Inventory or cache changes

- **WHEN** a source is added, removed, or reclassified, or the cache is corrupt or deleted
- **THEN** ArcShape rebuilds from current inputs in memory or reports that no fresh snapshot is available

#### Scenario: Ignored and untracked source changes invalidate freshness

- **WHEN** an in-scope ignored or untracked source is added, changed, or removed
- **THEN** the inventory fingerprint changes and a prior cache is not reported current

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

- **WHEN** graph or publication output is requested without a lifecycle selection
- **THEN** it includes artifacts whose authored status is exactly `current` and does not substitute a `proposed` or `superseded` artifact for a missing current identity

#### Scenario: Explicit lifecycle selection

- **WHEN** a caller requests one or more admitted lifecycle statuses such as `proposed` or `superseded`
- **THEN** the result includes only artifacts with those exact authored statuses, preserves their identities and source provenance, and keeps only relations and global rules owned by the selected artifacts; no status is promoted or inferred

#### Scenario: Overlay output identifies proposal provenance

- **WHEN** a caller explicitly requests a guarded proposal overlay
- **THEN** its separate graph identifies proposed sources and diagnostics, while the unmodified current graph remains available and unchanged
