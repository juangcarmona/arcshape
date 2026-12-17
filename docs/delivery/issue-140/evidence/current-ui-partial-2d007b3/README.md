---
title: Partial current-package Explorer measurements
epic: 129
issues: [140, 142]
status: failed-partial-diagnostic
tested-at: 2026-12-17
---

# Eight HTTP cases, with failed and ineligible results

The installed `cb9d2c18…e13b` package, its 413 files and shell `38f8ea35…ae5e7`
were verified against source `2d007b3` before this run. That source has the same
whole tree as merged `b04f62b`. The retained S/L fixtures and generator were
verified; the private browser project copied their authored bytes rather than
referencing source files outside its root. Additional reader scaffolding is
identified separately in the full receipt.

The [compact receipt](review.json) retains all 800 measured interaction samples,
their validity flags, all readiness observations, setup outcomes and browser
health. Its pinned private original retains full geometry, graph identities,
network observations and screenshots. This was the reviewed, frozen probe's
first and only execution. No result or threshold was changed afterward.

| Observation                            | Result                                                                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Readiness, S, both engines and outputs | Four single observations passed 1,500 ms.                                                                                                                                                               |
| Readiness, L folder                    | Chromium 1,364 ms; Firefox 1,206 ms; both below 3,000 ms.                                                                                                                                               |
| Readiness, L snapshot                  | Chromium 4,341 ms failed 3,000 ms; Firefox 1,979 ms passed.                                                                                                                                             |
| Firefox hover                          | All four eligible 5-warmup/100-sample cases passed, p95 50 ms.                                                                                                                                          |
| Chromium focus                         | S snapshot and L folder passed; S folder p95 101.1 ms failed 100 ms. L snapshot recorded 100 valid focus samples, p95 67.4 ms; its aggregate status failed because initial readiness exceeded 3,000 ms. |
| Chromium hover                         | Ineligible: the normal hover trial scrolled the inner canvas.                                                                                                                                           |
| Firefox focus                          | Ineligible: ordinary Tab did not produce the probe's required focus stroke.                                                                                                                             |
| Detail                                 | No measured samples. Chromium selected the intended detail, but post-selection geometry failed the probe predicate. Firefox setup found no eligible cap-preserving click target.                        |
| Browser health                         | All eight cases had empty console, page, request, HTTP and external-request error lists.                                                                                                                |

These are eight **partial 1440×900 HTTP diagnostics**, not the complete browser
matrix. Readiness is one observation per case, not p95. Ineligible interaction
setup does not prove a product latency failure or pass. The 1920-pixel and file
transport rows, complete qualification and six real readers remain outstanding.
The original arbitrary second-node reachability finding is retained separately.

The [single-navigation Chromium profile](profile.json) records the current L
snapshot's 176,920,221-byte input. Its 3,421.6 ms of `ParseHTML` intervals
include 666.5 ms of script evaluation; these durations must not be added.
The profile supports investigating shared body storage, not a measured improvement.
