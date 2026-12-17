---
id: CONN-CLI-QUERY
type: connection
title: CLI query dispatch
summary: The CLI dispatches selected read-only architecture requests to the query module.
arc42-section: "05"
status: current
schema: arcshape/v1
source:
  element: BLK-CLI
destination:
  element: BLK-QUERIES
  interface: IF-ARCH-QUERIES
interaction: The command dispatcher imports the query implementation for artifacts, graph, context, or impact commands.
evidence:
  - path: packages/cli/src/bin/arcshape.mjs
---

# CLI query dispatch

The command dispatcher imports the query implementation for selected artifact, graph, context, or impact commands.
