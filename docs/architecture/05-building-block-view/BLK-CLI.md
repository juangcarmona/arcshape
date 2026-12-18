---
id: BLK-CLI
type: building-block
title: ArcShape command-line entry point
summary: Dispatches repository, architecture, citation, publication, and upgrade commands.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Parses the command and delegates work to the selected local module.
part-of: BLK-CLI-APPLICATION
evidence:
  - path: packages/cli/src/bin/arcshape.mjs
---

# ArcShape command-line entry point

Parses the command and delegates work to the selected local module. Architecture reads and writes execute in the caller's repository; optional provider access is not implicit.
