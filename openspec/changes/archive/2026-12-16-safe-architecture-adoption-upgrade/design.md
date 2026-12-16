<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md for motivation and specs/architecture-adoption-upgrade/spec.md for observable behavior. The existing CLI has separate init, agents update and validate entry points. The admitted artifact/profile/graph producers are named in the proposal. #136's core validator remains a required runtime input; its plan is not a callable implementation.

## Goals / Non-Goals

Deliver a small, testable migration registry with content-bound planning and real preimage recovery. Keep arbitrary narrative extraction, layout moves, product binding and architecture acceptance in reviewed work. Package and capability updates remain their owners' operations.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## Decisions

### 1. One deterministic planner and a closed migration registry

Add a lazy `upgrade` dispatcher to the existing CLI and focused planner, executor and owned-journal modules. The planner uses actual scoped inventory, supported configuration/profile validation, document contract/layout evidence, installed capability manifest and graph metadata. It reads no source outside the declared repository and safe selected roots; ignored/untracked material within selected source scope participates. It reports package and capability versions as evidence, never as proof of document migration.

The initial registry has two versioned operations:

| Operation                 | Exact eligibility                                                                                  | Declared target                          |
| ------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| create-project-config/v1  | Configuration absent; selected architecture root is recognized and safely contained                | The canonical project configuration path |
| append-section-profile/v1 | Supported existing configuration lacks the explicitly requested profile; raw append is unambiguous | That configuration file only             |

A requested `--section-profile 01,05,09` declares expected coverage; observed sections do not infer it. The shared validator rejects unknown, duplicate or empty codes. Existing equal profile is no-op; a different profile is a conflict, not replacement. Create-config retains all-12 legacy default unless the profile was explicitly requested. Do not silently add an explicit observed-section profile to hide missing material.

For append, preserve the full original raw byte prefix. Parse the proposed result with the admitted configuration parser and require semantic deep equality to the old configuration plus the single intended field. Flow mappings, closed document markers, ambiguous YAML or non-equivalent parse are conflicts rather than an excuse for reserialization. Existing unknown-version configuration is unsupported. This avoids a new YAML editing dependency and preserves custom fields/comments where allowed by the contract.

Documented flat, directory, mixed-v1 and v1 layouts remain in place. Localized roots or out-of-09 ADR collections require a declared safe root/mapping or precise manual conflict. There is no automatic file-move operation in v1. A known layout needing extraction reports a valid compatibility transition plus manual work, not a fictional complete semantic migration. Unknown layout with no safe selected operation fails explicitly.

Alternative considered: a broad extraction/move engine. It would require judgement or many destructive transformation rules, while the epic permits manual extraction. The minimal registry delivers recoverable adoption without inventing architecture.

### 2. A plan describes a checked request, not executable instructions

Use `schema: arcshape/upgrade-plan-v1`; stable canonical payload includes physical repository/root binding, source profile and contract versions, exact selected inventory/content preconditions, target existence/raw digests, selected operation identifiers/versions, declared write footprint (including journal paths), conflicts/manual actions and validation expectations. `planId` is SHA-256 over that canonical payload excluding itself; no timestamps in plan identity. A checksum detects accidental edits and does not authenticate a user or grant authority.

Treat imported JSON as untrusted: bounded input, exact schema, closed operation registry, canonical relative paths, no traversal/absolute destinations, no caller-supplied executable code. Reconstruct each known operation from its validated parameters/current source and require its target bytes/digest/footprint to match the reviewed plan. Any payload that asks the registry to write arbitrary paths or bytes fails. Physical root identity and every selected file are rechecked through contained descriptor-safe access; symlink or FIFO substitution cannot become a read/write outside the repository. A plan copied to another repository is not portable authorization.

CLI modes are mutually exclusive: `--dry-run`, `--apply <plan-file>`, `--rollback <plan-file>`. Root/docs/profile options belong to planning; apply/rollback use their bound plan, with root supplied only to locate and verify the same repository. Applying an existing plan cannot quietly alter its selection via flags. An independent safe scope is selected by producing a separate reviewed plan; remaining conflicts stay visible in every partial-scope report. JSON is explicit full machine output; text is whole metadata lines capped at 16 KiB including omission counts and JSON guidance. Do not print document bodies or preimage contents.

### 3. Preflight and owned journals

Preflight all selected operations and their source/target/version/path preconditions before any target mutation. Recheck immediately at the operation boundary; publish each supported file atomically through the existing guarded file primitives where the platform supports it. Atomic file replacement is not an all-files filesystem transaction. A later observed conflict leaves earlier recognized operations recoverable and reports exact partial state.

Use a bounded owned journal at `.arcshape/upgrades/<plan-id>/`: manifest, exact preimage bytes or recorded absence, operation parameters, expected postcondition and durable phase (`prepared`, `applied`, `verified`, recovered). Journal paths are in the declared plan footprint. Each journal/preimage is root-contained, regular-file checked and content-bound. A local operational ignore file, if needed, is itself declared and owned; never rewrite repository-wide ignore rules. Store only selected configuration preimages, not a repository backup or copied architecture/product corpus.

