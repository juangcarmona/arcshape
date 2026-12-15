---
pdac-scope: cited
---
# Architecture Performance Fixtures

## Why

The architecture query performance targets need reproducible, representative inputs before feature teams can measure them. This change delivers the deterministic F-PERF-S/L seed and hands final qualification to a separate change, preserving the distinction between fixture preparation and final qualification.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## What Changes

- After the admitted #130 registry commit is reviewed, add one seeded generator for schema-valid S and L architecture datasets, expected manifests, and named fixed-result queries.
- Hand the complete integration qualification matrix and execution protocol to `architecture-final-qualification`, where every final row remains pending until actual evidence exists.
- Define repeatability and authored-byte accounting so fixtures cannot meet their targets with empty placeholders, duplicated graph inflation, or uncounted evidence.
- Preserve raw final measurement and acceptance criteria as an explicit final #142 handoff; the early seed delivery ends with the admitted #130 contract, a reproducible generator and manifests, and a durable handoff to the separate pending final-qualification change. This proposal makes no performance or final-qualification claim.

## Capabilities

No product capability changes. This is test-fixture and qualification planning only; `skip_specs: true` is set in `.openspec.yaml`.

## Impact

The early implementation adds generator/fixture tooling. The complete pending qualification matrix and protocol are owned by `architecture-final-qualification`. The generator depends on the admitted #130 artifact registry contract and must adapt to that reviewed API rather than copying or predicting registry code; it does not depend on #131. Preserve #131's canonical F-CORE source for the later final journeys. Synthetic load data must be generated from the admitted registry and remain clearly identified as synthetic. Packed/provider/browser/performance execution and six-reader sessions belong to the explicit final #142 handoff and remain unrun until actually performed.

The product artifacts this work depends on are `QR-ARCHITECTURE-QUERY-LATENCY` and `FR-ARCHITECTURE-CONTEXT`. Their current impact neighborhoods were inspected. The QR neighborhood also reaches `UC-TRACE-ARCHITECTURE-CHANGES`, `UC-VALIDATE-ARCHITECTURE`, `UC-EXPLORE-ARCHITECTURE`, `TERM-ARCHITECTURE-ARTIFACT`, and `TERM-ARCHITECTURE-VIEW`; the FR context neighborhood reaches `UC-TRACE-ARCHITECTURE-CHANGES`, `TERM-ARCHITECTURE-ARTIFACT`, and `TERM-ARCHITECTURE-DOCUMENTATION`. These checked neighbors are unchanged because this slice adds no user-facing behavior.

## Product definition drift

None identified. The seed and matrix operationalize the existing latency requirement without changing its targets or product behavior.
