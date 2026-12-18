---
id: BLK-ARCSHAPE
type: building-block
title: ArcShape tooling system
summary: Structural boundary for the repository-installed tooling and its architecture publication outputs.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Owns the installable architecture tooling boundary; adopter repositories and externally hosted destinations remain outside it.
evidence:
  - path: packages/cli/package.json
  - path: docs/architecture/05-building-block-view/README.md
---

# ArcShape tooling system

This is the software-system boundary used by the authored C4 context and container views. The local CLI application executes repository operations and produces documentation and reader outputs. Generated reader hosting and external documentation destinations remain adopter-controlled; this boundary does not assert an ArcShape-operated backend.

The first C4 decomposition follows the local tooling application. It does not claim that every delivery pipeline or generated-reader runtime has been independently classified. The system boundary and its executable application are different architectural units; each keeps its identity wherever a view refers to it.
