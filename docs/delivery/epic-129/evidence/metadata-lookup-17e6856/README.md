---
title: In-process metadata lookup diagnostic
source: 17e6856c8865b5d1274b2641336e61f08626d536
issue: 133
status: diagnostic-only
observed-date: 2026-12-18
---

# Repeated metadata lookup

One verified snapshot was opened for each existing default S/L workload, followed by five warmups and 100 measured lookups per profile. Seven predetermined manifest identities were requested in round-robin order. Each interval includes lookup validation, metadata response assembly, full JSON serialization and UTF-8 accounting; the lookup also performs its own internal envelope sizing. Preparation is measured separately from an absent derived cache. These are mixed-ID profile samples, not 100 samples for each identity.

| Profile | Artifacts | Preparation | Lookup p95 | Lookup maximum |
| --- | ---: | ---: | ---: | ---: |
| S | 1,000 | 5,023.285 ms | 0.025076 ms | 0.110000 ms |
| L | 10,000 | 48,924.290 ms | 0.015900 ms | 0.024108 ms |

[Raw samples and identities](report.json), [independent recomputation](root-recomputation.json), [actual observer](observe.mjs) and [run output](run.log) retain the execution record. Sol independently reviewed the protocol and recomputed sample counts, ID sequences, byte ranges, manifest hashes and nearest-rank statistics. Both generated fixture roots were removed. The archived observer contains this host's paths; it is execution evidence, not an installed command.

The report SHA-256 is `6f31c6127c65a20ac1f0a4fed4cb28cbdc16644731b5c25de379f35aabae1278`; observer SHA-256 is `bb764f84c59e4ad9682e61ab08cc927efde322094feb47001f5f54e163829123`. Workloads use generator 1.2.0 and seed `arcshape-a14-perf-seed-v1` at the pinned source. Retained local complete manifests have SHA-256 `808b5007c9c46681f88bb7f20fb91bd12f714d9d2010f6459d9a05d8cc1a9f03` (S) and `e38899b3e9cd97d49a2c7d754c0082d82224d2343ff94acd5ec33748c1764447` (L). The raw report records inventory digests, counts, source bytes, snapshot identity, runtime and every requested ID.

This used the source-imported SDK on a shared active Linux host, with imports outside the preparation interval and no OS-cache flush. It does not qualify an installed package, another platform, the reference host or any spawned CLI query, context or impact target. Manifest-authored source bytes were checked before and after; this is not a whole-tree no-write assertion. No target comparison is made.

An earlier local observer assertion incorrectly compared a qualified response ID with its local manifest spelling. That attempt stopped before any warmup or measured sample, removed its fixtures, and retained its failed log/report locally. The successful observer derives canonical IDs before timing; the SDK was unchanged.
