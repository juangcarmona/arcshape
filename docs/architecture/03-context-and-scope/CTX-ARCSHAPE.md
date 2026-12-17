---
id: CTX-ARCSHAPE
type: context-definition
title: ArcShape repository architecture boundary
summary: A local CLI and Markdown workspace transform repository evidence into reviewable architecture documents.
arc42-section: "03"
status: current
schema: arcshape/v1
category: purpose
definition: >-
  ArcShape runs in an adopter repository. It reads and writes selected local documentation and
  state, and can explicitly publish Markdown or build a static reader. Product intent is owned by
  ProductShape; this context describes the implemented repository boundary only.
evidence:
  - path: packages/cli/src/bin/arcshape.mjs
  - path: docs/architecture/03-context-and-scope/README.md
---

# ArcShape repository architecture boundary

ArcShape runs in an adopter repository. It reads and writes selected local documentation and state, and can explicitly publish Markdown or build a static reader. Product intent is owned by ProductShape; this context describes the implemented repository boundary only.

The system has no ArcShape-hosted service. Agent providers and optional ProductShape access remain external, separately selected integrations.
