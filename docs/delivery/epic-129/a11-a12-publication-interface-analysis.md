# A11/A12 publication and interaction analysis

Preparatory analysis for producer review, 2026-12-15. Implements the already owner-approved/applied R3 intent; it is not an admitted dataset, UI implementation, design approval or qualification result. #132/#134 runtime inputs remain under review. Canonical requirements remain in `docs/product/model/`; this document does not add a competing product definition.

## Observed design basis

The existing packaged reader has its own tokens and styles in `packages/cli/src/arc42-site/shell.mjs`, including light/dark surfaces, four section-category colors, a shared appearance controller, hash routing, keyboard shortcuts and HTML CSP generation. Its historical desktop screenshot was inspected. `docs/design/DESIGN.md` explicitly distinguishes the public marketing-site Lighthouse styles from the packaged reader; do not import a new UI runtime or restyle the reader through an unrelated public-site system.

Existing reader shortcuts handle ArrowLeft/ArrowRight/PageUp/PageDown at document level. Explorer events must have explicit ownership so graph navigation does not change narrative sections. Existing folder code permits diagram frames but the reader's script policy allows only its hashed inline application. New on-demand resources therefore need an explicit policy and actual mode tests.

## Publication proposal for the A11 producer

Create a single generated publication unit for each allowed architecture source body, with metadata mapping shared graph IDs to that unit. Section indexes and untyped narrative remain publication units without inventing canonical typed identities. Typed units grouped into views continue to reference one source identity. The projection is generated, not editable architecture knowledge.

For folder output, the Explorer entry loads only versioned metadata, allowed typed relationships, routing/source maps, build fingerprint, coverage and as-of citation/provider results. Render each allowed source body once into a locally loadable, safely encoded data resource. Both narrative routes and artifact detail routes refer to that same body resource and cache it by publication-unit key. Do not retain an all-body reader JSON payload alongside another complete set of artifact detail bodies; measure the entire generated publication, not just the Explorer's first request.

Self-contained output can include the same unit map once as inert inline data and retain readable artifact/list/detail navigation alongside the narrative. It does not claim the folder's full graph interaction. Keep its restrictive hashed inline bootstrap policy and avoid a second copy of every Markdown or rendered body.

A minimal throwaway feasibility experiment loaded a selected synthetic detail record through a classic local script in Chromium 156.0.8078.47 and Firefox 157.0, from both `file://` and static hosting under `/preview/docs/`. A hashed inline bootstrap plus `script-src 'self'` worked in all four cases, without adding an explicit `file:` scheme. No external page requests or console errors were observed. The expanded `file:` variant also worked but provides no observed benefit. Raw evidence and reproducer are adjacent under `evidence/explorer-resource-feasibility.*`.

This supports testing a locally packaged classic-script data registry with the conservative `self` policy for folder output. It does not establish the final full CSP, render sanitization, actual Explorer behavior, S/L latency, target operating systems, or all resource/nested-route cases. A11 must qualify its exact generated policy and resource implementation, including existing diagram frames and no network fallback. Resource names come from a generated allowlist, never arbitrary frontmatter URLs. Encode data against script termination; render source content through the existing safe renderer. Do not grant unsafe-inline scripting, eval, arbitrary fetch or remote CDNs.

## Workspace composition for A12

Keep the existing brand and appearance controls. The folder Explorer owns one workspace rail; the narrative rail is replaced while that workspace is active. At both 1440x900 and 1920x1080, the 240px navigation/filter rail, flexible overview/graph canvas and 360px detail pane remain visible together. Keep the primary content in normal readable order when layouts collapse or text scales. Reuse the packaged reader's surface/text/border/focus roles; the neon highlight is an additional relation cue, not a new theme or a status signal.

Initial tiles group the used arc42 sections and expose actual artifact-kind counts, as required by R3. Kind, section and lifecycle remain explicit filters; editorial section grouping never implies composition or ownership. Metadata-only search/filtering narrows results before reading bodies. A clear incomplete/untyped coverage message distinguishes an unclassified repository from an empty complete graph.

Selecting an interface persists its qualified identity, shows a useful small neighborhood and loads only its needed detail. Start with a readable subset; 120 nodes/300 edges is a cap, not the initial density target. Hidden and filtered counts, expansion controls and an equivalent relation list make omitted context visible. Related runtime scenarios, concepts, current decisions, quality/risk and evidence remain navigable by their real typed relation labels and directions. Do not infer topology from authored diagram geometry.

Detail includes title, ID/kind, lifecycle in text, summary, source/deep link, as-of build/citation state, selected body and typed incoming/outgoing relations. Product references show their actual availability; opening a generated site never launches a local provider or claims live freshness. A current signature indicates content agreement with the build observation, not human approval or runtime conformance.

## Input, history and adaptation

- Hover and keyboard focus highlight the same neighbors and labeled directed edges. Click/tap or activation persists selection; pointer leave does not clear it. A text relation list exposes the same content without color, glow or spatial interpretation.
- Scope graph arrow keys to the focused graph controls; editing search fields retains ordinary text navigation. Stop relevant bubbling before the reader's document shortcuts. Use native links for navigation, buttons for expansion and a documented finite focus model, with visible focus and predictable return.
- Preserve selected qualified ID, filters, appearance and navigation history. Stable artifact hash routes survive source moves. Back/Forward restores the previous selection and scope; theme changes do not reset them. A detail loading failure preserves the selected ID and offers a retry without fabricating a body.
- At 768x1024 and 360x800, collapse rail and detail into a usable ordered flow. Make filters reachable, return from detail to its origin, retain the text relation route and avoid page-wide horizontal overflow. Touch users receive persistent selection and actions equivalent to hover.
- Reduced motion removes animated transitions without removing information. Forced colors and dimmed neighbors preserve text, stroke, direction and focus cues. Long titles, missing product targets, no results, partial/untyped scope and resource errors need explicit states.

## Required evidence before acceptance

A11 owns the exact versioned dataset/resource/route contract and complete mode/CSP qualification. A12 owns rendered desktop/narrow states and actual pointer/keyboard/touch interaction evidence. Test both Chromium and Firefox against folder local files and non-root static hosting; exercise self-contained output in both modes with its honest capability split. Safari/WebKit remain outside the required matrix by owner decision.

Record the actual fixture, exact candidate/tool/browser versions, geometry and network/resource observations. Browser readiness/hover/detail latency uses the existing R3 protocol and S/L producer, not this minimal resource experiment. Review visible contrast, text scaling, reduced motion and forced colors in rendered pages; screenshots alone do not prove interaction.

The F-CORE extension preserves ADR-0001 proposed and adds explicitly synthetic current/superseded examples. It makes the fixed decision-state task exercisable but is not a reader outcome. The accepted six-reader protocol and its real outcomes remain a final qualification/stable eligibility gate. The old `docs/reader-study.md` concerns the earlier reader study; do not silently substitute it for the new accepted R3 protocol.
