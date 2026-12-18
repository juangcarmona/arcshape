<!-- pdac-scope: cited -->

# Spec Delta

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

## ADDED Requirements

### Requirement: Optional view-owned diagram node bindings

A view MAY bind native nodes to existing members. Consumers SHALL validate mappings and preserve unbound legacy views.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

#### Scenario: Explicit two-figure mapping

- **WHEN** a view includes BLK-CLI and STK-MAINTAINER and explicitly binds their native diagram node IDs
- **THEN** each figure resolves to the same canonical record used by the graph and Explorer

#### Scenario: Invalid mapping shape

- **WHEN** an optional mapping has no source, no nodes, unsupported properties or invalid identifiers
- **THEN** artifact conformance reports the invalid declaration rather than guessing a correspondence

#### Scenario: Legacy view

- **WHEN** a view omits diagram mappings
- **THEN** it retains its existing schema, graph and reader behaviour
