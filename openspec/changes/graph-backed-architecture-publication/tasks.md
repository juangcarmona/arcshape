<!-- pdac-scope: cited -->

# Tasks

## 1. Admit shared producers

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

- [x] 1.1 Record exact accepted #132 graph/profile and #134 report/state revisions before dependent publication work; verify API calls and state labels against those producers, not a local replacement parser.
- [x] 1.2 Bind the #142 e85c8a3 full S/L producer and F-CORE manifest to publication fixtures; verify generated source counts, expected identities and authored-edge oracle before using them for byte/request measurements.

## 2. Project graph metadata and source units

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->

- [x] 2.1 Implement versioned publication metadata and a shared allowed-source unit map; document projection fields and verify F-CORE qualified node/edge/citation parity against the admitted graph/report, including legacy narrative and diagrams without synthetic topology.
- [x] 2.2 Enforce architecture-role selection, current/default lifecycle and repeatable --status selection on the existing build command, effective roots/exclusions and partial-profile coverage; verify proposal/cache/private/consumer bodies are absent from every generated representation and invalid graph/unsupported units return truthful located diagnostics.
- [x] 2.3 Bind graph/config/compiler/renderer and actual source-content identity to deterministic provenance; verify repeated byte-identical builds, dirty-source changes under unchanged Git HEAD and no canonical wall-clock metadata.

## 3. Share resource loading and stable routes

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

- [x] 3.1 Implement metadata-first folder body resources with a fixed generated registry, safe script/JSON encoding and source allowlist; document the transport and verify no full body corpus loads before selection and no unknown path can be requested. Sol's read-only review of the exact candidate source and retained F-CORE evidence admit the registry, encoding, allowlist-before-script, body-free overview and unknown-unit no-request checks; see the [bounded route evidence](../../../docs/delivery/issue-139/evidence/invalid-routes-20261218/README.md).
- [x] 3.2 Adapt narrative and artifact detail routes to the same unit resources and add readable self-contained artifact/list/detail fallback; verify existing reader/search/source/diagram routes and readable compatibility/no-script behavior, and report every complete generated body representation and its bytes.
- [x] 3.4 Share the self-contained snapshot's rendered body corpus with its readable no-script fallback through parser-normalized UTF-16 unit ranges; preserve allowlisting, digests, static anchors, loader errors, folder output and search. Verify unique complete unit coverage, exact selected bodies, invalid metadata, no-script reading and actual Chromium/Firefox file/HTTP flows; record complete byte accounting and affected before/after observations without claiming full qualification.
- [x] 3.3 Add qualified-ID routing and allowlisted unit resolution under file and non-root static hosting; verify unchanged identity after source moves, encoded IDs, missing routes, traversal-like fragments, resource failure/retry and Back/Forward compatibility. The source-move and retry/history cases plus new unknown/path-like/encoded-slash route checks passed in Chromium and Firefox; see the [bounded route evidence](../../../docs/delivery/issue-139/evidence/invalid-routes-20261218/README.md).

## 4. Qualify observation and publication safety

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->

- [x] 4.1 Integrate native citation observations and explicit optional product observations through #134/#135 only; expose ProductShape reads through `site build --include-product`, retain body-free metadata and exact-consumer pin states, document as-of labels and verify stale/missing/unavailable states, lifecycle independence, zero default ProductShape invocation and standalone packed build without the provider.
- [x] 4.2 Reuse selected safe reads, final graph-owned snapshot verification and existing guarded output publication; verify hostile Markdown/script strings, source races with one retry then SOURCE_CHANGED, authored-tree immutability and preservation of old publication/unrelated output on failure.
  - The hostile-rendering subset is covered by the focused Chromium/Firefox folder/snapshot regression in [the A11 evidence map](../../../docs/delivery/issue-139/current-a11-evidence-map.md). The [rollback integration receipt](../../../docs/delivery/issue-139/evidence/publication-rollback-db4f618/README.md) records the six-case actual-CLI run: staged folder rollback, snapshot write/collision/rename failures, a complete 13-file fixture inventory, no-op output and source-race retries. This admits the specified bounded checks without claiming arbitrary concurrent-writer or filesystem durability guarantees.
- [x] 4.3 Exercise exact emitted CSP/resources in Chromium and Firefox for folder file/static and snapshot file/static, including /preview/docs/; record browser/build/fixture versions, route outcomes, console/CSP failures and external requests, with Safari/WebKit explicitly outside the required matrix.

