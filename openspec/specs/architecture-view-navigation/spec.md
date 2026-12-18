<!-- pdac-scope: cited -->

# architecture-view-navigation Specification

## Purpose

Let readers move between explicitly authored architecture views while retaining the selected entity, purpose, scope and return path to arc42 documentation.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

## Requirements

### Requirement: Arc42 remains the entry to contextual exploration

The reader SHALL keep arc42 as its default entry and offer contextual view exploration from supported diagrams and view records, with a global Explorer link.

<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Start from an authored section

- **WHEN** a reader opens the section03 context diagram or a linked typed view
- **THEN** its selected entity and declared view can open in the Explorer without reorganizing the twelve sections or rewriting the diagram

### Requirement: Enter declared C4 refinements with truthful scope

Readers SHALL enter declared adjacent C4 views with purpose, level, scope and ancestor navigation visible. Enclosing selected entities SHALL remain identifiable without being injected into child membership.

<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: System to application to components

- **WHEN** the reader enters the actual context, container and component views
- **THEN** the tooling system, local application and six component IDs retain their meaning, the declared level changes, and only authored members appear on each map

#### Scenario: Missing finer view

- **WHEN** a selected component has no authored code refinement
- **THEN** the UI states that no further view is declared; it does not invent code structure or infer a level from folders/coordinates

### Requirement: Complementary perspectives remain distinct

Readers SHALL follow explicit runtime/deployment associations with their own purpose and scope. These perspectives SHALL NOT be presented as additional C4 levels.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->

#### Scenario: Inspect behaviour and host

- **WHEN** the selected application enters its query-runtime and local-deployment views
- **THEN** runtime paths and software/host/environment assignments are identifiable, with a declared route back to structural context

### Requirement: View navigation preserves input and publication compatibility

Navigation SHALL preserve canonical selection, source-diagram return, appearance and browser history through supported local/static modes, with keyboard/touch parity and readable static fallbacks.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Return after a deeper view

- **WHEN** the reader follows refinements and related perspectives then uses Back/forward or source return
- **THEN** the prior view, selected scope and source diagram/figure remain coherent with the chosen appearance

#### Scenario: Input and mode parity

- **WHEN** the journey runs by keyboard or touch, at both desktop sizes, from local files and non-root static hosting in Chromium/Firefox
- **THEN** controls expose equivalent knowledge and navigation without external runtime requests or an ArcShape backend

#### Scenario: Automatic regression coverage

- **WHEN** pull-request assurance runs
- **THEN** the real generated architecture walkthrough executes in Chromium and Firefox and its aggregate result cannot be successful if either required engine fails or is skipped
