---
id: FR-ASSISTED-WORKFLOWS
type: functional-requirement
title: Provide AI Commands and Skills for Architecture Documentation Workflows
status: active
derived-from:
- UC-CREATE-ARCHITECTURE-DOCS
- UC-MAINTAIN-ARCHITECTURE-DOCS
- UC-REVERSE-ENGINEER-ARCHITECTURE
- UC-CREATE-ADRS
- UC-CREATE-C4-DIAGRAMS
- UC-CREATE-ARCHITECTURE-DIAGRAMS
- UC-DEFINE-ARCHITECTURE-ARTIFACTS
- UC-UPGRADE-ARCHITECTURE
verification:
- scenario: A maintainer can invoke ArcShape skills through Codex, Claude Code, Cursor, Windsurf/Cascade, Gemini CLI, OpenCode, or GitHub Copilot to create and maintain Markdown architecture documentation, ADRs, and C4 diagrams.
- scenario: A maintainer can request a native or Mermaid diagram, inspect validated source and rendered evidence, and accept or reject the proposed change.
- scenario: A maintainer can request migration of selected diagrams without implicitly converting every diagram in the repository.
- scenario: Provider-specific commands or rules dispatch to the shared skill workflow where the provider requires an adapter.
- scenario: The maintainer can inspect proposed changes before deciding what to accept.
- scenario: The architecture-documentation workflow uses section-specific arc42 knowledge to support the complete evidence-analysis, creation, and maintenance outcome.
- scenario: An assistant retrieves relevant artifacts through metadata without loading all architecture bodies.
- scenario: Upgrade assistance leaves semantic extraction and product bindings reviewable by the maintainer.
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must provide provider-neutral Agent Skills for repository maintainers to analyze repository evidence, create and maintain arc42 architecture documentation, ADRs, and C4 diagrams as Markdown, and connect or publish those documents. The initial supported providers are Codex, Claude Code, Cursor, Windsurf/Cascade, Gemini CLI, OpenCode, and GitHub Copilot. Provider-specific commands, rules, or other adapters may expose the shared workflows according to each provider's verified conventions. Skills own the AI reasoning, questioning, and authoring workflow and may use the CLI for deterministic operations such as session bookkeeping, validation, generation, and synchronization. Agent capabilities are distinct from the CLI tools, and proposed documentation changes remain reviewable by the maintainer.

For architecture-documentation work, the skills must be supported by section-specific arc42 knowledge across the full documentation workflow. That knowledge helps the assistant interpret evidence and prepare or maintain documentation; the product outcome is not limited to isolated section-by-section requests.

Diagram skills must cover structural and behavioral diagrams in addition to C4. Their default output is a native bundle: canonical Archify JSON under the owning diagrams directory, generated SVG and PNG with PNG displayed in Markdown, and a generated Mermaid companion wherever faithful export is supported. They use deterministic rendering and export commands, compare labels, ordering, branches, boundaries and relationships, and inspect the actual PNG, SVG and interactive view before presenting source changes and visual evidence for review. This default applies to general diagram creation/update commands and all supported native families, not only the gallery. The assistant identifies the authoritative source, treats SVG, PNG and Mermaid exports as derived artifacts, and reports unavailable or non-equivalent exports rather than inventing semantic equivalence. It respects explicit Mermaid choices and keeps original Mermaid where no native representation preserves the required meaning. Existing native fences remain supported; their migration requires an explicit request. If visual inspection is unavailable, the assistant reports that gap rather than claiming the rendered result has been reviewed. These instructions ship through the existing provider-neutral capability distribution; package installation or update must not migrate authored documentation.

Artifact authoring and adoption upgrade assistance must use the installed ArcShape contract, templates and deterministic inspection tools. Workflows begin with metadata and bounded relationship context, distinguish evidence from inference, preserve current versus proposed architecture, and present reviewable changes and citation drift. Assistants may propose semantic extraction or bindings to approved product artifacts; the CLI does not infer or accept those decisions. Distribution must remain self-contained within supported ArcShape capabilities and must not install or reference the retired agent-toolkit as a workflow prerequisite. Updating packaged capabilities does not migrate authored documentation.


Architecture workflow entry instructions remain at most 4 KiB UTF-8 each, with an initial routing overview at most 2 KiB. Detailed references are separate, described and loaded on demand. Provider-neutral guidance teaches metadata discovery, bounded decision context, selected evidence review, impact and virtual proposal validation before a change is proposed for acceptance; it requires no bespoke model integration or full-context preload.

Guidance selection has a deterministic metadata-routing manifest with expected selected/omitted references and byte counts. An unnamed fixture assistant is not a reproducible acceptance oracle; optional actual-model trials are separate evidence. Installed ArcShape guidance and declared projections remain canonical, without retired toolkit instructions. The assistant must expose unknown-applicability, unclassified-source and stale/omitted required evidence limitations, and preserve proposal-base guards and dirty-input recovery constraints.

## Rationale

Installable skills make ArcShape's documentation workflows available in the maintainer's AI-assisted work without making the assistant itself the authority for accepting documentation changes. Section-specific arc42 knowledge helps the assistant achieve the broader architecture-documentation outcome while preserving a shared workflow across supported providers.
