<!-- pdac-scope: cited -->

# Proposal

## Why

ArcShape's product model now calls for reusable architecture artifacts, but maintainers and assistants need packaged templates that explain each artifact family without loading a monolithic guide or forcing every arc42 heading into a separate file. This change delivers that authoring guidance and a complete synthetic example against the registry contract from #130.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->
<!-- pdac:cite id="CON-ARC42-FRAMEWORK" digest="sha256:11948980ab0be21b0a7a61b2bc2d428ec4adeb5b73d808aa3d7df1b6b8329e79" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

## What Changes

- Package a concise catalog and on-demand family templates for every kind in the accepted #130 registry, with shared metadata, optional arc42 section guidance, and extraction/merge advice.
- Add one complete synthetic F-CORE example source with reusable identities, runtime/structural/deployment views, evidence and inference labels, and a deterministic IF-RESERVE routing manifest.
- Document incremental adoption, ADR section 09 placement, narrow source attribution and licensing, and product-binding slots that preserve ProductShape as the product-intent authority.
- Keep the standalone templates and example independently complete. Executable ProductShape-bound integration acceptance is owned by #135 and remains pending until that contract is accepted and exercised; it does not gate A02 completion, and this change does not invent provider behavior or claim integration success.

<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `arc42-section-guidance`: define packageable granular templates, on-demand routing, and the complete related worked example.

## Impact

Adds static package assets under `packages/cli/src/templates/architecture/` and focused contract/packaging tests. The full product definition was reviewed before selecting scope. Impacts checked include `FR-ARCHITECTURE-ARTIFACTS`, `UC-DEFINE-ARCHITECTURE-ARTIFACTS`, `CON-ARC42-FRAMEWORK`, `FR-ARC42-DOCUMENTATION`, `BR-PRODUCT-DEFINITION-AUTHORITY`, `CON-STANDALONE-ARCHITECTURE`, `FR-PRODUCT-DEFINITION-LINKS`, `TERM-ARCHITECTURE-ARTIFACT`, and `TERM-APPROVED-PRODUCT-DEFINITION`; the product-binding and architecture-authoring documents cite the applicable subset. Related neighbors checked and excluded from this delivery scope include the actors, bounded context, documentation creation/maintenance, ADR, reverse-engineering and product-link use cases, the architecture graph/context/assisted-workflow/CLI requirements, and the establishment journey because this change supplies templates without changing those behaviors. The delivery implements the applied `CHG-ARCHITECTURE-ARTIFACTS`; its merge acceptance remains separate.
