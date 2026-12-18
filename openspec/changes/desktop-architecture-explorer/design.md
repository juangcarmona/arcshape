<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md and specs/architecture-explorer/spec.md. Use the existing packaged reader shell, light/dark tokens, appearance controller and hash router. `docs/design/DESIGN.md` distinguishes the marketing-site Lighthouse system from the reader; do not import the marketing UI runtime. The current #139 projection, unit loader and qualified routes are bound to the shared publication producer recorded in the A12 task reconciliation. The #134 citation report supplies the native observation states. This dated reconciliation verifies current integrated compatibility; it does not backdate the original start admission. The consumer uses those APIs without adding a separate dataset or body transport. Product Explorer is a visual reference, not a package dependency.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Goals / Non-Goals

Keep scope, graph and source details visible together on desktop and reachable through equivalent routes on smaller screens. Expose actual typed relationships and build observations. This consumer does not compile architecture, verify live sources, call a product provider, infer diagram topology, author model changes or qualify human comprehension through agent answers.

## Decisions

### 1. One workspace rail and reusable presentation modules

The existing entry activates Explorer at `#/explorer` and shared details at `#/artifact/<percent-encoded-qualified-ID>`, using #139's admitted mapping. While Explorer is active, replace the narrative navigation with a 240px rail; use a flexible center and 360px detail at 1440x900 and 1920x1080. Keep title/appearance/back-to-reader controls recognizable. Avoid a second fixed sidebar. Isolate dataset selection, bounded adjacency/layout, DOM view and route-state responsibilities without introducing a framework or broad shell rewrite. Self-contained output uses #139's readable artifact/list/detail fallback rather than pretending to offer the full folder graph.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

### 2. Metadata-first overview and explicit filters

Tiles group used arc42 sections and show real kind/count summaries. Kind/section/status filters combine OR within one dimension and AND across dimensions; search is case-insensitive substring over ID/title/summary/tags, never full bodies. Client filtering is presentation over admitted metadata, not a second architecture compiler. Stable qualified-ID ordering makes empty/results behavior predictable. Show counts, clear actions and included build states. A current-only build cannot reveal omitted proposed bodies; review fixtures explicitly include the required current/proposed/superseded states through #139's build selection. Initial opening and hover/focus must not request source bodies.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

### 3. Small useful SVG neighborhood with typed meaning

Build adjacency once from the published edges, including authored/derived provenance. Start with the selected unit and a readable one-hop subset, then let the reader expand or filter. Cap the displayed neighborhood at 120 nodes/300 edges, announce hidden and filtered counts, and keep the text relation route available for every relationship. This viewport limit never claims impact completeness. Derive deterministic positions from selected identities and relation groups; position itself never asserts composition, sequence or placement.

Use native SVG/DOM with safely assigned text and attributes. Label arrow direction and relation type. Composition, runtime and deployment have distinct line/shape cues and an explicit legend; native/Mermaid diagrams remain separate authored views. Reuse reader surface/text/border/focus tokens. Neon is a relation highlight, not lifecycle or approval color. Hover/focus previews adjacency without loading bodies; activation persists selected identity with a visible accent outline, `aria-current="true"` and selected-artifact details. A distinct preview must not weaken that persistent cue; pointer leave restores the current selection. Dim unrelated surfaces without opacity that destroys text/focus contrast. Do not render every large-graph node as the initial view.

When hover/focus previews leave the displayed relationship counts unchanged, do not repeat DOM writes to the polite count region. Populate its initial text and update it whenever its displayed text or visible/hidden relationship values change; keep the same text and data-attribute meanings. This avoids redundant live-region updates without setting a latency target.

For a direct preview handoff between graph nodes, avoid clearing and rebuilding the previous preview before the destination node applies its own preview. A pointerleave target qualifies only when it resolves (including an SVG descendant) to a different current `nodeElements` member whose `isConnected` property is true, that is contained by the current SVG, and that is owned by that exact SVG. Preserve the existing `:focus` pointerleave guard. A blur handoff qualifies only when `relatedTarget` itself is a different bound graph group; do not resolve blur descendants. Null, background, edge/label, outside-control, detached, lookalike and cross-SVG targets retain the existing clear behavior. Do not defer clearing with timers. Keep selection, tabindex, reveal, counts, graph caps and adjacency unchanged. Pointer handoff does not change background-to-node hover input; focus handoff may avoid duplicate preview work during existing ArrowRight traversal. A null or unsupported target safely follows the current behavior, so this is not a timing guarantee.

For a selected neighborhood of up to nine artifacts, place the selected artifact in the center and its neighbors in distinct surrounding slots. Authored incoming and outgoing relationships guide slot preference without giving position a semantic meaning. Leave room for node outlines and captions. Search near each relation first, then use a bounded canvas grid when the local caption positions are occupied. Every candidate uses the same node, caption and boundary collision checks. Explicit Grid layout and larger neighborhoods retain their existing placement. Check the actual visible desktop area and rendered captions; a screenshot of this small example does not qualify dense-graph latency.

