<!-- pdac-scope: cited -->

# Spec Delta

## Purpose

Explain bounded architecture change reach from declared relationships and citation consumers while preserving before-state evidence and exposing incomplete source, history and provider coverage.

## ADDED Requirements

### Requirement: Explain declared structural reach

The CLI SHALL expose `impact --id` with explicit direction, typed relation filtering, depth and text/JSON, explaining each review candidate with located relation paths.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Typed interface reach

- **WHEN** an interface change is queried
- **THEN** declared scenario, concept, decision, quality, risk and consumer paths are reported with relation types and source locations
- **AND** logical composition, runtime, interface implementation and deployment meanings remain distinct

#### Scenario: Review candidate is not semantic proof

- **WHEN** structural reach is reported
- **THEN** the report labels candidates for review and states source/consumer/provider scope; absence of a path is not proof of no impact

### Requirement: Bounded deterministic paths

Impact SHALL share bounded query/output conventions, terminate on cycles, preserve bounded meaningful alternatives and report traversal, filtering and output omissions.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

#### Scenario: Cycle and limits

- **WHEN** a legitimate runtime cycle or large graph is traversed
- **THEN** deterministic visited-node/path limits terminate expansion, retain typed reasons and expose hidden/filtered/unsearched scope rather than claiming completeness

#### Scenario: Serialized budget

- **WHEN** default interactive output exceeds 16 KiB UTF-8
- **THEN** whole report units, diagnostics and continuation information obey the total bound with explicit omissions; cursors bind source snapshots and normalized query

#### Scenario: Decision-purpose performance

- **WHEN** the accepted S/L decision-impact workload runs at depth at most two and at most 500 expanded identities
- **THEN** qualified fresh-process measurements use the epic protocol and 500/1000 ms targets; diagnostic single runs cannot qualify it

### Requirement: Explicit revision comparison

An explicit `--against <revision>` SHALL compare the working or proposed state with that revision, separating added, modified, moved and removed identities from changed declared relationships.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

#### Scenario: Stable identity move

- **WHEN** an unchanged artifact moves and a deployment assignment separately changes
- **THEN** the move retains identity/content equality and the deployment change is not reported as composition change

#### Scenario: Content and relation changes

- **WHEN** body, metadata or relationship fields change
- **THEN** the report preserves distinct content, field and edge changes with before/after provenance; whole-file pin drift remains separate

### Requirement: Before-state dependencies survive deletion

Revision and proposal impact SHALL preserve prior graph paths and consumer references for deleted targets or edges, with their original source provenance.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Delete cited interface

- **WHEN** IF-RESERVE is removed relative to an available base
- **THEN** prior dependants and cited consumers remain visible even if current references are invalid; before-state observations are not presented as current

#### Scenario: Removed edge

- **WHEN** a declared relationship disappears
- **THEN** its prior located explanation remains available independently of after-state reach

### Requirement: Read historical scope from objects

Historical comparison SHALL read Git objects without modifying repository state, apply that revision's configuration and a documented supported contract adapter, and never execute historical tools or auto-fetch.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

#### Scenario: Historical roots differ

- **WHEN** an available base declares different architecture/consumer roots or exclusions
- **THEN** its graph and citation population use those historical settings rather than current settings

#### Scenario: Unavailable or unsupported history

- **WHEN** a required object, supported Git read mode or contract adapter is unavailable
- **THEN** the requested comparison is explicitly unavailable with exit 1; any current-only result is separately labeled

#### Scenario: No history execution or checkout

- **WHEN** historical blobs contain executable tools, symlink entries, Git filters or package manifests
- **THEN** no historical code/filter/install/checkout/fetch executes; unsupported path semantics are reported, not silently omitted

### Requirement: Guarded proposal analysis

Impact SHALL use the shared virtual proposal/removal guards and keep current, historical and proposed states explicit without incorporating proposed files into current architecture.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

#### Scenario: Uncommitted replacement or removal

- **WHEN** --proposal or repeatable --remove selects a guarded change
- **THEN** current/proposed paths and motivating/current decisions are compared without changing HEAD, index or working files

#### Scenario: Invalid or stale proposal still explains available paths

- **WHEN** replacement/removal base guards fail, an addition collides or proposed relationships are invalid
- **THEN** the operation returns non-success and diagnostics while retaining safely available base/proposal explanations; an empty/partial result cannot be labeled clean

#### Scenario: Manual incorporation guidance

- **WHEN** a maintainer elects to incorporate a reviewed proposal
- **THEN** documented guidance requires immediate base revalidation and deliberate review of proposal-only metadata/lifecycle; the CLI neither promotes nor refreshes guards

### Requirement: Independent coverage and citation states

Impact SHALL distinguish typed/untyped architecture, consumer/provider visibility, traversal omissions and citation drift, retaining shared native citation outcomes and navigation/lifecycle distinctions.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Unknown narrative and partial consumers

- **WHEN** legacy narrative or a partial consumer root is present
- **THEN** unknown/unclassified scope is visible independently of traversed typed paths and consumer counts; ordinary Markdown links do not become semantic edges

#### Scenario: Stale or unavailable pins

- **WHEN** a reached consumer has a stale, missing, malformed, unsupported or unavailable pin
- **THEN** the shared outcome is preserved separately from structural reach and signature approval is never implied

### Requirement: Snapshot-consistent read-only results

Impact SHALL verify the complete current source snapshot and selected bytes before returning, retry one observed source change and fail a repeated change without repository writes.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Observed concurrent change

- **WHEN** current source changes during historical loading, selected reads or final checking
- **THEN** the complete operation retries once and returns only a consistent observed result or SOURCE_CHANGED after repeated drift

#### Scenario: Dirty shallow and non-Git inputs

- **WHEN** current-only or unavailable-history queries run with dirty/hidden/ignored/untracked data
- **THEN** authored files, HEAD, index, config, cache, checkpoints and refs remain unchanged; non-Git current-only reach still works

### Requirement: Optional product paths preserve authority

Impact SHALL work without ProductShape and load optional product observations only on explicit request through the shared public adapter, preserving product authority and availability limits.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Standalone default

- **WHEN** native impact runs with ProductShape absent or installed but not requested
- **THEN** no product subprocess, installation, network access or copied product model is needed

#### Scenario: Historical versus current provider

- **WHEN** optional current product observations are available during a historical comparison
- **THEN** current-provider provenance is explicit and cannot certify historical product state; unavailable requested history remains unavailable

### Requirement: Distinct invocation and comparison outcomes

Impact SHALL return exit 0 for a valid requested bounded report, exit 1 for unusable/unknown inputs or failed requested comparison/guards, and exit 2 for invalid invocation.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Bounded success is qualified

- **WHEN** valid traversal is intentionally bounded
- **THEN** exit 0 carries explicit incomplete/omission coverage without semantic-completeness approval

#### Scenario: Requested comparison fails

- **WHEN** history is missing, a graph is invalid, an identity exists in neither selected state or proposal guards fail
- **THEN** exit 1 preserves actionable available partial evidence; comparison failure cannot be hidden behind a successful current-only subquery
