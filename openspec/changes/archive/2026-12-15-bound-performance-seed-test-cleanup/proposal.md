---
pdac-scope: cited
---

# Bound Performance Seed Test Cleanup

## Why

Windows CI completes the seed assertions but times out in the test suite's default 10-second `afterAll` deadline while recursively removing the generated S/L fixture tree. The cleanup must still finish and remain awaited, with a bounded timeout suited to this large file inventory.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## What Changes

- Give the performance-seed test suite's recursive cleanup hook an explicit, bounded 120-second deadline.
- Keep both generated S/L profiles, all assertions, and actual recursive cleanup intact; make no changes to generator limits or performance targets.

## Capabilities

No product capabilities or behavior requirements change. This is test-harness cleanup only, so `.openspec.yaml` sets `skip_specs: true`.

## Impact

Only `tests/architecture-performance-seed.test.mjs` changes. The test validates fixture inputs for `QR-ARCHITECTURE-QUERY-LATENCY`; that requirement's connected use cases, terms, actors, bounded context, and business rule were checked and remain unchanged. The generator, manifests, product runtime, platform support, and final #142 qualification matrix are unaffected.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## Product definition drift

None. This change only allows the existing test cleanup to finish within a finite test-hook deadline.
