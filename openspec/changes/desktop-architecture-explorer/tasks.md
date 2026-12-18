<!-- pdac-scope: cited -->

# Tasks

## 1. Admit publication and observation producers

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

- [x] 1.1 Reconcile the current accepted #139 dataset/unit-loader/route and #134 report contracts at the integrated candidate; verify F-CORE identities, body mapping and six-state observation labels match the producer and no local parser/loader is added. This records current compatibility admission, not a claim about historical start admission.
- [x] 1.2 Reconcile the admitted F-CORE current/proposed/superseded extension and the retained #142 full S/L fixture bindings; verify artifact counts/source states and explicit review-build lifecycle selection. Retain the actual earlier fixture revisions and their failed performance results.

## 2. Establish workspace and metadata discovery

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

- [x] 2.1 Implement the Explorer shell within existing publication routes and appearance tokens; document workspace navigation and verify a single 240px rail, flexible center and 360px detail remain visible together at 1440x900 and 1920x1080 with no stacked reader rail.
- [x] 2.2 Implement used-section overview tiles, kind counts and metadata-only search/filters; verify real counts, OR-within/AND-across behavior, included-state disclosure, no initial/hover body requests and distinct no-match/empty/legacy-unclassified states.
- [x] 2.3 Reveal clipped selected-route and keyboard-focused nodes through nested desktop scrollports without changing focus/tabindex or graph limits; verify a dense canonical-source overview at 1440x900, normal click, keyboard traversal and toolbar/filter redraws. [Bounded browser evidence](../../../docs/delivery/issue-140/evidence/ancestor-scroll-b2d1232/review.json) binds the final source and records the broader pre-gate matrix separately.
- [x] 2.4 Offer the metadata map and published authored views as separate scopes; derive membership only from deduplicated authored `includes` edges while retaining source/field/line provenance, then apply filters and caps. Preserve one member set across Overview, Focus and Columns; expose only exact in-member containment or connection-endpoint perspectives with direction/provenance. Verify current-only not-published accounting, active-filter and 120-node cap reconciliation, isolated and empty membership, unavailable-view messaging, nonmember detail without map injection, source loading, view/artifact Back/Forward state, no extra body loads, and membership invariance across presentations.

## 3. Render bounded typed neighborhoods

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->

- [x] 3.1 Implement deterministic adjacency/layout from the admitted graph and a useful initial subset within 120 nodes/300 edges; verify source parity, runtime/composition/deployment labels/directions, hidden/filtered counts and expansion without impact-completeness claims.
- [x] 3.2 Implement neon adjacency preview for pointer/focus and persistent click/tap selection; document relation cues and verify equivalent neighbors through pointer, keyboard, touch and the complete text relation list without new body requests on preview.
- [x] 3.3 Reuse immutable publication lookups and one bounded filtered-graph view for identical publication/filter state; verify filter changes and reselection preserve graph order, caps and demand-loaded source behavior. Sol reviewed `c4a9601`; the correct F-CORE eight-journey Explorer matrix and both-browser mobile filter/reselection flow passed. [Source and exact functional logs](../../../docs/delivery/issue-140/evidence/lookup-reuse-c4a9601/review.json) distinguish the earlier reader-only journey, missing-library retry and unmeasured latency. No UI p95 qualification follows.

