---
title: Architecture artifacts candidate progress
epic: 129
status: partial
---

# Architecture artifacts candidate

Draft [PR #151](https://github.com/juangcarmona/arcshape/pull/151) implements granular architecture artifacts, typed relationships, citations, bounded queries, validation, upgrade and the Architecture Explorer. ProductShape remains optional. The candidate stays outside the release line pending final qualification and six actual readers.

At public `5be9b95`, Linux Node 22/24 passes all 673 tests. Windows Node 22/24 passes 655 regular tests plus five isolated packed-export tests; 13 platform-specific cases are skipped. Both upgrade fixture repairs now pass on Windows. The offline packed installs take 206.6 and 219.0 seconds within the existing 300-second limit.

Both macOS jobs pass 672 tests and fail one publication fixture because its temporary `/var` alias is rejected as an output path. A reviewed fixture-only correction canonicalizes that path and passes both focused cases on Linux; new hosted macOS confirmation remains pending. CodeQL, Security, Assurance, product-model, conventions and portal checks pass at `5be9b95`.

The next reviewed local batch adds historical-only incoming dependencies and consumers, six independent citation states, cursor provenance, recursive read-only inventories and actual packed provider/impact paths. The merged 54-case query suite passes; subsequent historical-only and three-case inventory/retry/cursor runs also pass. The two new packed cases pass individually on Linux using the actual offline-installed CLI and public ProductShape 0.26.0. Their new hosted platform results remain pending.

| Native change | Complete / total |
| --- | ---: |
| Graph compiler | 26 / 28 |
| Bounded queries | 16 / 17 |
| Optional product provider | 14 / 15 |
| Impact | 9 / 14 |
| Upgrade | 12 / 14 |
| Publication | 9 / 14 |
| Architecture Explorer | 12 / 16 |
| Exports | 11 / 13 |
| Qualification preparation | 3 / 3 |
| Final qualification | 0 / 3 |

Explorer pointer, keyboard, touch, text, history and appearance journeys pass in Chromium and Firefox across folder/snapshot and file/non-root-static output. Safari/WebKit is excluded by owner choice. These functional results do not establish S/L browser latency or reader comprehension.

The full installed S/L CLI protocol is running against frozen source `ee856e5`: five warmups, 100 fresh processes per query and ten absent-cache builds per profile. No threshold result is available yet. The earlier three-pair source impact diagnostic reaches a 1.63-second median, above the 500-millisecond S target. Full historical S/L publication and snapshot/folder reconciliation establish source/output consistency at their recorded revisions, independently of latency.

Real reader sessions remain **0/6**. Missing platform, safety, performance and human rows remain explicit; no stable eligibility, release, deployment or adopter acceptance is claimed. The known global strict requirement/citation-length conflict remains separate from the passing strict validation of current changes.

- [Latest completed hosted results](evidence/hosted-5be-checkpoint.json).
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
