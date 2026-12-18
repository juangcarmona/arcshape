---
id: BLK-CITATIONS
type: building-block
title: Architecture citation adapters
summary: Verifies native source pins and optionally resolves selected ProductShape references.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Keeps repository-owned citation verification separate from explicitly requested optional ProductShape access.
part-of: BLK-CLI-APPLICATION
evidence:
  - path: packages/cli/src/architecture-artifacts/citations/index.mjs
  - path: packages/cli/src/product-provider-v1.mjs
---

# Architecture citation adapters

Native citation verification checks repository-owned source pins. ProductShape resolution is a separate optional adapter: it requires the configured permission and a command or API request that selects provider access. This block does not copy ProductShape definitions into the architecture graph.
