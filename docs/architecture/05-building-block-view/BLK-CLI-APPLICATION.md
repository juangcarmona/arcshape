---
id: BLK-CLI-APPLICATION
type: building-block
title: Local ArcShape CLI application
summary: Executes repository commands and bounded local workers from the installed Node.js package.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Hosts command dispatch, graph queries, citation verification, reader publication and guarded upgrades in the selected repository.
part-of: BLK-ARCSHAPE
evidence:
  - path: packages/cli/package.json
  - path: packages/cli/src/bin/arcshape.mjs
  - path: packages/cli/src/bin/site.mjs
---

# Local ArcShape CLI application

The installed Node.js application is the executable container inside the ArcShape tooling system. Its command-line entry point and the graph, query, citation, publication and upgrade modules are components of this application. Helper processes used by selected operations do not imply independently deployed services.

This application is distinct from `BLK-CLI`, the command dispatcher component. The existing container-diagram figure labelled “ArcShape CLI” depicts this application; the component view exposes the dispatcher and its collaborating modules without redefining them.
