---
kind: task-guide
title: Explain impact and review a guarded proposal
tags: [impact, proposal, validation, review]
---

# Explain impact and review a guarded proposal

First establish current metadata and decision context. Then inspect bounded impact and its paths, diagnostics and omissions:

```sh
arcshape impact --id IF-RESERVE --format json
arcshape impact --id IF-RESERVE --proposal .arcshape/proposals/IF-RESERVE.md --format json
```

Impact is bounded by the requested depth and graph work limits. Explain those limits and omitted paths; never present a partial traversal as complete reach.

For a replacement/removal, use the exact current content digest as a guard (`--expect-base ID=sha256-v1:<64 hex>`); for an addition, verify the identity is absent in the base. Validate the whole virtual proposal set:

```sh
arcshape validate --strict --proposal .arcshape/proposals --format json
```

Use `--remove <id>` for explicit virtual removals and `--expect-base` for each replacement/removal. Inspect all diagnostics and resulting impact. Fix conflicts, duplicates, missing guards and invalid after-state before presenting it. Do not write proposal content into canonical docs automatically.

Explain intended change, evidence, affected/omitted paths, assumptions and unresolved findings to the maintainer. Only an authorized maintainer accepts and incorporates. Immediately before manual incorporation, recheck every base digest and addition-absence guard; if any changed, stop, refresh context and impact, and revalidate.
