# Spec Delta

<!-- pdac-scope: cited -->

## Purpose

Supports metadata-first architecture discovery and explicit bounded detail/context retrieval, exposing scope, source provenance and remaining decision uncertainty through ordinary text and JSON commands.

## ADDED Requirements

### Requirement: Traversal coverage reports observed work

Bounded graph and context results MUST report distinct visited identities and maximum discovered depth from actual traversal, separately from selection and other coverage counts.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

#### Scenario: Traversal coverage precedes filters and pagination

- **WHEN** a bounded graph or context traversal discovers existing qualified identities that are later filtered, paginated, or omitted by the serialized byte budget
- **THEN** `coverage.traversal.distinctVisitedIdentities` counts the distinct visited identities including roots, and `maximumDiscoveredDepth` reports the greatest discovered BFS depth with roots at depth zero; cycles do not increase the count

#### Scenario: Decision coverage observes complete closure

- **WHEN** a decision-purpose context is requested with an ordinary depth smaller than its declared applicability and ancestry closure
- **THEN** decision selection and traversal remain complete under the existing profile, observed depth is not inferred from the requested depth or returned page, encountered existing identities are counted even when not expanded, and selected compact global rules are counted separately from graph-wide uncertainty scans

### Requirement: Discovery returns metadata before narrative

Discovery MUST return descriptive metadata and bounded relation summaries without serializing artifact bodies or unrelated narrative.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Metadata-only page

- **WHEN** a caller lists the canonical fixture with an unrelated artifact
- **THEN** the page exposes identities, kinds, titles, summaries, sections, tags, lifecycle, source and searched roots, with no bodies and at most twenty items by default

#### Scenario: Metadata substring search

- **WHEN** a caller supplies --search
- **THEN** matching is case-insensitive substring search of title, summary and tags only, with qualified-ID ordering and no narrative/semantic search

#### Scenario: Repeatable filters

- **WHEN** a caller repeats type, section, tag or status filters
- **THEN** values within one field are alternatives and different fields combine conjunctively, with deterministic results

### Requirement: Authored-view queries preserve an explicit reading boundary

Graph and ordinary context MAY select one authored view using --view. Selection
MUST reuse current identities/membership and retain byte bounds, freshness and
provenance without inferring software levels or decision completeness.

#### Scenario: Focused metadata and selected detail

- **WHEN** a caller queries Orders in the shop checkout view
- **THEN** graph returns only reachable explicit members without bodies, while context reads only its selected bounded member bodies
- **AND** coverage identifies the view/profile and encountered excluded paths; items carry their original membership source/field/line

#### Scenario: Boundary relationships retain authored identity

- **WHEN** a scoped query encounters a declared fact and its inverse graph arc outside the selected view
- **THEN** raw graph observations remain explicitly named and the architectural relationship counter counts that located authored fact once
- **AND** view-owned membership/profile facts do not inflate the architectural relationship count, while distinct endpoint fields and repeated scenario steps retain their identity

#### Scenario: Accepted budget is smaller than the required response

- **WHEN** a view query accepts --max-bytes 1024 but cannot fit a complete response
- **THEN** it returns a bounded BUDGET_TOO_SMALL diagnostic with the required minimum and can be retried with that budget without clipping a unit

#### Scenario: Unavailable or incompatible selection

- **WHEN** the view is missing, filtered, the wrong kind or does not include the focus
- **THEN** a named failure replaces any widening or empty success
- **AND** combining the view boundary with decision-purpose closure or bulk export is rejected as an incompatible invocation

#### Scenario: Continuation and standalone compatibility

- **WHEN** a caller paginates a legacy profileless view or changes the selected view while reusing a cursor
- **THEN** the former retains source-bound whole-unit omissions and the latter is rejected
- **AND** text/JSON budgets, selected-source verification and standalone read-only behavior remain intact

### Requirement: Metadata handles expose captured snapshots

Metadata handles MUST expose detached metadata from one loaded graph only after final verification. Results MUST identify captured data as `snapshot-as-of` and MUST NOT imply current freshness.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

