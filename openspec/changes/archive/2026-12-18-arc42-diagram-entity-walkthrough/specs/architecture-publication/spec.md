<!-- pdac-scope: cited -->

# Spec Delta

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## ADDED Requirements

### Requirement: Preserve diagram origin through contextual exploration

A bound figure SHALL open its authored-view Explorer scope. Return and history SHALL restore its originating diagram and selection.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Real section to scoped Explorer and back

- **WHEN** a reader opens BLK-CLI from the bound section05 container diagram and then returns
- **THEN** the Explorer uses VIEW-CLI-CONTAINERS and the original figure is selected and reachable again

#### Scenario: Static base and local folder

- **WHEN** the same journey runs under a non-root static base or local folder URL
- **THEN** navigation uses only the generated local allowed resources without an external runtime or provider request
