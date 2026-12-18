<!-- pdac-scope: cited -->

# Tasks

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

## 1. Stable, understandable inspection

- [x] 1.1 Separate inspected entity and neighborhood anchor; keep visible membership/world positions and camera/scroll stable on visible-node selections, with an explicit re-anchor action and meaningful regression coverage.
- [x] 1.2 Fit initial content, explain named section filters/counts and available actions, remove the empty details rail, and disclose advanced filters/provenance while preserving all capabilities and uncertainty labels.

## 2. Verification and delivery

- [x] 2.1 Exercise pointer/keyboard inspection, re-anchor, filters/clear, C4 levels, source return, browser history and appearance at both desktop sizes in Chromium and Firefox, including supported file/non-root routes; inspect real captures.
- [x] 2.2 Run affected checks, verify product citations and OpenSpec, and independently review the final combined source. Record actual failures and fixes; do not claim owner acceptance or latency qualification.
- [x] 2.3 Capture the committed candidate with exact source/build/browser identity and confirm the evidence includes actual checks. Keep one focused public PR, CI/merge status, owner walkthrough and the explicit no-release boundary separate.

## Admission and precedence

The owner explicitly requested this usability improvement after testing port8865. It stays within accepted CHG-ARCHITECTURE-ARTIFACTS and the unchanged Explorer/reader requirements assessed in the proposal. This requested implementation continues the previously authorized full OpenSpec delivery cycle; it does not stop at proposal creation. arc42 remains the entry. No package version, tag or publication is authorized.

## Workflow follow-up

- Synchronize/archive completed specs after independent verification and final citation checks.
- Keep CI and owner acceptance separate; do not publish a version.