#### Scenario: An opened handle remains truthfully bound to its validated snapshot

- **WHEN** a caller opens a metadata snapshot, changes an architecture source, then looks up an identity on the old handle
- **THEN** the old handle returns its immutable metadata as `snapshot-as-of` the captured identity, while a newly opened handle either returns the newly validated source snapshot or fails explicitly

### Requirement: Default queries retain verified-before-emission behavior

Default CLI queries MUST retain verified-before-emission freshness and MUST NOT adopt snapshot-as-of lookup semantics.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Existing query behavior

- **WHEN** a caller uses an existing default CLI architecture query
- **THEN** its result is emitted only after the existing freshness verification

### Requirement: In-process metadata lookup is bounded and body-free

Lookup MUST validate the qualified identity and return metadata without artifact bodies in a complete UTF-8 envelope, defaulting to 16384 bytes. Metadata is a whole unit; an omission or minimum-budget error is explicit.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Metadata lookup is bounded and body-free

- **WHEN** a caller requests metadata with the default or explicit byte bound
- **THEN** the complete serialized UTF-8 envelope fits, the selected metadata unit is whole or explicitly omitted, and no artifact body or implicit refresh is returned

### Requirement: Metadata handles expose only finally verified graphs

Opening MUST expose a handle only after its exact loaded graph is verified. A final-verification `SOURCE_CHANGED` retries the whole open once; other failures are returned without retry.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

#### Scenario: Final verification race discards prepared metadata

- **WHEN** source identity changes between loading/preparing a handle and its final verification
- **THEN** the entire open is retried once only for `SOURCE_CHANGED`; failed prepared metadata is discarded, other diagnostic failures are returned without retry, and no unverified handle is exposed

### Requirement: Explicit context follows typed paths

Selected detail and context MUST use explicit identities, relation filters, direction and depth, returning whole selected bodies with source and inclusion paths.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

#### Scenario: Root-only query

- **WHEN** a caller requests depth zero
- **THEN** only requested roots are selected

#### Scenario: Deployment and interface routes

- **WHEN** a caller follows declared deployment relations or the interface scenario/concept/decision/quality/risk route
- **THEN** the expected sources appear with paths while unrelated bodies remain absent

#### Scenario: Cycles and qualified identity

- **WHEN** a traversal encounters a legitimate call cycle or equal-looking provider-qualified IDs
- **THEN** visited identities terminate traversal and provider identities remain distinct

### Requirement: Serialized budgets preserve complete units

Interactive results MUST obey their total serialized UTF-8 byte limit and report whole-unit omissions with bounded counts/reasons and snapshot-bound continuation.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Default envelope and oversized body

- **WHEN** an interactive metadata/detail/context/graph result contains large UTF-8 fields or a body that cannot fit
- **THEN** the complete text or JSON result including provenance, diagnostics, omissions and cursor fits 16384 bytes by default, without clipping bodies or producing invalid UTF-8/JSON

#### Scenario: Explicit bound

- **WHEN** a caller sets --max-bytes to an integer of at least 1024
- **THEN** the requested total byte limit takes precedence over the twenty-item default; an envelope that cannot fit reports BUDGET_TOO_SMALL with the required minimum

#### Scenario: Explicit bulk graph export

- **WHEN** a caller explicitly requests graph --bulk --format json
- **THEN** the complete scoped metadata graph is emitted outside the interactive byte ceiling, without artifact bodies or repository writes

#### Scenario: Continuation freshness

- **WHEN** a caller resumes with a different snapshot, filter or ordering
- **THEN** continuation is rejected explicitly instead of combining result revisions

### Requirement: Decision context exposes incomplete coverage

The decision profile MUST select declared applicable current sources and conservatively expose unknown applicability and relevant unclassified narrative.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Applicable current and historical decisions

- **WHEN** a decision-purpose query selects an interface and its declared ancestry
- **THEN** applicable current decisions, constraints, concepts, quality and risks have typed reasons; requested proposed/superseded records stay explicitly distinct

#### Scenario: Legacy uncertainty

