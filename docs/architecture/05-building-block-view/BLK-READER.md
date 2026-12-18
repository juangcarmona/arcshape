---
id: BLK-READER
type: building-block
title: Architecture reader publisher
summary: Builds a static snapshot or interactive folder from canonical Markdown and diagram sources.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Validates and publishes the selected documentation tree without changing its authored sources.
part-of: BLK-CLI-APPLICATION
evidence:
  - path: packages/cli/src/arc42-site/generate.mjs
  - path: packages/cli/src/arc42-site/publication.mjs
  - path: packages/cli/src/arc42-site/shell.mjs
---

# Architecture reader publisher

Builds a static snapshot or interactive folder from canonical Markdown and diagram sources. The folder reader can load selected source units; the snapshot includes a readable no-script representation and bounded source metadata.