Node titles use measured rendered-font width within the card's text inset. Wrap words and split a single overlong word only as needed, show no more than three title lines, and add an ellipsis only when title content remains. Keep the full title in the node's accessible name and SVG title. Compute card height from title, kind and status line counts, then use the same bounds for collision checks, edge endpoints and row spacing. Preserve existing title, kind and status font sizes and keep kind labels to their existing two-line limit. Measure once while laying out the bounded visible graph; pointer preview does not trigger text measurement. If canvas text metrics are unavailable, use a conservative character-width fallback.

In compact selected neighborhoods of up to nine nodes, retain the existing relationship curve when its sampled path clears unrelated node cards. When it intersects a card, test a finite, deterministically ordered set of orthogonal channel detours against the same node bounds with clearance; use the first shortest clear candidate. Keep authored endpoints and lane offsets, and place the relation label and any locator from the chosen path. This bounded routing applies only to compact neighborhoods and keeps the existing curve as fallback when no clear detour is available.

In compact neighborhoods, try collision-free caption centers at bounded intervals along the sampled rendered relation path before using an offset caption. If no inline position fits, draw a solid locator from the nearest point on that path to the caption and mark its origin with a ring; identify this locator in the legend so it cannot be mistaken for another relationship. Explain that map position is for navigation and does not encode topology or a C4 level, and that relation provenance is available in edge details. Do not change relation identity, direction, count, or visibility to make captions fit.

### 8. Camera navigation is separate from graph scope

Use one camera transform around the currently rendered SVG content. Accessible Zoom in/out, Fit visible, Fit selection and Reset controls, keyboard shortcuts, background drag, Control/Command-wheel zoom and touch pan/pinch change only that transform. Zoom controls share a fixed effective screen-scale cap across routes and input methods. Fit operations use the actual rendered bounds, including visible node labels and relationship annotations; explicit Fit visible may reduce text to show the full graph. Initial and reset framing preserves at least 12 CSS pixels for the 16-pixel node metadata, then pans to reveal the selected node or initial focus anchor. A resize preserves the camera's world-space center and effective CSS scale and reveals the selected or focused node if needed. Route selection preserves a reader's chosen on-screen camera scale and framing while panning only as needed to reveal the selected node, even when the new graph has different world dimensions; selecting a node does not silently refit a deliberately framed overview. If a selected card is larger than the viewport at high zoom, reveal centers it on the oversized axis; Fit selection remains available to recover a whole-card view. Fit visible explicitly fits the current rendered graph, including compact neighborhoods of up to nine nodes. Leave panning unconstrained and provide Fit/Reset recovery rather than clamping translations to the initial viewBox. Measure the drag threshold in client pixels while mapping translation through the SVG coordinate system. Ordinary wheel and page scrolling remain available at fit; touch pan/pinch takes ownership only after zoom. Suppress the click that follows a real background drag without changing node focus or selection. The camera must not mutate filters, graph data, counts, omissions, route selection or source loading. This interaction refinement does not qualify dense-graph readability or latency.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

### 4. Authored scope stays separate from presentation

The scope chooser offers the artifact metadata map and each published `architecture-view`. Build each authored scope from the selected view’s published authored edges where `relation` and `field` are both `includes`; deduplicate target IDs while retaining their edge provenance (`source`, `field` and `line`). Include IDs before looking up published nodes so lifecycle-excluded targets count as not published. Do not treat inverse `included-in-view` edges, generic references or related artifacts as members.

Render a calm member-only overview with no projected membership arrows and no relation traversal. Apply the existing metadata filters and 120-node cap only after membership, and reconcile `declared = not published + filtered + capped + shown`. Keep body availability outside that equation. A valid view with no includes is an available empty scope. An unknown or unavailable `view` remains explicitly unavailable; only an explicit chooser change returns to the metadata map. Selecting a nonmember preserves its detail and route but never appends it to the view. Load the selected view/member narrative only through the existing unit loader. Purpose and scope remain authored prose rather than parsed fields or filter inputs.

The chooser changes scope, not the meaning of position. Authored views offer Overview, Focus and Columns presentations over the same filtered, capped member IDs. Overview is the calm deterministic grid; Focus centers the selected member without using relationships to place neighbors; Columns groups members by artifact kind. Each layout is navigation only and does not change `includes` membership. Overview draws no relation lines by default. A separately selected relationship perspective may show only published containment tuples (`part-of`/`contains`) or connection endpoint tuples (`source`, `destination`, `source.interface`, `destination.interface`) when both endpoints are already in the authored member set, regardless of metadata-map display settings. Keep the published direction and authored/derived source, field and line provenance visible, and reconcile the number of published tuples as filtered, outside shown members, capped and shown. Do not traverse relationships or add their endpoints to membership.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="UC-PUBLISH-ARCHITECTURE-VIEW" digest="sha256:9ce6cd65b911aeec3601b986283f966a0232a1c59a3534f975fff4c3abddea9c" -->

