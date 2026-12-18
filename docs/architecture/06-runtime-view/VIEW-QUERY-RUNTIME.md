---
id: VIEW-QUERY-RUNTIME
type: architecture-view
title: Bounded architecture query path
summary: Curated view of source discovery, query dispatch, and selected-context quality behavior.
arc42-section: "06"
status: current
schema: arcshape/v1
includes:
  - CTX-ARCSHAPE
  - BLK-CLI
  - BLK-GRAPH
  - BLK-QUERIES
  - IF-ARCH-QUERIES
  - CONN-CLI-QUERY
  - CONN-QUERY-GRAPH
  - RUN-SELECT-ARCHITECTURE
  - QSC-SELECTED-ARCHITECTURE
  - RISK-SOURCE-DRIFT
view-profile:
  purpose: Follow the declared query path and inspect its source, interface and source-drift concerns.
  perspective: runtime
  scope: BLK-CLI-APPLICATION
evidence:
  - path: packages/cli/src/architecture-artifacts/graph-core.mjs
  - path: packages/cli/src/architecture-artifacts/queries.mjs
---

# Bounded architecture query path

Curated view of source discovery, query dispatch, and selected-context quality behavior. It makes the graph, runtime path, and source-drift risk discoverable without claiming complete architecture coverage.
