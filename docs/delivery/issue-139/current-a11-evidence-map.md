# Current #139 A11 evidence map

This map supplements the historical [acceptance ledger](acceptance-ledger.md),
which remains unchanged. It binds criteria to the executed evidence below and
distinguishes partial proof from open qualification. OpenSpec task admissions are recorded below with their distinct evidence.

## Evidence revisions

The F-CORE publication assertions are in
[`architecture-publication.test.mjs`](../../../tests/architecture-publication.test.mjs#L2025)
and use the hand-authored
[`expected-relations.json`](../../../packages/cli/src/templates/architecture/examples/f-core/expected-relations.json).
The moved-source assertions are in
[`architecture-publication-routing.test.mjs`](../../../tests/architecture-publication-routing.test.mjs#L41).
Their reviewed browser run is retained at
[`bounded-overview-0db48c1/review.json`](../issue-140/evidence/bounded-overview-0db48c1/review.json)
and [`integrated-browser.log`](../issue-140/evidence/bounded-overview-0db48c1/integrated-browser.log):
source `6f6643d22d3303c7f6d8d4323de68344f30f762e`, 2 files, 5 passed and 10
skipped in 57.22 seconds. It includes Chromium and Firefox coverage for moved
identity routing and the F-CORE browser cases. This is not the full #140 6.2
cross-mode matrix.

The actual packed CLI smoke input now combines a legacy section README, a
canonical native Archify diagram and a Mermaid fence. The compatibility builds
select explicit `--diagram-engine mermaid`; default auto rendering is exercised
separately by the earlier builds in the same packed test. Its assertions bind
[`package-smoke.test.mjs`](../../../tests/package-smoke.test.mjs#L1150) to the
single expected graph node and no edges, while checking the Mermaid output in
snapshot, folder resource and fallback. The prior packed run at source
`daf9c1bb13b6a7460302a04c4502b51c0a56afb3` exercised this fixture's actual
packed CLI, native diagram and Mermaid input/build, but predates the new
rendered-Mermaid and graph assertions. The corrected assertions passed against the actual packed CLI in root's 87.36-second
run. [Exact test/source binding and scope](evidence/legacy-diagrams-22c6cdb/review.json)
retain the result and explain the initial test-oracle corrections. The retained prior package
result is documented in
[`citation-marker-3cab2f0/review.json`](../epic-129/evidence/citation-marker-3cab2f0/review.json).

The earlier S/L records remain historical and are bound to packed
`@arcshape/cli@0.4.0`, source `817b9a2`, tarball SHA-256
`89fcd96e…6176c2009`; see
[`full-publication-817b9a2.json`](../epic-129/evidence/full-publication-817b9a2.json)
and [`snapshot-folder-reconciliation-f8d23e4.json`](../epic-129/evidence/snapshot-folder-reconciliation-f8d23e4.json).
Current packed S/L output, all-unit parity and folder request counts are bound
to source `532b14d337a0c5436e14f26dc15247dc7a29ec81` in the [current packed
publication capsule](evidence/packed-publication-532b14d/README.md). It retains
the full source/folder inventories and distinguishes logical representations,
complete output-file totals, HTTP response bodies and non-measured wire bytes.
This bounded accounting does not establish latency.

At source `db4f618b5175a7767b992af8d057ecd64dda425e`, the actual CLI
publication checks pass a staged-directory rollback, partial snapshot write,
exclusive-create collision, snapshot rename failure, repeated-byte no-op,
two source-race retries and custom-root behavior. The exact test/source hashes,
13-file authored-fixture inventories, command, output and boundaries are in the
[rollback integration receipt](evidence/publication-rollback-db4f618/README.md).

## Criteria

| Criterion                                          | Evidence and remaining boundary                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A11-AC1 — graph parity**                         | F-CORE compares 25 qualified IDs and 44 authored edges to an independent manifest, then compares publication graph output with the lifecycle projection. It also checks stale citation state. The packed fixture adds a canonical diagram and Mermaid to a legacy README and asserts one `IF-PACKED` node and no edges; its corrected explicit-mode assertions pass in the retained packed run. Thus the broader graph comparison and diagram case have distinct evidence.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **A11-AC2 — identity and source moves**            | The admitted moved-source run rebuilds folder and snapshot after moving `IF-RESERVE.md`; it checks stable qualified identity, route and source digest with the new source path. Chromium and Firefox cover file and snapshot detail, non-root unit loading, retry and history.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **A11-AC3 — static modes**                         | The reviewed F-CORE run covers folder-file, folder HTTP at `/preview/docs/`, snapshot-file and snapshot HTTP in Chromium and Firefox, including no-script narrative fallback and no external requests. Safari/WebKit is outside the required matrix.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **A11-AC4 — excluded content and safety**          | The [compatibility run](../issue-141/evidence/export-compatibility-2d7b880/review.json) checks proposal/cache/private-consumer/unselected-proposed exclusion; the [custom-root regression](../../../tests/architecture-publication.test.mjs#L1827) preserves invalid-graph diagnostics. The [hostile-rendering regression](../../../tests/architecture-publication.test.mjs#L576) passes Chromium and Firefox for folder/snapshot file and `/preview/docs/` modes, proving hostile metadata/Markdown stays inert and source bytes unchanged. The [rollback integration receipt](evidence/publication-rollback-db4f618/README.md) adds actual folder/snapshot output-failure preservation, byte-inventory checks for the complete 13-file authored fixture, and snapshot temp-collision cleanup. This closes the bounded task 4.2 failure/source-preservation cases; it does not claim general concurrent-writer or filesystem durability guarantees.                                                                                 |
| **A11-AC5 — desktop file and hosted behavior**     | The F-CORE browser run covers file and `/preview/docs/` routes. The moved-source run adds file-mode and snapshot detail assertions. Desktop visual acceptance belongs to #140 and is not inferred here.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **A11-AC6 — snapshot and source provenance**       | The reviewed [determinism record](evidence/determinism-5b0f0f2/review.json) binds repeated byte-identical folder and snapshot builds, dirty source/config edits under unchanged Git HEAD, and graph/compiler/contract/renderer/content provenance. It does not cover every post-build edit or excluded/private-source case.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **A11-AC7 — on-demand detail and body accounting** | Current packed S/L accounting at `532b14d` compares all 1,013 S and 10,013 L unit bodies across folder and snapshot representations: 7,412,190 / 62,383,154 UTF-8 bytes, zero mismatches. Folder resource/fallback/map/no-script bytes are S `8,127,055 / 8,249,282 / 2 / 259,500`, L `68,683,816 / 70,651,870 / 2 / 2,558,748`; complete folder outputs are 2,029 files / 26,102,928 bytes and 20,029 files / 232,054,736 bytes. Snapshot map/no-script/representation bytes are S `180,079 / 7,991,522 / 8,171,601`, L `1,800,074 / 68,154,982 / 69,955,056`; complete snapshot files are 12,720,853 and 111,064,535 bytes. Chromium and Firefox folder checks for each profile observed 0 initial, 1 after selection, and still 1 after reselection; selected HTTP response body lengths matched the `.js` resource-file sizes (S 8,161; L 6,971 bytes). The response counts exclude headers and framing and are not wire-byte measurements. Full hashes and boundaries are in the [packed S/L capsule](evidence/packed-publication-532b14d/README.md).
| **A11-AC8 — deterministic offline publication** | Determinism/source provenance and F-CORE multi-mode behavior remain covered by their bound records. The current packed S/L capsule establishes complete folder output accounting, snapshot file accounting and full folder/snapshot body parity at `532b14d`, plus initial/select/reselect folder request behavior in Chromium and Firefox. It is not a timing or latency run. Controlled readiness/p95 and human qualification remain with #142. |

The [invalid-route receipt](evidence/invalid-routes-20261218/README.md) records the current Chromium/Firefox unknown and path-like route assertions, zero extra unit requests/script insertions and the existing moved-identity, retry and browser-history cases. The [publication closeout receipt](evidence/publication-closeout-0c7e457/README.md) binds the canonical spec sync, current ProductShape citation enumeration, documentation/help review and native validation to the integrated candidate. Task 5.2 remains open pending required current-head CI; #142 latency/platform/human work remains separate.

## Open criteria

Task 2.1 is admitted after Sol source/oracle review and the actual packed pass;
broader graph parity remains separately grounded in F-CORE. Task 3.2 is admitted after the [integrated legacy reader journey](evidence/legacy-reader-8fef0b6/review.json) passed in Chromium and Firefox and Sol reviewed its source. It covers both publication formats under file and non-root static hosting, section search, actual artifact search/detail, the nested native viewer and readable/no-script output. Folder native diagrams remain interactive and snapshot native diagrams static; hydrated figure HTML is intentionally format-specific. Existing source-link tests provide the generated Git URL assertions without an external-host navigation claim. The current packed S/L capsule above supersedes the older `817b9a2` byte totals
for current-source folder/snapshot output and body parity. The later installed L
receipt remains a separate selected-unit observation on `c1fa369`. Sol's A11
review against `d688a376` and its runtime comparison with `c1fa369` are historical
review evidence, not the current packed-source binding. The hostile-content
build/render observation supplements the prior exclusion and diagnostic evidence
for A11-AC4.
[Fresh selected source-race/custom-root execution](evidence/publication-safety-7e87d11/README.md) covers retries and previous-snapshot preservation. The [integrated publication rollback receipt](evidence/publication-rollback-db4f618/README.md) adds directory/snapshot failure paths and complete fixture-tree byte preservation; task 4.2 is admitted for these specified bounded checks. These functional records do not close #142 performance and human qualification.

Tasks 2.2 and 5.1 are admitted after Sol reviewed the actual profile/status/custom-root builds, located invalid/unsupported outcomes, the ordinary compatibility exclusions and shared provider/validator contracts. A11-AC4 above reflects that evidence; #142 scale/latency and human qualification remain open.
