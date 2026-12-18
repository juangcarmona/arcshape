<!-- pdac-scope: cited -->

## Purpose

Help technical and non-technical readers explore identified architecture units and their declared relationships while retaining overview, source context and honest observation states.

## ADDED Requirements

### Requirement: Desktop workspace preserves simultaneous context

The folder Explorer MUST show a navigation/filter rail, graph or overview and artifact detail together at both reference desktop sizes, replacing the narrative rail while active.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Both desktop reference sizes

- **WHEN** a reader selects an artifact at 1440x900 or 1920x1080
- **THEN** a 240px rail, flexible canvas and 360px detail remain visible together, with no stacked reader rail or obstructed primary content

#### Scenario: Narrative interoperability

- **WHEN** the reader moves between Explorer and narrative or diagram routes
- **THEN** both routes use the same published source identities and existing appearance controls without requiring ProductShape

### Requirement: Overview and filters use published metadata

Overview tiles MUST group used arc42 sections and show artifact-kind counts. Metadata search and kind/section/status filters MUST narrow the same dataset without loading unrelated bodies.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Used section overview

- **WHEN** a publication with F-CORE units opens
- **THEN** tiles reflect actual section membership and kind counts without inventing sections or topology

#### Scenario: Metadata-only filtering

- **WHEN** the reader searches or combines filters before selection
- **THEN** only published metadata is used; OR within a filter and AND across filters determine results, with explicit counts and no unrelated body requests

#### Scenario: Unavailable lifecycle state

- **WHEN** a current-only build is opened
- **THEN** non-current artifacts are not fabricated or retrieved from the repository; the UI explains which states this build includes

#### Scenario: Empty or incomplete scope

- **WHEN** no typed unit or no filtered match exists
- **THEN** the view distinguishes no matches, legacy/unclassified coverage and an actually empty selected graph

### Requirement: Bounded graph exposes declared relation meaning

The graph MUST show bounded neighborhoods with typed, labelled, directed edges, hidden counts and expansion controls. Hover, focus and persistent selection MUST expose equivalent adjacency.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

#### Scenario: Useful initial neighborhood

- **WHEN** an interface is selected
- **THEN** a readable deterministic neighborhood is shown within 120 nodes and 300 edges, with visible omitted/filtered counts and a complete text relation route

#### Scenario: Neon interaction parity

- **WHEN** a reader hovers, focuses, clicks or taps a node
- **THEN** the same related nodes and edges receive neon plus non-color cues; click/tap persists selection with a visible accent outline, `aria-current="true"` and selected-artifact details while a distinct hover/focus preview remains transient, and pointer leave restores the selected scope

#### Scenario: Direct handoff within the current graph

- **WHEN** pointer or keyboard focus moves directly from one graph node to a different connected node in the same current SVG
- **THEN** the destination becomes the active adjacency preview without changing the selected identity; moving to graph background, another control or an unrelated target restores the existing focused/selected/default fallback preview

#### Scenario: Keyboard preview survives scroll-only pointer transitions

- **WHEN** keyboard focus reveals a graph node while the pointer remains stationary and scrolling causes pointer boundary events over another graph node
- **THEN** the focused node and its adjacency remain previewed until actual pointer movement reaches a graph node; pointer movement then previews that node, and leaving the graph restores the existing focused/selected/default fallback

#### Scenario: Typed relation distinctions

- **WHEN** composition, runtime and deployment edges occur together
- **THEN** labels, direction and line/shape cues preserve their different meanings without inferring topology from layout or diagram geometry

#### Scenario: Relationship captions clarify map notation

- **WHEN** a reader explores a compact neighborhood containing relation labels
- **THEN** captions sit on collision-free points along their relation paths where possible; any locator line is visibly marked and explained, while the map explains relation direction, authored or derived provenance, and that spatial position does not encode topology or a C4 level

#### Scenario: Camera navigation preserves the published graph

- **WHEN** a reader pans, zooms, fits visible content, fits the selection or resets the map
- **THEN** only the rendered camera changes; graph identities, relationships, filters, counts, omissions, selection and source-body requests remain unchanged

#### Scenario: Camera fits the actual viewport

