---
epic: 129
review: adversarial-interface-comparison
baseline: 92ca26a95d2aca4c8cbef02ede3d82f9e1833e00
reference: https://ael.sh/w/self?view=graph&overlays=none
status: proposed-corrections
---

# Adversarial review: ArcShape and AEL navigation

## Latest owner direction: remove Archify

The owner explicitly requires Archify removal, superseding this review's earlier renderer-retention scope. Issue 179 owns full retirement; the first real section-05 replacement is an explicitly declared UML component projection over canonical Markdown identities. Existing observations and exploratory Archify captures remain historical diagnosis, not the selected solution. The global-tree redesign remains deferred. No further Archify UI polish is the delivery priority.

PR 178 merged after all nine required/fourteen non-skipped checks passed; its merge tree matches the reviewed head. The owner then asked for a substantial interface improvement. This review compares rendered interactions, not competing ontology completeness. No claim that either data model is objectively superior follows from these screenshots.

## Evidence and limits

Chromium 156.0.8078.4 opened the public AEL workspace (displayed revision c230c43) and our actual local preview at 1440x900 and 1920x1080. Captured actions: Component/Facet/File grouping, selected component, Inside scope, Back and closing the source pane. ArcShape captures cover global overview, the six-component view and its expanded section filter. JSON records real bounding rectangles and accessible control names; screenshots and action scripts remain in `/home/juan/.cache/arcshape-ael-review/`.

Different models and node counts prevent a performance or comprehension A/B claim. This is a task-based heuristic comparison plus independent Sol challenge. AEL's File tab was empty in the observed states; its general file-browsing capability was not established. Source code visible on AEL was treated as reference content, not setup instructions. We did not install AEL or change either authoring format.

## Measured composition

| 1440x900 state | Map top | Map height | Observation |
| --- | ---: | ---: | --- |
| ArcShape global overview |347px|435px|Controls and separate toolbar rows consume the upper third.|
| ArcShape selected component view |430px|351px|Title, purpose, breadcrumb, section chooser and two control bands dominate.|
| Same view with section filter open |498px|284px|Opening a selector shrinks the design being inspected.|
| AEL central graph |76px|824px|Controls sit compactly within a full-height workspace.|

AEL's initial graph width is 644px alongside a 459px source pane. Closing that pane expands the graph to 1104px. Its zoom controls are 28px high in a 30px strip. Its initial 52% graph and dense Inside 50% map make labels tiny and sometimes clip the design. These shortcomings must not be copied.

## Findings and ownership

| ID | Evidence and consequence | Correction | Owner |
| --- | --- | --- | --- |
| UI01 | Three stacked control/context bands leave a selected component map 39% of viewport height. Passing route tests did not make this composition usable. | Compact persistent header and zoom/fit strip; purpose/options/help on demand. | #140 |
| UI02 | Opening section filters removes 67px from the already small component map. Navigation should not rescale what the reader is trying to understand. | Put section browsing/filter tiles in the rail; opening a rail disclosure leaves canvas top/height unchanged. | #140/#139 |
| UI03 | Our rail is a sparse filter form. AEL's component hierarchy stays useful while exploring and keeps selection distinct from Inside scope. | Real browse navigation: declared Views plus all available arc42 Sections, with separate document/filter actions. | #140/#176 |
| UI04 | AEL grouping/parent scope can be visually attractive while conflating editorial folders, software containment and view refinement in our richer model. | View nesting uses authored refines only; section organization is editorial; runtime/deployment remain distinct. | #176/#174 |
| UI05 | Making every control small risks pointer, touch, keyboard and enlarged-text access; AEL's tiny graph labels demonstrate the cost. | Compact desktop controls around 28px, comfortable coarse-pointer targets, unchanged readable node text, explicit labels and responsive wrapping. | #140 |
| UI06 | A new eager tree could render thousands of invisible nodes or load bodies simply to navigate. This is a proposal risk, not an observed current defect. | Index metadata once; lazy/bounded tree rendering and truthful further counts; body loads only on requested reading. | #139/#140 |
| UI07 | Group expansion, map filtering, inspecting an entity and entering a view are four different actions. An attractive tree can accidentally merge them. | Independent disclosure toggles, canonical links and explicit filter/view entry; preserve history and origin. | #139/#176 |
| UI08 | AEL's default source pane uses a third of the screen and exposes KCL before a readable explanation; copying it would undermine nontechnical readers. | Retain conditional readable Markdown details and technical provenance on demand. | #140/#142 |

## Challenge the proposed correction

1. **Would shrinking buttons alone solve this?** No. A 28px button still leaves a tall stack if its label, box, help and surrounding rows remain. Measure recovered canvas area, not CSS min-height alone.
2. **Would a C4-looking tree prove hierarchy?** No. Tests must distinguish refines from part-of/includes and must show an unavailable parent without inventing a navigable source. No automatic code drill or extra software level for deployment.
3. **Could a cleaner screenshot hide lost power?** Yes. Existing tiles, search, relation source/family, layout, camera actions, citation state, keyboard help and source return must remain reachable through real controls. AEL's File tab was not verified, so it is not a parity requirement.
4. **Could the tree break bounded context?** Yes. Expanding one branch cannot load all bodies or build all descendants. Keep caps and disclosure state explicit, and qualify actual file/non-root, history, keyboard/touch and 200% text behavior.

## Decision and precedence

