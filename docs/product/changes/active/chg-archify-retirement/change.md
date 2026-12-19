---
id: CHG-ARCHIFY-RETIREMENT
type: product-change
title: Provide a formal architecture knowledge browser and retire Archify
status: proposed
base-revision: '92ca26a95d2aca4c8cbef02ede3d82f9e1833e00'
operations:
  add: []
  modify:
    - FR-INTERACTIVE-DIAGRAMS
    - FR-ARCHITECTURE-EXPLORER
    - FR-READER-VIEW
    - FR-ASSISTED-WORKFLOWS
    - FR-CLI-COMMANDS
    - UC-CREATE-ARCHITECTURE-DIAGRAMS
    - FR-C4-DIAGRAM-WORKFLOWS
  remove: []
---

## Problem

The accepted definition mandates Archify-native diagram bundles, while the owner explicitly requires removing Archify and improving architectural usefulness and notation rigor. The opportunity is an architecture knowledge browser: duplicated renderer-owned models and on-canvas knowledge obscure that task.

## Intended Product Outcome

ArcShape provides an architecture knowledge browser integrated with arc42 documentation. It preserves the canonical Markdown model, semantic graph, existing contracts, queries, navigation, citations and adopter workflows. Formal views are projections of that knowledge. Explicit supported UML notation remains distinct from C4 abstraction and editorial organization. Archify is retired as executable renderer, authoring dependency and packaged runtime. Mermaid remains supported without becoming a mandatory replacement language.

## Rationale

The owner explicitly reaffirmed removal on 2026-12-18. Useful diagrams expose identities, source knowledge, semantic relationships and scope with readable notation and direct navigation. Existing adopter documentation requires a deliberate, source-preserving transition, not silent rendering loss.

## Affected Product Areas

Knowledge browsing, diagram authoring and reading, supported notation, deterministic generation/validation, provider-neutral guidance and compatibility with existing publication sources. Stable identities, standalone operation, optional ProductShape, citations/signatures, guarded upgrade and authority rules retain their meanings.

## Open Questions

None. This proposed outcome fixes removal and source-preserving compatibility; specific supported notation subsets and phased migration are delivery choices subject to explicit diagnostics and the owner's screenshot checkpoint.

## Product Acceptance

The seven future-state artifacts express the architecture browser and no longer mandate Archify. They require explicit supported notation, canonical identity reuse, mixed documentation/diagram reading, standalone static/interactive output and truthful compatibility/migration outcomes. They do not claim universal UML support or complete conversion of unsupported sources. The product baseline is unchanged until human product review and explicit approved apply.

## Out of Scope

Implementation, delivery status, verification, release, deployment and automatic source migration. This Product Change does not approve any design or declare the first section pilot accepted.
