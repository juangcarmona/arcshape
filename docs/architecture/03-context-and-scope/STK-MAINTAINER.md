---
id: STK-MAINTAINER
type: stakeholder
title: Repository maintainer
summary: Chooses repository scope and decides whether authored architecture changes are accepted.
arc42-section: "03"
status: current
schema: arcshape/v1
concerns:
  - QSC-SELECTED-ARCHITECTURE
evidence:
  - path: docs/architecture/01-introduction-and-goals/README.md
  - path: packages/cli/src/bin/arcshape.mjs
---

# Repository maintainer

Chooses repository scope and decides whether authored architecture changes are accepted. ArcShape reports evidence and proposed changes; it does not approve or promote them.
