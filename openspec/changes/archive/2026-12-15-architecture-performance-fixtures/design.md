---
pdac-scope: cited
---

# Design

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## Boundary and sequencing

The early seed delivery has two steps: prepare the pending qualification matrix against repository workflows and the epic's settled criteria, then implement the generator after root admission review accepts the actual #130 registry commit. At that point, inspect the admitted registry exports, schemas, relationship contract, validation behavior, and markdown parser, then adapt the generator to those contracts. The seed can run independently of #131; preserve #131's canonical F-CORE source for final #142 journeys. Do not copy #130 work-in-progress code or freeze speculative import paths into the plan. Feature-complete packed/provider/browser/performance runs and real six-reader sessions are a separate final #142 handoff, not acceptance criteria for this early seed delivery; they remain pending until executed.

## Seeded workload contract

Use a fixed, named seed and one deterministic generation algorithm for both profiles:

| Profile  | Artifacts | Authored typed relationships | Consumers | Authored UTF-8 input |
| -------- | --------: | ---------------------------: | --------: | -------------------: |
| F-PERF-S |     1,000 |                        5,000 |       200 |              6–8 MiB |
| F-PERF-L |    10,000 |                       50,000 |     2,000 |            48–64 MiB |

Generate representative records accepted by the admitted registry's real schema across architecture sections and artifact kinds, with non-empty, varied Markdown bodies and cross-section relationships. Include multi-byte UTF-8 text and selected reviewed-evidence bytes in the authored-byte totals. Record bytes per source file and aggregate bytes, artifact counts by kind, authored relationship counts by type, consumer counts, file inventory, fixed query inputs/expected results, seed, generator version, and a stable content digest in each manifest.

Counts describe authored records and edges. Do not inflate counts by materializing inverse relationships or all-to-all links unless the source format itself requires them; report any parser/compiler-derived counts separately. Generated Markdown must parse through the admitted parser and validate against the admitted schema. Include valid runtime-call cycles as a targeted cycle case without making cycle validity a substitute for broad representative content. Review the benchmark's query selections against the generated graph so all fixed queries have stable, non-empty expected results.

Two independent generations for each profile must have byte-identical source inventories, manifests, aggregate bytes, counts, and digest. Exact output sizes must land within the stated ranges; a generator must fail clearly if it cannot meet a target. No empty placeholder records, synthetic inverse-edge multiplication, disabled freshness, or omitted evidence bytes may satisfy a profile.

The early seed API is `generatePerformanceSeed({ profile: "S" | "L", outputDir, seed? })`, exported from `scripts/architecture-performance-seed.mjs`; it returns `{ manifest, manifestPath }` and refuses a non-empty output directory. Seeds are bounded to 128 ASCII identifier characters so caller input cannot move authored bytes outside the profile envelope. Before publishing the manifest, the generator checks the actual written fixture inventory against the profile's authored-byte range. The manifest contains the file inventory and per-file SHA-256, authored and derived relationship counts, separate consumer-document and citation counts, UTF-8 byte subtotals, fixed query inputs with expected artifact IDs, and a runtime-call cycle fixture.

Selected evidence uses the admitted canonical `evidence: [{ path, digest? }]` metadata and `digestEvidenceBytes` API. The workload copies the actual registry and evidence-digest implementation sources into the fixture tree, pins the registry bytes with the public raw-byte helper, and includes one intentionally unpinned reference. That pin is deterministic fixture data and does not attest that a person reviewed the source. Raw source-byte totals and hashes are separate from synthetic Markdown evidence-note bytes and are included in total authored input bytes. Synthetic note text explicitly says it does not claim human review or approval. Tests read back the selected files, recompute pins, and verify changed bytes no longer match the pin.

## Final qualification handoff

The complete platform, package, provider, browser, safety, network, performance, and six-reader matrix and its execution protocol are owned by [`architecture-final-qualification`](../architecture-final-qualification/design.md). That change keeps all final rows pending until the feature-complete candidate and actual evidence exist. The early seed supplies only deterministic workloads/manifests; it does not claim index/query, browser, provider, platform, or human-reader qualification.