The owner's later clarification supersedes the initial recommendation to start with a new global Views/Sections rail. **Arc42 remains the primary reading structure. Documentation, diagrams and their combination are complementary presentations of related architecture knowledge.** The Explorer remains a secondary cross-section navigation tool. UI01-UI08 record observed problems and design risks; their proposed corrections are not all admitted implementation work.

Next: improve one existing section-to-diagram-to-entity reading journey within #140/#175, preserving #139 routes and reviewed #174/#176 metadata; qualify it through #142 captures before broadening navigation. Retain the existing architecture schema, graph, Markdown authority, standalone operation, signature meanings and sixty original diagram assets. No new methodology or product baseline is needed for this slice.

### Section ownership and representations

| Section | Documentation | Suitable diagram, when useful |
| --- | --- | --- |
| 03 Context | Boundaries, users, neighboring systems, external interfaces and channels. | Business/technical context; C4 system context where applicable. |
| 04 Strategy | Fundamental approaches, reasons, quality tradeoffs and links to detail. | A concise explanatory pattern/layer sketch. Detailed package inventories belong in 05. |
| 05 Building blocks | Recursive decomposition; each selected block's responsibilities, interfaces and dependencies. | Static structure at the declared abstraction: containers, components, modules, packages or deeper structures as appropriate. Arc42 decomposition depth is not a C4 level number. |
| 06 Runtime | Representative scenarios, steps, exceptions and participating block instances. | Sequence, activity, workflow or state diagrams. A textual scenario is also valid. |
| 07 Deployment | Environments, infrastructure, channels and assignments of software to infrastructure. | Deployment topology with software instances/assignments and infrastructure boundaries. Cloud resources and groups need explicit identities when bound. |
| 08 Concepts | Reusable concerns, rules and models with references to affected elements. | Domain/data models, security flows or other explanatory notation as appropriate. |

Other sections retain their documents, tables, decisions, quality scenarios, risks and glossary entries; illustrations are optional. No section must become a graph, nor must every paragraph become an independent artifact.

### Reading, focused design and combined work

The initial reader remains a mixed document: explanation and tables with diagrams in their authored positions. A diagram can be enlarged for pan/zoom without losing its section origin. Contextual entity details can be shown alongside the reading or diagram area when space permits, with a separate relation-exploration action. These are complementary reading states, not a requirement to add three global tabs or three copies of content.

Example: a service is defined once in its canonical structural record. A runtime scenario references it as a participant; a deployment record describes an instance or assignment in an environment. Those distinct records can be linked. Opening the service from either representation yields the same definition; returning restores the original scenario or deployment scope. A sequence remains an ordered interaction, not a generic service dependency map.

### Current implementation boundary

The repository already has 15 native JSON diagrams with four publication companions each. Section 03 has context, 05 static structure, 06 flow and sequence, and 07 a broad delivery/adoption topology. Section 04 currently explains strategy in prose. Section 08 contains a fictional Brisa notation gallery; it is not evidence about ArcShape's own system.

Archify's adapter supports architecture, class, dataflow, ERD, lifecycle, sequence, timeline, tree, waterfall and workflow families. Those families do not imply formal C4/UML classification of every shape. Current traceable shape bindings explicitly support native architecture diagrams; universal sequence/group/edge/Mermaid bindings are not implemented. Mermaid remains usable, with whole-diagram fallback when native enhancement cannot preserve supported semantics. Extending bindings belongs to its existing issue, not to an implicit promise made by a new presentation control.

### First slice acceptance

1. Start at an existing arc42 section and see its explanation and original diagram together; a text-only section remains readable without an empty diagram interface.
2. Focus the diagram, inspect a supported bound entity, read its definition and structured details, then return to the same section/diagram origin. State unsupported/unbound shapes honestly.
3. Keep notation, title, purpose, scope and declared C4 level visible or immediately accessible; do not infer refinement from a folder, containment edge or matching name.
4. Preserve keyboard navigation, narrow-screen reading, browser history and static/file fallbacks. Capture actual 1440x900 and 1920x1080 combined/focused states plus the narrow layout before claiming improvement.
5. Then compact the secondary Explorer and evaluate whether a richer tree helps real tasks. Preserve its tiles, filters, source inspection and authored relation/refinement semantics.

For the secondary Explorer, the earlier reference-case target remains provisional: component map starts at or above 240px at 1440x900 normal text, and opening section/options controls does not reduce its height. This does not apply to a mixed document, whose preceding explanation has a legitimate reading purpose. At larger text/coarse input, controls may wrap/scroll while remaining operable. These are proposed checks, not measured improvements or full usability acceptance.

Broader group/edge/Mermaid bindings, role specializations and outstanding latency/owner qualification remain in the existing epic. Safari/WebKit and macOS ARM remain outside the required matrix. No package version, tag or release is authorized.

## Sources

The reference is the [AEL public workbench](https://ael.sh/w/self?view=graph&overlays=none); its [project page](https://ael.sh/) describes its separate language/tooling. Compact targets will retain the [WCAG2.2 pointer-target criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Comparative geometry above is independently recorded browser observation, not an industry benchmark.

Section interpretation follows the official arc42 guidance for [strategy](https://docs.arc42.org/section-4/), [recursive building blocks](https://docs.arc42.org/section-5/), [runtime scenarios and alternative notations](https://docs.arc42.org/section-6/) and [deployment infrastructure and software assignments](https://docs.arc42.org/section-7/). Existing native family/binding behavior was checked in `packages/cli/src/arc42-site/native-diagrams.mjs`, `mermaid-native.mjs`, `diagram-bindings.mjs` and `native-viewer.mjs` at the baseline above.
