---
title: Architecture artifacts candidate progress
epic: 129
status: partial
---

# Architecture artifacts candidate

**One of fifteen children is closed:** #130, against merged #147. Product intent is merged in #144. [PR #151](https://github.com/juangcarmona/arcshape/pull/151) is the only open implementation PR; #148–#150 are superseded. Required current-head CI and main integration remain prerequisites for closing the independently reviewed #131, #134, #135 and #136. Version Packages #146 remains held.

The candidate implements granular arc42 artifacts, typed relationships, native citations and content signatures, bounded queries and impact, validation, guarded adoption upgrades, and the Architecture Explorer. ProductShape is optional. Local architecture meaning remains available without it; explicit product references preserve one product authority when it is present.

The Explorer has a quiet overview, scoped relationship highlighting, keyboard/touch navigation, filters and layout controls. Selected bodies load on demand. [Desktop, overview, mobile and Firefox screenshots](../issue-140/evidence/graph-readability-808065a/review.json) and the [10,000-artifact installed browser sample](../issue-139/evidence/large-selected-c1fa369/review.json) retain exact source and execution limits. They establish functional observations, not latency or human comprehension.

The current CI correction restores the original macOS ARM target after Intel fallback runs exceeded existing test deadlines. Linux and Windows pass on the preceding head; fresh required CI is running. CLI bytes, assertions and deadlines are unchanged. [Runner correction and retained failures](evidence/macos-arm-5904d71/review.json) distinguish infrastructure, unknown provider cause and actual test results. Safari/WebKit is excluded by owner choice.

The next increment remains local until #151 integrates:

- Native-current CLI queries reuse captured bytes between two complete inventory observations, with buffered output and a fully verified fallback. Sol reviewed the source; the query-only full local suite passes 701 cases. [Query evidence](evidence/query-snapshots-c28c418/review.json).
- Index builds reuse complete validated source buffers while retaining all three inventory checks, whole-graph compilation, original cache bytes and atomic publication. Sol reviewed the initial-read retry correction; root passes 114 graph/query/package checks. [Index evidence](evidence/index-capture-162a034/review.json).
- The installed localized recovery journey verifies absent/stale-cache dry-run, interruption, resume, reapply and conflict-safe rollback outside Git. The complete packed fixture passes 15 cases locally. Pins in a separate canonical root are supplementary preservation evidence. [Recovery evidence](../issue-138/evidence/localized-recovery-4efe713/review.json).

The latest actual installed S/L diagnostic uses the same CLI package source tree as that increment: one build sample and one fresh-process sample per query, with matching source inventories. Builds take 3.40 seconds for 1,000 artifacts and 24.66 seconds for 10,000; query samples span 1.01–1.43 and 7.29–9.37 seconds. Five fixed-oracle rows verify per profile; three broad/deep rows remain unqualified diagnostics. The shared host is not isolated. **No qualifying p95, threshold pass or statistically proven paired speedup is claimed.** [Raw report, source binding and limits](evidence/index-diagnostic-6e55409/review.json).

Whole-issue adopter/platform acceptance, S/L query/build/browser performance, remaining owned criteria and final qualification stay open in their native OpenSpec tasks. Reader sessions remain **0/6** and gate stable publication. Component source acceptance, CI, main integration, release and real-world acceptance are separate states.

[Earlier source-admission history](candidate-history.md) and [the preceding progress snapshot](https://github.com/juangcarmona/arcshape/blob/d633162d7eea5c9f829a623b2a42675622e61fa7/docs/delivery/epic-129/candidate-progress.md) retain the chronology without making it the current status.
