---
id: FR-INTERACTIVE-DIAGRAMS
type: functional-requirement
title: Explore Architecture Diagrams with Compatible Source Formats
status: active
derived-from:
  - UC-CREATE-ARCHITECTURE-DIAGRAMS
  - UC-CREATE-C4-DIAGRAMS
  - UC-READ-ARCHITECTURE
  - UC-PUBLISH-ARCHITECTURE-VIEW
verification:
  - scenario: A reader inspects explicitly bound elements and relationships while reading the owning arc42 section.
  - scenario: A reader uses keyboard controls and deliberate pan and zoom without changing semantic abstraction or source scope.
  - scenario: A declared UML component view validates its component and interface roles and authored usage connectors.
  - scenario: A reader loads only the selected canonical definition and returns from focused viewing to the same section and entity.
  - scenario: A replacement publication path executes no Archify renderer or runtime.
  - scenario: Static HTML, ordinary Markdown and supported external readers retain readable derived representations.
  - scenario: An invalid or unsupported source or notation produces actionable diagnostics without fabricated semantic equivalence.
  - scenario: An opt-in legacy conversion preserves meaning and sources; unsupported conversion retains readable output or fails safely.
  - scenario: Derived representation freshness and provenance detect missing, stale or edited output without rewriting authored files.
  - scenario: Untrusted diagram text cannot execute code, access parent storage or navigate without a reader action.
uses-terms:
  - TERM-ARCHITECTURE-DOCUMENTATION
  - TERM-ARCHITECTURE-VIEW
---

## Requirement

The architecture browser must expose structural or behavioral knowledge through formal views in the relevant arc42 section and reuse canonical architecture identities, definitions, interfaces and relationships. ArcShape must remove its Archify renderer and runtime dependency. Markdown architecture records remain authoritative; an explicitly declared view can select canonical IDs and assign supported notation roles without copying their names, responsibilities or connection endpoints into a second model. Existing Mermaid authoring remains supported and does not become a required replacement language.

UML representations must declare their supported diagram family and notation subset. Component, interface, dependency, containment, runtime ordering and deployment meanings must be preserved and validated where supported. Arc42 organization, C4 abstraction levels and UML notation are distinct. A renderer must not infer a UML component, package, port, composition or dependency from a generic shape, folder, C4 level or untyped link. Unsupported semantics produce actionable diagnostics; a decorative or syntactically valid diagram is not evidence of semantic equivalence or complete UML support.

Interactive reading must combine explanation, diagrams and contextual canonical knowledge within arc42. Readers can inspect supported elements and connections, read selected definitions and sources on demand, follow declared refinements or related views and return to the original section. Compact controls, deliberate pan/zoom, keyboard access, clear selection, light/dark appearance and narrow-screen use preserve the purpose, scope and level of the design. Geometric zoom does not imply semantic refinement.

Both interactive folder publication and self-contained static publication remain locally usable without a backend, runtime CDN or ArcShape-operated service. Diagrams retain readable static vector output; portable PNG publication is available for supported Markdown and external readers. Derived images and supported exports are identified as projections, with provenance and missing/stale/modified-output diagnostics. Explicit generation protects authored or modified files; ordinary builds and package updates do not migrate or rewrite authored sources.

Retirement must inventory existing Archify bundles, inline sources and publication uses. Reviewed conversions preserve elements, relationships, conditions, ordering and boundaries. Where conversion is unsupported, retain available readable SVG/PNG/static representations and explain the lost or unavailable interaction explicitly. A legacy source that cannot be represented safely produces a precise conversion requirement while preserving existing source and last valid output; it must not be silently omitted or reported as converted. Supported external documentation connections retain a readable representation or conversion remains blocked. No automatic source migration, fabricated replacement model or hidden execution of Archify is permitted in the replacement path.

Generated diagrams must not execute arbitrary authored code or access parent-document storage. Only validated canonical records and escaped diagram text enter the renderer. Links and reader actions preserve the publication allowlist and explicit user navigation. The supported representation and migration matrix must distinguish delivered capabilities, static compatibility and unsupported cases.

Static legacy preservation is an interim bridge, not evidence that an existing supported interactive family has been preserved or that retirement is complete. Keep an existing capability until its verified replacement or explicit reviewed migration preserves the supported outcome. This change does not authorize an unreviewed deprecation or removal of existing capabilities. Preserve the semantic graph, contracts and current source/navigation authority; generated layout data is disposable.

## Rationale

Readers need to inspect relationships without leaving the architectural explanation. Maintainers need a gradual path from existing diagrams to richer views without duplicating sources or losing meaning.
