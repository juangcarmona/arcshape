<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Formal Component views browse canonical architectural knowledge

A supported Component view SHALL preserve canonical element/connection identities and explicit UML meaning while exposing their knowledge.

<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Real section05 browser
- **WHEN** the owner inspects ArcShape's Component vertical
- **THEN** six canonical components, one provided interface and two authored usages are represented with explicit supported notation
- **AND** the provided-interface line refers to the located owner/implements facts; C4 scope is separate and no UML ports/packages/composition are inferred
- **AND** selection exposes the same canonical definition, contract, provenance and related knowledge used by the existing reader and CLI

### Requirement: Layout and rendering preserve architectural meaning

Layout changes SHALL preserve canonical IDs/endpoints and produce only disposable geometry for formal rendering.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Alternative geometry for the same view
- **WHEN** the same admitted projection is laid out with different allowed geometric settings
- **THEN** its selected identities, relationship endpoints, scope and source provenance remain unchanged
- **AND** normalized geometry excludes engine-internal fields; inspecting an entity reuses the existing layout and selected-body loader

#### Scenario: Measured notation
- **WHEN** SVG is rendered from normalized layout
- **THEN** component glyphs, interface attachment, labels and usage arrowheads preserve the admitted notation and actual readable bounds in the qualified viewport
- **AND** layout attachment anchors do not create semantic UML ports or another authored model

### Requirement: Existing representations remain interoperable during retirement

The replacement SHALL preserve supported sources/capabilities and truthfully distinguish static compatibility from complete migration.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Legacy compatibility
- **WHEN** a legacy selected PNG/SVG is retained during Archify retirement
- **THEN** its representation and provenance status remain explicit; static readability is not reported as full interactive parity
- **AND** an existing supported capability is not removed without verified replacement or a separate explicit product decision

#### Scenario: Mermaid or PlantUML exchange
- **WHEN** an interoperability mechanism is used
- **THEN** supported semantic/identity preservation and unsupported translations are explicit, without making the exchange syntax a second canonical architecture model or mandatory interactive foundation

### Requirement: Family expansion follows the owner-reviewed vertical

Another diagram family SHALL require explicit owner review of the first real Component browser before implementation.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: First human checkpoint
- **WHEN** section05 evidence is presented
- **THEN** notation, legibility, interaction and canonical knowledge navigation are reviewed by the owner before another family is admitted
- **AND** automated tests, a heuristic review or an isolated layout probe do not themselves establish that approval

### Requirement: Semantic colour and interaction have separate roles

The reader, existing Explorer, supported formal views and knowledge inspector SHALL use one ArcShape-owned semantic colour policy, visually aligned with ProductShape without a dependency on that product. Canonical artifact kind determines family; editorial section, C4 level and transient interaction state do not redefine it. Notation, exact-type labels and icons SHALL carry meaning independently of colour.

#### Scenario: Selection preserves the artifact family
- **WHEN** a reader hovers, focuses, selects or follows related elements in a supported view
- **THEN** semantic border/fill colours remain stable and interaction uses a separate outer blue outline or emphasis
- **AND** geometric layout, canonical identity, scope and selected-only definition loading remain unchanged

#### Scenario: Distinct kinds have explicit presentation roles
- **WHEN** quality, debt, risk, interfaces, infrastructure or environments are presented
- **THEN** quality uses its slate-grey pair, debt magenta, risk/constraints red and interfaces green
- **AND** infrastructure-node and deployment-environment use the owner-confirmed blue-slate pair; a deployment artifact stays structural turquoise while its connector retains neutral notation
- **AND** an unknown or untyped item stays neutral rather than inheriting an invented type from its section

#### Scenario: Relationship notation remains readable
- **WHEN** a connection is inspected or selected
- **THEN** its neutral base path, direction, arrowhead and line pattern remain intact under the separate interaction emphasis

#### Scenario: Palette is qualified against actual surfaces
- **WHEN** light/dark, focused, static or narrow views are checked
- **THEN** each appearance uses its corresponding palette, light tints are at most six percent and descriptions remain neutral
- **AND** relevant text/background and meaningful graphic/adjacent-colour pairs meet the applicable contrast thresholds without rounding a failure into a pass
- **AND** type labels and notation remain understandable in forced-colour or monochrome presentation; calculated contrast alone is not reported as full accessibility or colour-vision acceptance

