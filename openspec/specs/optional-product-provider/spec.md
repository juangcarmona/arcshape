# optional-product-provider Specification

<!-- pdac-scope: cited -->

## Purpose

Let maintainers resolve and cite an optional ProductShape baseline through qualified public operations while preserving standalone architecture and product authority.

## Requirements

### Requirement: Explicit optional invocation

ArcShape SHALL invoke product discovery or subprocesses only for explicit provider requests. Native default operations SHALL remain usable without ProductShape or hidden installation.
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

#### Scenario: Provider absent or installed during native lookup

- **WHEN** a default native operation runs with the optional provider absent and then installed
- **THEN** no product subprocess, installation, network request or model-body preload occurs in either case

#### Scenario: Explicit references without requested provider access

- **WHEN** a native result contains product references without requested provider access
- **THEN** the references remain visible stubs with unavailable checking and an actionable cause, without copied definitions

### Requirement: Qualified public operation and version boundary

The adapter SHALL use qualified public operations, preserve configured product roots and report unsupported versions or schemas instead of guessing compatibility.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

#### Scenario: Configured root and draft overlay

- **WHEN** the qualified 0.26.0 package resolves an artifact from a non-default product root beside a valid draft Product Change replacing that identity
- **THEN** metadata, explicit content and citation checks use the public baseline; draft-only identities and replacement bodies do not become accepted truth

#### Scenario: Other version or schema

- **WHEN** the installed provider version or returned schema is not qualified
- **THEN** the operation reports unsupported compatibility, its exact version/schema and corrective action; it does not fall back to private modules

### Requirement: Separate availability and reference state

Provider availability SHALL remain separate from citation state. Original statuses and diagnostics SHALL survive projection; exit zero SHALL NOT imply current or verified.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Stale successful process

- **WHEN** public citation verification exits zero with a stale citation
- **THEN** the projected reference remains stale with the original warning, and the adapter does not label the complete report verified

#### Scenario: Tampered or unresolved citation

- **WHEN** the public report contains tampered or unresolved citations
- **THEN** their original statuses and diagnostic codes, locations and causes remain available to the caller independently of process success

### Requirement: Bounded public subprocesses

Provider processes SHALL use literal argument arrays, finite time/byte limits and validated public output. Distinct operational failures SHALL retain their actual causes.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Process failure cases

- **WHEN** the provider times out, exceeds captured output, returns invalid JSON, fails spawning or exits unsuccessfully
- **THEN** the process is bounded and the result identifies the actual failure; no successful or verified fallback is invented

#### Scenario: Arguments on Windows

- **WHEN** the supported operation receives repository paths and identifiers containing spaces or shell metacharacters
- **THEN** the public JavaScript executable is invoked through Node with literal arguments; shell expansion and Windows .cmd execution are unnecessary

### Requirement: Explicit bounded product content expansion

Metadata SHALL be body-free. Selected product content SHALL require explicit expansion and fit the provider limits plus the caller's total interactive envelope.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

#### Scenario: Metadata before content

- **WHEN** a caller explicitly resolves product metadata without requesting expansion
- **THEN** only metadata, identity, source location, lifecycle, content digest and applicable provenance are returned, without unrelated bodies

#### Scenario: Bounded selected expansion

- **WHEN** a caller explicitly expands a selected product identity
- **THEN** the adapter returns the selected public body once with bounded process metadata, counts the complete serialized outcome in the caller's envelope, and reports the minimum required size when the whole selected unit cannot fit without truncation

### Requirement: Baseline provenance without implied approval

Results SHALL identify the public baseline and exact digest when available, without presenting lifecycle, content hashes or local Git revisions as human acceptance.
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Lifecycle alone

- **WHEN** a baseline artifact is active or has a current content digest
- **THEN** the result preserves those observations but does not assert an approval actor, accepted merge or implementation conformance

#### Scenario: Draft-only target

- **WHEN** a requested identity exists only in a valid draft Product Change
- **THEN** the provider reports that the public baseline target is missing or unresolved and does not discover it through a private overlay parser

### Requirement: Reviewed correspondence without duplicate intent

Maintainers SHALL review actual correspondence before replacing product meaning by citations. Distinct architecture allocation and navigation SHALL survive provider removal.
<!-- pdac:cite id="UC-LINK-PRODUCT-DEFINITION" digest="sha256:2511a18abdca2bb4cd12734436bb2c2854d128f48c750475da7a7e6debdc2c8c" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Binding relevant architecture kinds

- **WHEN** a maintainer reviews equivalent product meaning in CTX, CON, SH, PART or QA material
- **THEN** the example retains distinct architecture-owned meaning and navigation while citing the selected product source through the existing PDaC contract; matching names alone do not authorize replacement

#### Scenario: Provider disappears after binding

- **WHEN** the optional provider becomes unavailable after reviewed correspondence
- **THEN** the architecture identities and references survive, availability is explicit and no copied product substitute or implied approval is generated

### Requirement: Read-only provider qualification

Supported reads SHALL leave complete selected filesystem inventories unchanged, including hidden/ignored paths. The write-producing product graph operation SHALL NOT be used.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

#### Scenario: Before and after every qualified operation

- **WHEN** each public metadata, explicit expansion or citation operation completes or fails in the integrated fixture
- **THEN** recursive path, file-byte and symlink inventories remain identical, and exact package/operation/platform evidence is recorded separately from unsupported environments

#### Scenario: No graph shortcut

- **WHEN** an implementation could obtain references through a write-producing product graph command
- **THEN** it uses the qualified public read operations instead and does not invoke that command

### Requirement: Shared integration and compatibility migration

Consumers SHALL use one optional adapter. Compatible result fields SHALL remain, with stale-only exit-zero reports migrated honestly from verified to stale.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

#### Scenario: Existing stale-only adapter result

- **WHEN** a previous caller verifies citations whose public report is stale-only with exit zero
- **THEN** the compatibility fields remain available, the new state is stale rather than verified, and warning-compatible exit policy remains the validator owning issue's explicit decision

#### Scenario: Native and optional checks

- **WHEN** a consumer combines native architecture checks with explicitly requested product checks
- **THEN** native results remain independent and usable while provider status, original causes, bounded coverage and exact external digest remain distinguishable


#### Scenario: Required definition during decision context

- **WHEN** a selected architecture context uses a product-ref instead of a local definition
- **THEN** the required qualified source remains visible in decision context, and unchecked,
  stale, unavailable or omitted binding checks prevent reviewComplete without invoking the
  optional provider by default

#### Scenario: Explicit integrated context

- **WHEN** context --include-product requests selected product content with configuration permission
- **THEN** the one public adapter expands each selected identity once, preserves original
  citation states, and only a matching current citation in its consumer satisfies a required
  pin check; native and product results plus errors fit the complete byte envelope

#### Scenario: Provider-time source mutation

- **WHEN** a native selected source changes during explicit awaited product work
- **THEN** the final native snapshot guard retries the whole operation once and fails with
  SOURCE_CHANGED if the change repeats, without claiming review completeness or writing files
