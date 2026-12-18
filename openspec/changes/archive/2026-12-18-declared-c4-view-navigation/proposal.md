<!-- pdac-scope: cited -->

# Proposal

## Why

The first diagram-to-entity walkthrough is reviewable in PR177. Readers now need to enter explicitly authored C4 refinements without losing the enclosing entity, source diagram or purpose. Arc42 remains the entry and runtime/deployment remain complementary perspectives.

## What Changes

- Add optional compact view profiles, one declared parent and related-view associations to canonical Markdown.
- Validate scope, C4 levels and composition consistency in the shared graph; preserve legacy profileless views.
- Navigate context -> containers -> components with scope identity, ancestor breadcrumbs, source return and appearance/history intact.
- Offer associated runtime/deployment views and honest missing/unpublished-level states without loading every body.
- Document the actual tooling system, local application, six components and supported local deployment; preserve all60 original diagram assets.
- Execute the real browser walkthrough automatically in existing Chromium/Firefox assurance checks.

## Capabilities

### New Capabilities

- `architecture-view-navigation`: declared C4 refinements and associated perspectives over stable identities.

### Modified Capabilities

- `architecture-artifact-contract`: optional view profiles and typed scope/refinement/association edges.
- `architecture-publication`: body-free profile projection and lifecycle-safe view links.

## Impact

Owns #174 A16-VIEW-PROFILES and #176 navigation; integrates #139/#140/#142 using the first #175 bindings. Existing standalone, citations/signatures, validation and guarded upgrade guarantees remain. No package version or release is requested.

Product authority: accepted CHG-ARCHITECTURE-ARTIFACTS plus existing C4/interactive-diagram requirements. The owner explicitly approved continuing this navigation after inspecting PR177 captures. Existing FR-C4-DIAGRAM-WORKFLOWS already preserves C4 abstractions, FR-ARC42-DOCUMENTATION requires identity reuse, and FR-ARCHITECTURE-EXPLORER/FR-READER-VIEW require scoped stable navigation and reader interoperability. This delivery specializes those accepted outcomes; no canonical product baseline write or new mandatory methodology is needed.

Direct authorities assessed against the unchanged55-artifact product model, with structural impact expansion:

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

Neighbours checked and left unchanged: UC-CREATE-C4-DIAGRAMS/UC-READ-ARCHITECTURE/UC-PUBLISH-ARCHITECTURE-VIEW retain their goals; TERM-ARCHITECTURE-VIEW remains a derived presentation; BR-PRODUCT-DEFINITION-AUTHORITY and optional-product constraints still govern intent. Query/impact command contracts, citation algorithms, upgrade behaviour, ADR lifecycle and latency targets do not change. Their generic graph traversal can observe the new declared edges without a new command. Automatic code discovery, generic diagram conversion, broader artifact specializations and package publication remain outside this slice.
