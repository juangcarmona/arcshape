<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Package guidance for every registered architecture artifact family
The package SHALL map all 19 accepted registry kinds to an on-demand template and explain shared metadata. Optional section guidance SHALL cover the twelve standard arc42 sections without requiring one artifact per heading.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="CON-ARC42-FRAMEWORK" digest="sha256:11948980ab0be21b0a7a61b2bc2d428ec4adeb5b73d808aa3d7df1b6b8329e79" -->

#### Scenario: Discover a family without loading all template bodies
- **WHEN** an author or assistant needs guidance for one architecture artifact kind
- **THEN** the concise catalog identifies the matching body and describes when it is useful, while unrelated family bodies remain unloaded

### Requirement: Route declared task guidance with reproducible selection evidence
A compact route catalog SHALL expose a documented metadata contract. IF-RESERVE SHALL select the interface and only its declared relevant scenario/concept guidance, reporting selected paths and UTF-8 bytes.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

#### Scenario: Route IF-RESERVE guidance deterministically
- **WHEN** the IF-RESERVE task manifest is evaluated
- **THEN** its selected path set and byte counts match the independently declared expected result, deployment guidance and the unrelated concept body are not read, and a test can observe those omissions

### Requirement: Provide one complete synthetic architecture example
The package SHALL provide a complete standalone synthetic example whose artifacts conform to the accepted registry and expected relation manifest, and whose structural, runtime, and deployment views reuse the same block identity.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->

#### Scenario: Inspect the F-CORE example
- **WHEN** a maintainer checks the canonical example and its relation manifest
- **THEN** the reservation block, store, interface, connection, retry scenario, idempotency concept, ADR, quality scenario, deployment assignment, risk, and unrelated concept have complete metadata and no unresolved local identity or placeholder

#### Scenario: Declare an interface implementation across ownership levels
- **WHEN** a descendant block implements an interface owned by an ancestor block
- **THEN** the descendant explicitly declares `implements-interfaces` for that interface, while a deliberate fixture mutation that omits the declaration is rejected by the accepted #130 contract

#### Scenario: Use a complete standalone local context
- **WHEN** an adopter has no ProductShape provider and inspects the local-context example
- **THEN** the context has complete metadata and relationships, identifies architecture-owned meaning, and contains no unresolved identity or placeholder

### Requirement: Keep discovery guidance within the inherited size budgets
The compact overview SHALL stay within 2 KiB and each catalog entry within 4 KiB. Final budget qualification belongs to #76/#142.

#### Scenario: Check guidance size budgets
- **WHEN** the overview and catalog entries are measured in UTF-8 bytes
- **THEN** the overview is at most 2 KiB and every entry is at most 4 KiB, with final qualification recorded by #76/#142

### Requirement: Preserve incremental narrative adoption
Guidance SHALL describe safe extraction from legacy prose while preserving authored content.
<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->

#### Scenario: Extract one interface from a legacy narrative
- **WHEN** a maintainer adds only an interface and its owner to an existing narrative
- **THEN** the rest of the narrative remains valid and authored content is preserved without requiring repository-wide conversion

### Requirement: Preserve product intent authority in binding guidance
Guidance SHALL preserve product authority and an explicit standalone option.
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->

#### Scenario: Review a product-motivated concept binding
- **WHEN** an example architecture concept restates meaning already defined by an accepted product artifact
- **THEN** guidance directs the author to a reviewed binding or citation and preserves one editable product-intent source; an unresolved or unsupported provider remains explicit

### Requirement: Attribute adapted guidance and expose evidence status
Packaged guidance SHALL identify evidence separately from inference, make current/proposed/superseded state clear in examples, and retain applicable source attribution and license notices only for adapted material.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

#### Scenario: Inspect source and example boundaries
- **WHEN** a maintainer inspects packaged guidance and F-CORE
- **THEN** arc42-derived portions carry the arc42 attribution and CC BY-SA 4.0 notice, any adapted CALM material carries its Apache-2.0 attribution, and ArcShape-authored adopter content is not globally relicensed

#### Scenario: Interpret fixture qualification
- **WHEN** the example and template fixtures pass against the accepted #130 parser and conformance functions
- **THEN** that result establishes #130 contract conformance only and does not imply that the current arc42 reader accepts typed `arc42-section` metadata on supporting documents

#### Scenario: Distinguish evidence and state
- **WHEN** a reader reviews an example decision, relationship, or quality claim
- **THEN** observed evidence, inference, and unresolved uncertainty are distinguishable, and proposal state is not presented as accepted architecture
