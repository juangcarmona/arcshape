---
title: Shared snapshot and no-script body diagnostic
schema: arcshape/shared-snapshot-evidence-v1
epic: 129
issues: [139, 140, 142]
source: d441ec6b6d7d4cbd5af73a5a82ca0bbc72a69b90
tested-at: 2026-12-17
status: bounded-source-diagnostic
---

# Shared snapshot body receipt

Source `d441ec6b6d7d4cbd5af73a5a82ca0bbc72a69b90`, tree
`517ba82308a7da6fdfceaf018968db8ca4fb2aad`, was clean. CLI tree is
`c8249a689dd015d25d36944b0b3829b3fb0b1c52`. Shell SHA-256:
`64aadde2eba47eb7c8eddfa0197d438551f35657c376b0bf118f1d4af33efb61`;
generator SHA-256: `87428801c065537c2a3172715d7d4ecb11deb26e593d47968937e7f63f164299`.
The successful CLI command and full run output are bound in [comparison.json](comparison.json).
It used the existing L fixture at
`/home/juan/.cache/arcshape-133-context-root/ui-performance-c3-partial-dZAH1x/seed-L`
(seed `arcshape-a14-perf-seed-v1`, manifest SHA-256
`e38899b3e9cd97d49a2c7d754c0082d82224d2343ff94acd5ec33748c1764447`).

| Snapshot                                         | UTF-8 bytes | SHA-256                                                            |
| ------------------------------------------------ | ----------: | ------------------------------------------------------------------ |
| Prior `2d007b3a4b1e7d52c8666ff0b171f5c67ddeed91` | 176,920,221 | `641e7a60d8f97e483cbaac70a56de3833bb969a48b3482c38c20e41ef54a460d` |
| New `d441ec6`                                    | 111,000,051 | `5b9a711b188795920ef33e4be6f430e7a49e7d7490ad766b71868418c0c7d86b` |

All 10,013 published unit keys/digests and recovered normalized HTML bodies
matched using JavaScript UTF-16 ranges. CLI accounting: 62,382,173 source-body
bytes; 0 folder resources/pages; 1,800,072 unit-map bytes; 68,153,791 no-script
index bytes; 69,953,863 total generated representation bytes. File output fell
65,920,170 bytes (37.3%). These file-byte counts are distinct from UTF-16 offsets.

Three alternating old/new HTTP no-store readiness observations per browser at
1440×900 used fresh contexts, no warmups, and the workspace+node+two-RAF
predicate. Only HTTP status, pageerror and requestfailed were observed; console/CSP
resource errors were not collected. Medians:
Chromium 4292.5/2254.9 ms; Firefox 2138/1702 ms. All 12 responses were 200
without page/request errors. This is a three-sample diagnostic, not p95, full
matrix, SLO, or platform qualification; OS page cache was uncontrolled.

The Chromium screenshot was captured after the first new navigation and before
later timing observations, following a normal trusted click. Detail is open,
with non-empty detail content, but both the selected graph node and source
narrative body remain below the viewport; the L ancestor-scroll gap remains
open. Screenshot is not selected-node or narrative visibility evidence.

Annotated private JSON: `/home/juan/.cache/arcshape-133-context-root/ui-performance-c3-d441ec6-comparison.json`,
SHA-256 `d86cc16053ce8e379b8943daf0ca3d9091893c7b8d36eada4a1ecb432d1d660b`.
The original run JSON was restored byte-for-byte after metadata annotation at
`/home/juan/.cache/arcshape-133-context-root/ui-performance-c3-d441ec6-comparison.original.json`;
its SHA-256 matches the independently recorded pre-annotation value
`27ca9a089cbc1442805e39375ead53a9c158a1a0b8f5d39a522b9490a0a65ca8`.
Run log, script, screenshot and focused test log paths and SHA-256 values are in
[comparison.json](comparison.json). The focused source test log records 4 passed,
15 filtered; it is not packed qualification. No screenshot or HTML binary is
stored here.

Only L snapshot HTTP/1440 was compared: S, 1920, file, interactive-folder,
packed qualification, full performance/platform matrix and reader acceptance
remain open. Real readers remain 0/6; stable release remains held; Safari/WebKit
remains excluded. This bounded source increment does not change issue acceptance
counts or close #139, #140 or #142.
