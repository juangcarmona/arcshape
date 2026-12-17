---
title: Hosted browser qualification at 82454ac7
status: failed-qualification
source: 82454ac7f25d7521e1bbffc643a3c6a794223789
---

# Browser qualification result

The [full hosted run 50148627568](https://github.com/juangcarmona/arcshape/actions/runs/50148627568), attempt 1, job 154639974353, executed all 16 cases and failed qualification. The [compact outcome](outcome.json) retains each metric and the focus-timeout observations. The [raw artifact 17164706470](https://github.com/juangcarmona/arcshape/actions/runs/50148627568/artifacts/17164706470) contains samples, screenshots, host proof, fixture receipts and output archives.

| Observation             | Result                                                                    |
| ----------------------- | ------------------------------------------------------------------------- |
| Initial readiness       | 16/16 pass; maximum 2,144.4 ms, within its profile target                 |
| Cases                   | 1 pass / 15 failed; no case unrun                                         |
| Interaction metrics     | 15 pass / 29 failed / 4 ineligible                                        |
| Complete latency misses | 25 rows, each with 100 measured samples and 5 warmups                     |
| Incomplete focus rows   | 4 L Chromium first-warmup timeouts; no p95 assigned                       |
| Measured interactions   | 4,000 samples and 200 warmups                                             |
| Render cap              | 120 nodes and 300 visible edges in every case                             |
| Browser/network health  | No recorded page, console, request, HTTP, external-resource or CSP errors |

Each of the four focus timeouts observed a trusted ArrowRight from the expected source. At timeout the expected destination was active, fully visible, center-hit-testable and stroked 3px, but its preview class was absent. This identifies an unmet completion predicate; it does not prove that the cue was never present earlier. The four subsequent detail interactions were ineligible because their target was not wholly visible/hit-testable after restoring the center. Neither result is a measured latency success or a five-second p95.

Independent Sol verification recomputed all 40 complete rows' nearest-rank p95, median and maximum. All 105 observations in each complete row were measured, trusted and sample/cap/scroll-valid. The four incomplete focus rows retain four timeouts and 416 explicitly unrun attempts. Fixture and generated-output byte inventories match before/after; all four retained output archives and 413 archived/installed package payloads match their receipts. No orchestration failure occurred.

The reference proof binds repository 1421716074, run 50148627568, job 154639974353 and candidate/harness 82454ac7: Linux x64, four selected CPUs, about 16 GiB memory, Node 22.24.0 and the provider SSD contract. Raw guest `ROTA=1` remains recorded. The hosted VM does not establish exclusive physical-host use. Different hosted runs do not provide a controlled causal before/after comparison.

| Identity           | Value                                                              |
| ------------------ | ------------------------------------------------------------------ |
| Archive SHA-256    | `f8e7881439867ff8bf52ee4c66fc77268de04a0aae01b8ee0a051ad60040f80b` |
| Raw report SHA-256 | `711e8ba0f276543c85216f18a397c95d9ac185f5b9d7b949310fe1f468034c21` |
| CLI Git tree       | `adbc708ea48d6791b9582fa3dbdcb48c6eb99f91`                         |
| Shell SHA-256      | `484c3ce5b066c0a0136ca98ffbe2230635a7631eac2b97c2e6a9af7bb865a54b` |
| Runner SHA-256     | `ca93c4555f67f5326511fba6964343c8479013b133ac3884f5c936a68307b6bc` |
| Protocol SHA-256   | `aa82ceda95423ee6f932718693ccc4a825e8d1cec2edaca542b8d8f9412430f2` |

The test-only successor `a6d8346` has identical CLI tree and runner bytes; this receipt retains its actual 82454ac7 identity. A later keyboard-preview runtime correction requires its own verification. Targets, eligibility, sample counts and caps remain unchanged. No human or stable-release acceptance is claimed.
