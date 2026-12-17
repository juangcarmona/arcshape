---
id: QSC-SELECTED-ARCHITECTURE
type: quality-scenario
title: Architecture queries report changed source
summary: A query reports source changes detected by bounded inventory, identity, or selected-byte checks.
arc42-section: "10"
status: current
schema: arcshape/v1
stimulus: A selected architecture source is edited while a bounded query reads repository evidence.
response: A detected change follows the documented single-retry policy or is reported as a source change. These discrete checks do not guarantee detection of every transient edit or provide an atomic filesystem snapshot.
concerns:
  - STK-MAINTAINER
  - BLK-GRAPH
  - BLK-QUERIES
uses-scenario:
  - RUN-SELECT-ARCHITECTURE
evidence:
  - path: packages/cli/src/architecture-artifacts/graph-core.mjs
  - path: tests/architecture-queries.test.mjs
---

# Architecture queries report changed source

The source checks and replacement regressions exercise this scenario. They do not claim that a multi-file repository read is an atomic filesystem snapshot.
