---
pdac-scope: cited
---

# Tasks

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## 1. Prepare qualification matrix

- [x] 1.1 Record the CI OS/Node rows, provider/browser/packed-install rows, fixture and adversarial cases, evidence states, and human-study row in a versioned matrix; verify each declared CI row against `.github/workflows/ci.yml` and leave unexecuted results explicitly pending.
- [x] 1.2 Document the exact performance sampling protocol, resource requirements, target boundaries, and evidence fields; verify the matrix mirrors the cited quality requirement without marking targets as achieved.

## 2. Implement deterministic performance seed after #130 admission

- [x] 2.1 After root review admits the exact #130 registry commit, inspect and record its actual exports/schema/parser contract, then implement the seeded S/L generator against those APIs; verify output parses and validates with the admitted registry.
- [x] 2.2 Generate each S/L profile twice and compare source inventory, byte counts, typed artifact/edge/consumer counts, expected query results, and manifest digest; verify exact reproducibility and authored bytes within the specified ranges.
- [x] 2.3 Add representative fixture checks for multi-kind/cross-section non-empty Markdown, UTF-8 and selected source-evidence byte accounting, valid runtime-call cycles, and non-inflated authored relationship counts; verify these cases appear in validated outputs and manifests.

## Workflow follow-up

- Final #142 qualification is tracked in [`architecture-final-qualification`](../architecture-final-qualification/tasks.md); the complete matrix and protocol are in its design. The early seed change ends with the admitted #130 contract and reproducible generator/manifests. This handoff does not mark qualification rows passed or close #142.
