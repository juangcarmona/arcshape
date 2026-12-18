<!-- pdac-scope: cited -->

# Spec Delta

<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

## ADDED Requirements

### Requirement: Inspect canonical knowledge from explicitly bound figures

Bound figures SHALL expose canonical knowledge and source through pointer and keyboard inspection. Unbound figures SHALL remain explicit.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Select a real bound figure

- **WHEN** a reader selects CLI in the existing section05 container diagram
- **THEN** the inspector identifies BLK-CLI and exposes its actual responsibility, relationships and source without preloading all artifact bodies

#### Scenario: Select an unbound figure or clear selection

- **WHEN** a reader selects an unbound figure, a relation or clears the figure selection
- **THEN** the inspector identifies the current unbound/empty state and never displays stale knowledge from a previously bound figure

#### Scenario: Invalid or ambiguous reference

- **WHEN** a declaration names an unknown local node, nonexistent/out-of-view entity, ambiguous owning view or an unpublished/unsafe source
- **THEN** publication fails with an actionable diagnostic without publishing private content or rewriting authored sources

#### Scenario: Unpublished lifecycle member

- **WHEN** an otherwise valid target is outside the publication's selected lifecycle states
- **THEN** the diagram stays readable and its entity detail is explicitly unavailable rather than published implicitly

#### Scenario: Preserve publication compatibility

- **WHEN** a legacy view, unsupported diagram family or static snapshot is published
- **THEN** original supported behaviour and readable fallbacks remain, all authored diagram assets are unchanged and ProductShape is not required
