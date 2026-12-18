---
id: BLK-GRAPH
type: building-block
title: Architecture source and graph compiler
summary: Discovers canonical Markdown and compiles typed metadata into a fresh bounded graph snapshot.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Inventories selected architecture sources, validates typed artifacts and relationships, and builds the query snapshot.
part-of: BLK-CLI-APPLICATION
evidence:
  - path: packages/cli/src/architecture-artifacts/graph-core.mjs
  - path: packages/cli/src/architecture-artifacts/registry.mjs
  - path: packages/cli/src/architecture-artifacts/schemas/v1/artifact.schema.json
---

# Architecture source and graph compiler

Discovers canonical Markdown and compiles typed metadata into a fresh bounded graph snapshot. Untyped narrative remains supported and is not turned into graph nodes by headings or filenames alone.
