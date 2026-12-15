---
id: FR-ARCHITECTURE-EXPLORER
type: functional-requirement
title: Provide a Static Architecture Explorer
status: active
derived-from:
- UC-EXPLORE-ARCHITECTURE
- UC-PUBLISH-ARCHITECTURE-VIEW
verification:
- scenario: A reader follows an interface through a scenario, concept, decision and risk using tiles, nodes and details.
- scenario: Keyboard and touch users can inspect the same relationships exposed on hover.
- scenario: A standalone adopter builds and opens the Explorer without ProductShape, a runtime CDN or an ArcShape backend.
- scenario: The graph and CLI return the same identities and typed relationships for the same source revision.
- scenario: At both desktop reference sizes, navigating a tile and relation preserves simultaneous navigation, graph and detail context.
- scenario: Warm hover/focus and detail interactions meet the declared browser workload targets and offer equivalent keyboard/touch access.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must provide an Architecture Explorer generated from the same Markdown artifacts, typed relationships and citations used by CLI operations. The experience includes overview tiles, detail boxes and connected graph nodes. Hover, keyboard focus and selection highlight relevant nodes and relationships using a clear neon visual treatment; persistent selection, touch interaction, accessible text alternatives, contrast and reduced motion remain usable. Filters, search, breadcrumbs, current-versus-proposed status and stable deep links let readers reduce scope and understand why elements are related. Product links are optional and show their actual availability. The Explorer is a derived view, integrates with the existing reader and preserves supported narrative, diagram and static publication modes. Building it does not modify authored sources or require a separately maintained graph.


Desktop is a first-class static browser workspace: navigation/filter rail, overview or graph canvas, and artifact detail remain visible together at 1440x900 and 1920x1080. It supports bounded neighborhoods with visible hidden counts, persistent selection, back/forward and stable deep links. Locally loadable metadata/detail resources work from file and static hosting without a fetch-only file-URL assumption. Citation/provider status is labelled as of the generated build snapshot, not as live verification.

The proposed desktop workspace has its own rail within the same static publication, replacing rather than stacking the narrative reader's navigation. Folder output supplies the full Explorer; self-contained HTML retains readable artifact/list/detail navigation. Body resources and the existing reader representations share the measured publication budget, with metadata-first overview and bounded detail work. Identical source/config/tool inputs yield deterministic output with content-bound dirty-source provenance.

The proposed required automatic browser-engine matrix is Chromium and Firefox with exact versions recorded. Exercise the folder from offline local files and non-root static hosting, and the self-contained reader from local files and static hosting. Safari and WebKit are outside the required support matrix by explicit owner choice. CSP, locally packaged resources, routes, keyboard scope, theme/history, forced colors and dimmed-neighbor contrast must be qualified for the declared modes. The owner accepted this proposed matrix excluding Safari/WebKit; acceptance is not evidence that support has been measured.

## Rationale

A browsable visual model makes reusable architecture units understandable to engineers and stakeholders while retaining direct access to source evidence.
