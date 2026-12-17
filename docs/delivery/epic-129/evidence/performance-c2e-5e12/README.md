---
title: Historical installed CLI performance baseline
epic: 129
issues: [132, 133, 137, 142]
status: targets-failed
tested-at: 2026-12-17
---

# Completed measurements, failed targets

The [unaltered raw report](full-c2e-performance.json) records the complete S/L
CLI protocol for clean source `c2e629c1b6f72f8085d05b91c88e269e92e5e1e8`,
CLI tree `5b4365cfe0364c1c3f71ead1095a941786d64501` and installed
`@arcshape/cli@0.4.0` archive SHA-256
`5e12e9be9e1bf742b386f73120cddac91c6aebc69b3b0ec5a8bbedb3331f6551`.
It ran from December 16 at 23:16:01.416 UTC to December 17 at 01:10:40.673 UTC.
This historical package predates the query, Explorer and standalone-index repairs.

The raw report SHA-256 is
`d53279109fe0d0bd846717ac57d61ce26adb7aa67af6d01ffa9134119ebea1df`.
The [compact summary](full-c2e-performance-summary.json) includes the twelve
required comparisons. Every one failed; no objective was changed.

| p95, milliseconds | S measured / target | L measured / target |
| --- | ---: | ---: |
| Absent-cache index construction | 3254 / 3000 | 24418 / 15000 |
| List | 1063 / 250 | 6548 / 750 |
| Show | 1048 / 250 | 6779 / 750 |
| Bounded context | 1051 / 250 | 6517 / 750 |
| Decision context | 1046 / 500 | 6606 / 1000 |
| Impact | 1320 / 500 | 8217 / 1000 |

Each profile completed ten absent-cache builds and eight query rows, each with
five warmups followed by 100 separately spawned CLI processes. Startup is included.
Five query rows per profile have an independently checked identity oracle; the
other three are diagnostic and excluded from threshold comparisons. Bounded
context omitted expected records and retained `reviewComplete: false`; a verified
bounded-response oracle does not mean the architectural review was complete.

S contains 1000 artifacts, 5000 authored relations, 200 consumers and 7,564,087
inventoried source bytes. L contains 10,000 artifacts, 50,000 authored relations,
2000 consumers and 64,536,604 source bytes. Source inventories were unchanged and
the final caches current. Source/cache sizes, raw timings, digests and freshness
observations remain in the report. Sol independently recomputed every sample
count and median/p95/maximum without finding a discrepancy.

The environment was Linux x64, Node 22.22.1, 20 logical CPUs, about 123 GiB RAM
and local ext4 NVMe storage, with no CPU quota. Minimum reference resources were
verified, but host isolation was not established. The [overlap record](functional-replay-overlap.json)
discloses ordinary functional checks on the shared host from 00:33:19.563 to
00:56:19.760 UTC. Its historical “still running” state describes that checkpoint;
its final disposition records completion. Neither the raw `qualificationEligible`
field nor protocol completion means the targets passed.

Task 6.4's historical measurement deliverable is complete. A03-AC7 performance
acceptance, current-package qualification and the full #142 matrix remain open.
Direct in-process lookup, first query after an edit, browsers/platforms/providers
and real-reader acceptance were not qualified by this run. Real readers remain
0/6 and stable publication remains held.
