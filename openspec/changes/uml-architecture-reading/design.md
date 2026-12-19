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

### Owner semantic-colour refinement

The owner supplied a definitive light/dark semantic palette and then explicitly assigned infrastructure-node and deployment-environment to blue slate (`#47536B` / `#8E9AB0`). Quality remains distinct slate grey (`#56607A` / `#A9B2C5`); debt retains magenta. This is a refinement of the same Component pilot and existing metadata Explorer, not admission of a Deployment or other notation family, nor completion of the human checkpoint.

Implement one small ArcShape-owned presentation-token module. Map all nineteen registered canonical kinds explicitly to the eleven supplied families; shared normative crosscutting concepts use the decision/strategy family. Type-to-family is presentation policy, not a second ontology. Section accents describe editorial purpose; mixed risks/debt remain editorially neutral and individual artifacts keep their own kind. ProductShape's correspondence is visual only, without an import or runtime dependency.

Semantic hue belongs to the artifact. UML/C4 glyph, exact-type label and icon retain their separate meanings. Hover, focus, selection and related-node inspection add an outer blue ring/emphasis instead of replacing semantic border/fill or desaturating neighbours. Relationships retain neutral base paths and their original direction/arrow/dash notation under any interaction emphasis. Decorations do not affect ELK inputs or canonical endpoints.

Use the correct appearance pair and at most six-percent light tints, with neutral descriptive text. Recomputed sRGB-composite minima on the existing surfaces are 5.407:1 on white and 4.657:1 on the six-percent tinted `#F6F7F9` panel. The newly supplied infrastructure pair gives approximately 5.77:1 on `#1A2029`, lower than the original ten-family minimum but above normal-text contrast. Verify actual rendered styles, selected/dimmed states, force-colour meaning, keyboard and source/history behaviour. This does not claim colour-vision usability or complete WCAG conformance from arithmetic alone.

### Retirement sequence

First present/review this design. Then admit the shared projection/notation contract and one section-05 ELK/SVG Component browser. Reuse six existing components, IF-ARCH-QUERIES and the two canonical connections. Verify source/identity preservation and browser behavior, produce source-bound combined/definition/full-Fit/deliberate-camera captures, and obtain explicit owner review before another family or broad migration.

Only after that checkpoint, scope the #179 capability/migration matrix and retire vendor/code/tooling with replacement evidence. Preserve original sources and historical records. CHG-ARCHIFY-RETIREMENT stays proposed until product review; do not edit the accepted product model or merge an unreviewed new default. No version/tag/release. ELK integration itself is not implemented by this design revision.

### Owner navigation refinement

The owner requests a simpler and cleaner reader. Continue the same Component
pilot: one native appearance selector, a genuine section disclosure tree and a
compact contextual inspector. Keep arc42 visibly current throughout section
reading; section-title navigation and child expansion are separate actions.
Open the active source's section and folder ancestors on direct links and return,
while leaving unrelated sections closed initially. Compact section rows use
semantic icons, titles and two-digit arc42 numbers instead of acronym boxes.
Build revision stays discoverable in help rather than occupying the reading bar.

The entity selector doubles as its visible title; retain an accessible canonical
heading and show a distinct canonical name when a legacy glyph label differs.
Responsibility is available through a native disclosure; reading the narrative
remains explicit. Keep purpose, scope, C4 level, relations, camera and source
return. Desktop controls are compact with comfortable coarse-pointer targets.
Keyboard operations on native selects must not trigger section shortcuts. This
refinement changes presentation and navigation, not notation or canonical data.

### Owner three-mode and architecture-description clarification

Desktop is the owner's priority. Use Documentation, Views and Explorer as three
navigation modes over the existing canonical architecture description. Add the
metadata-only published view catalog without a second model or another renderer;
Documentation remains the entry. Purpose, scope, C4 depth and notation retain
separate roles. The full assessment and delivery order are in
`docs/delivery/epic-129/architecture-description-and-navigation-review.md`.
The existing static-only c4-level constraint, view-environment dimension and
observed/proposed evidence semantics require explicit subsequent contract review;
do not infer those meanings from a lifecycle label or silently extend the schema.

### Owner desktop density and typography refinement

The owner found excessive empty margins and oversized text in the actual desktop
tour. Baseline measurements at 1600x1000 show a 1024px one-column catalog, 35.4px
text in a two-node fitted graph and 23.4px labels in the focused Component view.
Use the available desktop width for compact catalog/section grids and reduce
avoidable gutters. Preserve the existing coordinated Explorer world geometry
and text metrics. Cap automatic screen scaling using the existing logical title
font so fitted titles stay at 16 CSS pixels maximum, with the existing 12px node
metadata floor. This avoids enlarging dense nodes merely to shrink their logical
font. Deliberate manual zoom retains its range.

The Component drawing keeps its existing normalized geometry and 14px labels.
Publish its natural size as presentation variables, use a naturally sized SVG
and content-height focused dialog instead of expanding a small drawing to a
near-fullscreen fixed height. Fit, pan, source return and semantic bindings keep
their meanings. Do not invent content to fill sparse views or introduce another
model/notation family. Qualify actual on-screen font sizes, bounds and before/after
captures at the existing desktop sizes; keep the owner review checkpoint open.

