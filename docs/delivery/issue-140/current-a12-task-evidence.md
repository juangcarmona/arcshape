---
title: Bounded Architecture Explorer task reconciliation
source: 0630465425aa396cd5b62455f75f9486c65e853c
integrated-candidate: 532b14d337a0c5436e14f26dc15247dc7a29ec81
issue: 140
observed-date: 2026-12-18
status: partial-functional-evidence
---

# Current producer and implemented task bindings

Sol independently reviewed these source and retained-evidence bindings on
2026-12-18. This is current compatibility and implemented-task reconciliation;
it does not claim that a new record existed before the original runtime work,
backdate R10, or turn a failed performance run into a pass.

| Task | Bounded evidence |
| --- | --- |
| 1.1 | At `0630465`, publication producer Git blob `4e3beaed9c9ef62c4d60c5d0a8c696ef2a8363f0` and native citation verifier blob `5a97806a21cb3bbbffa4fbc88a242fef600ead2e` supply the shared unit loader, qualified routes and six native states: current, stale, missing, malformed, unsupported and unavailable. Existing F-CORE graph/body/pin parity and checked-state boundary journeys exercise those producers; the Explorer adds no local source parser or body loader. |
| 1.2 | The F-CORE review build selects current/proposed/superseded explicitly: 25 artifacts, 38 units, 23 current + 1 proposed + 1 superseded. The registered v1.2.0 S/L seeds contain 1,000/10,000 nodes, 5,000/50,000 authored relationships and 200/2,000 consumers. Their exact manifests are `808b5007c9c46681f88bb7f20fb91bd12f714d9d2010f6459d9a05d8cc1a9f03` and `e38899b3e9cd97d49a2c7d754c0082d82224d2343ff94acd5ec33748c1764447`, retained in the actual 824 browser report. That report has failed/incomplete metrics and remains historical. |
| 3.6 | The [keyboard/handoff regression receipt](../epic-129/evidence/keyboard-preview-9fb7f33/receipt.json), SHA-256 `a2672cf1033ce27858d97c3190fbcec5e68894ba76eaacd4921aefca9a06bdce`, records both-engine candidate passes and intended old-source failures. The later [navigation diagnostic](../epic-129/evidence/navigation-diagnostic-22b4f1/README.md) rechecks four S/folder focus series with unchanged 5 warmups + 100 samples and 120/300 caps: p95 65.3/63/88/84ms, all below 100ms. This is a shared-host diagnostic, not full R3 or current-candidate qualification. Its derived arrays are `79595b06f53a88b89c593db867663dfc2ed1cc7f32fec61faba6d1b662c475c6`. |
| 3.7 | The measured three-line title wrapping and shared card geometry are retained from merged PR #167. Multiword/unbroken full accessible titles, card containment/separation and edge endpoints are checked by the existing focused/F-CORE journeys. The retained focused rerun passed one test in 9.89s, SHA-256 `cd02789f61417e3b2c52f0badf4fed14f9640b02ff50957b9046a381a1080549`; earlier intended failures remain retained. |
| 3.8 | The compact route test checks unrelated-card clearance and caption placement on the selected route. The retained focused title/route run passed two tests in 32.11s, SHA-256 `dabb9db9b2c373054b2603a42f7bcaffafb3ce12334ab6969f012608fcaafa13`. The later caption integration passed three tests including both F-CORE engines, SHA-256 `0bc1c17874813205365b0d751f908302aaf2a14ce0785c052134999f615689ae`. No larger-graph or human readability result is inferred. |

The [824 outcome](../epic-129/evidence/browser-82454ac7/outcome.json) binds its
full raw report SHA-256 `711e8ba0f276543c85216f18a397c95d9ac185f5b9d7b949310fe1f468034c21`.
The full raw report remains local at
`/home/juan/.cache/arcshape-166-browser-reference/raw/ui-performance.json`.
The focused 3.7/3.8 logs remain local under
`/home/juan/.cache/arcshape-140-readable-node-titles/` and
`/home/juan/.cache/arcshape-140-path-near-captions/` with the hashes above.

The [real authored-view capture](evidence/authored-presentations-0630465/README.md)
and [integrated functional check](evidence/presentation-integration-532b14d/README.md)
record the newer presentation slice separately. The nonzero authored relationship
cap is now covered by the additional regression below. Full density/latency/platform
qualification and owner walkthroughs remain outside this reconciliation.

The [authored relationship cap regression](evidence/authored-cap-d75f9eb/README.md) independently verifies 304 published endpoint tuples, 300 shown and four capped in both engines, then 152 interface tuples after filtering with zero cap omissions and no body requests. Production CLI bytes are unchanged; this is functional cap accounting, not performance qualification.