- [x] 3.4 Keep selected neighborhoods of up to nine artifacts visible around their selected center; use bounded collision-checked caption placement and verify actual clipping and overlap at both desktop sizes in Chromium and Firefox. Preserve larger neighborhoods, explicit Grid layout, source ordering, navigation and neon cues; keep this visual check separate from full density/performance qualification. [Source-bound checks and screenshots](../../../docs/delivery/issue-140/evidence/compact-neighborhood-5a2a535/review.json) record the passing eight-journey test and four rendered geometry cases.
- [x] 3.5 Avoid rewriting an unchanged polite relationship-count region during preview while preserving its initial and changed count text/data values. Extend the existing F-CORE publication journey with ordinary hover under Relationships=All; verify the count remains correct, no redundant count mutations occur, and preview adds no source-body requests. Preserve neon, keyboard behavior and graph caps; make no performance claim. [Final regression, source review and screenshots](../../../docs/delivery/issue-140/evidence/count-region-670e050/review.json) bind `5fabccc`; the old source fails on three redundant writes and the candidate passes the eight-journey test. No latency qualification follows.
- [x] 3.6 Preserve adjacency ownership across direct handoffs and keyboard reveal. Skip redundant preview clearing only for direct handoff to a different current `nodeElements` member whose `isConnected` property is true and which is contained by and owned by the exact SVG. Preserve the existing pointer `:focus` guard; resolve descendants only for pointerleave, and require blur `relatedTarget` itself to be the bound graph group. While a `:focus-visible` node is revealed, ignore pointer boundary transitions caused by scrolling until a trusted pointer move reaches a graph node; then restore ordinary hover preview. Keep null/background/other-control/detached/lookalike/cross-SVG clearing, selected identity, tabindex, reveal, counts and graph limits unchanged; use no timers. Extend the existing F-CORE browser journey in Chromium and Firefox to verify stationary-pointer scroll transitions, real pointer movement without a new enter, pointer/focus exit restoration, direct handoff and adjacency/count/selection parity. Recheck the relevant existing R3 focus protocol and its unchanged threshold; do not claim the full S/L/platform matrix or change the background-to-node hover workload.
- [x] 3.7 Render node titles as measured-width multiline SVG text with at most three lines and an ellipsis only when content remains; retain the full title in the accessible name and SVG title. Derive card bounds, collision checks, edge endpoints and map spacing from shared geometry, keep kind/status text and font sizes intact, and verify multiword/unbroken titles, card containment, node separation and edge endpoints in the existing browser journey.
- [x] 3.8 In compact neighborhoods only, preserve a clear authored path or choose a bounded deterministic detour when it crosses an unrelated card; anchor its relation label to the chosen path and verify the query-runtime/interface path in the rendered map.
- [x] 3.9 In compact neighborhoods, place captions at bounded collision-free points along relation paths where possible; distinguish any caption locator from semantic edges, explain the map's notation and spatial limits, and add optional native architecture-view authoring guidance without changing schema requirements.
- [x] 3.10 Add an independent map camera with accessible zoom, fit-visible, fit-selection and reset controls. Support pointer-anchored modified-wheel zoom, background drag with a client-pixel threshold, and touch pan/pinch only while zoomed; preserve normal page scroll at fit. Keep camera state separate from graph scope, counts, filters, source loading, selection and keyboard focus. Initial/reset framing keeps 16-pixel node metadata at least 12 CSS pixels and reveals the selected/initial anchor; navigation preserves effective on-screen scale and deliberate framing across graph-size changes while revealing the selected node, and explicit Fit visible may scale down to contain the current rendered graph, including compact neighborhoods. Verify pan/zoom/reset, resize preservation, selected/focused-node visibility and unchanged graph/source observations in Chromium and Firefox at the reference desktop sizes; retain screenshots and do not infer density or latency qualification from the bounded fixture.

## 4. Connect detail, authority and navigation

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

- [x] 4.1 Connect selected source detail and incoming/outgoing relations through #139's shared unit loader; verify full title/source/qualified identity, no duplicate corpus, resource failure/retry and retained selected metadata.
- [x] 4.2 Render independent authored lifecycle, as-of pin/provider/evidence states and actual product/local authority; verify current never means approval, stale requires review, unchecked evidence is not current and unavailable product intent is not copied into fallback definitions.
- [x] 4.3 Implement shared qualified-ID deep links, breadcrumbs and filter/history preservation; verify source moves, Back/Forward, theme changes, selection outside filters, closing detail/return focus and existing narrative/diagram routes.

## 5. Qualify input and responsive access

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

- [x] 5.1 Implement roving graph focus, activation, escape/close and explicit event ownership; document keys and verify predictable Tab exit, equivalent text relations and no narrative-key collisions or search cursor hijacking.
- [x] 5.2 Implement 768x1024 and 360x800 layouts with reachable filters and persistent detail/list routes; verify resize continuity, touch activation, long titles, enlarged text, return navigation and no page-wide overflow.
- [x] 5.3 Verify rendered light/dark, forced-color, reduced-motion and dimmed-neighbor states; record screenshots and interaction/contrast evidence for 4.5:1 text and 3:1 interactive/focus cues without glow-only meaning.

## 6. Prepare protocol and integrate evidence

<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

- [x] 6.1 Prepare a clearly synthetic stale-citation consumer through the public CLI and a fixed source-reviewed five-task answer key over canonical F-CORE states/relations/authority; verify every task is exercisable in actual output and no real-reader result or approval is fabricated.
- [x] 6.2 Run actual Chromium/Firefox pointer/keyboard/touch/text/history/appearance journeys across folder file/static and snapshot file/static, including non-root hosting and required sizes; record browser/build/fixture/network/CSP evidence and unchanged R3 timing targets, keeping full #142 measurements and real humans separate.
- [ ] 6.3 Integrate accepted optional #135 observations and #136 source policy, run proper-environment repository/packed checks and map evidence to A12 acceptance; verify standalone use without ProductShape and documented capability split.
- [ ] 6.4 Refresh current public ProductShape citations, run strict native validation/current-provider enumeration and inspect full diff; verify classified current documents, current citations, user-facing help and release intent match actual behavior.

