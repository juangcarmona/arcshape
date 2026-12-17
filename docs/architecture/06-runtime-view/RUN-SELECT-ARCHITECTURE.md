---
id: RUN-SELECT-ARCHITECTURE
type: runtime-scenario
title: Select a bounded architecture context
summary: A maintainer discovers a typed artifact and requests its decision context.
arc42-section: "06"
status: current
schema: arcshape/v1
steps:
  - order: 1
    relationship: CONN-CLI-QUERY
  - order: 2
    relationship: CONN-QUERY-GRAPH
evidence:
  - path: packages/cli/src/architecture-artifacts/queries.mjs
  - path: tests/architecture-queries.test.mjs
---

# Select a bounded architecture context

A maintainer lists current artifacts, selects one identifier, then requests its bounded decision context. The query reads the chosen graph scope and returns relevant source units within the requested byte budget. Provider data is absent unless the caller explicitly requests it and repository configuration permits it.
