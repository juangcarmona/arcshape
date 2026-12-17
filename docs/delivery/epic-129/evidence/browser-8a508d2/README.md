---
title: Hosted browser qualification at 8a508d2
status: failed-qualification
source: 8a508d2f7e9546f5f0d3aef1c989081570e8b861
---

# Browser qualification result

The [full hosted run](https://github.com/juangcarmona/arcshape/actions/runs/50117510290) executed all 16 planned cases on the admitted reference environment. Qualification failed. The [machine-readable outcome](outcome.json) retains every case and metric status; the [raw artifact](https://github.com/juangcarmona/arcshape/actions/runs/50117510290/artifacts/17147874566) contains samples, geometry, host proof, fixture receipts and output archives.

| Observation            | Result                                                                           |
| ---------------------- | -------------------------------------------------------------------------------- |
| Initial readiness      | 16/16 pass; maximum 1,799.8 ms, within each profile's target                     |
| Cases                  | 4 pass, 8 fail, 4 ineligible                                                     |
| Interaction metrics    | 28 pass, 10 fail, 10 ineligible                                                  |
| Render cap             | 120 nodes and 300 edges in every case                                            |
| Browser/network health | No recorded console, page, request, HTTP, external-resource or CSP errors        |
| Reference-host proof   | Verified; provider SSD contract and actual run/job/storage observations retained |

Eight complete Firefox p95 measurements exceeded unchanged targets: two S hover results at 136–137 ms against 100 ms; four S detail results at 155–161 ms and two L HTTP detail results at 155–156 ms against 150 ms. Each has 100 measured samples. These are latency misses.

Two L Chromium HTTP focus measurements timed out before producing p95s. The retained evidence cannot determine whether key-event observation or preview completion stalled. Ten other interactions were ineligible because their target was not wholly visible and hit-testable. These twelve results do not establish latency success or a measured latency miss.

The next investigation must profile the measured Firefox paths, add bounded focus-failure diagnostics and establish reachable targets at the real viewport. It must preserve sample counts, targets, geometry requirements, failed evidence and the render cap. No rerun or source change is included in this receipt.

The archive used by this run has SHA-256 `764d5a44dc6c655389fd3c0f72d0d6545860a6fcbf1ced1b91e6b0e0d899e3c3`. It differs from the local dogfooding archive's tar identity; all 413 extracted file paths and byte hashes match. Neither archive has a full browser qualification pass. A hosted VM does not establish exclusive physical-host use.
