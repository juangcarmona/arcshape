---
id: FR-ARCHITECTURE-UPGRADE
type: functional-requirement
title: Provide a Safe and Incremental Adoption Upgrade
status: active
derived-from:
- UC-UPGRADE-ARCHITECTURE
verification:
- scenario: A dry run changes no authored or managed adoption files.
- scenario: A locally modified file causes a conflict rather than silent overwrite.
- scenario: An interrupted migration can resume or recover without duplicate identities.
- scenario: The same completed upgrade is idempotent and produces an actionable validation report.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must provide a dedicated adoption upgrade command with a read-only planning mode and an explicit application step. A plan records source versions and content preconditions, selected scope, proposed changes, conflicts, manual decisions and expected validation. Applying a stale or unsafe plan must stop affected work. Upgrades preserve authored content, stable identities, ADR history, links and unrelated provider customizations. Safe changes are resumable or recoverable; rerunning a completed migration produces no duplicate artifacts or changes. Legacy and migrated documentation may coexist under a documented compatibility policy. Package upgrades and agent capability updates do not implicitly migrate authored architecture.


The supported documented legacy flat/directory, mixed and already-migrated source profiles are detected from actual content/state, not the installed package version alone. Application can resume a recognized checkpoint; an explicit rollback/recovery refuses to overwrite subsequent user edits. Dry-run cannot write a cache or checkpoint, and migration cannot silently update content review pins.

Recovery covers dirty and untracked inputs and repositories without Git. Git may assist but is not the sole recovery mechanism. Bounded owned preimages and postconditions must preserve authored bytes and refuse later-edit overwrites. Observed out-of-section-09 or localized ADR layouts have an explicit safe mapping or reviewable conflict; the tool does not guess semantic equivalence, accept ADRs or repin reviewed content.

## Rationale

Existing adopters need a controlled route into the richer model rather than starting again or losing their current documentation.
