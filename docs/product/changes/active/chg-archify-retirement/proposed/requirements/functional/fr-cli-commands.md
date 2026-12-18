---
id: FR-CLI-COMMANDS
type: functional-requirement
title: Provide Deterministic Architecture Documentation CLI Tools
status: active
derived-from:
- UC-ONBOARD-REPOSITORY
- UC-CREATE-ARCHITECTURE-DOCS
- UC-MAINTAIN-ARCHITECTURE-DOCS
- UC-CREATE-ADRS
- UC-CREATE-C4-DIAGRAMS
- UC-CREATE-ARCHITECTURE-DIAGRAMS
- UC-REVERSE-ENGINEER-ARCHITECTURE
- UC-PUBLISH-ARCHITECTURE-VIEW
- UC-SYNC-ARCHITECTURE-DOCS
- UC-MANAGE-AGENT-CAPABILITIES
- UC-DEFINE-ARCHITECTURE-ARTIFACTS
- UC-VALIDATE-ARCHITECTURE
- UC-TRACE-ARCHITECTURE-CHANGES
- UC-CITE-ARCHITECTURE
- UC-UPGRADE-ARCHITECTURE
verification:
- scenario: A maintainer can use the CLI to set up a repository, validate Markdown documentation, generate the static site, and connect documentation systems.
- scenario: Native and Mermaid diagram sources produce deterministic, validated output without an LLM call or changes to authored files.
- scenario: The packaged CLI can generate both self-contained output and an opt-in interactive folder site without relying on a development checkout or runtime CDN.
- scenario: An AI workflow can use CLI tools to record and resume repository analysis progress.
- scenario: A maintainer can use the CLI to detect, select, install, update, and remove ArcShape agent capabilities without invoking AI reasoning inside the CLI.
- scenario: An existing adopter can plan an upgrade and run validation without ProductShape.
- scenario: The CLI can discover metadata before returning selected artifact bodies.
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must provide deterministic CLI tools for repository onboarding, agent-capability selection and lifecycle management, analysis-session bookkeeping, documentation validation, static site generation, and connections with supported external documentation systems. The CLI may detect local provider signals and install selected packaged instructions, but it does not perform AI reasoning or author architecture documentation. Agent skills may invoke the tools when they need deterministic operations.

Deterministic tooling must validate canonical architecture records, explicit view membership and supported diagram notation, generate supported derived representations and report actionable diagnostics. The packaged replacement path must work without Archify, a development checkout, a backend or a runtime CDN. CLI operations do not infer missing architectural classifications or rewrite source documents during a build. Supported SVG/PNG/static and Mermaid representations retain explicit provenance, freshness checks and protection against overwriting authored or modified files. Existing adopter diagrams have a declared compatibility/migration outcome: reviewed explicit conversion, readable static preservation, or a precise unsupported-conversion diagnostic that preserves original sources and last valid output. Updating or building never silently migrates the repository.

The deterministic CLI must also support artifact discovery and inspection, graph export and bounded context selection, architecture citation creation and verification, explainable impact reports, and a dedicated adoption upgrade with dry-run planning and explicit application. The existing validate command is extended instead of introducing a competing validator. These operations work standalone, expose actionable machine readable results and do not require an AI call; optional ProductShape checks report provider availability accurately.


An explicit index operation manages disposable derived lookup data; read-only queries/checks never write managed state. Context decision-purpose, virtual proposal validation/impact and guarded upgrade rollback use the existing deterministic CLI and shared contracts rather than adding a daemon, hosted query service or mandatory AI/tool protocol.

## Rationale

The CLI owns repeatable repository operations and persisted analysis-session state. AI interpretation and documentation authoring belong to the assistant workflow layer.