## Workflow follow-up

- Sol admitted task 4.2 at `bbc6b066d2301b907a8969de253a7560560eb8b4`; root independently passes three focused cases in Chromium and Firefox against identical integrated shell/test source at `eda87b8`. [Exact results and limits](../../../docs/delivery/issue-140/evidence/rendered-state-bbc6b06/review.json) preserve the independent lifecycle, citation/navigation, provider and unchecked-evidence states. Full cross-mode qualification remains separate.
- The source/evidence reconciliation at `4438a24df0e2f62e7f8af55e6a842c5a84ed530d`, reviewed by Sol on 2026-12-16, admits tasks 2.1, 3.2, 4.1 and 4.3. See `docs/delivery/issue-140/evidence/task-reconciliation-4438.md` for exact evidence and remaining criteria. It ran no new tests and does not complete the cross-mode/browser matrix in 6.2.
- Sol also admitted task 5.1 at `e46773684b1ad7da8db0a36ada11ad8047682b49`: the existing F-CORE publication journey passes in Chromium and Firefox with explicit Tab exit, Escape/return focus, search cursor and shortcut-isolation assertions. This fixes an actual document-shortcut ownership gap; it does not complete 6.2.
- Sol admitted task 5.3 at `ff97f19ffec3fa241030746e6b3c3b946e816738` after source/oracle review and root visual inspection. Both engines exercised light/dark dimmed states, forced colors and reduced motion; [screenshots and scope](../../../docs/delivery/issue-140/evidence/rendered-ff97f19/review.json) retain the evidence. The initial overview was subsequently bounded in task 3.1; full matrix, performance and real readers remain separate.
- Sol admitted tasks 2.2 and 3.1 at `0db48c1aa03e4b19c18a1e1f3d053612500a5b18` after the Close-focus and test-synchronization corrections. Root independently passes five affected browser/routing cases at `6f6643d`; [raw results and screenshots](../../../docs/delivery/issue-140/evidence/bounded-overview-0db48c1/review.json) distinguish the bounded initial view from the dense cap-stress graph and preserve remaining matrix/performance/human limits.
- Sol reviews exact implementation and evidence; fix findings before synchronization/archive.
- Synchronize only implemented requirements; preserve existing canonical purposes and diagram contracts.
- Hand real-reader protocol/outcomes to #142 and stable eligibility to #143; missing human evidence remains visible and blocks stable eligibility under accepted Q2.
- Combine reviewed source only in the isolated candidate until release-line eligibility is established; no publication is implied.

Task 6.2 was admitted after Sol reviewed `fd0aeb7` and root passed all eight browser/build/transport journeys. [Exact observations, source binding and screenshots](../../../docs/delivery/issue-140/evidence/transport-matrix-fd0aeb7/review.json) retain the 83.81-second run, actual text and touch activation, and separate console/page-error records. R3 timing targets, full S/L/platform qualification and real readers remain separate.

Tasks 3.6, 3.7 and 3.8 were reconciled after #167 with the source-bound [keyboard-preview receipt](../../../docs/delivery/epic-129/evidence/keyboard-preview-9fb7f33/receipt.json), retained title/routing functional logs, and the unchanged R3 focus recheck at #166 (`11` of `16` rows passed; five focus p95 rows missed the `100ms` target). These checks cover focused interaction, title geometry and a compact routed path; they do not complete later renderer, density or latency qualification.

Task 3.10 evidence is scoped to shell `a466b534` and test `06c8210f`: the final Chromium/Firefox F-CORE pair passed after the scale/reveal corrections (123.81s), and the camera boundary case passed all four engine/desktop-size combinations (28.75s). Sol found no remaining source blocker. Root separately built ArcShape’s unchanged real architecture and verified actual background pan, zoom, stable IDs/counts/selection/source links and initial readability in Chromium1920 and Firefox1440, retaining screenshots. Touch gestures, full density/performance qualification and human acceptance are not established by these checks.

The 2026-12-18 [A12 task reconciliation](../../../docs/delivery/issue-140/current-a12-task-evidence.md) records current producer/fixture bindings and the separately source-bound evidence for tasks 1.1, 1.2 and 3.6–3.8. It does not backdate R10/start admission or qualify the current full S/L matrix. The [nine-case integration check](../../../docs/delivery/issue-140/evidence/presentation-integration-532b14d/README.md) composes the new authored presentations with guarded publication output.
