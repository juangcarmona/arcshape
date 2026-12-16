---
title: Architecture artifacts candidate progress
epic: 129
status: partial
---

# Architecture artifacts candidate

[PR #151](https://github.com/juangcarmona/arcshape/pull/151) implements granular architecture artifacts, typed relationships, citations, bounded queries, validation, upgrade and the Architecture Explorer. ProductShape remains optional. Complete components may merge after independent review and required CI; stable publication still requires final qualification and six actual readers.

Foundation issue #130 is closed against merged PR #147. Reviewed template/evidence branches are consolidated into this candidate, preserving their history and newer canonical specs. Duplicate PRs #148, #149 and #150 are closed as superseded. PR #151 is ready for review and is the only implementation PR; Version Packages remains held. [Integration and installed-package evidence](evidence/consolidated-234640a/review.json) records the exact source boundaries.

At public `7e3b985`, Linux and macOS Node 22/24 pass all 679 tests across 62 files. Windows Node 22/24 passes 659 regular tests plus seven isolated packed-export tests; 13 platform-specific cases remain skipped. Offline packed installs take 216.5 and 235.2 seconds within the existing 300-second limit.

The fixture-only macOS temporary-path correction is now confirmed in both hosted jobs. CodeQL, Security, Assurance, product-model, conventions and portal checks also pass at `7e3b985`.

This reviewed batch adds historical-only incoming dependencies and consumers, six independent citation states, cursor provenance, recursive read-only inventories and actual packed provider/impact paths. These additions now pass the hosted matrix, including the actual offline-installed CLI and public ProductShape 0.26.0 cases. The new graph-readability toolbar is a separate follow-up and is not covered by this hosted checkpoint.

| Native change             | Complete / total |
| ------------------------- | ---------------: |
| Graph compiler            |          26 / 28 |
| Bounded queries           |          16 / 17 |
| Optional product provider |          14 / 15 |
| Impact                    |           9 / 14 |
| Upgrade                   |          12 / 14 |
| Publication               |           9 / 14 |
| Architecture Explorer     |          12 / 16 |
| Exports                   |          11 / 13 |
| Qualification preparation |            3 / 3 |
| Final qualification       |            0 / 3 |

The graph-readability follow-up at worker `808065a` adds a quiet initial map, single-node adjacency previews, URL-backed relationship/label/family/source/layout controls, neighborhood tiers and clearer edge routing. Sol reviewed the source; all three affected browser cases pass, covering the eight F-CORE routes, graph caps and enlarged-text mobile access. Closing detail restores a visible tab entry. Dense neighborhoods can still have crossings; filters and label controls provide deliberate ways to reduce them. [Current screenshots and exact source bindings](../issue-140/evidence/graph-readability-808065a/review.json) distinguish this local result from the earlier hosted checkpoint.

Explorer pointer, keyboard, touch, text, history and appearance journeys pass in Chromium and Firefox across folder/snapshot and file/non-root-static output. Safari/WebKit is excluded by owner choice. These functional results do not establish S/L browser latency or reader comprehension.

The initial full installed S/L CLI process against frozen source `ee856e5` ended without a final report; no qualifying result is available. The reviewed existing runner now checkpoints completed work atomically while retaining five warmups, 100 fresh processes per query and ten absent-cache builds per profile. The reviewed pure path-calculation optimization preserves all filesystem observations and three inventory reads. A completed one-sample S/L diagnostic remains ineligible: queries take 1.4–2.0 seconds on S and 10.1–12.6 seconds on L; absent-cache builds take 7.26 and 69.20 seconds. No threshold comparison or qualifying p95 is claimed. [Exact samples, provenance and limits](evidence/followup-7e4c942/performance-diagnostic.json) retain the temporary dependency-link dirty state and unproven host isolation. Another full protocol has not run. The earlier three-pair source impact diagnostic reaches a 1.63-second median, above the 500-millisecond S target. Full historical S/L publication and snapshot/folder reconciliation establish source/output consistency at their recorded revisions, independently of latency.

Installed upgrade recovery now passes the prepared/published checkpoint cases using explicitly documented test-only instrumentation and plain installed-CLI recovery. The retained Linux evidence does not close the complete adopter matrix or Windows/macOS rows. [Results and raw logs](../issue-138/evidence/packed-checkpoints-edc81db/review.json) also record the bounded Windows fixture-timeout correction.

The [reviewed consolidation follow-up](evidence/followup-7e4c942/review.json) adds actual installed flat/directory adoption and rollback checks, an invocation marker positive control, direct validator failure-policy cases and bounded Windows integration-test deadlines. Root independently verifies the focused results and full dirty-repository inventory. These checks do not close the remaining packed pin/platform axes or whole #138. Template, citation and validator issue closure remains conditional on required CI and main integration.

The hosted `c1fa369` run passes all 691 tests on Linux Node 22/24 and macOS Node 22. macOS Node 24 has one outer fixture timeout; both Windows versions pass 666 ordinary cases and ten packed cases, but their two checkpoint tests pass a raw drive-letter path to Node `--import`. [Reviewed fixture corrections](evidence/platform-corrections-c1fa369/review.json) extend only the existing macOS integration deadline and turn the preload path into a file URL. Root reruns pass locally; exact corrective hosted CI remains required. Product runtime and performance thresholds are unchanged.

The [current installed large-profile check](../issue-139/evidence/large-selected-c1fa369/review.json) passes in Chromium and Firefox against 10,000 artifacts: no initial unit requests, exactly one selected body, matching rendered text and reuse on reselection. Both screenshots and the unchanged source inventory are retained. The initial index declares 43.6 MB, and these single HTTP samples do not qualify transfer, latency or readability targets.

The [latest integrated fixture and scanner correction](evidence/windows-hook-99b9497/review.json) retains exact canonical caller matching and a preload file URL. Root passes four installed recovery/pin/guidance cases on Linux. Windows packed checks now run before the longer ordinary suite, with every check preserved. The real PR-range scan accepts exactly two immutable, reviewed non-secret digest findings; its actual synthetic positive control remains rejected. Sol reviewed both corrections. The Windows path hypothesis and the full hosted matrix still require fresh results. Optional-provider default/no-model checks and installed guidance are now retained in [the combined follow-up](evidence/installed-followup-4a09811/review.json). Issues #131, #134, #135 and #136 are independently reviewed for closure after required CI and main integration.

The [runner and cleanup follow-up](evidence/runner-teardown-020a56a/review.json) addresses the current hosted blockers. At `0acbfdd`, Linux Node22/24 passes all694 cases; Windows22 passes all14 packed cases but its outer cleanup hook exceeds30seconds. The reviewed correction allows120seconds only for Windows cleanup and records each phase; all inner/runtime bounds remain. Both macOS jobs were cancelled without a runner because of ARM capacity. The same required logical contexts now use supported macOS26Intel machines, with no current-headARM qualification claim. Root lifecycle checks, strict native validation and all698 current consumption citations pass. Fresh hosted execution remains required.

The same follow-up also admits the two observed Windows24 source-inventory fixture timeouts into the existing20second Windows/macOS integration allowance (Linux remains5seconds). Windows24 had passed all14 packed cases and665 ordinary cases, with only those two default5second wrappers failing. Root now passes all four affected lifecycle/inventory cases together, with all six cleanup markers visible under default interception. Assertions, CLI runtime and performance thresholds remain unchanged.

Real reader sessions remain **0/6**. Remaining platform-specific qualification, safety, performance and human rows remain explicit; no stable eligibility, release, deployment or adopter acceptance is claimed. The known global strict requirement/citation-length conflict remains separate from the passing strict validation of current changes.

- [Latest completed hosted results](evidence/hosted-7e3-checkpoint.json).
- [Reviewed functional batch and merged query suite](evidence/functional-14fa360/review.json).
- [Actual packed impact and optional provider paths](../issue-137/evidence/packed-impact-b12f81b/review.json).
- [Historical-only incoming paths and consumers](../issue-137/evidence/before-only-a4b6a57/review.json).
- [Recursive read-only inventories and cursor/retry checks](../issue-137/evidence/readonly-9b8b4ab/review.json).
- [Explorer browser/transport journeys and screenshots](../issue-140/evidence/transport-matrix-fd0aeb7/review.json).
- [Legacy diagram-bearing reader journeys](../issue-139/evidence/legacy-reader-8fef0b6/review.json).
- [Packed native/Mermaid compatibility](../issue-139/evidence/legacy-diagrams-22c6cdb/review.json).
- [Full installed S/L publication](evidence/full-publication-817b9a2.json) and [complete rendered-unit reconciliation](evidence/snapshot-folder-reconciliation-f8d23e4.json).
- [Current native and product citation checks](evidence/prepublish-e6c0ce8/review.json).
- [Earlier source admissions, measurements and limitations](candidate-history.md).
