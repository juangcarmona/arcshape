---
id: RISK-SOURCE-DRIFT
type: risk
title: Architecture evidence can drift after review
summary: Source documents may change after a graph or citation result is reviewed.
arc42-section: "11"
status: current
schema: arcshape/v1
exposure: A previously reviewed graph or citation result is mistaken for current evidence after its canonical Markdown changes.
affects:
  - BLK-GRAPH
  - BLK-CITATIONS
evidence:
  - path: packages/cli/src/architecture-artifacts/graph-core.mjs
  - path: packages/cli/src/architecture-artifacts/citations/index.mjs
---

# Architecture evidence can drift after review

Inventory hashes, freshness checks, and citation pins expose drift when a query or verification runs. They do not keep a result live after the command completes; consumers must rerun validation when source revision changes.
