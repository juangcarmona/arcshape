<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md. PR177 provides explicit native figure mappings and origin-preserving Explorer routes. The graph already owns logical composition and lifecycle selection. New navigation must consume authored semantics, not derive architecture from a layout or file tree.

<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->

## Goals / Non-Goals

Deliver the next bounded context/container/component journey and related runtime/deployment perspectives. Preserve all original diagrams, canonical identities and lazy bodies. No external renderer, new language, automatic code extraction, mandatory product provider, package versioning or release.

## Decisions

1. Use optional `view-profile: {purpose, perspective, scope, c4-level?}` with strict shape and purpose max240. Profileless views remain valid. A nested scope emits `view-scope`/`scoped-views` with `view-profile.scope` source provenance. The special nested-reference path follows existing endpoint/runtime-step patterns; it is not another model.
2. Use scalar `refines` and derived `refined-by` for a single truthful ancestor chain. Static C4 levels are adjacent; context/container share system scope, while deeper scopes must be parent members with explicit part-of ancestry. Directional `related-views`/`related-view-from` keeps complementary perspectives separate. A multi-parent breadcrumb language is unnecessary for this slice.
3. Advance graph compiler semantics/cache identity for new edges. Ship the optional authoring guidance and document package-first adoption; deterministic upgrades do not invent profiles or migrate authored diagrams.
4. Project qualified profile references in publication. Pre-index metadata where needed, preserve lifecycle exclusions, and do not load target bodies to discover navigation. Selected enclosing scopes can stay in details outside child membership, using the existing outside-view route capability.
5. The reader shows a compact declared-level header and ancestor trail. Native inspectors and typed view records provide contextual entry. Preserve source `from`, appearance and browser history; map pan/zoom is independent. Absent levels and excluded targets are explicit.
6. Dogfood uses BLK-ARCSHAPE as system and BLK-CLI-APPLICATION as executable application. Existing BLK-CLI remains the dispatcher component; the five collaborating modules and dispatcher belong to the application. Retarget the original container figure to that application. Reuse VIEW-CLI-CONTAINERS; add only context and component C4 views. Component purpose is static decomposition/responsibilities; runtime declarations carry calls separately.
7. A real local environment, Node host and software assignment support a separate deployment view. This is the documented supported topology, not a customer's observed production environment. Existing native diagrams stay at their section locations with identical asset bytes.
8. Reuse the existing assurance job: build one source-pinned interactive site, run the real walkthrough in both required engines, retain captures and aggregate both results. CI must no longer skip the test for an unset local-preview variable. Publication/version workflows remain untouched.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->

## Risks / Trade-offs

- Relabelling arbitrary file groups as C4 creates false meaning: authored profiles, explicit composition checks and reviewed scope prevent automatic inference. The existing container view is documented as a partial mapped selection.
- Filtered ancestors could manufacture a breadcrumb: show unavailable parents and preserve the true declared chain.
- A scope selected outside members could pollute the map: retain details and scope header without adding it as a node.
- More metadata could saturate context: bounded purpose and metadata-first lookup retain whole-body selection and existing byte budgets.
- Broad legacy performance remains unqualified: report new functional results only and keep release gates separate.

## Migration Plan

Optional package-first authoring; legacy views need no edits. Existing IDs and original source assets survive. New self-documentation records clarify structural boundaries and preserve the entrypoint identity. Rollback removes profiles/navigation declarations and restores explicit composition metadata; it never rewrites diagram assets or publishes a package.
