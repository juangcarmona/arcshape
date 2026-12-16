# Current #132 graph evidence

The graph has **26/28 native tasks admitted**. Tasks 1.1 (before-work
chronology) and 6.4 (full performance qualification) remain open. No issue
closure or release qualification follows from functional acceptance.

The shared inventory/compiler admission is `855fc731`, relationship projection
`fbcae723` and located citation cache `d0180d96`. Public `c99abe2` and source
`72009c7` share tree `88deb6b5`; both Linux Node 22/24 jobs pass all 655 tests.
Those results support the previously reviewed implementation tasks. The later
functional tests below run against unchanged production source at `c4a6e91`.

| Acceptance                                   | Evidence                                                                                                                                                                                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC1: deterministic F-CORE                    | [Three-case integrated run](evidence/a03-functional-b12f1fb/review.json): full canonical fixture, repeated/reversed roots and reversed provided bytes; retained canonical hash, qualified IDs and authored/derived relations.                                            |
| AC2: unchanged move then deletion            | The same run moves IF-RESERVE without changing its bytes, checks stable identity/digest, deletes it and checks exact referring file/field diagnostics.                                                                                                                   |
| AC3: mixed layout                            | `section-directories.test.mjs` combines canonical legacy READMEs with typed section metadata without duplicate sections; legacy ADR prose remains readable. Executed in the exact-tree 655-test suites.                                                                  |
| AC4: invalid structures and valid call cycle | `architecture-artifacts.test.mjs` covers duplicate/wrong-kind/cycle/schema/status diagnostics and valid runtime call cycles; graph tests cover source containment. These independently executed cases supply the required outcomes without a new combined fixture.       |
| AC5: freshness/cache recovery                | The three-case run builds the index, adds an untracked typed source and discovers it through an actual read-only query. Source/cache/cache-ignore/Git bytes remain unchanged. Earlier executed cases cover restored timestamps and missing/corrupt caches.               |
| AC6: virtual replacement                     | Earlier canonical F-CORE replacement/lifecycle tests plus [nine guard cases](evidence/proposal-guards-b5dee85/review.json) establish same-layer duplicate rejection, valid replacement/addition, current-source immutability and unchanged default publication metadata. |
| AC8: guards/shared inventory                 | Earlier malformed/stale/collision/inventory and unsupported-layout tests plus the nine cases cover missing, duplicate, conflicting, overlapping and unused guards, stale removal and absent replacement base.                                                            |
| AC7: performance                             | Open. Source and installed diagnostics remain above target and do not replace the required S/L protocol. See [candidate progress](../epic-129/candidate-progress.md).                                                                                                    |

Sol reviewed `b5dee853` and `b12f1fb` and admitted whole tasks 5.2, 5.4 and 6.2
after the integrated 9/9 and 3/3 passes. The test implementations are
[`architecture-proposal-guard-contract.test.mjs`](../../../tests/architecture-proposal-guard-contract.test.mjs),
[`architecture-graph.test.mjs`](../../../tests/architecture-graph.test.mjs) and
[`architecture-queries.test.mjs`](../../../tests/architecture-queries.test.mjs).

The default-publication comparison covers metadata; authored bytes are checked
separately. These are bounded functional assertions, with no broad security
audit, installed latency, human-reader or release claim. Historical admissions
and earlier evidence remain in Git and the native task file.
