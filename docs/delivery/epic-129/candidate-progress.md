---
title: Architecture artifacts delivery progress
epic: 129
status: partial
---

# Architecture artifacts delivery

**Six of fifteen children are closed:** #130, #131, #134, #135, #136 and #138.
[PR #151](https://github.com/juangcarmona/arcshape/pull/151),
[#152](https://github.com/juangcarmona/arcshape/pull/152) and
[#153](https://github.com/juangcarmona/arcshape/pull/153) merged as `99f4dad`,
`b4b03b8` and `e7e88a7`; their merge trees equal their reviewed heads.
#148–#150 are superseded. Version Packages #146 remains held.

The merged implementation provides granular arc42 artifacts, typed relations,
native citations and signatures, bounded queries and impact, validation, guarded
upgrades and the Architecture Explorer. ProductShape is optional. Its
[packed-provider qualification](evidence/optional-provider-packed-15cf.md)
retains Windows skips; the native provider change is synchronized and archived.
[Upgrade acceptance](../issue-138/acceptance-map.md) covers all nine owned criteria;
its completed native change is synchronized and archived.

[The final #153 hosted run](https://github.com/juangcarmona/arcshape/actions/runs/49933447251)
passed all eleven required checks at `af8b9ea`. Linux/macOS each passed 722 cases;
Windows each passed 19 packed and 689 ordinary cases, with 14 declared skips.
Seven early Windows regressions repeat ordinary-suite cases. The separate
[post-merge matrix](https://github.com/juangcarmona/arcshape/actions/runs/49938690782)
also passed all six OS/Node cells at `e7e88a7`. Security, CodeQL, assurance and
portal workflows passed; the stable publisher was skipped. No platform or
assertion was removed to obtain these results.

The Explorer has overview tiles, relationship controls, keyboard/touch navigation
and on-demand details. [Earlier readability captures](../issue-140/evidence/graph-readability-808065a/review.json)
and the [installed 10,000-artifact browser sample](../issue-139/evidence/large-selected-c1fa369/review.json)
retain their exact source and execution limits. Safari/WebKit is excluded.
[The newer exact-package guide replay](evidence/packed-5e12-guide/README.md)
passes standalone, dirty flat upgrade, optional public-provider and focused
Chromium/Firefox commands, but its captures exposed a selected-node visibility
bug. The repair belongs to this follow-up, along with removal of repeated
relation-metadata work from queries; neither inherits timing qualification from
that older package.

Functional acceptance includes #132 7/8, #133 8/9, #137 6/7, #76 7/8,
#139 7/8, #140 6/8 and #141 6/7. The final cross-feature qualification remains
open. At this checkpoint, the full frozen S/L CLI measurement is still running:
all nine completed required query rows miss their latency targets. S p95 spans
1.05–1.32 seconds; the completed required L rows span 6.52–6.78 seconds. These
shared-host observations are failures to meet the targets, not a speed claim.
The remaining samples, browser timings and final candidate evidence stay open.

Real reader sessions remain **0/6** and gate stable publication. Source review,
functional tests, CI, merge, qualification and release are separate states.
[Earlier admissions and runner corrections](candidate-history.md) remain history.
