# Proposal

<!-- pdac-scope: cited -->

## Why

Every fresh CLI process compiles the project JSON Schema before discovering architecture sources. Five local fresh-process observations measured 141 ms median for the existing import/first-validation path versus 5 ms for AJV standalone code generated from the same schema; this is a bounded optimization opportunity, not a query SLO result.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## What Changes

- Extend the existing registry-backed schema generator to emit deterministic project-validator JavaScript and check it alongside the generated JSON schemas.
- Keep the public configuration wrapper, accepted values, diagnostics, additional rules, path guards and readonly operations unchanged; load the generated validator lazily instead of compiling AJV in every query process.
- Verify exact public result parity, generated-artifact freshness, actual packed availability and fresh-process startup observations. Preserve all final S/L qualification gates and package budgets.

## Capabilities

### New Capabilities

None. This is an internal implementation/tooling change under existing configuration and graph requirements.

### Modified Capabilities

None. `skip_specs: true` records that no spec-level behavior changes. The existing `architecture-artifact-contract` metadata/configuration/profile requirements and the in-flight graph/source-snapshot requirements remain controlling. No new or weakened requirement is proposed.

## Impact

Issue #132 within epic #129; accepted Product Change `CHG-ARCHITECTURE-ARTIFACTS`, merged #144 at `c987797b1973194f4fce3f5abd6668d7e636e7a8`. Touched product authority: `FR-ARCHITECTURE-ARTIFACTS`, `FR-ARCHITECTURE-GRAPH`, `QR-ARCHITECTURE-QUERY-LATENCY`. No product-definition edits or drift.

Affected implementation: `packages/cli/scripts/generate-architecture-artifact-schemas.mjs`, the project schema's generated JavaScript sibling, lazy project-validator loading in `architecture-artifacts/index.mjs`, focused conformance/startup tests and packed availability. No new dependency, service, document syntax, artifact-schema preload, cache format, filesystem freshness shortcut or CLI flag.

The 55-artifact accepted model and public impact neighbors were reviewed. `UC-DEFINE-ARCHITECTURE-ARTIFACTS`, `UC-TRACE-ARCHITECTURE-CHANGES`, `UC-VALIDATE-ARCHITECTURE`, `UC-EXPLORE-ARCHITECTURE`, `TERM-ARCHITECTURE-ARTIFACT`, `TERM-ARCHITECTURE-DOCUMENTATION`, `TERM-ARCHITECTURE-VIEW` and `CON-ARC42-FRAMEWORK` retain their existing behavior; they require no model/spec change for this internal validation optimization. Source correctness and full end-to-end performance remain separate acceptance obligations.