## 5. Integrate and record acceptance

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="UC-PUBLISH-ARCHITECTURE-VIEW" digest="sha256:9ce6cd65b911aeec3601b986283f966a0232a1c59a3534f975fff4c3abddea9c" -->
<!-- pdac:cite id="UC-READ-ARCHITECTURE" digest="sha256:43f7ea1726a9e26689b8741f153ad919563655653584b9cc13bca10885e8b985" -->

- [x] 5.1 Exercise accepted #135 provider and #136 validator contracts on the isolated candidate; verify optional provider states and shared partial-profile/invalid-graph policy without inventing independent rules, then map actual evidence to A11-AC1 through A11-AC8.
- [ ] 5.2 Run proper-environment repository checks, actual packed package publication-mode tests and complete S/L publication byte/body/request accounting; verify docs/help and release intent match delivered behavior while final #142 latency/platform/human qualification remains explicitly separate.
- [x] 5.3 Refresh current public ProductShape citations, run native strict change validation and current-provider enumeration, and inspect the complete source diff; verify all documents are classified, citations current and no source/acceptance/publication claim exceeds evidence. See the [bounded closeout receipt](../../../docs/delivery/issue-139/evidence/publication-closeout-0c7e457/README.md); task 5.2 remains open pending required current-head CI and packed qualification admission.

## Workflow follow-up

- Sol admitted task 2.3 at `5b0f0f25c7be1d0f1e8247b4b5847afdd9aa52a5`; root independently passes its actual CLI fixture at `fc6d663`. [Exact results and scope](../../../docs/delivery/issue-139/evidence/determinism-5b0f0f2/review.json) verify complete repeated output bytes and dirty-source/config provenance under unchanged Git HEAD.
- Sol reviews exact implementation and evidence; fix findings before synchronization and archive.
- Synchronize only implemented requirements and archive only after tracked work is complete; preserve existing canonical purposes and diagram contracts.
- Integrate reviewed source only in the isolated candidate while #142/#143 eligibility is pending; no feature release-line merge or publication is implied.

Task 2.1 was admitted after Sol reviewed `22c6cdb` and root passed the actual packed CLI smoke in 87.36 seconds. [The current A11 map](../../../docs/delivery/issue-139/current-a11-evidence-map.md) combines the prior F-CORE identity/edge/citation oracle with a real legacy section containing native Archify and explicitly selected Mermaid rendering, without synthetic graph topology. Task 3.2 retains its separate diagram-bearing reader interaction criteria.

Task 3.2 is admitted after Sol reviewed `8fef0b68` and the integrated diagram-bearing legacy reader journey passed in Chromium and Firefox. [Results and boundaries](../../../docs/delivery/issue-139/evidence/legacy-reader-8fef0b6/review.json) bind search, artifact detail, nested native viewer, Mermaid and readable no-script output; earlier source-link tests and historical S/L accounting supply the remaining distinct evidence.

Tasks 2.2 and 5.1 are admitted after Sol reviewed the actual profile/lifecycle/custom-root builds, ordinary source exclusions, located invalid/unsupported outcomes and shared provider/validator integrations. [The refreshed A11 map](../../../docs/delivery/issue-139/current-a11-evidence-map.md) retains the separately bounded task 4.2 evidence and full-scale latency boundaries.

Task 4.2 is admitted for the bounded hostile-rendering, source-race, authored-fixture immutability and guarded-output failure checks recorded in the [current A11 evidence map](../../../docs/delivery/issue-139/current-a11-evidence-map.md) and [rollback integration receipt](../../../docs/delivery/issue-139/evidence/publication-rollback-db4f618/README.md). Arbitrary concurrent mutation, cross-platform rename behavior and power-loss durability are outside that evidence.

Task 3.4 is complete for the bounded shared snapshot/no-script body implementation at source `d441ec6b6d7d4cbd5af73a5a82ca0bbc72a69b90`. Its exact source/browser test, 10,013-unit parity, byte accounting and three-sample old/new L snapshot diagnostic are recorded in the [versioned receipt](../../../docs/delivery/issue-140/evidence/shared-snapshot-d441ec6/README.md). This does not complete the remaining publication tasks, full #140 acceptance, packed-candidate qualification, or #142 performance/platform/reader requirements.
