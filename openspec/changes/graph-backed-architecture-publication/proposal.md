<!-- pdac-scope: cited -->

# Proposal

## Why

The narrative reader and the planned Architecture Explorer must present the same identified Markdown units and relationships. Publication needs a shared metadata, routing and body-resource boundary so selective reading does not produce a second authored model or eagerly load every architecture body.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-VIEW" digest="sha256:3e258fedf716972d2e2905974920be0bd4e9e44fb5f074b6fb5fc00925f36b45" -->

## What Changes

- Project the admitted architecture graph and citation observations into a versioned, deterministic publication dataset with stable qualified-ID routes and content-bound build provenance.
- Share allowed source units between narrative routes and artifact detail routes; folder overview loads metadata first, with locally loadable detail resources, and self-contained HTML retains readable artifact/list/detail navigation.
- Preserve the existing site build modes, source/diagram contracts, base-path behavior, source-safety checks, standalone operation and prior outputs on bounded publication failure. Record omissions and as-of states explicitly.
- Qualify actual folder local-file/non-root static hosting and self-contained local-file/static hosting in Chromium and Firefox, including exact CSP and resource behavior. Safari/WebKit is excluded by owner decision.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="UC-PUBLISH-ARCHITECTURE-VIEW" digest="sha256:9ce6cd65b911aeec3601b986283f966a0232a1c59a3534f975fff4c3abddea9c" -->
<!-- pdac:cite id="UC-READ-ARCHITECTURE" digest="sha256:43f7ea1726a9e26689b8741f153ad919563655653584b9cc13bca10885e8b985" -->

## Capabilities

### New Capabilities

- `architecture-publication`: A source-safe projection of identified architecture units, metadata-first resources, stable routing, reproducible provenance and compatible static publication modes.

### Modified Capabilities

None. Existing `interactive-architecture-diagrams` remains authoritative for diagram JSON, native/Mermaid rendering, previews, publication ownership and diagram interaction. This change consumes and preserves those behaviors instead of redefining topology from diagrams.

## Impact

Owns #139 (A11) under epic #129 R3. Expected implementation areas are the existing generator, shell data boundary, shared reader/source selection and publication tests. #140 owns desktop Explorer layout and interaction; #141 owns external projections; #142 owns the full performance/platform/provider matrix and real-reader outcomes; #143 owns stable eligibility. This change does not install a UI framework, backend, service, CALM format or mandatory ProductShape dependency.

## Product authority and analysis

Implements `CHG-ARCHITECTURE-ARTIFACTS`, owner-approved and natively applied, accepted through PR #144 merged as `c987797b1973194f4fce3f5abd6668d7e636e7a8`. The complete 55-artifact model was read during the epic analysis. Public inspect and impact were rerun for every cited artifact above; their current texts were read. Direct/transitive neighbors ACT-ARCHITECTURE-READER, ACT-REPOSITORY-MAINTAINER and BC-ARCHITECTURE-KNOWLEDGE were checked for authority and audience; their definitions do not change. Exploration, validation, upgrade and binding behavior remain with their owning issues. No product-definition drift or product-model edits are proposed.

## Named inputs and readiness

Graph source `855fc7313745b2342f496fb2cb5dd782fb27708c` is Sol-admitted, integrated at `388ec11881e5e252488d4fa2dabb0ffe214ccb24`; explicit profile producer `51855db4dac65d46d5ed6eef10b09364f146ab5d` is admitted and canonically synchronized. The #134 full citation report/state API is admitted at `6dd89e726939efda2ca64f07debbca608b6c6d63`, with publication-snapshot fixes `e4ee7b28991978829fe48aac77aaf6ee9e1e72a4`, `a9495196a0748f7d3819654704e86fa52bce3a72` and `9fa7fc408238c08941dce97311e280062bcce4c1`; the publisher uses `verifyArchitectureCitations` over the same base graph and selected scope, plus `selectArchitectureLifecycle` from the admitted graph producer. The pure parser `57b17646644c89f868f4106a567b2f28c778ce33` and digest `535ae41e31922435bf3b2fe85dd4eb02b8f8e7bf` remain separate inputs. #135 optional provider and #136 validator contracts are required at integrated completion. Full #142 seed `e85c8a3c4ffcd9d32e461cf827a42e4c963d2cb0` is admitted for measurements, not already qualified.

Source admission permits isolated implementation and candidate integration; it does not permit release-line integration or claim stable eligibility.

The measured snapshot startup bottleneck adds task 3.4: share generated bodies between the existing application loader and no-script fallback instead of serializing them twice. This is a generated-storage implementation change under the existing reader requirements, with no new authoring format, dependency or product authority. The recorded partial failures and final qualification obligations remain visible.