- **WHEN** the viewport is resized after the reader fits the visible graph or a selected neighborhood
- **THEN** camera framing follows the new viewport dimensions and keeps the selected or focused artifact visible without changing graph scope

#### Scenario: Selection preserves deliberate camera framing

- **WHEN** a reader selects an artifact after choosing a camera framing
- **THEN** the selected artifact is revealed while its effective on-screen scale and framing are preserved even when the new graph has different world dimensions; an artifact larger than the viewport is centered on its oversized axis; Fit visible explicitly fits the current rendered graph, including compact neighborhoods

#### Scenario: Default framing keeps node metadata readable

- **WHEN** the Explorer opens or the reader resets the camera
- **THEN** node title, kind and status remain at least 12 CSS pixels for their 16-pixel authored size, and the selected artifact or initial focus anchor is visible; explicit Fit visible may scale the complete graph below that floor

#### Scenario: Camera input remains accessible

- **WHEN** a reader uses map controls, keyboard focus, pointer drag, modified-wheel zoom or touch
- **THEN** equivalent zoom and fit actions remain available, drag threshold uses screen movement, node activation is not triggered by a background pan, and ordinary page scrolling remains available at fit

### Requirement: Details preserve source and observation meaning

Artifact detail MUST reuse its publication unit, show authored lifecycle and as-of citation/provider observations, and distinguish content agreement from approval or semantic truth.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Selected source detail

- **WHEN** an artifact is activated
- **THEN** its title, qualified identity, kind, summary, full source detail, source link and incoming/outgoing relations remain reachable without loading the complete corpus

#### Scenario: Lifecycle and pin independence

- **WHEN** current/proposed/superseded units and current/stale citations are published
- **THEN** each state is labelled separately; a current pin never implies an approved decision and a stale pin requests review rather than proving wrongness

#### Scenario: Unavailable or unverified observation

- **WHEN** a provider target is missing or selected evidence was not checked
- **THEN** the actual availability or unverified/not-checked state is shown without a copied product definition or invented freshness

#### Scenario: Resource failure

- **WHEN** a selected body cannot load
- **THEN** the selected identity and metadata remain visible with a retry action and no fabricated detail

### Requirement: Published authority remains explicit

The Explorer MUST preserve product-intent authority and standalone local context ownership. Optional product targets MUST use their real qualified source instead of duplicate definitions.

<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

#### Scenario: Standalone context

- **WHEN** the publication has no ProductShape provider
- **THEN** local context and its owner remain understandable without installing or invoking a provider

#### Scenario: Product-bound context

- **WHEN** an approved product source is explicitly bound
- **THEN** the reader can identify that source as product-intent authority, distinct from architecture allocation, authored lifecycle and citation freshness

### Requirement: Keyboard and accessibility expose the same information

Keyboard, touch and text alternatives MUST expose graph relationships and details. Focus, contrast, reduced motion and forced colors MUST retain meaning without color or glow alone.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: Keyboard without narrative shortcut collision

- **WHEN** focus is in graph controls or a search field
- **THEN** graph keys stay scoped, search editing retains normal cursor keys, focus is visible and predictable, and narrative section shortcuts do not fire

#### Scenario: Equivalent relation route

- **WHEN** a reader uses the relation list instead of the graph
- **THEN** every selected incoming/outgoing relation remains navigable with labels and direction, including hidden graph neighbors

#### Scenario: Contrast and appearance modes

- **WHEN** light/dark, forced colors, reduced motion or dimmed neighbors are active
- **THEN** regular text meets 4.5:1 and interactive/focus cues 3:1; text, labels, direction and focus remain perceivable without animation or neon alone

#### Scenario: Long titles and scaled text

- **WHEN** titles are long or text is enlarged
- **THEN** essential identity, actions, lifecycle and relation labels remain readable and reachable without overlay collisions

#### Scenario: Distinguishable graph titles

- **WHEN** a graph node has a multiword title that exceeds its card width
- **THEN** the title wraps by measured text width to at most three lines, shows an ellipsis only for remaining overflow, stays inside its card with kind and lifecycle text, and retains the complete title in accessible metadata

#### Scenario: Compact relationship path clears unrelated cards

