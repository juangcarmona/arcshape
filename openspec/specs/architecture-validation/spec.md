# architecture-validation Specification

## Purpose

Defines the user-visible outcomes for validating legacy and typed architecture knowledge, citations, coverage, and proposed overlays. It keeps compatibility adoption usable while making strict validation and incomplete checks explicit.

<!-- pdac-scope: cited -->
<!-- pdac:cite id="UC-VALIDATE-ARCHITECTURE" digest="sha256:222be6b568529cfe9288598e20d04ecd3a82acd0811cb5bc721c456fa021604d" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

## Requirements

### Requirement: Validation mode and flags have one published check matrix

One matrix SHALL govern both flags. Structure, graph, and coverage always run; compatibility adds flagged checks; strict always runs links/native citations. Product checks require `--citations`. Untyped narrative and declared partial profiles remain valid.

<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

#### Scenario: Each compatibility flag combination follows the published matrix
- **WHEN** validation runs in compatibility mode with neither flag, `--links`, `--citations`, or both
- **THEN** structure, typed graph, and coverage checks run in all four cases; links and native/product citations run only when their respective flag is present

#### Scenario: Strict mode does not imply a ProductShape request
- **WHEN** strict validation finds product references and `--citations` is absent
- **THEN** it reports product verification as not requested and required, fails the selected policy, and does not launch a ProductShape provider

#### Scenario: Legacy partial architecture remains usable
- **WHEN** a repository contains readable legacy narrative with a declared partial section profile and no typed artifacts
- **THEN** both modes report the actual typed coverage without treating untyped narrative or omitted optional sections as an error

### Requirement: Typed contract violations fail both modes with located diagnostics

The shared graph contract SHALL reject duplicate identities, invalid relations or cardinalities, forbidden cycles, and unsupported required contracts in either mode, locating each source.

<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

#### Scenario: A typed relationship is invalid
- **WHEN** a typed artifact contains a duplicate identity, illegal relation, invalid cardinality, or forbidden cycle
- **THEN** the result identifies the source file and field, stable diagnostic code, target, severity, and corrective guidance, and is invalid in compatibility and strict modes

#### Scenario: An unsupported required contract is present
- **WHEN** selected typed input declares a contract version the shared compiler cannot read
- **THEN** the result reports the found and supported versions and the check cannot be reported verified

### Requirement: Citation outcomes and coverage cannot create a false green

Citation results SHALL distinguish current, stale, invalid, skipped, unavailable, and not-requested. Compatibility SHALL warn and exit zero for stale-only pins, and fail missing, malformed, unsupported or unavailable required pins. Strict SHALL fail every required non-current check.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: A stale citation is warning-compatible and strict-invalid
- **WHEN** a selected ProductShape citation is stale and the provider exits zero
- **THEN** compatibility exits zero with a warning and a stale status, while strict exits one and neither output labels the result verified or current

#### Scenario: Native pin outcomes have exact compatibility policy
- **WHEN** native citation checking is selected and a pin is current, stale, missing, malformed, unsupported or unavailable
- **THEN** current contributes no finding; stale contributes a warning and exit zero only in compatibility; every other non-current state contributes an error and exit one in both modes; strict stale also contributes an error and exit one

#### Scenario: Profile behavior consumes its admitted producer
- **WHEN** declared partial-section support is implemented
- **THEN** it uses the named admitted #130 profile carrier and semantics; this validator introduces no independent profile format or inferred declaration from typed membership

#### Scenario: Standalone validation has no product dependency
- **WHEN** no ProductShape model and no product references exist
- **THEN** both modes report product verification as not applicable or skipped and can pass based on the other required checks

#### Scenario: Empty or unavailable inputs do not imply verified coverage
- **WHEN** explicit product references have no resolvable model, or a required architecture source scope is empty or unavailable
- **THEN** the result identifies the incomplete scope, never reports it as verified, and strict validation fails

### Requirement: JSON preserves the compatibility shape and adds a versioned report

JSON SHALL preserve existing fields and add `schemaVersion: "arcshape/validation-v1"`, mode, check statuses, actual coverage, diagnostic counts, and provider/proposal provenance.

<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

#### Scenario: Existing JSON consumers retain their fields
- **WHEN** a caller requests JSON from validation
- **THEN** all existing top-level fields retain their current types and meaning, and the additive schema identifies each check, its status, and covered scope

#### Scenario: Invocation and validation outcomes have bounded exit codes
- **WHEN** validation completes under a selected policy, finds policy violations, or cannot run because invocation is invalid
- **THEN** it returns respectively 0, 1, or 2, with unreadable input and unknown-contract boundary fixtures pinning documented validation-failure classification

### Requirement: Proposed architecture validation is read only and guarded

The validator SHALL check a proposed architecture directory and selected removals as a read-only overlay, validate expected bases and absent addition targets, and report structure, citations, freshness, and coverage without approving a decision.

<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

#### Scenario: Proposal base guards are checked
- **WHEN** a replacement or removal base differs from its expected identity or digest, or an addition target already exists
- **THEN** the overlay is invalid and reports the guard failure even when a partial impact report is available

#### Scenario: Proposal validation does not modify inputs
- **WHEN** proposal validation runs
- **THEN** source files, repository index, caches, saved generated state, and citation pins remain byte-identical
