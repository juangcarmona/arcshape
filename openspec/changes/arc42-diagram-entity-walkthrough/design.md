<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md. The native renderer already has a constrained selection bridge; the publication graph and Explorer already have stable identities. Their missing connection is an explicit view-owned mapping. Existing original diagram assets remain immutable for this change.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

## Goals / Non-Goals

Deliver two real bindings and an origin-preserving journey. Broader ontology profiles, C4 transitions, Mermaid mappings, semantic groups/edges and automatic code discovery remain in their separate issue scopes. The first demonstration does not claim whole-issue or release qualification.

## Decisions

1. Extend optional architecture-view frontmatter with `diagrams: [{ source: "./diagrams/containers.archify.json", nodes: { cli: BLK-CLI, maintainer: STK-MAINTAINER } }]`. `source` is relative to that view's file; each binding names an existing view member. The view owns the association, so no untyped sidecar or duplicate entity store is needed. This is #174 A16-DIAGRAM-MIN.
2. Registry/schema validates structure; publication resolves sources only through its safe admitted native-reference inventory, validates native node membership and canonical view membership, and diagnoses ambiguity. Diagram occurrence identity must follow its actual source reference rather than equal JSON bytes. A lifecycle-excluded entity is unavailable, not a reason to bypass publication selection. The general CLI does not claim to validate native source semantics in this first slice.
3. Reader-owned inspection resolves only validated data. The child renderer continues to send local selection through its constrained bridge; it does not receive authority to navigate or access parent storage. Inspection updates/clears with native selection. Structured metadata and declared relationships come from canonical graph records, including relationships authored by other records.
4. Open the existing stable entity route with the owning view ID and a validated origin route. Return restores the native selection and diagram position, with keyboard focus. Preserve current appearance and existing history behaviour. Full authored bodies remain in their existing on-demand source loader.
5. No compulsory migration: adopters update their ArcShape package before opting into the new field; older closed-schema tool versions may reject it. Existing documents without bindings remain unchanged. Upgrade never invents semantic bindings. Snapshots retain readable static figures.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

## Risks / Trade-offs

- Partial mapping may look complete: label unbound shapes and describe the two-member view scope.
- Equal native contents at different locations may leak identity: resolve authored reference provenance per occurrence, with a regression fixture.
- Selection/history or filtering may show stale detail: test clear/relation/Back/theme and unavailable-member cases.
- Existing performance misses remain: report only observed first-slice behaviour; no latency waiver or stable-release claim follows.

## Migration Plan

Optional additive field, package-first authoring, no implicit source rewrite. Remove the new view declaration to roll back this demonstration; original diagrams and entities remain intact.
