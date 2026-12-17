# Bounded relation-count follow-up

Bounded graph, decision-context and impact queries count every incident edge for selected candidate identities before pagination. They retain original edge order, outside endpoints, duplicate occurrences and double self-edge incidence. Whole-graph list, show and bulk paths retain their existing counting behavior. Filesystem and freshness code are unchanged. No latency improvement or completed SLO is claimed.

The coordinator observed the focused self-edge/outside-endpoint regression pass: 1 selected test passed, 72 skipped; 11.05 seconds total, 8.11 seconds in the test. Its four in-process query-producer calls use a 20-second fixture budget, formerly 5 seconds on Linux and already 20 seconds on Windows/macOS. This is separate from product query-latency targets.

The implementation agent reported a 346-second whole-file run with 17 failures: 16 timeouts and one invalid new assertion. The full raw log was not saved; no baseline comparison exists and the timeout causes remain unproven. The invalid assertion compared current-only IF-RESERVE graph counts with default show counts across all five lifecycle states; it was removed. It did not establish a production counting defect.

Reported timeout cases were:

| Existing case | Budget |
| --- | --- |
| retries atomic file and directory replacements before emitting a result | 5s |
| uses the independent F-CORE expected paths for decision selection and omits unrelated views and default history | 5s |
| checks read-only impact files | 5s |
| A03 AC5 discovers a new untracked artifact from stale index state without writing | 5s |
| bounds serialized UTF-8 output and advances a snapshot-bound cursor | 5s |
| binds list cursors to exact case-folded search substrings | 5s |
| keeps canonical decision bindings and unknown scope visible | 5s |
| keeps compact graph budget failures within the requested UTF-8 limit | 5s |
| loads ProductShape metadata only on explicit current-state requests | 5s |
| keeps missing shallow history unavailable without changing dirty repository state | 5s |
| keeps F-CORE dependants and a native consumer as before-only after a changed interface is deleted | 5s |
| keeps the optional product provider unloaded by default and unavailable when requested | 5s |
| returns partial current impact for stale and missing proposal guards | 5s |
| validates canonical F-CORE replacements through impact with scoped citations | 5s |
| retains located required bindings in ordinary and decision context without loading the provider | 5s |
| bounds deterministic global-rule candidates without expanding a Cartesian graph | 30s |

Repository format, lint, typecheck, build, strict bounded-context OpenSpec validation and product-model checks passed. Independent Sol source review found no material counting-contract issue. The local whole-file run remains non-green; exact final-head hosted checks, packed verification and end-to-end performance evidence remain outstanding.
