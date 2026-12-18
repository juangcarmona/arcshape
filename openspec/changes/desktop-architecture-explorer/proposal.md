<!-- pdac-scope: cited -->

# Proposal

## Why

Architecture readers need to keep overview, relationships and source detail visible while exploring a change. A static desktop workspace can expose the same identities and evidence as the CLI without requiring readers to preload the full documentation corpus or interpret diagram geometry as architectural authority.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

## What Changes

- Add an Architecture Explorer workspace within the existing publication: one navigation/filter rail, section overview tiles, a bounded typed-relation graph and persistent detail.
- Let readers switch between the artifact metadata map and published authored architecture views, whose member scope comes only from each view’s declared `includes` relationships.
- Provide neon adjacency highlighting through pointer hover and keyboard focus, with equivalent persistent selection, touch actions and a text relation route. Direct handoff between graph nodes in the same live graph updates the preview without clearing the selected scope; leaving the graph restores the existing focused/selected/default fallback preview.
- Preserve qualified-ID links, filter/history/appearance state and narrative/diagram/source navigation; adapt the same routes to narrow layouts and self-contained readable fallback.
- Label authored lifecycle, actual build observations, source authority and incomplete coverage. Prepare the accepted comprehension protocol and source-backed answer key without claiming or fabricating human results.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Capabilities

### New Capabilities

- `architecture-explorer`: Static desktop and narrow visual exploration of shared architecture units, typed relationships, source details and observation states.

### Modified Capabilities

None. `interactive-architecture-diagrams` remains authoritative for native/Mermaid interactions. The integrated `graph-backed-architecture-publication` producer owns source projection, detail resources, CSP and stable route transport; this consumer does not create another dataset or body loader.

## Impact

Owns #140 (A12) under #129 R3. Expected changes are in the packaged reader shell and focused Explorer presentation/interaction modules plus browser fixtures/evidence. Follow the reader's existing themes and appearance controller. Product Explorer is visual inspiration; ProductShape is not a UI dependency. Do not introduce a graph service, UI framework, authoring format or separate build command.

## Product authority and analysis

Implements accepted `CHG-ARCHITECTURE-ARTIFACTS`, merged product PR #144 at c987797b1973194f4fce3f5abd6668d7e636e7a8. The 55-artifact model was read during epic analysis. All cited current texts and their public inspect/impact neighborhoods were examined. ACT-ARCHITECTURE-READER, JRN-UNDERSTAND-ARCHITECTURE, ACT-REPOSITORY-MAINTAINER and BC-ARCHITECTURE-KNOWLEDGE were checked for audience/authority; their definitions do not change. Publishing transport belongs to #139, impact to #137, provider invocation to #135, qualification/human outcomes to #142 and stable eligibility to #143. No product-definition drift or product-model writes are proposed.

## Named inputs and readiness

Canonical F-CORE extension f5f698b52041e4ac528852633896b733aaf8e601 is Sol-admitted, with 25 artifacts and unchanged original 23 metadata units; ADR-0001 remains proposed, ADR-0000 is synthetic superseded and ADR-0002 synthetic current. #132 core source855fc7313745b2342f496fb2cb5dd782fb27708c and #142 full seed e85c8a3c4ffcd9d32e461cf827a42e4c963d2cb0 are admitted. The 2026-12-18 current compatibility reconciliation binds the actual #139 publication dataset/resource/route runtime and #134 report producer at `0630465`, recorded with exact producer blobs and evidence in the [A12 task reconciliation](../../../docs/delivery/issue-140/current-a12-task-evidence.md). Existing native and optional #135 observation integrations remain separately source-bound by the publication evidence. The earlier plan67877fe0ecf86126ca4fd1860d5dc0be3b091669 remains planning history rather than source admission. This current record does not backdate R10 or claim a before-runtime admission; complete acceptance still requires the remaining actual qualification. The runtime consumes the named producer without a substitute dataset or parser.

Implementation/protocol readiness is separate from recruiting readers. The real six-reader study and its stable-release gate remain with #142/#143; no automated or agent result counts as a human session.
