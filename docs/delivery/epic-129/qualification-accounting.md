---
title: Architecture candidate qualification accounting
epic: 129
issue: 142
source: 2d007b3a4b1e7d52c8666ff0b171f5c67ddeed91
status: incomplete-qualification
observed-at: 2026-12-17T02:56:30Z
---

# Candidate evidence and outstanding rows

This accounts for the exact 21 required rows in the [qualification design](../../../openspec/changes/architecture-final-qualification/design.md), plus the excluded Safari row. It does not create an OS/browser/provider Cartesian matrix or declare the candidate qualified. `executed` records an actual result; it is not approval of adjacent rows. `blocked` identifies the missing evidence. Hosted CI outcomes and packed-runtime qualification remain separate; unresolved metadata is stated explicitly.

Candidate source is `2d007b3a4b1e7d52c8666ff0b171f5c67ddeed91`, [PR #155](https://github.com/juangcarmona/arcshape/pull/155). The [installed cohort](evidence/focused-review-880-cb9/README.md) uses archive SHA-256 `cb9d2c18c6e04cdc08ee480f6c8dd58f76183bb0e1546e552d0528ceef85e13b`, packed from `8801437`; its CLI tree `fb0f61d98301f54a1c4d1086a66cd3593e8967b5` is unchanged at the candidate. All 413 installed files match the archive. One installation supplies isolated fixtures through retained payload links; it is not five independent installation checks.

## Runtime and security

The [current CI run](https://github.com/juangcarmona/arcshape/actions/runs/49958805249) passed all six platform jobs. [Resolved environments and log excerpts](evidence/hosted-2d007b3/review.json) bind their actual checkout to the identical reviewed/merged tree. Linux/macOS each passed 724 tests; Windows each passed 19 packed and 691 ordinary tests, with 14 declared skips. Seven early Windows regressions repeat cases. Linux kernel versions were not separately collected by these jobs; runner image/OS versions are recorded. Earlier green runs remain historical.

| Required row | Status | Actual result or outstanding evidence |
| --- | --- | --- |
| RT-L22 | executed | Ubuntu26.04.1 image20261129.15.1, x64, Node22.23.5/npm10.9.9;724 tests/build pass, job153988627190. Kernel not separately recorded. |
| RT-L24 | executed | Ubuntu26.04.1 image20261129.15.1, x64, Node24.22.3/npm11.19.1;724 tests/build pass, job153988626712. Kernel not separately recorded. |
| RT-W22 | executed | Windows Server2025 build10.0.26100, image20261213.340.1, x64, Node22.24.0/npm10.9.9;19 packed+691 ordinary pass,14 skips; build pass, job153988627249. |
| RT-W24 | executed | Windows Server2025 build10.0.26100, image20261207.335.1, x64, Node24.23.0/npm11.21.3;19 packed+691 ordinary pass,14 skips; build pass, job153988627164. |
| RT-M22 | executed | macOS26.7.3 build25G342, ARM64 image20261215.0569.1, Node22.24.0/npm10.9.9;724 tests/build pass, job153988627218. |
| RT-M24 | executed | macOS26.7.3 build25G342, ARM64 image20261215.0569.1, Node24.24.0/npm11.21.3;724 tests/build pass, job153988627271. |
| RT-SEC22 | executed | [Security run49958805270](https://github.com/juangcarmona/arcshape/actions/runs/49958805270) passed secrets, audit and SBOM/license jobs. Audit job153988627266 logs resolve Ubuntu26.04 image20261129.15.1, x64, Node22.23.3/npm10.9.9. This records the hosted workflow result, not a complete qualification failure matrix. |

## Browser and performance

Current-package [browser observations](evidence/focused-review-880-cb9/browser-observations.json) cover initialized-reader and F-CORE interactive-folder journeys at 1920×1080 below a non-root HTTP base, in Chromium156.0.8078.4 and Firefox157.0. They verify actual source loading, node visibility and relationship controls with empty browser/network error lists. They do not measure warm interaction latency or establish a complete accessibility assessment.

The unchanged shell also has source-build [F-CORE eight-journey and mobile coverage](../issue-140/evidence/lookup-reuse-c4a9601/review.json), including folder/snapshot and file/non-root HTTP modes in both browsers. Those source-build results remain separate from current installed-package coverage and S/L timings.

| Required row | Status | Actual result or outstanding evidence |
| --- | --- | --- |
| WEB-CHROMIUM-INTERACTIVE-1440-FILE | blocked | Current-package S/L readiness, 5+100 interactions and output/accessibility evidence missing. Source-build transport coverage is partial input. |
| WEB-CHROMIUM-INTERACTIVE-1920-STATIC | blocked | Current-package functional F-CORE journey passes; S/L readiness/interaction and remaining accessibility evidence missing. |
| WEB-CHROMIUM-SNAPSHOT-1440-FILE | blocked | Source-build snapshot coverage exists; current installed-package snapshot list/detail, readability and accessibility row missing. |
| WEB-CHROMIUM-SNAPSHOT-1920-STATIC | blocked | Source-build snapshot coverage exists; current installed-package non-root snapshot row missing. |
| WEB-FIREFOX-INTERACTIVE-1440-FILE | blocked | Current-package S/L readiness, 5+100 interactions and output/accessibility evidence missing. Source-build transport coverage is partial input. |
| WEB-FIREFOX-INTERACTIVE-1920-STATIC | blocked | Current-package functional F-CORE journey passes; S/L readiness/interaction and remaining accessibility evidence missing. |
| WEB-FIREFOX-SNAPSHOT-1440-FILE | blocked | Source-build snapshot coverage exists; current installed-package snapshot list/detail, readability and accessibility row missing. |
| WEB-FIREFOX-SNAPSHOT-1920-STATIC | blocked | Source-build snapshot coverage exists; current installed-package non-root snapshot row missing. |
| PERF-REF | blocked | Historical complete [c2e CLI protocol](evidence/performance-c2e-5e12/README.md) finished and failed all 12 targets; shared-host overlap and bounded context omissions remain disclosed. [Construction measurements](evidence/index-d20-bea4/README.md) pass S/L p95 at 1.76s/10.46s; [loaded-component binding](evidence/focused-review-880-cb9/index-component-binding.json) permits reuse for the unchanged index component only. Current full query protocol, direct lookup, first query after edit, small-repository and optional-provider timing rows remain outstanding. |
| WEB-SAFARI | not applicable | Owner excluded Safari/WebKit. |

The earlier partial UI probe used the older8172 archive and failed several Chromium targets; Firefox interaction setup timed out and snapshot HTTP was readiness-only. Its raw private receipt remains `/home/juan/.cache/arcshape-133-context-root/ui-performance-c2e-fpKrr5/ui-performance.json`, SHA-256 `2e95e0bb5a53fc2f7783de10261211c56e22dcd7f732547e60e7336ec0a1bdc3`. It does not qualify the new shell or satisfy missing current rows.

## Distribution and optional provider

| Required row | Status | Actual result or outstanding evidence |
| --- | --- | --- |
| PKG-STANDALONE | blocked | Exact offline install and [25-command/recovery receipt](evidence/focused-review-880-cb9/standalone-and-recovery.json) pass, including interrupted prepared/published checkpoints, resume/repeat/rollback and later-edit conflicts. [Guide replay](evidence/focused-review-880-cb9/guide-and-provider.json) and browser build pass. Complete row-level scoped CLI network observation and all declared author/citation outcomes remain to be consolidated. Offline npm options alone do not prove zero runtime network calls. |
| PS-ABSENT | executed | Current guide physically asserts ProductShape absent from standalone resolution; normal index/list/show/context/impact/proposal/upgrade commands succeed without a requested product check. Absence is not reported as provider failure. Network-scope qualification remains under PKG-STANDALONE. |
| PS-0260 | blocked | Current guide uses actual public ProductShape 0.26.0 at `custom/product`; current/proposed pins are current and strict proposal JSON is serializable. Current graph/proposal bytes stay unchanged. Current installed-artifact stale-state/Explorer provider row is missing; older [packed-provider evidence](evidence/optional-provider-packed-15cf.md) remains historical. |
| PS-UNAVAILABLE | blocked | Closed #136 and its historical provider fixtures cover explicit unavailable behavior. Replay of that state on this exact installed artifact, with unchanged-source evidence, is outstanding. |
| PS-UNSUPPORTED | blocked | Historical provider fixtures cover unsupported versions. Replay on this exact installed artifact, with explicit result and unchanged sources, is outstanding. |

## Failure coverage and delivery states

Existing graph/query/proposal/upgrade suites and source-bound receipts cover ordinary observed changes, source inventory, bounded context, current/proposed separation and guarded recovery. Their suite status does not establish that the complete final packed-candidate failure matrix has run. Same-size timestamp-restored edits, source races, oversized context, stale/unavailable/deleted citations and ignored/untracked mutations retain that final integration obligation; no omitted case is counted as a pass.

- Source review: Sol READY at exact `2d007b3`, subject to required CI.
- Packed install and functional replay: executed as bounded above.
- CI: all 11 required checks and the six runtime jobs pass at the reviewed head. CodeQL, product, conventions and E2E also pass. Post-merge workflows are running separately.
- Merge: PR155 merged as `b04f62b0b8d7f4fd5091c0cd9751e0c2c72c1def`; reviewed/merged tree `9e2ab6a9566739602239473b184fa78ff31ffac5` matches. Earlier PR151–154 are merged.
- Publication: stable Version Packages #146 held; current publisher job154000086599 skipped. No npm release of this candidate.
- Humans: **0/6** real sessions; the five-task protocol is prepared. Technical/non-technical reader sessions and any correction/retest remain unrun and block claims requiring that gate.

Sol reviewed this reconciled accounting and its public-source bindings. The [published #142 checkpoint](https://github.com/juangcarmona/arcshape/issues/142) completes AC4's reporting obligation (1/8 criteria); the issue remains open. This local copy is unpublished at this checkpoint. AC1–3/5–8, native tasks3.1–3.3, the epic and release qualification remain open.
