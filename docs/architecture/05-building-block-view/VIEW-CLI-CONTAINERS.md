---
id: VIEW-CLI-CONTAINERS
type: architecture-view
title: CLI in an adopter repository
summary: Connects selected figures in the existing container diagram to their canonical architecture records.
arc42-section: "05"
status: current
schema: arcshape/v1
includes:
  - BLK-CLI-APPLICATION
  - STK-MAINTAINER
view-profile:
  purpose: Open the tooling boundary to identify the local executable application and its maintainer.
  perspective: static
  scope: BLK-ARCSHAPE
  c4-level: container
refines: VIEW-ARCSHAPE-CONTEXT
related-views:
  - VIEW-QUERY-RUNTIME
  - VIEW-CLI-DEPLOYMENT
diagrams:
  - source: ./diagrams/containers.archify.json
    nodes:
      cli: BLK-CLI-APPLICATION
      maintainer: STK-MAINTAINER
---

# CLI in an adopter repository

This view relates the CLI and maintainer figures in the [retained container diagram](./diagrams/containers.png) to their canonical architecture records. The CLI figure denotes the local executable application, whose dispatcher and modules are exposed in the [section 05 component projection](./README.md#application-boundary-and-decomposition). The legacy bundle retains its authored layout and source during the renderer transition; the component projection reuses the same architecture identities.

The remaining figures are readable diagram content with no declared entity binding in this first example. This view does not claim that the diagram or architecture inventory is completely classified. Its two-member selection is the scope used when entering the Explorer from a bound figure.

## Retained legacy representation

![ArcShape containers in a project repository](./diagrams/containers.png)
<!-- arcshape-diagram-source: ./diagrams/containers.archify.json -->

This source-preserved bundle remains readable during migration. The UML publication path uses its static representation; it does not execute its former interactive renderer.
