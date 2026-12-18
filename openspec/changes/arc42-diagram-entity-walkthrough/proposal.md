<!-- pdac-scope: cited -->

# Proposal

## Why

The existing section05 container figure and BLK-CLI describe the same CLI without an explicit binding. A reader must manually reconnect the picture with its canonical knowledge. This first vertical slice connects two actual figures while keeping arc42 as the entry point.

## What Changes

- Add optional view-owned native node bindings to existing architecture-view frontmatter.
- Inspect bound canonical knowledge from the existing diagram and enter its authored-view Explorer scope.
- Restore the originating diagram and selected figure on return; expose unbound figures honestly.
- Preserve all original diagram assets, legacy views, static fallbacks and standalone operation.
- Present real Chromium/Firefox desktop captures before broader profiles, Mermaid/group/edge bindings or C4 navigation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `architecture-artifact-contract`: optional explicit view-owned diagram node mappings.
- `interactive-architecture-diagrams`: canonical entity inspection from bound native figures.
- `architecture-publication`: origin-preserving contextual Explorer routes.

## Impact

Issues #174 A16-DIAGRAM-MIN and #175 first walkthrough; integration slices in #139/#140, capture evidence in #142. #176 and broader #133/#137 semantics remain outside this slice. No dependency or new language is added.

The full product model was inventoried and relevant accepted text and structural neighbours reviewed. Direct authorities are FR-ARC42-DOCUMENTATION, FR-ARCHITECTURE-ARTIFACTS, FR-ARCHITECTURE-EXPLORER, FR-INTERACTIVE-DIAGRAMS, FR-READER-VIEW, CON-STANDALONE-ARCHITECTURE, TERM-ARCHITECTURE-ARTIFACT and FR-ARCHITECTURE-GRAPH:

<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

Product authority: accepted CHG-ARCHITECTURE-ARTIFACTS (PR144), together with existing interactive-diagram/reader requirements. This closes their explicit identity-reuse/interoperability gap; it does not alter canonical product text. Broader C4/profile/navigation changes must undergo a separate product-intent assessment before implementation.

Neighbours checked and left unchanged: UC-EXPLORE-ARCHITECTURE/UC-READ-ARCHITECTURE/UC-PUBLISH-ARCHITECTURE-VIEW and the documentation authoring cases retain their existing goals; actor and domain definitions retain ownership; FR-ARCHITECTURE-CITATIONS/CONTEXT/IMPACT/UPGRADE/VALIDATION and FR-CLI-COMMANDS retain their command/signature contracts. QR-ARCHITECTURE-QUERY-LATENCY retains its unqualified targets. Optional-product and authority rules are preserved, not redefined. Capability-distribution, ADR creation, sync and reverse-engineering behaviours are unaffected.
