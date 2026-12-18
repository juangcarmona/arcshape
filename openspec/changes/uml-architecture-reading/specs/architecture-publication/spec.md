<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Combined section reading retains authored diagrams and contextual knowledge

The reader SHALL keep section narrative and authored diagrams together, with compact contextual knowledge for explicitly bound entities. It SHALL preserve the diagram's notation, source placement and static fallback.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Real building-block reading
- **WHEN** a reader opens section 05 and selects the bound query component
- **THEN** the declared diagram remains in the document beside readable canonical identity, summary and responsibility; detailed facts and provenance remain available

#### Scenario: Unbound and excluded figures
- **WHEN** a selected figure has no binding or its target is outside the publication lifecycle
- **THEN** the reader distinguishes these states and does not invent an entity or offer a false definition

#### Scenario: Documentation without a bound diagram
- **WHEN** a reader opens a text-only section or a static snapshot
- **THEN** its explanation and any static diagrams remain readable without an empty contextual-inspection interface

### Requirement: Contextual definitions use the selected canonical source on demand

The reader SHALL load a bound entity's canonical narrative only on an explicit read action, using the same allowed source unit as ordinary document and Explorer reading. A failed or obsolete request SHALL NOT replace the current entity's knowledge.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Selected definition
- **WHEN** a reader selects the query component then requests its definition
- **THEN** only that entity's canonical body is requested, rendered in the contextual workspace and reused on repeat access without a duplicated authored definition

#### Scenario: Selection race
- **WHEN** the requested source returns after the reader selects another figure or leaves the section
- **THEN** its body does not replace the new selection or appear in an unrelated section

#### Scenario: Failed source resource
- **WHEN** a selected body's local resource cannot be loaded
- **THEN** metadata remains available and an explicit retry can recover the same requested definition

#### Scenario: Standalone publication
- **WHEN** the journey runs under non-root hosting or local-file folder publication without ProductShape
- **THEN** source reading uses only published local resources and remains functional without a backend


#### Scenario: Related architectural knowledge
- **WHEN** a reader inspects the query or graph component
- **THEN** the knowledge inspector exposes the existing located interface/connection and quality/risk relationships, with canonical source navigation
- **AND** knowledge annotations do not become UML components/dependencies, and absent bindings are not presented as proof that no decision exists