- **WHEN** a relationship path in a selected neighborhood of up to nine artifacts intersects an unrelated node card
- **THEN** the map uses a bounded deterministic clear detour when one is available, anchors the relation label to that route, and preserves the relationship endpoints and lane separation

### Requirement: Navigation and responsive layouts preserve selection

Qualified deep links, filters, breadcrumbs and appearance MUST survive navigation history. Narrow layouts MUST retain usable overview/list/detail routes without removing information.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

#### Scenario: History and theme

- **WHEN** a reader selects related units, changes theme and uses Back/Forward
- **THEN** the selected qualified identity and filters restore correctly without resetting appearance or requesting unrelated bodies

#### Scenario: Phone and tablet layouts

- **WHEN** the view opens at 360x800 or 768x1024
- **THEN** panels collapse into usable routes with reachable filters, persistent touch selection and return focus, without page-wide horizontal overflow

#### Scenario: Closing detail

- **WHEN** a reader closes selected detail
- **THEN** focus returns to the originating control when it remains available, and no keyboard trap is introduced

#### Scenario: Selection outside filters

- **WHEN** a deep link names a published unit outside active filters
- **THEN** the view explains the mismatch and offers an explicit filter change instead of silently changing filters or inventing a missing body

### Requirement: Protocol readiness remains separate from human outcomes

The implementation MUST provide source-backed fixed comprehension tasks and an answer key. Automated evidence MUST NOT be presented as real-reader acceptance or stable eligibility.

<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

#### Scenario: Ready protocol fixture

- **WHEN** the implementation is reviewed
- **THEN** F-CORE current/proposed/superseded, interface runtime/deployment and stale-citation tasks are exercisable with a reviewed fixed answer key and honest source provenance

#### Scenario: Unrun reader study

- **WHEN** automated interaction and accessibility checks pass
- **THEN** the six-reader study remains unrun until actual representative sessions occur; pending or failed outcomes are visible to #142/#143

#### Scenario: Private session records

- **WHEN** real sessions are later performed
- **THEN** notes remain local and non-identifying; no participant recording or data is sent to AI services

### Requirement: Authored architecture views preserve declared membership

The Explorer MUST keep an authored view’s exact membership separate from metadata-graph traversal and presentation.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="UC-PUBLISH-ARCHITECTURE-VIEW" digest="sha256:9ce6cd65b911aeec3601b986283f966a0232a1c59a3534f975fff4c3abddea9c" -->

#### Scenario: Authored view shows its declared members

- **WHEN** a reader chooses a published architecture view
- **THEN** every presentation contains only unique published targets from that view’s authored `includes` relationships; isolated members remain visible, filters and display caps do not add members, and presentation positions do not imply topology

#### Scenario: Authored view presentations preserve membership

- **WHEN** a reader switches among Overview, Focus and Columns
- **THEN** the same filtered and capped member identities remain visible; Overview is a calm grid with no relationship lines by default, Focus centers a selected member without relationship traversal, and Columns groups those members by artifact kind

#### Scenario: Authored relationship perspectives stay within membership

- **WHEN** a reader selects containment or connection endpoints for an authored view
- **THEN** only published containment (`part-of`/`contains`) or connection endpoint (`source`, `destination`, `source.interface`, `destination.interface`) tuples with both endpoints already in the member set are shown regardless of metadata-map display settings; direction and source/field/line provenance remain available, visible relationship counts distinguish published, filtered, off-view and capped tuples, and no endpoint is added to membership

#### Scenario: Membership omissions are accounted for

- **WHEN** declared members are unpublished, filtered or exceed the display cap
- **THEN** filters and caps apply after membership, and counts reconcile declared members as not published, filtered, capped or shown; unavailable source bodies are reported separately

#### Scenario: View scope survives selection and history

- **WHEN** a reader selects an artifact or navigates Back and Forward while an authored view is active
- **THEN** the qualified view ID and selected artifact ID remain independent route state, an artifact outside the view or hidden by current filters remains accurately described in details without being added to the map, and Fit selection is unavailable unless that artifact is rendered

#### Scenario: Empty and unavailable views remain distinct

- **WHEN** the selected published view declares no members or the requested view is unavailable
- **THEN** the Explorer shows an available empty authored view or an explicit unavailable-scope message; it never silently falls back to the metadata map
