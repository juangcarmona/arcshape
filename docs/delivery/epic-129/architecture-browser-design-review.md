---
epic: 129
status: owner-authorized-first-vertical
source-base: 92ca26a95d2aca4c8cbef02ede3d82f9e1833e00
implementation: first-vertical-qualification
human-checkpoint: required-before-family-expansion
---

# Architecture browser with formal views: design review

This document records the design-review checkpoint and its evidence at that
time. Implementation subsequently resumed with owner authorization. The six
responsibilities below are now separated, ELK 0.9.3 is directly pinned, and the
first Component view and selected legacy static bridge are implemented. The
prototype defects listed below are historical qualification inputs, not a
current defect inventory. Final source-bound checks and captures are recorded
separately in the delivery evidence; human acceptance remains open.

The owner changed the architectural direction on 2026-12-18: ArcShape is a browser of architecture knowledge with formal notation. Keep the canonical Markdown model, semantic graph, contracts, queries, citations, upgrade and navigation capabilities. Archify retirement remains required. The initial result is a real section-05 knowledge journey, not a general UML engine or a new authored graph.

This review supersedes the earlier direction of expanding the coupled Dagre/SVG component renderer. The owner subsequently authorized continuation through a complete first vertical and screenshots. The before-family-expansion human checkpoint remains. No ELK dependency was added, no accepted product baseline changed, no PR merged and no package version/tag/release was published by this design revision.

## Current evidence and its limits

The checked base is PR #178 / main 92ca26a. On the preserved working branch, a small SVG component prototype already resolves actual architecture IDs and shares canonical narrative loading. One exploratory Chromium1440 journey passed pointer/keyboard selection, zoom/pan, definition reading, source document/Explorer return, dark appearance and local-file access. Its source predates the latest review fixes. Earlier focused tests passed 10/10 and a separate CLI copy built the real UML publication with the Archify asset directory physically absent, retaining all 60 legacy diagram asset bytes. These observations establish useful reusable work; they do not qualify the latest dirty source, all browsers, full vendor retirement or the proposed ELK design.

The prototype has six canonical components, one interface and two usage connection records. The provided-interface line is derived from the query component's explicit implements-interfaces fact plus matching interface owner; it is not another authored connection or a new entity.

## Known prototype work still open

The selected legacy image/provenance handling is still incomplete: the UML fallback prefers an SVG over the PNG actually referenced by Markdown and does not establish source/preview equivalence. The latest parser-aware marker, duplicate/lifecycle, nested-static-SVG, modal and touch fixes have not been retested. The notation contract also needs explicit static-perspective consistency before admission. Root README markers are currently rejected by the latest prototype rather than fully navigable. These are concrete qualification tasks, not acceptance established by the earlier successful Chromium capture.

## Six responsibilities and ownership

| Responsibility | Canonical input and output | Reuse / required change |
| --- | --- | --- |
| Architectural semantics | Existing typed Markdown, stable IDs, responsibilities, interface contracts, endpoints, evidence, lifecycle and semantic graph. | Retain registry/compiler/queries/citations. Validate meaning once through the shared contract. No renderer or layout engine creates facts. |
| View projection | Authored purpose, scope, membership, C4 profile and explicit supported notation roles; produces a derived admitted view with canonical references and unavailable states. | Extract pure projection from uml-component.mjs. Connections become selectable connectors while preserving connection IDs; source/target/interface come from canonical records. No copied definitions or separate graph authority. |
| Formal notation | Admitted view plus the supported UML Component policy; produces glyph, label and connector specifications. | Isolate the explicit component glyph, provided-interface circle and dashed open-arrow usage with use keyword/legend. No inferred packages, diamonds, composites, sockets or semantic ports. |
| Layout | Glyph/label bounds, attachment constraints, stable IDs and edge incidence; produces geometry only. | Evaluate ELK Layered behind a small adapter. Normalize returned coordinates/routing; exclude internal fields. ELK ports are geometric anchors, not UML Port entities. |
| Rendering | Admitted notation plus immutable geometry; produces escaped accessible SVG and static publication. | Separate pure SVG from inspector/dialog HTML. Static and interactive views share the same geometry; SVG DOM IDs map to canonical identity/provenance. |
| Interaction and navigation | Canonical IDs, publication/source registry and presentation state. | Reuse selection, source loader/cache, reader/Explorer routes, C4/related-view navigation and history. Extract common knowledge/controller behavior from native iframe glue. Camera changes do not mutate scope or recompute layout. |

