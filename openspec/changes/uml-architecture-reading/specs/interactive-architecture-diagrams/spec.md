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
