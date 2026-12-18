<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Focused diagrams retain their section and entity context

The reader SHALL offer focused viewing of a supported bound diagram with its contextual entity knowledge, while preserving the original drawing, selection and section origin. Closing focused viewing SHALL return to the same document location.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Focus and return
- **WHEN** a reader focuses section 05's UML component diagram, selects the application and returns to documentation
- **THEN** the drawing and selected entity remain the same and keyboard focus returns to the initiating control

#### Scenario: Keyboard dismissal and route departure
- **WHEN** focused viewing is dismissed with Escape or a reader follows an entity/view route
- **THEN** no blocking overlay or orphaned diagram remains and the resulting document/Explorer route is usable

### Requirement: Contextual knowledge preserves explicit view and source semantics

Contextual knowledge SHALL retain canonical source links, explicit view semantics and source-diagram return.

<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Read definition or explore relationships
- **WHEN** a reader inspects the bound query component
- **THEN** reading its narrative remains inside arc42 while opening scoped exploration follows the authored view and carries the same diagram/figure origin
- **AND** identity, C4 level and refinement are never inferred from visual grouping, and existing related-view navigation remains available

#### Scenario: Return from the Explorer
- **WHEN** the reader returns from scoped or related-view exploration
- **THEN** the original section, diagram, selected figure and appearance remain coherent under supported history and local/static routes