#### Scenario: Palette-only changes have truthful provenance
- **WHEN** only the owned semantic palette changes while canonical architecture stays identical
- **THEN** generated output and renderer provenance change together while canonical graph scope and identities remain unchanged

### Requirement: Desktop fitting keeps compact readable typography

Automatic fitting SHALL keep qualified desktop diagram and graph box text at a
readable working size instead of enlarging sparse content into oversized cards.
Deliberate zoom SHALL remain available independently of automatic fitting.

#### Scenario: Sparse graph fitting
- **WHEN** a reader opens a small authored graph or requests Fit visible or Fit selection
- **THEN** qualified desktop labels stay readable and automatic fitting does not inflate title text beyond 16 screen pixels
- **AND** deliberate zoom can enlarge the same graph without changing membership, scope or source identity

#### Scenario: Focused Component reading
- **WHEN** a reader opens or fits the Component diagram in normal or focused reading
- **THEN** the SVG uses its natural layout size when space allows and qualified desktop labels remain between 12 and 16 screen pixels
- **AND** glyphs, interface attachment, labels and usage notation remain inside the existing normalized bounds with selection and source return preserved

### Requirement: Diagram controls expose the actual interaction boundary

The reader SHALL visually distinguish the live canvas from the knowledge panel,
keep compact camera controls adjacent to it and retain native document scrolling.
Secondary Explorer display controls SHALL be explicitly discoverable without
occupying a full tool strip on entry.

#### Scenario: Discover pan and selection
- **WHEN** a reader inspects the Component drawing
- **THEN** the actual SVG has a distinct surface/boundary, a pan cursor and a camera percentage
- **AND** dragging the canvas pans it, scrolling reads the document, and hover/focus/selection remain distinguishable without changing formal notation

#### Scenario: Adjust secondary map options
- **WHEN** a reader opens Display options and changes labels, relationship family or source
- **THEN** the same existing URL/filter semantics apply and the disclosure retains its state during the change
- **AND** active secondary settings remain indicated when the disclosure is closed

#### Scenario: Read a realistic fictional architecture
- **WHEN** a reader opens the online-store example
- **THEN** its arc42 documentation embeds two Component views resolved from shared canonical identities
- **AND** contracts, participants, runtime, proposed decision, quality target and risk are reachable without treating the example as a deployed or measured system

### Requirement: Selected knowledge answers architectural questions

Canonical identity SHALL preserve cross-view knowledge without forcing every
reader through a flat record index. Documentation SHALL explain the architecture;
structural source links remain available through contextual inspection and a
secondary navigation disclosure.

#### Scenario: Inspect before loading narrative
- **WHEN** a reader selects a block, interface or connection
- **THEN** its canonical responsibility, contract or interaction is visible without requesting its source body
- **AND** identical title/summary text is not repeated, related targets retain every authored role, and deeper narrative remains on demand

#### Scenario: Parallel connections retain their distinct meanings

- **WHEN** several canonical connections link the selected component and the same peer
- **THEN** the peer appears once in its direction group and every connection title links to its own canonical source
- **AND** all located relationship facts remain available without initial narrative requests or canonical graph mutation

#### Scenario: Navigate a source definition

- **WHEN** a reader opens a structural record's existing source route
- **THEN** its section and element disclosure reveal the selected source without changing its identity, permalink, search or fallback representation

#### Scenario: Compare focused architecture views
- **WHEN** a reader examines the fictional shop's order, notification, persistence and complete-service views
- **THEN** each view states its question and exclusions and reuses the same canonical entities and facts
- **AND** layout experiments are distinguished from accepted renderer behavior and do not manufacture semantic groups or another notation family


### Requirement: Provider grouping preserves formal identity and meaning

The existing Component renderer SHALL keep provided interfaces visibly near
their validated providers while retaining every declared glyph and usage.

#### Scenario: Provider assemblies
- **WHEN** a view contains components with one or several provided interfaces
- **THEN** layout groups those glyphs using their existing ownership facts and returns their original canonical IDs and connectors
- **AND** geometric assemblies and routing anchors create no canonical entity, UML Package/Port, containment claim or C4 level

#### Scenario: Repeated consumers and direct dependencies
- **WHEN** several usages reach one interface or a usage directly targets a component
- **THEN** endpoints, direction, neutral notation, label bounds and independently selectable routes remain valid without dropping members
- **AND** source, selection and history use the same canonical identities
