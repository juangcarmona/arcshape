---
id: FR-ARCHITECTURE-GRAPH
type: functional-requirement
title: Derive an Identified and Typed Architecture Graph
status: active
derived-from:
- UC-DEFINE-ARCHITECTURE-ARTIFACTS
- UC-TRACE-ARCHITECTURE-CHANGES
verification:
- scenario: Renaming a file preserves its graph identity and references.
- scenario: Composition cycles are diagnosed while a legitimate runtime call cycle remains representable.
- scenario: A connection endpoint and deployment target are checked against appropriate kinds.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must derive a deterministic graph from authored Markdown artifact metadata and explicit references. Stable identity is independent of filename, folder, diagram depiction and decomposition level. Editorial nesting, logical composition, connection endpoints, interface ownership and deployment assignment have distinct meanings. Each authored relationship has one canonical location and inverses are derived. Runtime sequences reuse declared interfaces or connections. Views select identities rather than duplicating definitions. Graph output includes source locations, scope and diagnostics and remains generated output; no separate graph authoring language is required.


The graph must support an explicitly generated disposable metadata/relation index and content-bound snapshots. Source inventory, configuration, contract/compiler version and source content determine freshness, including untracked or same-size/timestamp-preserved edits. Missing/corrupt derived data must not lose knowledge or be returned as current. Read-only virtual proposal overlays allow intentional identity replacement and removal without changing the current source model.

A descendant block may implement an ancestor-owned interface only through an explicit declared implementation relationship, validated against ownership and composition. Editorial nesting or composition alone does not grant interface ownership or implementation. Configured source discovery and exclusions are shared by graph, reader and export selection; unsupported output coverage is reported.

An intentional proposal replacement records the expected current identity and content digest; proposed removals also require expected-base content, while additions require target absence. Missing/stale bases and unexpected identity collisions prevent a clean result. Queries do not silently create or refresh guards. Source-stat metadata is an optimization with stated limits, not a universal proof of byte equality.

## Rationale

One source for identity and relationships supports validation, context selection, impact review and visual exploration consistently.
