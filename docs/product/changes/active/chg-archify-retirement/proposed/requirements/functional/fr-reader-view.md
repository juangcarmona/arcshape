---
id: FR-READER-VIEW
type: functional-requirement
title: Generate an arc42 Architecture Web View
status: active
derived-from:
- UC-PUBLISH-ARCHITECTURE-VIEW
- UC-READ-ARCHITECTURE
verification:
- scenario: A maintainer can generate a static web view from available Markdown arc42 architecture documentation in the repository.
- scenario: A reader can navigate the view to find architecture information relevant to a question.
- scenario: A maintainer can continue generating a self-contained reader without external runtime resources, including readable static representations of native diagrams.
- scenario: A maintainer can explicitly generate an interactive folder site with dedicated diagram pages and locally packaged assets.
- scenario: The Explorer and narrative reader navigate to the same artifact source without maintaining duplicate definitions.
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
- TERM-ARCHITECTURE-VIEW
---

## Requirement

ArcShape must generate a static web-based view of Markdown arc42 architecture documentation, understandable to technical and non-technical readers. Arc42 remains the primary reading structure. Its sections can contain explanation, tables, diagrams or their combination. Canonical Markdown architecture records supply shared identities and structured knowledge for explicitly declared diagram projections; existing Mermaid sources remain supported. Archify is not a required authoring format or rendering dependency. The maintainer chooses where to host the generated view.

The self-contained HTML reader remains supported, including local-file use and readable static diagrams. Interactive folder publication combines documentation and purposeful diagrams in their authored positions, with contextual entity definitions, sources, pan/zoom and focused viewing. Both outputs derive from canonical sources without modifying them. Standard Markdown and supported external readers retain readable SVG/PNG representations where supported. The folder site is statically hostable under a maintainer-selected path without a backend, runtime CDN or ArcShape-operated service. Legacy Archify sources follow the explicit retirement compatibility/migration contract rather than invoking a hidden vendor runtime.

The Architecture Explorer adds overview tiles, artifact details and a graph of the declared artifact relationships, derived from the same Markdown. Explorer navigation and the existing narrative and diagram readers interoperate through stable artifact links. Its generated data does not become an authoring source and ProductShape is optional.

The full folder Explorer uses a dedicated workspace linked from the narrative reader and back to the same source identities. Its rail replaces the reader rail while active. Self-contained HTML preserves the documented readable artifact/list/detail capability. Generated outputs apply the same allowed source inventory and proposal/private/cache exclusions; external projections that strip citation markers disclose their verification limits rather than claim repository verification.

The reader remains the primary entrance to the architecture knowledge browser. Documentation, formal views and contextual definitions share canonical identities and source units. A change to notation, layout or rendering cannot introduce another authored graph or discard existing supported reading/navigation capabilities.

Semantic colour families must be consistent across reader artifacts, supported formal views, Explorer and contextual knowledge. Exact artifact types remain explicit through labels, icons and notation. Interaction uses a separate selection/focus treatment rather than replacing semantic colour. The owning editorial section does not redefine an artifact's family. ArcShape owns its tokens and can align visually with ProductShape while remaining independent of it.

The desktop experience separates Documentation, Views and Explorer over the same canonical architecture knowledge. Documentation retains the twelve-section arc42 hierarchy. Views catalogs existing canonical views independently of their embedding locations, showing declared purpose, scope and other supported dimensions without preloading every narrative. The same view may be referenced in multiple documents without duplicating its definition. Explorer provides semantic relationship browsing with the same identities and source access. A catalog entry does not imply support for an unimplemented formal notation.

## Rationale

The web view makes the architecture documentation shareable with system stakeholders without requiring ArcShape to host it.
