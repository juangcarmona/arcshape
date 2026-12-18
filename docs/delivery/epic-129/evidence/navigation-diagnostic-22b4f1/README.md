---
title: Navigation-aware S folder diagnostic
source: 22b4f11565a0ce70a46501ac89d359f2f659936c
issue: 142
status: failed-diagnostic-not-qualification
observed-date: 2026-12-18
---

# Actual navigation and detail measurements

This four-case S/folder diagnostic executes the composed camera, authored-scope and persistent-selection shell with the corrected qualification driver. It traverses all five enabled camera controls through trusted Tab, then qualifies the detail target after focus navigation has settled. The original real-click, loaded-body, visibility/hit-test, graph-cap and return checks remain in force. No measurement threshold, warmup count or sample count changed.

Chromium and Firefox each completed file and non-root HTTP cases: four readiness passes, twelve complete interaction series, 1,200 valid measured samples and sixty warmups. All samples report trusted input and the required 120 nodes/300 edges. Page, console, request, HTTP, external-request and CSP health arrays are empty. No series is ineligible or incomplete.

| Browser / transport | Hover p95 ms | Focus p95 ms | Detail p95 ms |
| --- | ---: | ---: | ---: |
| Chromium / file | 95.6 | 65.3 | 177.7 |
| Chromium / HTTP | 139.4 | 63.0 | 186.6 |
| Firefox / file | 117.0 | 88.0 | 303.0 |
| Firefox / HTTP | 170.0 | 84.0 | 328.0 |

The original limits are 100/100/150ms respectively. Five series pass and seven miss their limits: all focus series pass, three hover and all detail series fail. The runner correctly exits 1. This validates execution of the corrected setup; it does not qualify performance.

[The derived numeric series](series.json) retains all warmup/measured durations and source/protocol bindings. Its SHA-256 is `79595b06f53a88b89c593db867663dfc2ed1cc7f32fec61faba6d1b662c475c6`. It is not the full raw report. The 8,268,995-byte original remains at `/home/juan/.cache/a140-finalnav/b/ui-performance.json`, SHA-256 `fca1139af7d341d6c9035f27725c583967ad10907dbdd2435b76feb23da9a81c`. The coordinator recomputed nearest-rank p95s and checked all raw/warm sample trust, validity and graph caps, source cleanliness, unchanged staged inputs and complete output inventories.

The [invocation](invocation.json) and [setup receipt](setup-receipt.json) disclose existing exact-lock hardlinked dependencies and the shared active host; separate rendering/touch work may overlap. The first launch stopped before sampling because its explicitly named output directory did not yet exist; its [stdout](first-preflight.stdout.log) and [exit status](first-preflight.exit-status.txt) remain separate. Creating that directory corrected the setup without changing source. The [completed stdout](completed.stdout.log) and [exit status](completed.exit-status.txt) retain the failed latency outcome. This is neither a controlled comparison, a complete S/L/mode matrix, reference-host qualification nor human acceptance.
