---
title: Rejected worker inventory experiment
epic: 129
issues: [132, 133]
status: experiment-complete-backend-rejected
tested-at: 2026-12-17
---

# Keep the existing reader

The [source-bound receipt](review.json) records 60 sequential single-pass samples:
three balanced rounds across S/L, capture off/on and five backends. All 12 groups
preserved inventory, effective scope, diagnostics and capture parity. The source,
dependencies and complete fixture manifests matched before and after the run.
Root independently compared all 60 raw samples and recalculated the medians.

| L, three samples per cell | Existing lineage | Serial complete read | Four workers |
| ------------------------- | ---------------: | -------------------: | -----------: |
| Child wall, capture off   |         1,934 ms |             2,410 ms |     2,195 ms |
| Child wall, capture on    |         2,155 ms |             2,706 ms |     2,500 ms |
| Peak RSS, capture on      |      205,588 KiB |          206,912 KiB |  283,576 KiB |

One and two workers were also slower. Ordinary owned-fixture checks covered
injected reader-change retry/capture discard, stable-alias fallback and a
malformed worker reply with cleared partial state. The change check tests the
controller; it does not claim an actual filesystem race was induced.

**Decision: stop here.** No production backend, dependency, package export or
query behavior changes. Child wall includes Node/module and pool startup through
shutdown; pass wall excludes owner imports and manifest loading. CPU and peak RSS
are process-wide. These are three-sample engineering diagnostics, not query
transactions, end-to-end p95, or SLO qualification. The disposable probe remains
private and frozen; original raw receipts and hashes are identified in the JSON.
