# architecture-citations Specification

<!-- pdac-scope: cited -->

## Purpose

Makes reviewed architecture versions traceable from Markdown consumers through explicit native pins and read-only, independently interpretable drift results.

## Requirements

### Requirement: Recognize live architecture comment markers

The system SHALL evaluate native architecture citations only in actual Markdown HTML comment nodes, excluding fenced, indented, inline-code and escaped examples. Malformed live markers SHALL remain visible diagnostics.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->

#### Scenario: Live and literal examples

- **WHEN** a consumer mixes a live marker, fenced and inline examples, escaped text, a comment inside a blockquote and malformed live marker syntax
- **THEN** only actual comment nodes are evaluated, with exact consumer path and line/column; the malformed live marker is reported rather than silently ignored

### Requirement: Publish an independent versioned grammar

The system SHALL publish its own whole-artifact `arcshape:cite` grammar with explicit stable target identity and content pin. It SHALL preserve the PDaC grammar and the admitted whole-file digest contract.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->

#### Scenario: Canonical creation

- **WHEN** a valid architecture target is selected for citation creation
- **THEN** the result includes a readable navigation link and an explicit arcshape marker using its stable ID and sha256-v1 digest

#### Scenario: Unsupported contract

- **WHEN** a live marker requests an unknown digest algorithm/version
- **THEN** verification reports unsupported and never current

### Requirement: Create pins without changing files

Creation SHALL emit validated target pins to stdout without file writes.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Explicit reviewed-content creation

- **WHEN** an author requests creation for an existing valid target with a consumer path
- **THEN** stdout contains a consumer-relative readable link and current pin; complete before/after file inventories are identical

#### Scenario: Unknown target

- **WHEN** creation requests an unknown target ID
- **THEN** the command returns a non-success result with an explicit target diagnostic and emits no success pin

### Requirement: Report six distinct verification outcomes

Verification SHALL report each live citation as current, stale, missing, malformed, unsupported or unavailable with its locations, identity, cause and meaningful signatures. Required non-current pins SHALL fail verification.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

#### Scenario: Mixed consumer results

- **WHEN** consumers contain valid, changed, absent, malformed, unsupported and unreadable targets
- **THEN** each citation retains its distinct outcome and cause in deterministic text/JSON results; one successful citation cannot conceal another failure

### Requirement: Resolve stable IDs independently of navigation

Resolution SHALL use stable identity across unchanged target moves. Navigation drift SHALL be reported separately without rewriting sources or links.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

#### Scenario: Move with independent pins

- **WHEN** one unchanged target is moved and two consumers pin different reviewed versions
- **THEN** both resolve the same identity; each reports its own expected versus actual digest and any outdated navigation separately

### Requirement: Validate target encoding before claiming current

Verification SHALL reject invalid UTF-8 target bytes before reporting current, while preserving a valid leading BOM in digest input. The system SHALL hash the entire authored source with the admitted line-ending-only normalization.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: BOM and line endings

- **WHEN** valid BOM/Unicode/frontmatter/body sources use LF, CRLF or lone CR and explicit fixed pins
- **THEN** line-ending-equivalent inputs match the admitted vectors, BOM and other authored bytes remain included

#### Scenario: Invalid bytes

- **WHEN** a target has invalid UTF-8 but a matching pure-byte digest
- **THEN** verification reports unavailable with an invalid-encoding cause and never current

### Requirement: Diagnose pinned citation cycles

Verification SHALL diagnose self-pinned and cyclic pinned architecture citations independently of ordinary topology cycles. It SHALL NOT solve pin cycles by changing hash inputs, ignoring authored marker bytes or repinning files.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->

#### Scenario: Self and cyclic pins

- **WHEN** target artifacts contain a self pin or form a pinned citation cycle
- **THEN** verification identifies participating IDs and source locations and cannot report the cyclic pins as current

#### Scenario: Ordinary runtime cycle

- **WHEN** the architecture graph has a legal call cycle without cyclic content pins
- **THEN** the topology cycle alone produces no pinned-citation failure

### Requirement: Verify configured consumers without writes

Verification SHALL scan configured Markdown consumers beyond architecture roots, preserve all files and reject unsafe paths outside repository scope.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

#### Scenario: Read-only non-architecture consumers

- **WHEN** configured docs and OpenSpec consumers include ignored/untracked files and stale pins
- **THEN** all in-scope Markdown is considered; recursive before/after inventories including ignored/untracked entries remain identical

#### Scenario: Unsafe source path

- **WHEN** a selected consumer or target resolves through an escaping symlink
- **THEN** the operation reports an explicit scoped diagnostic without reading outside the permitted root

### Requirement: Recheck actual source freshness before success

Creation and verification SHALL use the admitted actual-content freshness contract and recheck selected target/consumer bytes before success. A detected concurrent source change SHALL retry the whole operation once, then report SOURCE_CHANGED rather than mixing revisions.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Change during operation

- **WHEN** a target or consumer changes after initial inventory acquisition
- **THEN** the operation retries against a consistent snapshot or fails explicitly after the bounded retry; no stale cached success is emitted

### Requirement: Operate independently of ProductShape

Native citation commands SHALL work without ProductShape, subprocesses or network access. Reusable results SHALL preserve native statuses for downstream consumers.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Standalone packed consumer

- **WHEN** the packed CLI is installed in a fixture with no ProductShape package
- **THEN** native create and verify operate through the shipped architecture contract and do not load a product provider

