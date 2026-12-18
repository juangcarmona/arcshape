---
title: Building block view
arc42-section: "05"
description: The static decomposition of the system into building blocks.
---

# 5. Building block view

## Level 1: system

ArcShape is a private npm workspace whose distributable CLI runs inside an adopter's repository. It combines deterministic repository operations with an optional package of provider-neutral skills and a Markdown reader. The workspace root owns development dependencies and repository automation. ArcShape has no server or database.

## Level 2: building blocks

| Building block                   | Responsibility                                                                                                                   | Evidence                                                                                                                                                                      |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CLI entry point                  | Parses commands and routes setup, evidence sessions, architecture queries, citation checks, sync, reader builds, and upgrades.   | [`packages/cli/src/bin/arcshape.mjs`](../../../packages/cli/src/bin/arcshape.mjs)                                                                                             |
| CLI modules                      | Implement repository setup, evidence sessions, validation, and documentation sync.                                               | [`packages/cli/src/bin/`](../../../packages/cli/src/bin/)                                                                                                                     |
| Architecture graph and queries   | Discover Markdown sources, compile typed metadata, and serve bounded artifact, graph, context, and impact requests.              | [`graph-core.mjs`](../../../packages/cli/src/architecture-artifacts/graph-core.mjs), [`queries.mjs`](../../../packages/cli/src/architecture-artifacts/queries.mjs)            |
| Citation adapters                | Verify native source pins; resolve ProductShape only through the separately configured, explicitly selected provider adapter.    | [`citations/index.mjs`](../../../packages/cli/src/architecture-artifacts/citations/index.mjs), [`product-provider-v1.mjs`](../../../packages/cli/src/product-provider-v1.mjs) |
| Upgrade and recovery             | Reconstructs a guarded plan before applying or resuming owned local operations; rollback preserves later conflicting edits.      | [`upgrade.mjs`](../../../packages/cli/src/bin/upgrade.mjs)                                                                                                                    |
| Architecture templates           | Supplies the README and twelve arc42 Markdown sections.                                                                          | [`packages/cli/assets/architecture/`](../../../packages/cli/assets/architecture/)                                                                                             |
| Capability package               | Supplies provider-neutral skills, provider discovery metadata, and managed-file hashes.                                          | [`packages/cli/assets/capabilities/`](../../../packages/cli/assets/capabilities/)                                                                                             |
| Site renderer                    | Validates Markdown, renders Mermaid and native sources, and publishes either a single-file snapshot or an interactive directory. | [`packages/cli/src/arc42-site/`](../../../packages/cli/src/arc42-site/)                                                                                                       |
| Native diagram adapter           | Validates bounded JSON, invokes the pinned renderer, exports static SVG and bounded PNG, and isolates the browser viewer.        | [`native-diagrams.mjs`](../../../packages/cli/src/arc42-site/native-diagrams.mjs), [`native-viewer.mjs`](../../../packages/cli/src/arc42-site/native-viewer.mjs)              |
| Product and publication surfaces | Remain adjacent repository artifacts: product intent, public site, engineering portal, and delivery workflows.                   | [`docs/product/model/`](../../product/model/), [`src/`](../../../src/), [`.github/workflows/`](../../../.github/workflows/)                                                   |

<!-- pdac:cite id="FR-ASSISTED-WORKFLOWS" digest="sha256:dec4833cbf02197877c50ac901357e2a9873069a2be6537f6bf484f1b80e775a" -->
<!-- pdac:cite id="FR-AGENT-CAPABILITY-DISTRIBUTION" digest="sha256:df30499fca2ce723bbccc3a1a8d590a5fc69b2f9532472b01c3accba8327dc04" -->

<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->

## Reader source units

Narrative pages and artifact details share one allowed-source unit registry. Folder output loads the selected unit from a local resource. A self-contained snapshot stores each rendered body once in its readable no-script fallback; its metadata records the unit's source digest and UTF-16 body range. The shared loader retrieves only the selected body and caches it. Range offsets follow HTML-parser newline and NUL normalization, while the digest continues to identify source content. Generated storage is a projection of canonical Markdown, not another authored definition.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

## Application boundary and decomposition

The CLI installs canonical Markdown and optional agent skills into the selected repository. Agent providers remain external hosts; ArcShape does not host an AI runtime. Local state records evidence sessions, sync baselines, and capability ownership. The diagram separates those responsibilities so the write paths are visible without implying that an agent provider calls an ArcShape server.

## Typed architecture blocks

The [container view](./VIEW-CLI-CONTAINERS.md) now leads to the [components inside the local application](./VIEW-CLI-COMPONENTS.md). The application and its dispatcher are separate units: the executable application hosts the dispatcher, graph, queries, citations, publisher and upgrades. Their logical composition is independent of file placement and deployment.

The typed records in this section and section 03 describe the implemented CLI boundary and its source/query, citation, reader, and upgrade modules. They are discovered from canonical Markdown by the graph compiler and supply the shared identities used by this narrative and its diagrams. See [the selected-context runtime scenario](../06-runtime-view/RUN-SELECT-ARCHITECTURE.md) for a bounded query path.

<!-- arcshape-view: VIEW-CLI-COMPONENTS -->

The [components inside the CLI application](./VIEW-CLI-COMPONENTS.md) declare the component-notation projection at this position. It renders from the canonical Markdown records, including the query interface and two recorded usages. Select an element to read its definition and source in this section. The [container view](./VIEW-CLI-CONTAINERS.md) remains available as structural context; its previous diagram bundle is retained unchanged during the renderer transition.

The reader build owns native-bundle resolution and the compatibility path for existing Mermaid sources. Its parser worker isolates Mermaid's DOM setup from the reader's sanitizer; the deterministic layout adapter passes validated data into the existing native renderer. These build-time modules do not add a runtime service.
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