### Adversarial usability review and realistic example

The owner found oversized controls, excess tool strips and an unclear boundary
between the interactive canvas and its grey knowledge panel. Three independent,
bounded reviews cover controls, canvas interaction and example semantics. Use
Taste Skill as a critique input; the existing semantic palette and repository
contracts retain authority.

Give the actual SVG a distinct surface and border, pan cursors, a camera readout
and controls beside the canvas. Distinguish hover, keyboard focus and persistent
selection. Keep documentation scroll and source return intact. Bound inspector
width, visibly label its selector, combine Explorer tool groups and disclose
secondary display options without changing their state or URL contracts.

Add a standalone fictional online-store example in canonical Markdown, organized
by arc42. Two Component views reuse service, broker and persistence identities;
the graph also includes external participants, runtime, a proposed ADR, quality
and risk. Usage arrows mean static dependency, never event chronology. Do not
mislabel independent services as internal C4 components or invent actor/node
glyphs outside the qualified subset. Payment, stock allocation and shipping are
excluded; no deployment or measured quality result is claimed.

### Purpose-led views and useful canonical knowledge

The owner rejected the undifferentiated box map and thin canonical-record pages.
Keep identity and source retrieval, but do not equate an index of files with an
architecture explanation. Documentation remains arc42-led. Flat structural
records move behind an Architecture elements disclosure; narrative hierarchy,
direct source routes, search, static fallback and ADR navigation remain intact.
Direct source navigation reveals the existing disclosure ancestors.

The selected element exposes its canonical responsibility, contract, interaction
or boundary before any body request. A summary equal to its title is omitted.
Related targets appear once with all roles retained, while raw authored facts
and provenance remain available. Deeper narrative stays explicitly on demand.

The fictional shop has four Component views organized around synchronous order
dependencies, asynchronous notification, persistence ownership and complete
service contracts. All reuse existing component/interface/connection identities.
The chapter explains boundaries and failure consequences instead of listing
Canonical records. Individual records add rationale, examples, limits and open
questions without manufacturing observed evidence or changing their contracts.

Layout alternatives are experiments on the same projection. Compare compact,
horizontal and provider-grouped arrangements at natural text size; retain failed
geometry checks and extent/readability tradeoffs. A geometrically valid but
over-wide alternative is not automatically an implementation improvement. No new
notation family or second authored model follows from the comparison.


### Compact Explorer controls and persistent sidebar folding

Explorer has its own filters rail, independent of arc42 document navigation.
Keep its panel toggle in the map's top line, outside the rail: collapsing hides
the entire sidebar and releases the grid column, while the same keyboard-focusable
button remains available to restore it. Preserve the existing stored preference,
filter values, selection, route and camera zoom across folding and rerenders.

Desktop search, scope, map controls and inspector actions use a 28px control
height; camera actions use 28px square buttons with distinct icons, accessible
names and native tooltips. Coarse-pointer targets retain 44px. Keep the section
filter disclosure at its content width and camera shortcuts inside map help,
rather than consuming a permanent second toolbar row. This is a bounded shell
correction over the existing graph, not another navigation model or renderer.


### Bounded Direction B: provider grouping and useful relations

Reuse B2's grouping and B3's contracts-first reading inside the existing arc42
Component vertical. Follow `docs/delivery/epic-129/bounded-direction-b.md`.
Translate already validated provided-interface relationships into geometric
provider assemblies for ELK; preserve original component/interface glyphs and
usage IDs in normalized output. An assembly is disposable geometry, not an
authored group, UML Package/Port or a claimed C4 level. Attach each interface to
its canonical provider and retain multiple-consumer circle endpoints, direct
component dependencies and long-label bounds. Membership is never reduced to
obtain a cleaner picture.

The shared inspector exposes meaningful provided/used contract and peer groups
from located canonical relationships before requesting any body. Rationale,
quality, risk and other views retain explicit source links and provenance;
missing links do not establish absence. Body loading, retry, selection race,
source return, theme and camera reuse their existing contracts. Desktop controls
remain compact. The shop is fictional and its outbox ADR remains proposed.

No ontology/schema migration or additional family is required for this slice.
Capture section05, selected Orders/contract, rationale source and return before
extension. The owner checkpoint is not supplied by heuristic or automated tests.

Usage labels are measured from canonical connection titles and placed by ELK.
The comparison favors DOWN and compact layer gaps for the admitted reader.
Provided contracts sit in an attachment row above each provider; these are
geometric assemblies, not new semantic nodes. RIGHT remains an allowed layout
setting. Arrows retain static usage meaning, not event chronology. Section05
embeds the existing complete-service view before linking the focused order view.

Claude H1 follow-up: peer grouping must not collapse parallel connection titles.
Retain a stable list of canonical connection IDs, titles and source records on
each outgoing/incoming peer. The shared inspector renders every connection as a
canonical source link while retaining all existing technical facts. This changes
the reading projection only, not the canonical graph, notation or view membership.
