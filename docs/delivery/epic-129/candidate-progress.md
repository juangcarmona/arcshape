---
title: Architecture artifacts delivery progress
epic: 129
status: partial
---

# Architecture artifacts delivery

**Five of fifteen children are closed:** #130, #131, #134, #135 and #136.
[PR #151](https://github.com/juangcarmona/arcshape/pull/151) merged as
`99f4dadc15c90408b3c8661cd91536ae0b102355` after its six required OS/Node checks;
its tree equals reviewed `15cf9ed`. #148–#150 are superseded. There is one open
implementation PR, [#152](https://github.com/juangcarmona/arcshape/pull/152).
Version Packages #146 remains held.

The merged implementation provides granular arc42 artifacts, typed relations,
native citations and signatures, bounded queries and impact, validation, guarded
upgrades and the Architecture Explorer. ProductShape is optional. Its
[real packed-provider qualification](evidence/optional-provider-packed-15cf.md)
retains Windows skips; the completed native provider change is synchronized and
archived.

The Explorer has a quiet overview, scoped highlighting, keyboard/touch navigation,
filters, layout controls and on-demand details. [Screenshots](../issue-140/evidence/graph-readability-808065a/review.json)
and the [10,000-artifact installed browser sample](../issue-139/evidence/large-selected-c1fa369/review.json)
retain exact source and execution limits. Dense graphs can still cross.
[#139's evidence map](../issue-139/current-a11-evidence-map.md) distinguishes its
supported functional criteria from the unperformed A11-AC4 build/render input.
Safari/WebKit is excluded by owner choice.

#152 adds reviewed query/index source reuse and complete-inventory checks,
localized dirty-Git/non-Git recovery, source/target conflict diagnosis, and
moved/encoded routes with real failed-load retry. The combined runtime passes
**715 tests in 62 files** at `57ffb7b`. The final test-only refinements pass the same
seven affected regressions at `013b8e8`. The later combined graph/query replay passes
**120 cases** at `ccc90dc`, including repeated current-source drift during impact;
the CLI tree remains identical. The installed pin/customization recovery case also
passes at `3f74c22`, preserving authored bytes at each recovery phase. Schema, format,
lint, types, build, model, changed native strict checks and 644 current OpenSpec
citations pass. [Exact sources, logs and limits](evidence/recovery-cache-013b8e8/review.json)
also bind the compact-v2 writer: a small fixture saves 1,010 bytes while old pretty
caches remain readable without rewrite. This is size evidence, not latency.

Hosted head `4bd3427` passes six of seven early cases on both Windows versions.
The remaining graph test tried to rename a file while its descriptor was open;
Windows refused the fixture mutation with `EPERM`. The physical source, cache and
returned graph still agreed. Reviewed test-only `8913aeb` moves that replacement
between path observation and descriptor open, retains exact mutation/content/cache
checks and passes the combined root replay. Fresh hosted confirmation is pending.
The earlier post-merge #151 Windows 22 failure exposed a separate unbound test read
hook; its selected-descriptor repair is reviewed, without claiming the historical
failure's exact cause is established.

Functional acceptance is now recorded explicitly in the issues: #132 has 7/8
criteria checked, #139 has 7/8 and #140 has 6/8. Their remaining performance,
build/render and chronology obligations remain visible; none is closed by this
partial acceptance.

The latest canonical reduced S/L sample at `4271b0f` spans 1.03–1.40 seconds for S
and 6.39–8.81 seconds for L, with one sample per query on a shared host.
[The retained diagnostic](evidence/inventory-postchecks-4271b0f/review.json)
qualifies five fixed oracles per profile; three broad/deep rows remain unqualified.
The later lexical work count is a near-L function-call observation. No qualifying
p95, target pass or statistically proven paired speedup is claimed.

Graph chronology 1.1 and performance 6.4, upgrade 3.3/3.4, remaining owned acceptance
and full platform qualification stay open. Reader sessions remain **0/6** and gate
stable publication. Source review, local verification, CI, merge, release and
human acceptance are separate states. [Earlier admissions and runner corrections](candidate-history.md)
remain historical evidence.
