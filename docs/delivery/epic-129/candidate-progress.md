---
title: Architecture artifacts delivery progress
epic: 129
status: partial
observed-at: 2026-12-18
---

# Architecture artifacts delivery

## Current checkpoint — 2026-12-18

[PR #177](https://github.com/juangcarmona/arcshape/pull/177) merged as `82928798dea1b83f59637e5520094ba4a0d4b30f` after all nine required and fourteen non-skipped PR checks passed. The first native diagram/entity path is integrated; wider Mermaid/group/edge coverage remains open.

The follow-up implements declared context/container/component navigation and related runtime/deployment views while retaining arc42 entry. The owner tried the earlier preview and requested clearer actions, named sections/counts, better use of space and a stable map. The resulting [source-bound candidate](evidence/c4-usability-db16e1c/README.md) at `db16e1c` passes ten real journeys in each required browser and preserves all 60 original diagram assets. The unchanged product model retains 55 artifacts. Initial C4 source `8bfae1a` also has [217 affected regression results](evidence/c4-navigation-8bfae1a/README.md); the final candidate's publication/interaction checks are recorded separately.

Independent source/test review found no remaining blocker. Metadata/architecture definitions, generated schema compatibility and citation authority remain distinct from visual acceptance. Two changed native owner-review pins were deliberately refreshed; current live-consumer verification is four of four. The captured build retains its own earlier as-of observation. Public integration of this follow-up and owner recheck remain pending.

PR146 remains held. No package version, tag or release is authorized. CLI/browser latency qualification and broader epic acceptance are not inferred from functional checks, screenshots or merge status.

## Earlier checkpoint

The figures below describe the earlier source revisions named beside each result. They are retained as history and do not replace the current checkpoint above.

**Seven of fifteen children are closed:** #130, #131, #132, #134, #135, #136 and #138.
[PR #151](https://github.com/juangcarmona/arcshape/pull/151),
[#152](https://github.com/juangcarmona/arcshape/pull/152) and
[#153](https://github.com/juangcarmona/arcshape/pull/153) merged as `99f4dad`,
`b4b03b8` and `e7e88a7`; their merge trees equal their reviewed heads.
[#154](https://github.com/juangcarmona/arcshape/pull/154) is also merged as
`4213c4f`, with all required checks and six post-merge platform jobs passed.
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
[Earlier installed-candidate recovery and F-CORE journeys](evidence/focused-review-880-cb9/README.md)
cover standalone recovery, the 19-command guide/provider route and four
Chromium/Firefox desktop journeys, including their selected-node visibility
assertions. These remain fixture-specific evidence.

[#155](https://github.com/juangcarmona/arcshape/pull/155) is merged as `b04f62b`,
with all 11 required checks and six platform jobs passed. Sol reviewed its
index scheduling, Explorer lookup reuse, short adopter guide and optional-proposal
JSON repair. Reviewed and merged trees match. [Post-merge platform CI](https://github.com/juangcarmona/arcshape/actions/runs/49962223390)
also passed all six OS/Node jobs; publisher job154000086599 is skipped. No implementation PR
is open at this checkpoint; stable #146 remains held.

The Explorer includes relationship-family/source controls and neighborhood/grid
layouts. The [current composition capture](evidence/focused-review-880-cb9/chromium-fcore-toolbar-authored-composition-1920x1080.png)
shows the filtered graph.

Index construction p95 is **S1.76s/L10.46s**, below **3s/15s**.
The [measurement](evidence/index-d20-bea4/README.md) applies to the
[unchanged loaded index component](evidence/focused-review-880-cb9/index-component-binding.json),
not a fresh whole-package protocol. This completes #132 AC7 after reviewed integration, required CI and merge;
#132 is closed. Current installed recovery/adoption receipts also complete
#143 AC4/5. These results do not qualify the remaining release criterion.

The historical [full S/L CLI run](evidence/performance-c2e-5e12/README.md)
**finished and missed all 12 targets**. Raw samples, shared-host overlap and
bounded-context omissions remain visible. The older partial browser timing
probe also contains misses and incomplete Firefox interactions; it does not
qualify the new shell. Query/UI latency and final integration remain open. The [current eight-case HTTP diagnostic](../issue-140/evidence/current-ui-partial-2d007b3/README.md) also failed overall: L Chromium snapshot readiness exceeded its target; several interaction setups were ineligible. A separate [shared snapshot-body diagnostic](../issue-140/evidence/shared-snapshot-d441ec6/README.md) verified all 10,013 L unit bodies and compared three old/new 1440×900 HTTP readiness observations per browser. It is not p95 or full qualification. Its selected-detail screenshot shows the panel open while the selected graph node remains below the viewport; the L ancestor-scroll gap remains open. A [60-sample private inventory screen](evidence/worker-pass-screen-2d007b3/README.md) retained parity but found workers slower, so no worker backend is proposed.

Functional acceptance is #132 **8/8**, #133 **8/9**, #137 **6/7**, #76 **7/8**,
#139 **7/8**, #140 **6/8**, #141 **6/7**, #142 **1/8**, #143 **6/7** after PR155 merged.
The [21-row accounting report](qualification-accounting.md) separates actual
results, partial observations and outstanding evidence without inventing
a larger cross-product test matrix. Its public #142 checkpoint completes AC4 reporting only.

Real reader sessions remain **0/6** and gate stable publication. Source review,
functional tests, CI, merge, qualification and release are separate states.
[Earlier admissions and runner corrections](candidate-history.md) remain history.
