---
id: IF-ARCH-QUERIES
type: interface
title: Local architecture query commands
summary: Read-only commands discover artifacts and return bounded architecture views.
arc42-section: "05"
status: current
schema: arcshape/v1
owner: BLK-QUERIES
interface-contract: >-
  The local CLI accepts artifacts list/show, graph, context, and impact requests. Results are
  scoped to selected repository sources and documented budgets. ProductShape access is separate
  and only occurs when explicitly selected and permitted.
evidence:
  - path: packages/cli/src/architecture-artifacts/queries.mjs
  - path: packages/cli/README.md
---

# Local architecture query commands

Read-only commands discover artifacts and return bounded architecture views. This interface is local to the selected repository and does not imply a hosted API.