### 5. Detail through the shared unit loader

Use #139's unit loader and cache so narrative and artifact detail share body resources. Show full title, ID/kind, authored lifecycle, summary, source/deep link, as-of build identity, citation/provider observations and labelled incoming/outgoing relations. Each related item links by qualified identity. Never report recorded evidence as current unless the producer actually checked its bytes; a recorded pin with no build check is explicitly not checked. An unavailable body retains selected metadata and retry rather than collapsing the route or fabricating a narrative.

Describe citation content agreement separately from authored lifecycle. Use concise wording that a current pin matches observed content; it is not approval. A stale pin needs review, not an assertion that the architecture is wrong. Product links retain actual provider availability and authoritative source; no local duplicate fallback or provider execution occurs in the static browser.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### 6. Finite keyboard model, history and touch

Use native links/buttons for filters and relation routes. Graph nodes have a roving focus model: one tab entry, deterministic arrow-key neighbor traversal, Enter/Space activation and Escape/close returning focus to the originating control when available. Scope handled keys to Explorer controls and stop only those relevant events before existing document-level narrative shortcuts. Search fields keep normal text navigation. Tab must leave the graph without a trap. The text relation list is a first-class equivalent, not an inaccessible tooltip.

Serialize selected qualified ID and normalized filter state into the shared hash-route contract; use ordinary history entries for navigation. Back/Forward restores selection/scope without resetting appearance. A link outside active filters offers explicit reveal/clear actions instead of silently mutating filters. Closing detail restores focus and retains useful scope. Click/tap persists selection; hover is never required to access detail or relationships. Theme changes re-render appearance without changing route or resource state.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->

### 7. Responsive and perceptual behavior

At 768x1024 collapse the rail and/or detail into named reachable panels while keeping overview/graph/list/detail navigation. At 360x800 use an ordered flow with explicit Filters and Back controls, no page-wide horizontal overflow and touch targets that do not overlap. Preserve the same identity and source route across resizing. Long titles can wrap or have accessible full text; essential actions/lifecycle cannot be clipped away.

Validate light and dark modes, text scaling, reduced motion and forced colors on rendered states. Text is at least 4.5:1; interactive/focus cues at least 3:1 including dimmed neighbors. Reduced motion removes transitions, not information. Forced colors uses visible outlines/text/line styles instead of glow. Screen-reader names include node title/kind/state and relation direction; announce bounded/empty/filter states without reading the whole graph. Do not put implementation or serialization details into reader task flows.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

### 8. Source-backed automated and human-protocol evidence

Use the canonical 25-unit F-CORE example for interface→runtime/deployment→current decision→quality/risk routes. Keep ADR-0001 proposed and synthetic current/superseded examples explicit. Add a clearly synthetic review consumer generated with the public citation CLI and deliberately made stale by a documented content mutation; do not hand-author successful verification or alter canonical fixture status to manufacture production approval. A fixed five-task answer key must be reviewed against the canonical source and real generated output. Standalone local-context authority and explicitly product-bound authority are distinguished in the relevant fixture variant.

Automated Chromium and Firefox journeys cover pointer/focus/touch/text relations, both desktop sizes, 768x1024 and 360x800, deep links/history/theme/keyboard scope, missing resources, hostile/long text, forced colors and reduced motion. Exercise actual #139 folder file/static and self-contained file/static modes and record exact browser/build/fixture/network/CSP evidence. Inspect rendered screenshots and behavior, not just selectors. Hover/detail/readiness measurements use the unchanged R3 workload/caps; full four-CPU S/L measurements belong to #142. Missing or failed results stay visible.

The accepted comprehension study requires three technical and three non-technical real readers, five fixed tasks, at least four correct per person and correction/retest for critical state/authority/signature confusion. #140 owns implementation and protocol readiness, #142 records real local non-identifying outcomes, #143 applies stable eligibility. Do not recruit, record, transmit participant data or fabricate sessions through this implementation.

<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

## Risks / Trade-offs

- Graph density obscures meaning → useful small initial scope, explicit hidden counts, deterministic expansion and complete text relations.
- Hover-only interaction excludes users → keyboard preview and persistent click/tap selection with the same adjacent relationships.
- Existing global keys can hijack Explorer navigation → focused event ownership and regression tests in graph, filters and narrative.
- Decorative glow/dimming can defeat contrast → token-based surface changes, rendered contrast review and forced-color line/text alternatives.
- A static snapshot can look live or approved → explicit as-of labels and independent lifecycle/pin/provider wording.
- A protocol fixture can be mistaken for real validation → synthetic labels, source-backed answer key and separate actual-human evidence gate.

## Migration Plan

Preserve existing narrative and diagram entry points. Introduce Explorer through the existing generated publication with stable shared routes and no authored migration or provider requirement. Review exact source with Sol before synchronization/archive. Isolated candidate integration does not bypass final qualification or publish a release.
