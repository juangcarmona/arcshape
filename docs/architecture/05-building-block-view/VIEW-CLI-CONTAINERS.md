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

This view relates the CLI and maintainer figures in the [section 05 container diagram](./README.md#c4-container-view) to their canonical architecture records. The CLI figure denotes the local executable application, whose dispatcher and modules are exposed in the component refinement. The diagram retains its authored layout and source. Selecting either bound figure exposes the corresponding knowledge; it does not create another definition.

The remaining figures are readable diagram content with no declared entity binding in this first example. This view does not claim that the diagram or architecture inventory is completely classified. Its two-member selection is the scope used when entering the Explorer from a bound figure.
