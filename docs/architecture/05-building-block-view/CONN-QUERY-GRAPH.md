---
id: CONN-QUERY-GRAPH
type: connection
title: Query source selection
summary: Query operations load and verify a graph snapshot from selected repository sources.
arc42-section: "05"
status: current
schema: arcshape/v1
source:
  element: BLK-QUERIES
destination:
  element: BLK-GRAPH
interaction: Query operations use the graph loader and freshness checks before emitting selected metadata or source bodies.
evidence:
  - path: packages/cli/src/architecture-artifacts/queries.mjs
  - path: packages/cli/src/architecture-artifacts/graph-core.mjs
---

# Query source selection

Query operations use the graph loader and freshness checks before emitting selected metadata or source bodies. The checks are bounded observations, not an atomic filesystem snapshot.
