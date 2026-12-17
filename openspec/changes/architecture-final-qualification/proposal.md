---
pdac-scope: cited
---

# Architecture Final Qualification

## Why

The reproducible S/L seed exists, while complete platform, package, provider, browser, performance, safety and reader qualification remains pending. Diagnostic work also found that the current fixed decision query does not demonstrate the required depth-at-most-two, 500-candidate workload. The final handoff must prepare a meaningful bounded case and independent result oracles, then measure the complete candidate without treating preparation as a pass.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

## What Changes

- Move the existing complete qualification matrix and sampling protocol out of the seed change into this final qualification change as its single owned source.
- Preserve the three pending final-qualification obligations and require candidate, environment, package, workload and raw-evidence provenance for executed rows.
- Refine the versioned seed and runner with a nontrivial, independently specified bounded decision neighborhood and fixed expected result sets. Retain the existing deep connected workload as a separate diagnostic case and preserve the declared S/L sizes and byte ranges.
- Keep every qualification row pending until the feature-complete candidate is exercised; retain the six-reader study as six real sessions using #131's canonical F-CORE source and the fixed #140 answer key.
- Do not add product behavior, change targets, or claim qualification from fixture generation or automation alone.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Capabilities

No product capability changes. This is a qualification evidence plan, so `.openspec.yaml` sets `skip_specs: true`.

## Impact

The final evidence covers the feature-complete ArcShape CLI, derived architecture index, package distribution, reader outputs and optional ProductShape provider. Preparation may refine the repository-owned seed generator, measurement runner and their tests; it changes no product runtime behavior or accepted target. It owns the final evidence previously handed off by `architecture-performance-fixtures`. That archived change remains the historical source for generator 1.1.0; refinements must identify their new generator version and preserve prior reports as evidence of the versions actually measured.

Product artifacts this work depends on are `QR-ARCHITECTURE-QUERY-LATENCY`, `QR-READER-COMPREHENSION`, and `CON-STANDALONE-ARCHITECTURE`. Their structural impact neighborhoods were checked. The latency requirement reaches `UC-EXPLORE-ARCHITECTURE`, `UC-TRACE-ARCHITECTURE-CHANGES`, `UC-VALIDATE-ARCHITECTURE`, `TERM-ARCHITECTURE-ARTIFACT`, `TERM-ARCHITECTURE-VIEW`, `ACT-AI-ASSISTANT`, `ACT-ARCHITECTURE-READER`, `ACT-REPOSITORY-MAINTAINER`, `BC-ARCHITECTURE-KNOWLEDGE`, `BR-PRODUCT-DEFINITION-AUTHORITY`, and architecture documentation/authoring use cases. The comprehension requirement reaches `JRN-UNDERSTAND-ARCHITECTURE`, `UC-READ-ARCHITECTURE`, `TERM-ARCHITECTURE-VIEW`, `ACT-ARCHITECTURE-READER`, and `BC-ARCHITECTURE-KNOWLEDGE`. The standalone constraint reaches `BC-ARCHITECTURE-KNOWLEDGE`, `TERM-APPROVED-PRODUCT-DEFINITION`, and `TERM-ARCHITECTURE-ARTIFACT`. These neighbors remain unchanged because this change records evidence for existing requirements without changing product behavior.

## Product definition drift

The original matrix and protocol retain the accepted product targets and evidence boundaries. On 2026-12-17 the owner requested reviewing ArcShape's own architecture personally from technical and non-technical perspectives. Draft Product Change `CHG-OWNER-ARCHITECTURE-REVIEW` proposes replacing the six-reader gate in `QR-READER-COMPREHENSION`. Preparing this real architecture case is authorized; changing the accepted gate awaits product approval and explicit application. No human review result is claimed.

<!-- pdac-drift ids="QR-READER-COMPREHENSION" summary="Owner requests real-architecture dogfooding instead of six independent readers; CHG-OWNER-ARCHITECTURE-REVIEW remains draft." -->
