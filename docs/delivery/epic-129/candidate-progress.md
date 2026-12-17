---
title: Architecture artifacts delivery progress
epic: 129
status: partial
---

# Architecture artifacts delivery

**Five of fifteen children are closed:** #130, #131, #134, #135 and #136.
[PR #151](https://github.com/juangcarmona/arcshape/pull/151) merged as `99f4dad`;
[PR #152](https://github.com/juangcarmona/arcshape/pull/152) merged as `b4b03b8`.
Both merge trees equal their reviewed heads. #148–#150 are superseded; Version
Packages #146 remains held. This follow-up groups the remaining reviewed context
and impact corrections with upgrade acceptance.

The merged implementation provides granular arc42 artifacts, typed relations,
native citations and signatures, bounded queries and impact, validation, guarded
upgrades and the Architecture Explorer. ProductShape is optional. Its
[packed-provider qualification](evidence/optional-provider-packed-15cf.md)
retains Windows skips; the native provider change is synchronized and archived.

The Explorer has a quiet overview, scoped highlighting, keyboard/touch navigation,
filters, layout controls and on-demand details. [Screenshots](../issue-140/evidence/graph-readability-808065a/review.json)
and the [10,000-artifact installed browser sample](../issue-139/evidence/large-selected-c1fa369/review.json)
retain exact source and execution limits. Dense graphs can still cross.
Safari/WebKit is excluded by owner choice.

[The final #152 hosted receipt](evidence/hosted-f2c4973/review.json) binds all six
required OS/Node successes: Linux/macOS each pass 716 cases; Windows each passes
19 packed cases and 683 ordinary cases, with 14 declared skips. The early seven
Windows regressions repeat ordinary-suite cases. ARM64 macOS passed after runner
acquisition retry. Required analysis checks passed; no assertion, timeout or
platform gate was weakened. Post-merge CI remains separate. Stable publication
was skipped; #146 remains unmerged with no auto-merge.

[Upgrade acceptance](../issue-138/acceptance-map.md) maps all nine owned criteria
to source and installed lifecycle evidence: dry-run preservation, source/target
conflicts, repeated and interrupted application, conflict-safe rollback, optional
providers, layout recognition, current/stale pins and dirty/non-Git recovery.
This follow-up synchronizes ten requirements and archives the completed 14-task
native change. It does not claim independent adopter or human acceptance.

The current focused root replay passes **126 graph/query cases**. Impact now
honors metadata filters after traversal, retains intermediate explanation nodes
and binds continuations to filters/search. Explicit cycle limits and both changed
and deleted interface history retain independently expected located paths.
Deployment/interface context, isolated required-ADR omission, code-pin freshness
and shallow-clone workspace preservation have direct oracles. Source inventory
sorting computes each relative key once while preserving its existing order and
all read checks. [Exact sources and limits](evidence/impact-context-6dcb7bc/review.json)
separate this source verification from fresh hosted qualification; no latency
improvement is claimed.

The recorded partial acceptance includes #132 7/8, #139 7/8 and #140 6/8.
The current context evidence supports #133 AC2/4/8 in addition to its accepted
AC1/3/5/7/9. Impact supports AC1–5 after the focused replay; its remaining
performance and historical-adapter criteria stay open. Issue updates and closure
remain distinct from local source verification and this follow-up's merge.

The latest canonical reduced S/L sample at `4271b0f` spans 1.03–1.40 seconds for S
and 6.39–8.81 seconds for L, with one sample per query on a shared host.
[The retained diagnostic](evidence/inventory-postchecks-4271b0f/review.json)
qualifies five fixed oracles per profile; three broad/deep rows remain unqualified.
No qualifying p95, target pass or statistically proven paired speedup is claimed.
Graph admission chronology, remaining owned acceptance and full qualification
stay visible. Reader sessions remain **0/6** and gate stable publication.
[Earlier admissions and runner corrections](candidate-history.md) remain history.
