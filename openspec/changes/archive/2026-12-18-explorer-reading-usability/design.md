<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md for the owner trial and inspected ProductShape comparison. The existing inline static shell recomputes neighborhood membership/positions from selection and reserves fixed side rails. Its readable-minimum initial camera can clip nodes; a real pointer trial on port8865 timed out because the requested node lay under the toolbar outside the clipped map.

## Goals / Non-Goals

Make inspection predictable without changing authored topology, scope membership, routing or C4 semantics. Retain all supported controls and offline operation. This is not a new layout engine, code discovery feature or general architecture notation redesign.

## Decisions

1. Separate map anchor from inspected entity. Preserve an existing visible neighborhood for direct member selection, including its world positions; an explicitly named action chooses a new neighborhood. The bounded initial map uses the same compact anchor layout to use horizontal space. Authored Focus presentation deliberately centers selection and is labelled accordingly. Filters, layout or authored view changes may recompute the map. This avoids automatic recentering while preserving access to relations outside the current map.
2. Fit initial displayed content rather than clipping it to enforce a readability floor. Existing explicit zoom/fit controls remain available. Preserve camera and scroll when selecting an already visible member; scope changes may intentionally fit a new view. Desktop details consume space only when there is a real selection, so navigation, canvas and details remain together when needed.
3. Give arc42 section buttons a primary human title and an explicitly labelled artifact count. State that they filter the map; do not make a section filter appear to navigate the narrative. Provide a separate ordinary link back to arc42. Selecting an architecture-view also offers a primary Open this view action, distinct from exploring its metadata neighborhood.
4. Keep primary selection, source and view-navigation actions visible. Place secondary filter sets and technical provenance/observation detail in named native disclosures. Retain evidence/citation uncertainty exactly, including missing states, and preserve keyboard/touch access. Hiding a technical section never upgrades its state. Show authored relationships by default; derived inverse tuples remain available via an explicit All sources choice carried in the URL.
5. Reuse shell tokens, existing browser tests and static resources. No dependency, renderer or product baseline changes are needed. Source/body loading remains selective.

<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->

## Risks / Trade-offs

- Opening details changes available width once; subsequent inspected entities must not relayout the map. Verify both world coordinates and actual screen/camera behavior.
- Fully fitted wide metadata neighborhoods may have smaller text; users can explicitly zoom or narrow scope, and initial nodes remain reachable.
- Disclosures can hide relevant context; keep entity identity, scope/level, related views and source actions visible, with labelled keyboard-operable controls for the rest.

## Migration Plan

No authored migration. Existing routes and generated publication modes remain compatible. Regenerate the candidate, exercise both required engines and desktop sizes, review screenshots and retain source-bound receipts. Roll back by rebuilding the prior source. CI, owner acceptance and package release remain separate.
