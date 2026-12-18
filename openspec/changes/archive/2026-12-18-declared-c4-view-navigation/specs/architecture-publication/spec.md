<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Published view profiles remain body-free and lifecycle-safe

Publication SHALL project declared profile references from the shared graph without preloading their bodies. Unpublished ancestors or related views SHALL remain explicitly unavailable and SHALL NOT widen scope.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Profile projection parity

- **WHEN** the same source graph is queried and published
- **THEN** profile scope, parent, related IDs and authored provenance agree while profile metadata contains no narrative body corpus

#### Scenario: Hidden navigation target

- **WHEN** a valid parent or related view is outside the publication's lifecycle selection
- **THEN** navigation exposes its unavailable state without fetching excluded units, silently skipping levels or replacing the selected view with the global graph
