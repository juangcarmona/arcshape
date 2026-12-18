<!-- pdac-scope: cited -->

# Tasks

<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## 1. Contract and canonical example

- [x] 1.1 Add optional diagrams schema and its contract documentation; verify generated schema parity and structural negative cases.
- [x] 1.2 Add VIEW-CLI-CONTAINERS and its section05 link using existing entity IDs; verify the graph and original diagram assets/placements remain valid.

## 2. Bound reader journey

- [x] 2.1 Resolve safe explicit per-occurrence bindings with membership/lifecycle/ambiguity diagnostics; verify positive and adverse unit cases.
- [x] 2.2 Show canonical knowledge and declared relationships from native selection with keyboard/unbound/clear parity; verify the browser journey and no stale entity state.
- [x] 2.3 Enter authored-view Explorer and restore diagram/selection/history/appearance on return; verify non-root hosting and local-file flow.

## 3. Reviewable evidence

- [x] 3.1 Run affected graph/schema/publication/browser checks and OpenSpec/product citation verification; retain exact results and independently review the combined diff.
- [x] 3.2 Capture the actual section -> entity -> scoped Explorer -> return at both desktop sizes in Chromium/Firefox; present screenshots before any expansion.

## Workflow follow-up

- Keep full #174/#175/#176 acceptance and existing latency/release gates separate from this first slice.
- Sync/archive only after the actual implemented scope is reviewed and verified; no further profiles or diagram families before the owner sees the captures.

CI reconciliation: corrected head f17f87975f1d4ed145ff48336e173129fbce9f86 passed all nine required and fourteen non-skipped checks. PR177 merged at 82928798dea1b83f59637e5520094ba4a0d4b30f. Commit-message corrections preserve the captured source/evidence trees; original captured commits remain reachable through docs/175-captured-source. No package release follows.
