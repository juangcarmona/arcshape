---
id: VIEW-CLI-COMPONENTS
type: architecture-view
title: Components inside the CLI application
summary: Shows the command dispatcher and five collaborating implementation modules inside the local application.
arc42-section: "05"
status: current
schema: arcshape/v1
includes:
  - BLK-CLI
  - BLK-GRAPH
  - BLK-QUERIES
  - BLK-CITATIONS
  - BLK-READER
  - BLK-UPGRADE
  - IF-ARCH-QUERIES
  - CONN-CLI-QUERY
  - CONN-QUERY-GRAPH
notation:
  language: uml
  diagram: component
  elements:
    BLK-CLI: component
    BLK-GRAPH: component
    BLK-QUERIES: component
    BLK-CITATIONS: component
    BLK-READER: component
    BLK-UPGRADE: component
    IF-ARCH-QUERIES: interface
  relationships:
    CONN-CLI-QUERY: usage
    CONN-QUERY-GRAPH: usage
view-profile:
  purpose: Inspect the six implementation components and their responsibilities inside the local CLI application.
  perspective: static
  scope: BLK-CLI-APPLICATION
  c4-level: component
refines: VIEW-CLI-CONTAINERS
related-views:
  - VIEW-QUERY-RUNTIME
  - VIEW-CLI-DEPLOYMENT
---

# Components inside the CLI application

This view shows the application's static decomposition and component responsibilities. The declared UML component projection depicts six encapsulated implementation units as components and the query contract as an interface. The query component explicitly implements that interface. The two usage dependencies come from their canonical connection records; the remaining components have no additional connectors declared in this view. This is a bounded component-notation subset, not a claim to implement the entire UML standard.

Its scope remains the local CLI application, named as diagram context rather than silently classified as a UML package or composite. The dispatcher, source compiler, query module, citation adapters, publisher and upgrade module keep their existing IDs. Names, responsibilities, endpoints and interface ownership are resolved from those records rather than copied into a diagram source.

The view does not infer a runtime call graph from membership. The [bounded query runtime](../06-runtime-view/VIEW-QUERY-RUNTIME.md) records the actual query path, and the [local deployment view](../07-deployment-view/VIEW-CLI-DEPLOYMENT.md) explains the host and environment. These are associated perspectives, not additional C4 levels. No code-level refinement has been authored for these components yet.
