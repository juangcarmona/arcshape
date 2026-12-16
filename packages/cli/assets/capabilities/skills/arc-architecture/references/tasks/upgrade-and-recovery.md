---
kind: task-guide
title: Capability updates, architecture upgrades and recovery
tags: [upgrade, recovery, adoption]
---

# Capability updates, architecture upgrades and recovery

Updating ArcShape or installed agent instructions changes package-managed guidance. It does not migrate architecture Markdown or ADRs. Use `arcshape agents list`, then the supported `agents install` or `agents update` preview with explicit provider/capability/scope and `--dry-run`; inspect conflicts and use the lifecycle's confirmation. Edited managed files remain conflicts for human review. Keep untracked references, provider customizations, architecture and ADR bytes intact. Do not edit generated provider projections as separate sources.

Architecture document migration is a separate maintainer-authorized operation. Preview the actual migration plan first:

```sh
arcshape upgrade --dry-run --root . --docs docs/architecture
arcshape upgrade --dry-run --section-profile 01,05,09
```

Review selected files, planned changes and guards. Apply only the reviewed saved plan with `arcshape upgrade --apply <plan.json>`. Validate the result and retain its recovery record. If an apply fails after validation, inspect the reported journal under `.arcshape/upgrades/<plan-id>` and use the exact plan with `arcshape upgrade --rollback <plan.json>` when rollback is appropriate. Never perform semantic extraction, product binding or ADR acceptance as an automatic upgrade.

Package installation, capability projection, and architecture document migration are different actions with different owned files. Report which action ran and the preserved conflicts; do not treat a successful package update as documentation migration.
