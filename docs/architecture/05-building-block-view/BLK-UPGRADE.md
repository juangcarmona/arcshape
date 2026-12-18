---
id: BLK-UPGRADE
type: building-block
title: Architecture adoption and recovery
summary: Plans, applies, resumes, and rolls back guarded documentation adoption operations.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Reconstructs a read-only plan before applying owned file operations and preserves edits that conflict with rollback.
part-of: BLK-CLI-APPLICATION
evidence:
  - path: packages/cli/src/bin/upgrade.mjs
---

# Architecture adoption and recovery

Plans and applies explicit local operations. The owned journal supports recognized resume and rollback; a later edit that no longer matches an applied postcondition is preserved and reported as a conflict.
