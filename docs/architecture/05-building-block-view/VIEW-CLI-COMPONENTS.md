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

This derived Explorer view shows the application's static decomposition and component responsibilities. Its scope remains the local CLI application even when that enclosing application is not drawn as another member node. The dispatcher, source compiler, query module, citation adapters, publisher and upgrade module keep their existing IDs.

The view does not infer a runtime call graph from membership. The [bounded query runtime](../06-runtime-view/VIEW-QUERY-RUNTIME.md) records the actual query path, and the [local deployment view](../07-deployment-view/VIEW-CLI-DEPLOYMENT.md) explains the host and environment. These are associated perspectives, not additional C4 levels. No code-level refinement has been authored for these components yet.