These are responsibility boundaries and small data contracts, not six frameworks, services or new authored file formats. In-memory projections and layout caches are disposable generated data with source/config/notation/layout fingerprints. They never become another architecture definition. Use existing infrastructure before adding an abstraction.

## Reusable work and concrete coupling

- Retain the complete canonical artifact graph, metadata-first CLI lookup, impact/proposal validation, citations/signatures, source-unit allowlist, lifecycle selection and guarded upgrade. The arc42 table remains the section guide.
- Reuse diagram-entities.mjs and shell.mjs's exact-ID entitySourceRoute/readEntityDefinition functions, which read the same allowed source unit as the ordinary reader/Explorer. Keep selected-only body loading, cache reuse, retry and stale-result guards.
- Preserve the existing view-profile/refines/related-views contracts and #176 behavior. C4 refinement, runtime/deployment association, editorial organization and geometric zoom remain distinct.
- Retain the explicit optional notation roles as a proposed narrow contract under #174; review and validate them before treating the extension as accepted. Old views without notation remain valid. Review any generated publication metadata extension rather than silently replacing public contracts.
- Split uml-component.mjs: it currently resolves semantic records, constructs a Dagre graph, calculates geometry, generates glyphs and paths, builds SVG and emits inspector/dialog markup. Replacing only the layout call would retain the wrong coupling.
- Separate the generic SVG/knowledge controller from native-viewer.mjs's legacy iframe bridge. Reuse its behavior and tests where contracts fit; do not rewrite the Explorer or force a new interaction framework solely for sharing code.

## SVG + ELK.js assessment

ELK.js computes layout; it does not supply architectural semantics, UML notation, SVG rendering or browser navigation. ELK Layered supports directed layered layout, orthogonal routes, constrained geometric ports, edge labels and compound graphs. Those features make it a credible candidate for readable architecture views, especially attachment points, edge routing and disconnected elements. They do not prove that our interface will be legible or that arbitrary layouts satisfy UML.

The current lockfile already includes elkjs 0.9.3 transitively through Mermaid. No installation was necessary for this evaluation. Its installed bundled JS is 1,606,238 bytes. If adopted, use a directly declared reviewed pinned dependency and local packaging/attribution rather than relying on a transitive accident. Keep the first vertical's layout build-time; the browser consumes generated SVG/geometry and a small knowledge/navigation controller. Re-layout in a locally packaged worker is a later option only if actual interaction requires it. Do not send the layout engine or a body corpus to every overview merely to select an entity.

An isolated Node 22 probe consumed the real view's canonical IDs and authored graph endpoints: six components, one interface, two usage edges and one derived provided-interface line. Five calculations produced identical normalized geometry with zero estimated node-box overlaps. This used approximate input label boxes, not measured browser glyph bounds; it proves feasibility only. The raw returned objects had changing internal $H fields. Therefore raw ELK JSON must not be used directly as publication identity, signed source or reproducibility evidence. The report retains raw hashes and normalized geometry hashes separately.

Use stable input order, a fixed nonzero seed, pinned engine/options and reproducible label measurements. ELK documents that seed 0 can use system-time randomness. Cache normalized geometry by source, admitted projection, notation metrics and engine options. Recompute only for a changed view or an explicit layout action; hover, selection and reading a definition reuse the existing geometry.

