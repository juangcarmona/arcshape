# arc42-section-guidance Specification

<!-- pdac-scope: cited -->

## Purpose

Gives AI assistants focused arc42 section knowledge for evidence-based architecture documentation, with references that can be selected by task and extended by maintainers.

## Requirements

### Requirement: Provide guidance for every standard arc42 section

ArcShape SHALL provide guidance for all twelve standard arc42 sections and relevant subsections. Each section SHALL use a numbered lowercase kebab-case folder with a main `README.md`; projects MAY omit, combine, or adapt sections.
<!-- pdac:cite id="CON-ARC42-FRAMEWORK" digest="sha256:11948980ab0be21b0a7a61b2bc2d428ec4adeb5b73d808aa3d7df1b6b8329e79" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

#### Scenario: Use guidance for an adapted architecture document

- **WHEN** a maintainer requests creation or maintenance of documentation for a project that omits, combines, or adapts arc42 sections
- **THEN** the assistant uses the relevant section reference while preserving the project's chosen structure

#### Scenario: Navigate section topics

- **WHEN** an assistant needs detailed guidance within a section
- **THEN** it follows links from that section's `README.md` to focused topic documents

### Requirement: Select only task-relevant section references

The architecture skill SHALL direct the assistant to relevant section and subsection references without requiring all detailed guidance in context at once.
<!-- pdac:cite id="FR-ASSISTED-WORKFLOWS" digest="sha256:dec4833cbf02197877c50ac901357e2a9873069a2be6537f6bf484f1b80e775a" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

#### Scenario: Work on one section or subsection

- **WHEN** the requested task concerns a particular arc42 section or subsection
- **THEN** the assistant reads that section's main reference and only the additional linked references relevant to the task

#### Scenario: Work across multiple sections

- **WHEN** evidence or a requested change affects multiple sections
- **THEN** the assistant reads the relevant references and does not need to load unrelated section details

### Requirement: Guide evidence and evidence gaps by section

Each section reference SHALL help identify relevant evidence and explain how to expose missing or conflicting evidence for maintainer resolution.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-REVERSE-ENGINEER-ARCHITECTURE" digest="sha256:03fea6b807b52d2c0a6b5a45578f39a2c17bd7a6bc9f62505c27ddebbdc2ee5e" -->

#### Scenario: Surface missing or conflicting evidence

- **WHEN** repository evidence does not establish useful section content or contains material conflicts
- **THEN** the assistant identifies gaps or conflicts and asks for maintainer context rather than presenting unsupported conclusions as facts

### Requirement: Preserve source attribution and licensing for arc42-derived guidance

ArcShape SHALL distinguish workflow instructions from arc42-derived guidance, link the guidance to relevant source pages, and retain required attribution and applicable licensing information.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

#### Scenario: Follow an arc42 tip or example

- **WHEN** section guidance reflects a relevant arc42 tip or example
- **THEN** the reference links to that source and identifies the applicable attribution and license

### Requirement: Provide a complete, selectively loaded tip and example catalog

ArcShape SHALL provide one separately addressable reference for every practical tip and worked example in the pinned arc42 source snapshot. Each reference SHALL preserve the complete source text and link to its source page. Illustrations SHALL link to their upstream `docs.arc42.org` URLs; binary image assets SHALL NOT be bundled in the ArcShape package.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

#### Scenario: Select a relevant tip or example

- **WHEN** a task benefits from a practical arc42 tip or illustrative example
- **THEN** the assistant selects the matching section-local reference and reads no unrelated tip or example details

#### Scenario: Preserve source metadata and example boundaries

- **WHEN** a source tip or example is packaged
- **THEN** its frontmatter identifies kind, title, section, source URL, attribution, license, and source revision; tip references retain IDs and tags where available, and example references state that their system facts are illustrative rather than evidence about another system

#### Scenario: Verify the recorded source snapshot

- **WHEN** the arc42 reference library is checked
- **THEN** its source register identifies the upstream revision and all 12 section pages, 145 tips, and 35 examples have corresponding references and applicable attribution and license

### Requirement: Place ADRs in the repository's canonical ADR collection

The ADR skill SHALL follow the repository's canonical ADR convention and keep each new ADR discoverable in that collection's index.
<!-- pdac:cite id="FR-ADR-WORKFLOWS" digest="sha256:6f479459643bc604dfd2e5b249581dd8e5ddf47b42794f68da65fb6a95579c74" -->

#### Scenario: Create an ADR in a repository with no ADR convention

- **WHEN** a maintainer requests an ADR and the repository has no ADR location or naming convention
- **THEN** the skill creates `docs/architecture/09-architecture-decisions/README.md`, uses sequential `ADR-0001-kebab-case-title.md` filenames below section 09, and gives every record YAML frontmatter for ID, title, status, date, and deciders

#### Scenario: Follow an existing ADR convention

- **WHEN** a maintainer requests an ADR in a repository with an established location or format
- **THEN** the skill preserves that convention and updates its index without creating a parallel collection

#### Scenario: Link architecture decisions to canonical ADRs

- **WHEN** the repository has an arc42 Section 9
- **THEN** Section 9 links to the canonical ADR index and records rather than duplicating their bodies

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
