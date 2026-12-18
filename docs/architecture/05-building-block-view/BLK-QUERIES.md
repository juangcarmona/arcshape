---
id: BLK-QUERIES
type: building-block
title: Architecture query interface
summary: Exposes bounded artifact discovery, graph, context, and impact operations.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Selects graph metadata and source units for read-only architecture queries.
part-of: BLK-CLI-APPLICATION
implements-interfaces:
  - IF-ARCH-QUERIES
evidence:
  - path: packages/cli/src/architecture-artifacts/queries.mjs
---

# Architecture query interface

Exposes `artifacts list`, `artifacts show`, `graph`, `context`, and `impact`. Context reads selected source units within a byte budget. Impact overlays are read-only; they do not promote proposal files.
