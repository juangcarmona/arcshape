<!-- pdac-scope: none reason="Delivery evidence index; product requirements remain in the native issue and OpenSpec change." -->

# Issue 138 acceptance evidence map

This map assesses the functional source at `f2c4973a5db589b6fc4ff7b73cae53a6f4e5300b`
for repository `juangcarmona/arcshape` (ID `1421716074`). The live acceptance
contract is [issue 138](https://github.com/juangcarmona/arcshape/issues/138);
the native change is
[`safe-architecture-adoption-upgrade`](../../../openspec/changes/safe-architecture-adoption-upgrade/).
The implementation and installed-CLI assertions are in
[`tests/upgrade.test.mjs`](../../../tests/upgrade.test.mjs) and
[`tests/export-compatibility-packed.test.mjs`](../../../tests/export-compatibility-packed.test.mjs)
at the assessed revision.

| Acceptance | Evidence at f2c4973 | Assessment and boundary |
| --- | --- | --- |
| A09-AC1 — dry run | `upgrade.test.mjs` read-only inventory/cache cases; packed CLI setup and dry-run inventory assertions in `export-compatibility-packed.test.mjs`. | Functional no-write planning is covered for hidden, ignored, untracked, dirty, stale-cache, and installed adopters. |
| A09-AC2 — stale plan and safety | Packed installed tests for changed selected source and a newly colliding config target; upgrade tests for changed source/root and invalid plan state. | The planned source and target changes return conflicts without overwriting the changed bytes. This is functional fixture evidence, not a broad security audit. |
| A09-AC3 — repeat and interruption | Packed CLI interruption test at both `prepared` and `published` checkpoints, followed by plain-CLI resume, reapply, and rollback; public-pin lifecycle case repeats the sequence. | Actual installed executable and owned child-process checkpoints are exercised. |
| A09-AC4 — recovery conflict | Localized packed recovery resumes/reapplies after publication, then edits the target and checks rollback reports a postcondition conflict and preserves the later bytes. | The same journey covers both a non-Git root and a dirty Git root. |
| A09-AC5 — optional authority | Packed default-provider case proves upgrade planning/apply does not invoke an installed provider; public citation tests exercise explicit provider-backed validation. | Standalone default behavior and an explicitly requested provider path are separate assertions. No provider is inferred from a fixture-only marker. |
| A09-AC6 — adopter matrix | Packed installed cases cover flat and directory legacy layouts, mixed and unknown layouts, v1 no-op, and Spanish selected-root legacy adoption. | Known layouts are applied or reported as no-op; mixed/unknown inputs remain explicit. F-CORE pin fixtures supplement this matrix. This is the owned fixture matrix, not customer acceptance. |
| A09-AC7 — read-only index and recovery | Localized packed journey checks absent and stale cache inventories around dry-run, then interruption/resume and later-edit rollback conflict. | No cache/checkpoint write is attributed to dry-run; recognized recovery and conflict behavior are observed through the installed CLI. |
| A09-AC8 — pin integrity | Packed current/stale native and public ProductShape pins are verified before and after the lifecycle; intermediate interruption/resume/reapply phases compare byte inventories. | Pins remain unchanged. The ProductShape pin fixture is in the canonical F-CORE root; it does not claim migration of pins in the localized root. |
| A09-AC9 — dirty and non-Git recovery | Localized packed journey includes an out-of-section-09 ADR, dirty authored Markdown, an untracked file, a stale cache, and real installed-child interruption/recovery in both Git and non-Git roots. | The ADR is reported for review; recovery preserves authored bytes and later edits. This is a controlled documented fixture, not independent adopter or human acceptance. |

## Receipts and current qualification state

The detailed committed receipts remain revision-specific. The
[localized recovery receipt](evidence/localized-recovery-4efe713/review.json)
binds its 15/15 installed-CLI replay and raw log to source `4efe713`; it records
the Spanish non-Git journey and its pin-scope limitation. The later guard-order
receipt below supplies the dirty-Git journey. The
[checkpoint receipt](evidence/packed-checkpoints-edc81db/review.json) binds
prepared/published interruption observations to its earlier source and Linux
Node 22 environment. The
[guard-order receipt](evidence/guard-order-b857432/review.json) binds the
713-test Linux run, its later two-case source replay, native checks and citation
counts to that source. None of these historical receipts is relabeled as an
f2c run.

The current hosted status reported for f2c is Linux Node 22/24: 716 passing on
each; Windows Node 22/24: seven early checks, 19 packed cases, and 683 ordinary
cases passing with 14 skipped. The skips remain unqualified. macOS 22/24 reruns
are executing their full suites after runner acquisition. The exact hosted run links/raw artifacts
have not yet been added to this repository receipt set, so this status is a
qualification snapshot, not a durable CI receipt.

All nine functional acceptance areas have been supported by source and owned
fixture evidence at f2c, with the limits above. Native task 3.3 remains open
until the complete installed/platform matrix is evidenced; task 3.4 remains
open pending complete repository/native verification and current hosted results.
No release, six-reader, performance-SLO, independent-customer, or human
acceptance is claimed here. Do not archive or sync the native change on the
basis of this map.
