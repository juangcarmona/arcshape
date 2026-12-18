---
id: VIEW-CLI-CONTAINERS
type: architecture-view
title: CLI in an adopter repository
summary: Connects selected figures in the existing container diagram to their canonical architecture records.
arc42-section: "05"
status: current
schema: arcshape/v1
includes:
  - BLK-CLI
  - STK-MAINTAINER
diagrams:
  - source: ./diagrams/containers.archify.json
    nodes:
      cli: BLK-CLI
      maintainer: STK-MAINTAINER
---

# CLI in an adopter repository

This view relates the CLI and maintainer figures in the [section 05 container diagram](./README.md#c4-container-view) to their existing architecture records. The diagram retains its authored layout and source. Selecting either bound figure exposes the corresponding knowledge; it does not create another definition.

The remaining figures are readable diagram content with no declared entity binding in this first example. This view does not claim that the diagram or architecture inventory is completely classified. Its two-member selection is the scope used when entering the Explorer from a bound figure.
