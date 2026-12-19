<!-- pdac-scope: cited -->

# Proposal

## Why

The owner defines ArcShape's opportunity as an architecture knowledge browser with formal notation. Preserve canonical Markdown, semantic graph, contracts, navigation and existing capabilities. The coupled Dagre/SVG prototype proves useful knowledge lookup but mixes projection, notation, layout and rendering. Expanding it before reviewing those boundaries would build another diagram generator and duplicate existing work.

## What Changes

- Reuse canonical semantics, CLI queries/impact, citations/signatures, source-unit loading, publication, upgrades and current C4/related-view navigation.
- Separate six responsibilities: architectural semantics, derived view projection, formal notation, layout, SVG rendering, and interaction/navigation. These are small ownership boundaries, not new services or a second authoring model.
- Evaluate SVG plus ELK.js behind a geometry-only adapter. First propose build-time layout with normalized reproducible geometry; selection and reading reuse it. ELK does not infer UML meaning or create canonical facts.
- Extract the narrow UML Component projection/notation from the existing prototype. Preserve exactly six components, one interface and two recorded usages; derive the provided-interface line from canonical owner/implements facts.
- Propose a section-05 browser journey combining documentation, formal drawing, canonical definitions/contracts/evidence and existing navigation. Preserve desktop/narrow, keyboard/touch, local/static and no-script behavior.
- Treat Mermaid and possible PlantUML as interoperable sources/exports/embeddings, preserving supported semantics; neither is a mandatory interactive foundation. No PlantUML toolchain or general UML engine is introduced.
- Keep Archify retirement mandatory under #179 while preserving current capabilities, original sources and verified migration outcomes. A static legacy bridge is not complete interactive parity.
- Present this design before extending implementation. Require explicit human review of the first real vertical before another diagram family. No version/tag/release.

## Owner-approved bounded Direction B refinement

The owner authorizes a B2/B3-inspired section05 journey within the existing
Component family. Keep arc42 as entry and reuse the canonical model, published
sources and three navigation modes. Improve provider/interface proximity,
relationships and contracts-first contextual reading before any broader change.
The shared delivery order and readiness are in
`docs/delivery/epic-129/bounded-direction-b.md` and #129 R6.

This does not admit schema v2, type mergers, a replacement Explorer, new global
navigation, cross-level roll-up, a new notation family, server or adapters.
CHG-ARCHIFY-RETIREMENT remains proposed. Present actual screenshots and retain
task2.4 before extension; no version/tag/release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `architecture-publication`: canonical source retrieval and section-led knowledge browsing.
- `architecture-view-navigation`: reuse existing view/identity/origin semantics in formal SVG.
- `architecture-artifact-contract`: explicit narrow notation roles and a derived-view boundary.
- `interactive-architecture-diagrams`: formal Component semantics, layout/render independence and interoperability/migration limits.

## Impact

#174 owns shared projection/notation, #175 SVG/knowledge integration, #176 existing navigation, #179 layout assessment and Archify retirement, #139 publication, #140 reader composition, #142 evidence and #143 supported guidance. Preserve completed epic work within its recorded evidence. The reviewed implementation base is 92ca26a; the working prototype remains unqualified and is retained for comparison. The design review itself added no dependency or production feature. The owner subsequently authorized implementing its first vertical with screenshots; the proposed Product Change and before-family-expansion checkpoint remain separate.

See docs/delivery/epic-129/architecture-browser-design-review.md for source findings, primary references, isolated layout evidence, reuse inventory, risks and vertical acceptance. The existing uml-architecture-reading change retains the same canonical-knowledge/first-vertical outcome; this revision changes its architecture and delivery boundaries rather than creating a second overlapping change.

### Product definition drift

CHG-ARCHIFY-RETIREMENT contains seven proposed future-state artifacts for the formal knowledge browser and Archify retirement. It validates as an overlay; accepted product authority remains unchanged. Product approval, technical design review, implementation evidence and first-vertical owner review are separate. Do not treat the prototype or this plan as approval or full retirement.

<!-- pdac-drift ids="FR-INTERACTIVE-DIAGRAMS,FR-ARCHITECTURE-EXPLORER,FR-READER-VIEW,FR-ASSISTED-WORKFLOWS,FR-CLI-COMMANDS,UC-CREATE-ARCHITECTURE-DIAGRAMS,FR-C4-DIAGRAM-WORKFLOWS" summary="Proposed architecture knowledge browser with formal views and Archify retirement; accepted authority unchanged." -->

Direct authorities inspected against the unchanged 55-artifact baseline and widened through structural impact:

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ASSISTED-WORKFLOWS" digest="sha256:dec4833cbf02197877c50ac901357e2a9873069a2be6537f6bf484f1b80e775a" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="UC-CREATE-ARCHITECTURE-DIAGRAMS" digest="sha256:1ec5f68cf7a73bff2e6d29613b060430717f21a418e0abf353fc9ec349de4e02" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

Standalone/optional-product authority, source/signature/upgrade semantics and existing navigation are retained. The separate CHG-OWNER-ARCHITECTURE-REVIEW draft is not approved by this work. No existing product capability is silently deprecated.
