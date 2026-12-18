<!-- pdac-scope: cited -->

# Design

## Context

The current-state review, exact reusable files, primary sources, feasibility result and unresolved prototype findings are in docs/delivery/epic-129/architecture-browser-design-review.md. Read that review before applying this plan. Latest owner direction requires design review before more implementation and a human section-05 checkpoint before another family.

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ASSISTED-WORKFLOWS" digest="sha256:dec4833cbf02197877c50ac901357e2a9873069a2be6537f6bf484f1b80e775a" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="UC-CREATE-ARCHITECTURE-DIAGRAMS" digest="sha256:1ec5f68cf7a73bff2e6d29613b060430717f21a418e0abf353fc9ec349de4e02" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## Goals / Non-Goals

**Goals:** formal knowledge browsing over the existing canonical model, a single derived-view pipeline, replaceable geometry-only layout, shared SVG/static output and reused navigation.

**Non-Goals:** another architecture model, general UML metamodel/engine, full editor, new mandatory diagram DSL, rewriting Explorer/CLI, runtime ELK on every page, family expansion before human review or any release.

## Decisions proposed for review

| Boundary | Contract and responsibility |
| --- | --- |
| Semantics | Existing shared compiler/validators own canonical IDs, types, contracts, relationships, lifecycle and evidence. Preserve current query/signature meanings. |
| Projection | Canonical graph + authored purpose/scope/membership/roles -> a disposable admitted view with canonical references and unavailable states. Validate meaning once; a connection is drawn as a connector retaining its canonical ID. |
| Notation | Admitted view -> supported Component glyph/label/connector specifications. Derive provided interface only from owner/implements facts; usage notation is explicit. No inferred UML ports/packages/composition. |
| Layout | Glyph/label bounds and incidence -> normalized positions, geometric anchors and routes. ELK is the candidate adapter. Its geometric ports do not become UML entities. |
| Rendering | Admitted notation + immutable normalized geometry -> escaped accessible SVG/static publication. Keep wrapper/inspector code outside the SVG serializer. |
| Interaction/navigation | Existing canonical routes/source-unit registry + presentation state -> selection, contextual knowledge, camera, history and source return. No semantic mutation or relayout merely on inspection. |

Use the existing graph/compiler, metadata-first source loader, diagram entity projection and #176 navigation. Extract responsibilities from uml-component.mjs and generic knowledge interaction from native-viewer.mjs without forcing a new framework or replacing working contracts. Review optional notation and generated-publication compatibility before acceptance.

For the first vertical, propose ELK Layered at publication time with a directly reviewed pinned dependency, stable input ordering, nonzero seed and measured label/glyph sizes. Normalize a whitelist of geometry fields; raw internal $H fields varied in the isolated probe. Cache by source/projection/notation metrics/options/version. Five normalized layouts matched; actual browser legibility is unqualified. Existing Dagre consumers and Mermaid need not be rewritten. A local worker is an option only if later explicit layout interactions justify it.

Mermaid/PlantUML interoperability preserves declared sources and semantics with an explicit translation matrix. Do not add a PlantUML parser/toolchain or mistake export syntax for the interactive model. Generated output is disposable and provenance-bound.

## Risks / Trade-offs

- [Six boundaries become six frameworks] -> small functions/adapters at existing owners, one canonical source and no speculative abstraction.
- [Notation or ELK invents architecture] -> explicit supported Component policy, canonical endpoint/provenance checks, geometric anchors distinguished from UML ports.
- [Compact geometry clips text/symbols] -> actual measurements, glyph/label/arrow bounds and browser Fit captures; ELK does not measure our text.
- [Payload or relayout harms browsing] -> build-time first layout, selected-only bodies, no geometry change on hover/selection, separate existing latency qualification.
- [A legacy static bridge silently reduces capability] -> preserve each supported outcome until verified replacement or a separate explicit product decision; selected preview/provenance remain truthful.
- [Prototype screenshots hide open defects] -> qualify token-aware markers/duplicates, filtered lifecycle, root routes, nested static SVG IDs, modal cleanup, touch scroll and canonical retry/race behavior. Latest fixes remain unverified.

## Migration Plan and human checkpoints

First present/review this design. Then admit the shared projection/notation contract and one section-05 ELK/SVG Component browser. Reuse six existing components, IF-ARCH-QUERIES and the two canonical connections. Verify source/identity preservation and browser behavior, produce source-bound combined/definition/full-Fit/deliberate-camera captures, and obtain explicit owner review before another family or broad migration.

Only after that checkpoint, scope the #179 capability/migration matrix and retire vendor/code/tooling with replacement evidence. Preserve original sources and historical records. CHG-ARCHIFY-RETIREMENT stays proposed until product review; do not edit the accepted product model or merge an unreviewed new default. No version/tag/release. ELK integration itself is not implemented by this design revision.
