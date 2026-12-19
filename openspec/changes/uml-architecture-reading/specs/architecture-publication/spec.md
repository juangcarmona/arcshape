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

### Requirement: Section navigation prioritizes reading and progressive disclosure

The reader SHALL offer clear arc42 navigation, genuine independent child-list
disclosures and compact native controls without losing source context, keyboard
access or presentation-state semantics.

#### Scenario: Section browsing and direct source return
- **WHEN** a reader expands a section without navigating or opens a supporting document directly
- **THEN** expansion is separate from route changes, the active section and folder ancestors are exposed and arc42 remains the current reading destination
- **AND** unrelated sections begin collapsed while user-opened sections remain usable

#### Scenario: Compact controls retain keyboard and appearance semantics
- **WHEN** a reader uses the native appearance or entity selector with the keyboard
- **THEN** the control operates without triggering previous/next section shortcuts and theme changes preserve the existing route/selection contract
- **AND** help exposes the revision, contains focus and returns it to its opener on dismissal

#### Scenario: Contextual knowledge avoids duplicate presentation
- **WHEN** a reader inspects a bound entity
- **THEN** its selected name has one primary visible presentation, its canonical heading remains accessible and a distinct legacy canonical name is not hidden
- **AND** responsibility remains available on request without loading the source body until the explicit definition action

### Requirement: Documentation, Views and Explorer share canonical knowledge

The desktop reader SHALL separate arc42 documentation, an independent catalog
of published architecture views and the existing semantic Explorer, using the
same canonical identities, declared view metadata and allowed source resources.

#### Scenario: Metadata-only view catalog
- **WHEN** a reader opens Views
- **THEN** only published architecture-view records are cataloged with declared purpose, scope, perspective and available C4/notation information
- **AND** opening the catalog does not request the bodies of all view documents or create a separate model

#### Scenario: Open a view and follow its knowledge
- **WHEN** a reader opens an available Component diagram or its definition from the catalog
- **THEN** the existing source/diagram and selected canonical entities remain usable, with theme and history preserved
- **AND** Explorer and Documentation address those same identities without making lifecycle labels into claims of runtime conformance

#### Scenario: No published views or missing dimensions
- **WHEN** no views are published or a dimension/source is unavailable
- **THEN** the catalog reports its actual availability without inventing scope, notation, observed evidence or support for another diagram family


#### Scenario: Explorer controls and sidebar folding
- **WHEN** a desktop reader opens Explorer and folds its filter sidebar
- **THEN** a compact, labeled panel toggle remains reachable beside the map, the hidden rail releases its entire grid column and its fields leave keyboard navigation
- **AND** selection, route, filters and camera zoom remain intact; reloading preserves the folding preference and the same control restores the sidebar
- **AND** search, scope and map controls use compact desktop targets, with accessible camera names and larger targets for coarse pointers


#### Scenario: Bounded Direction B section journey
- **WHEN** the owner enters arc42 05 and selects the existing Orders component
- **THEN** responsibility, provided/used contracts, connected peers and recorded rationale are understandable beside the Component drawing without preloading narrative
- **AND** explicit definition/ADR source navigation returns to the same section, diagram, selected entity and appearance
- **AND** unrecorded risks/deployments stay unknown rather than being reported absent, with compact controls and no new global navigation mode