Claim exclusive mutation ownership for the affected plan/targets before writing them. The owner record (process/host context and unpredictable operation identity) must be durable before target mutation. Recognized same-host positively dead ownership can be recovered; unknown, different-host or permission-denied liveness is a conflict. An empty/crashed claim without a recognized owner is reported, not automatically deleted. Tests must cover simultaneous apply and apply/rollback. This deliberately fails closed where abandoned ownership cannot be proved; no claim of automatic recovery from arbitrary corrupt state.

Write and flush preparation/preimage records before target mutation, then persist phase transitions. If a crash occurs after target publication but before phase completion, exact preimage/operation/postcondition evidence can recognize and adopt that state. Contradictory bytes or missing records cause a conflict. Existing unrelated dirty/untracked content is neither reset nor copied over. Git may aid evidence but never substitutes for the owned preimages.

### 4. Idempotence before stale-plan rejection, with guarded rollback

First recognize a completed operation from its owned records and exact expected postcondition. Its original source precondition naturally differs after its own successful change; do not reject that as stale. Relevant unrelated source preconditions still apply. The plan can then finish only remaining recognized operations. Missing ownership records do not turn arbitrary equal-looking target bytes into an authorized completed migration.

Rollback restores an original existing file only when the owned migrated bytes still match. An owned creation is removed only when its postcondition still matches. Restore exact raw bytes or original absence from the journal, record recovery, and make repeated rollback a no-op. An edit after migration, invalid path, altered preimage or mismatched journal is a conflict. No `git reset`, implicit pin refresh, ADR approval or automatic semantic repair occurs.

### 5. The existing validator and provider remain single authorities

Call the actual #136 read-only core validator on the selected source before application and after it. Pre-validation errors that the selected deterministic operation can repair must be explicitly classified in the plan; unrelated unsafe/invalid source blocks mutation. Post-validation failure returns exit 1 with checkpoint/recovery information and does not perform an unrequested rollback. Report structural validity, coverage, citation state, provider availability and manual completion separately. Zero checked citations is not verified architecture.

<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

No product provider is loaded, spawned or installed by default. Explicit product checks delegate to #135's one public adapter and preserve approved product authority. An unavailable requested check remains unavailable in the report. Product-bound integrated acceptance exercises that adapter; standalone implementation never gains a mandatory product dependency.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### 6. Exact command outcomes and acceptance mapping

Exit 0: valid dry-run without blocking conflicts, completed declared apply/rollback or recognized no-op. Exit 1: a conflict, unsupported source/migration, failed execution or failed requested validation. Exit 2: invalid invocation, malformed input JSON/encoding or invalid option value. Diagnostics carry stable code, operation/file location, expected/observed condition and corrective action. A known noop with manual extraction pending is still labeled partial adoption, never complete architecture.

| Issue assertion | Required evidence                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------- |
| A09-AC1         | Full recursive hidden/ignored/untracked before/after dry-run inventory with missing/stale cache |
| A09-AC2         | Source mutation, unexpected target and external symlink/FIFO substitutions refused              |
| A09-AC3         | Apply/reapply and bounded real child interruption after prepare and after publication           |
| A09-AC4         | Later target edit survives rollback byte-for-byte                                               |
| A09-AC5         | Standalone no provider access; actual supported product-bound adapter path                      |
| A09-AC6         | Flat/directory/mixed/v1/unknown matrix with ADRs, citations, diagrams and custom instructions   |
| A09-AC7         | No dry-run derived writes; recognized resume; later-edit recovery conflict                      |
| A09-AC8         | Current/stale native/product marker bytes unchanged; independent navigation validation          |
| A09-AC9         | Explicit localized/out-of-09 mapping or conflict; real dirty/untracked and non-Git recovery     |

## Risks / Trade-offs

- Minimal migration table leaves semantic work manual → name it in reports and link installed #76/#131 guidance; do not claim exhaustive automation.
- Append-only configuration has unsupported serializations → precise conflict and reviewable manual instructions instead of rewriting user formatting.
- Multi-file/journal races or process death → exclusive recognized ownership, durable bounded preimages, per-operation rechecks and real child interruption tests; unknown ownership remains a conflict.
- Weak platform flush semantics → preserve descriptor safety and distinguish supported recovery evidence from unproven crash durability; test Windows/macOS functionality separately.
- Source shape changes during validation → final shared source guard/retry policy; never clear stale diagnostics by refreshing pins.

## Migration Plan

Review this native proposal; admit #136's actual validator API before implementation. Implement on an isolated candidate branch through Luna, then independent Sol source review and packed CLI evidence. Sync/archive only actual completed tasks; keep product-bound integrated gaps explicit. Stable eligibility and any release-line merge remain #142/#143 gates, including the real six-reader study. Package/capability updates and publication approvals are separate operations.