Sources: [ELK.js](https://github.com/kieler/elkjs), [Layered features](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html), [JSON geometry and label sizing](https://eclipse.dev/elk/documentation/tooldevelopers/graphdatastructure/jsonformat.html), [port constraints](https://eclipse.dev/elk/reference/options/org-eclipse-elk-portConstraints.html), [random seed](https://eclipse.dev/elk/reference/options/org-eclipse-elk-randomSeed.html). Notation authority: [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/About-UML).

## Mermaid and PlantUML interoperability

Preserve existing supported Mermaid authoring/reading. Treat Mermaid and a possible PlantUML adapter as import/export or embedding mechanisms with an explicit supported translation matrix. Neither is required as the interactive browser's semantic authority or layout/rendering foundation. Do not add a PlantUML/Java toolchain for the first vertical. Preserve source IDs where a supported exchange can carry them, and disclose unavailable translations or lost interactivity; syntactic validity is not semantic equivalence. Generated exports are derived and never a second hand-maintained architecture model.

## Risks and required controls

| Risk | Required control before wider delivery |
| --- | --- |
| A second model appears as notation/projection/ELK JSON. | Only canonical Markdown owns identities, definitions and endpoints. Resolve labels and facts through IDs; generated anchors/cache/coordinates carry provenance and cannot author semantics. |
| Attractive symbols imply unrecorded UML meaning. | Validate the narrow Component subset against explicit roles, owner/implements and usage facts. An enclosing application is declared scope, not an inferred UML package/composition. Absent arrows do not prove independence. |
| Layout is correct but text, labels or arrowheads overlap. | Measure actual glyph/text bounds before layout, reserve pictogram space, constrain attachment/routing and verify browser SVG boxes and full-diagram Fit captures. ELK does not measure our text for us. |
| Payload, latency or unstable layout harms browsing. | Build-time layout for the first case, metadata-first publication, source-bound cache/fingerprints, normalized geometry, selection without relayout and separate existing performance qualification. No millisecond SLA is inferred from this probe. |
| Migration loses adopter capabilities or claims stale previews are fresh. | Inventory every current capability and source family. Static legacy previews are an interim bridge, not full parity. Preserve the selected PNG/SVG and disclose unverified source equivalence; do not remove an existing supported capability without its verified replacement or a separate explicit product decision. |
| Input/history/fallback correctness is hidden by a good screenshot. | Qualify parser-aware markers and duplicate occurrences, excluded lifecycles, root/section route rules, retry/race behavior, nested static SVG with valid IDs, modal cleanup, touch document scrolling and keyboard camera access. Latest prototype fixes remain unverified. |

## First vertical: section 05 of ArcShape

Use the existing VIEW-CLI-COMPONENTS and its six component records: BLK-CLI, BLK-GRAPH, BLK-QUERIES, BLK-CITATIONS, BLK-READER and BLK-UPGRADE. Reuse IF-ARCH-QUERIES, CONN-CLI-QUERY and CONN-QUERY-GRAPH. Keep BLK-CLI-APPLICATION as scope and the existing C4 component profile as abstraction metadata. No extra invented components, ports or dependencies.

The outcome is a browsing journey: open arc42 section 05, read its explanation, inspect the formal drawing, select the query component and its provided interface, inspect a usage connection, read the exact canonical definition/contract/evidence, and follow existing related knowledge/navigation with a reliable return. Interface realization derives from the existing explicit implements fact. The diagram does not substitute for the runtime sequence or deployment model.

Qualification before the human checkpoint:

1. Exact identity/meaning: six components, one interface, two usage dependencies, one provided-interface line; all glyphs/connectors resolve to canonical records or located authored facts. Invalid/missing/lifecycle-excluded facts are explicit. No synthetic semantic graph.
2. Layout independence: the same admitted projection retains IDs, endpoints and provenance across layout options. Repeat identical-source builds and compare normalized SVG/geometry; validate actual text, glyph and connector bounds. Show focused Fit separately from deliberate zoom/pan.
3. Useful reading: documentation, diagram and selected knowledge work together at 1440 × 900 and 1920 × 1080; verify a narrow layout, light/dark, keyboard, touch scroll/pan, Back/Forward, source return, local-file/non-root publication and readable no-script output. Only an explicit selected-definition action loads that body's resource.
4. Archify independence: the replacement path executes and ships no Archify viewer; a copy without vendor assets can build it. Report whole-package retirement separately. Preserve original sources and selected readable legacy output while migration is open.
5. Human review: the owner checks notation and the complete knowledge journey using both technical and nontechnical reading. This is the required scope checkpoint, not an invented statistical study or a waiver of remaining qualification/release policy. No other diagram family starts before this result is reviewed explicitly.

## Issue ownership and precedence

#174 owns shared semantic/notation and derived-view contracts; #175 owns formal figure/connection identity resolution and SVG/knowledge integration; #176 retains and verifies existing C4/related-view navigation; #179 owns the layout adapter decision and Archify retirement/migration. #139 preserves publication/resources, #140 reader composition, #142 evidence and #143 supported guidance/interop.

Order: current design review -> shared projection/notation contract -> one ELK/SVG Component vertical -> integrated browser checks and captures -> human review -> separately scoped migration/families. Keep completed epic deliverables accepted within their actual evidence. No reimplementation of canonical graph, CLI, citations, upgrades or existing navigation.

CHG-ARCHIFY-RETIREMENT remains a proposed Product Change overlay; accepted product authority is unchanged. OpenSpec uml-architecture-reading is revised as the delivery plan. Current implementation remains a preserved diagnostic prototype and the SVG+ELK result is not yet implemented or visually accepted. No version/tag/release.

## Governance verification for this design revision

- OpenSpec uml-architecture-reading validates in strict mode.
- Accepted Product Definition remains 55 artifacts with 0 errors/0 warnings; docs/product/model is unchanged.
- CHG-ARCHIFY-RETIREMENT remains proposed; its seven complete future-state artifacts validate as an overlay with 0 errors/0 warnings.
- OpenSpec consumer verification reports 72 current documents and 699 current citations, 0 stale/tampered/unresolved or classification errors.
- Epic #129 and children #174/#175/#176/#179/#139/#140/#142/#143 carry the R5 direction/ownership/DoR and were read back after mutation in repository juangcarmona/arcshape, ID 1421716074.
- Implementation is paused. The preserved prototype includes the prior implementation and in-flight corrections retained when work stopped; this revision changes planning and evidence only. Final runtime qualification, ELK integration and full Archify retirement remain open.

## Owner-provided vision: reconciliation

The complete supplied vision is preserved in [references/owner-architecture-browser-vision.md](./references/owner-architecture-browser-vision.md). Its conversation link is recorded, but returned a login page rather than accessible conversation content. This reference complements the design; it is not an approved replacement specification.

Adopt the distinction between artifact identity, the purpose of its view and notation. The registry really has 19 artifact kinds; use the proposed entity/relationship/view/knowledge/evaluation groups as presentation facets, not new exclusive canonical types. Connection and deployment records can be selectable connectors/assignments while retaining their canonical IDs. Decisions, risks, quality and concepts enrich the knowledge inspector and optional later overlays rather than becoming arbitrary UML component boxes.

Keep these qualifications: an interface is not automatically a UML Port; ELK attachment ports are geometric. A canonical entity keeps its actual architectural meaning when reused across C4 levels; zoom does not turn a component into a system. Sequence lifelines and deployment occurrences can reference the same software entity, but execution order/instances/assignments require their own explicit source facts. Knowledge overlays must remain visually distinct from UML dependencies and preserve the base notation. The reservation examples are illustrative only.

The first knowledge journey can already use real related facts: QSC-SELECTED-ARCHITECTURE concerns BLK-QUERIES and BLK-GRAPH; RISK-SOURCE-DRIFT affects BLK-GRAPH and BLK-CITATIONS. Show those existing links when their element is inspected. Do not invent ADR bindings or treat absent links as proof that no decision exists. Defer the full overlay toolbar and additional diagram profiles until the first-vertical review.

The suggested later-family list is a roadmap candidate, not implementation admission. ELK is evaluated for structural layout; sequence requires temporal ordering/layout and must not be forced into the structural engine. Mermaid and PlantUML retain the interoperability role already described.

## Execution authorization after review

The owner subsequently said to continue to the end and would inspect screenshots periodically. This authorizes completing the reviewed first section-05 vertical and its qualification; it does not waive the explicit checkpoint before another diagram family. Product Change status remains proposed and does not attest product approval or delivery. New implementation work resumes under this bounded scope. Existing capability/retirement inventory and tests can progress without admitting another notation family.
