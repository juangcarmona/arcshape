# Current #139 A11 evidence map

This map supplements the historical [acceptance ledger](acceptance-ledger.md),
which remains unchanged. It binds criteria to the executed evidence below and
distinguishes partial proof from open qualification. OpenSpec task admissions are recorded below with their distinct evidence.

## Evidence revisions

The F-CORE publication assertions are in
[`architecture-publication.test.mjs`](../../../tests/architecture-publication.test.mjs#L1516)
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

The S/L records are bound to packed `@arcshape/cli@0.4.0`, source `817b9a2`,
tarball SHA-256 `89fcd96e…6176c2009`; the exact evidence and reconciliation are
[`full-publication-817b9a2.json`](../epic-129/evidence/full-publication-817b9a2.json)
and [`snapshot-folder-reconciliation-f8d23e4.json`](../epic-129/evidence/snapshot-folder-reconciliation-f8d23e4.json).
These records do not represent the later shell source or prove latency.

## Criteria

| Criterion                                          | Evidence and remaining boundary                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A11-AC1 — graph parity**                         | F-CORE compares 25 qualified IDs and 44 authored edges to an independent manifest, then compares publication graph output with the lifecycle projection. It also checks stale citation state. The packed fixture adds a canonical diagram and Mermaid to a legacy README and asserts one `IF-PACKED` node and no edges; its corrected explicit-mode assertions pass in the retained packed run. Thus the broader graph comparison and diagram case have distinct evidence.                                                                                                                                                                                                          |
| **A11-AC2 — identity and source moves**            | The admitted moved-source run rebuilds folder and snapshot after moving `IF-RESERVE.md`; it checks stable qualified identity, route and source digest with the new source path. Chromium and Firefox cover file and snapshot detail, non-root unit loading, retry and history.                                                                                                                                                                                                                                                                                                                                                                                                      |
| **A11-AC3 — static modes**                         | The reviewed F-CORE run covers folder-file, folder HTTP at `/preview/docs/`, snapshot-file and snapshot HTTP in Chromium and Firefox, including no-script narrative fallback and no external requests. Safari/WebKit is outside the required matrix.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **A11-AC4 — excluded content and safety**          | Ordinary selection is established: the [export/publication compatibility run](../issue-141/evidence/export-compatibility-2d7b880/review.json) checks every generated folder text representation and snapshot for absence of proposal/cache/private-consumer/unselected-proposed bodies. The actual custom-root site-build case rejects an invalid configured graph with `ARTIFACT_SCHEMA_INVALID`; outside-layout typed sources return located diagnostics without publication. Hostile Markdown/script-string qualification remains unperformed in task 4.2; no broad safety audit is claimed.                                                                                     |
| **A11-AC5 — desktop file and hosted behavior**     | The F-CORE browser run covers file and `/preview/docs/` routes. The moved-source run adds file-mode and snapshot detail assertions. Desktop visual acceptance belongs to #140 and is not inferred here.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **A11-AC6 — snapshot and source provenance**       | The reviewed [determinism record](evidence/determinism-5b0f0f2/review.json) binds repeated byte-identical folder and snapshot builds, dirty source/config edits under unchanged Git HEAD, and graph/compiler/contract/renderer/content provenance. It does not cover every post-build edit or excluded/private-source case.                                                                                                                                                                                                                                                                                                                                                         |
| **A11-AC7 — on-demand detail and body accounting** | F-CORE checks empty initial unit maps, allowlisted folder unit resources, fallback pages and selection-triggered body loading. S produced 1,013 units; L produced 10,013. Folder resource/fallback/map/no-script bytes were S `8,127,055 / 8,249,282 / 2 / 259,500`, L `68,683,816 / 70,651,870 / 2 / 2,558,748`. Snapshot map/no-script/total bytes were S `8,083,497 / 7,937,833 / 16,021,330`, L `68,253,258 / 67,624,293 / 135,877,551`. The reconciliation parsed every folder wrapper without executing it and matched `{key, html, digest}` to the snapshot map: 7,412,190 / 62,383,154 body bytes, zero mismatches. Selected-unit browser behavior on L remains unmeasured. |
| **A11-AC8 — deterministic offline publication**    | Partial. S/L records bind manifests, packed CLI identity, folder/snapshot hashes and representation accounting. They are build/accounting evidence, not latency/SLO, platform, full-browser or human-reader qualification. F-PERF-L initial publication metadata is 43,590,391 bytes; readiness thresholds and selected-L-unit interaction remain unqualified.                                                                                                                                                                                                                                                                                                                      |

## Open criteria

Task 2.1 is admitted after Sol source/oracle review and the actual packed pass;
broader graph parity remains separately grounded in F-CORE. Task 3.2 is admitted after the [integrated legacy reader journey](evidence/legacy-reader-8fef0b6/review.json) passed in Chromium and Firefox and Sol reviewed its source. It covers both publication formats under file and non-root static hosting, section search, actual artifact search/detail, the nested native viewer and readable/no-script output. Folder native diagrams remain interactive and snapshot native diagrams static; hydrated figure HTML is intentionally format-specific. Existing source-link tests provide the generated Git URL assertions without an external-host navigation claim. The S/L records establish
full-size folder/snapshot accounting and body parity for their bound revision,
not selected-unit browsing on L or current-source byte totals. These limits are
separate from #142 performance and human qualification.

Tasks 2.2 and 5.1 are admitted after Sol reviewed the actual profile/status/custom-root builds, located invalid/unsupported outcomes, the ordinary compatibility exclusions and shared provider/validator contracts. A11-AC4 above reflects that evidence; hostile task 4.2 and scale/latency limits remain open.
