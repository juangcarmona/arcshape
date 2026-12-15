---
id: QR-ARCHITECTURE-QUERY-LATENCY
type: quality-requirement
title: Retrieve Fresh Architecture Context Within Measured Millisecond Budgets
status: active
quality-attribute: performance-efficiency
applies-to:
- UC-TRACE-ARCHITECTURE-CHANGES
- UC-VALIDATE-ARCHITECTURE
- UC-EXPLORE-ARCHITECTURE
verification:
- scenario: On the defined reference datasets and machine, a fresh-index spawned CLI discovery/detail/bounded-context query meets its p95 target including startup, content freshness and serialization.
- scenario: Missing/stale cache and concurrent/same-size source edits cannot obtain a passing latency result by returning stale knowledge.
- scenario: Desktop relationship and detail interactions meet the declared browser targets at the bounded visible graph size.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-VIEW
---

## Requirement

ArcShape must provide fast, fresh, bounded architecture lookup usable by any assistant through ordinary CLI/text/JSON access, without a model-specific service. Timings are measured end to end; a cache hit is not permission to return obsolete knowledge. Derived-index construction and optional external product-provider work are reported separately from native warm queries. Interactive output defaults to 16 KiB total serialized UTF-8 with explicit omissions.

## Measurement

These are proposed acceptance targets, not observed performance. Reference environment: Linux x86_64, four available logical CPUs, at least 8 GiB RAM, local SSD and Node 22.x; record exact runtime, OS and hardware. F-PERF-S has 1,000 artifacts/5,000 edges/200 consumers and 6–8 MiB authored inputs; F-PERF-L has 10,000 artifacts/50,000 edges/2,000 consumers and 48–64 MiB inputs. Include real schema/kinds, non-empty bodies, cross-section paths, UTF-8 and selected reviewed-evidence bytes, with multiple fixed-result queries; empty records or disabled freshness are not a qualifying workload.

After five warm-ups, record 100 separately spawned query samples with fresh derived index and warm OS filesystem cache. Discovery/show/bounded context end-to-end p95 is at most 250 ms for S and 750 ms for L, including startup, source-content freshness and serialization. Depth-at-most-two decision/impact queries visiting at most 500 candidates have p95 at most 500 ms/S and 1,000 ms/L. Secondary direct in-process lookup after snapshot validation has p95 at most 10 ms/S and 25 ms/L; it cannot substitute for the spawned CLI result. Full index construction from absent derived cache has target at most 3 seconds/S and 15 seconds/L across ten independent runs, with OS cache state recorded. Publish all samples and median/p95/max, source bytes, output bytes and cache/freshness status. Missing/stale caches and product subprocess timings are separate cases.

At a desktop visible cap of 120 nodes/300 edges, warm hover/focus p95 is at most 100 ms and selected-detail p95 at most 150 ms; initial interactive readiness is at most 1.5 seconds/S and 3 seconds/L under local static hosting. Test 1440x900 and 1920x1080, offline file opening, bundled assets and 100 repeated warm interactions after five warm-ups. Record browser/build/source snapshot. Performance claims identify the tested workload/environment; a miss requires optimization or an explicit reviewed change rather than silently weakened thresholds.

One deterministic seeded generator produces the S/L datasets and expected manifests from the admitted artifact registry; record the seed, exact authored byte count and fixed-result queries. Its production is an early qualification-preparation input, separate from final candidate qualification. The binding run names an environment proven to meet the declared resources; a runner label alone is insufficient. Report smaller representative-repository and first-query-after-edit observations without replacing the S/L targets. Source-stat/ctime shortcuts require documented platform limits and correctness-preserving fallback. A smoke run or in-process number does not satisfy a binding end-to-end criterion.