- **WHEN** legacy constraint, strategy, concept, decision, quality or risk narrative lacks classification or applicability
- **THEN** bounded unknownApplicability and unclassifiedSources counts/stubs/cursors are returned, pure indexes are distinguished and reviewComplete remains false

#### Scenario: Acknowledgement is separate

- **WHEN** the caller acknowledges an uncertainty warning or filters out a required current source
- **THEN** acknowledgement is recorded separately and cannot make incomplete evidence or coverage reviewComplete

### Requirement: Evidence freshness is checked independently

Selected decision evidence MUST distinguish reviewed raw-byte pins from unverified paths, without treating index freshness as evidence freshness or refreshing pins.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Selected evidence changes

- **WHEN** an applicable selected source has a current architecture digest but its pinned evidence file changes
- **THEN** evidence reports changed and reviewComplete is false

#### Scenario: Evidence states

- **WHEN** selected evidence is current-by-pin, missing, unpinned or unavailable
- **THEN** the actual evidence status is reported; missing, changed, unavailable or unverified required evidence keeps reviewComplete false

#### Scenario: Required detail omitted

- **WHEN** a required applicable current source does not fit the result byte limit
- **THEN** it is reported as omitted and reviewComplete remains false

### Requirement: Read-only results use observed source-consistent snapshots

Queries MUST recheck selected returned source bytes before output, use the shared bounded race protocol and never persist generated repository state.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Observed concurrent change

- **WHEN** a selected source changes during retrieval or final verification
- **THEN** the entire operation retries once and then reports SOURCE_CHANGED if changes continue, without mixing observed revisions

#### Scenario: Missing or stale cache

- **WHEN** a query encounters missing, stale or corrupt derived cache
- **THEN** it rebuilds in memory or reports failure without creating or changing cache, ignore, checkpoint, source or consumer files

### Requirement: Native queries remain standalone

Native queries MUST avoid implicit product-provider invocation, installation or body expansion and MUST preserve product authority when expansion is explicitly requested.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Absent or installed provider

- **WHEN** a caller makes the same default native query with ProductShape absent and installed
- **THEN** no provider subprocess or network/installation is triggered; explicit unresolved external stubs remain honest

#### Scenario: Explicit provider expansion boundary

- **WHEN** a caller requests product expansion before a qualified provider is available
- **THEN** the result reports unavailable/unsupported honestly without copied product definitions

### Requirement: Command outcomes are actionable

The CLI MUST publish exact help and stable text/JSON outcomes for discovery, detail, graph and context commands, without claiming semantic approval.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Bounded success

- **WHEN** a valid query has explicit omissions
- **THEN** exit zero preserves the omissions and reviewComplete state

#### Scenario: Invalid invocation or unusable inputs

- **WHEN** a caller supplies invalid flags/values, an unknown identity, stale continuation or an unusable source graph
- **THEN** syntax errors exit two; source/identity/snapshot failures exit one with an actionable diagnostic, never an empty unqualified success

### Requirement: Latency claims use qualified end-to-end workloads

Query timing evidence MUST include fresh-process startup, actual source-content freshness and final serialization on the declared reference datasets and environment.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

#### Scenario: Binding query measurements

- **WHEN** the exact candidate runs S/L discovery, show and bounded context after five warm-ups in one hundred separate processes
- **THEN** raw samples, median/p95/max, input/output bytes, exact environment and cache/freshness states are reported against 250ms/S and 750ms/L p95 targets

#### Scenario: Decision and secondary measurements

- **WHEN** the candidate measures depth-at-most-two decision queries visiting at most five hundred candidates
- **THEN** 500ms/S and 1000ms/L p95 is reported separately from secondary in-process 10ms/S and 25ms/L; no in-process result replaces spawned CLI evidence

#### Scenario: Lightweight dispatch

- **WHEN** a fresh-index native query starts
- **THEN** publication/browser dependencies such as jsdom, DOMPurify, Mermaid rendering and Puppeteer are not loaded; legitimate explicit compilation parsing remains supported
