# Reviewable architecture evidence references

<!-- pdac-scope: cited -->

## Why

The accepted architecture context contract needs an optional path and reviewed raw-byte pin for selected code evidence. A01 has no canonical carrier yet; one shared addition avoids private metadata conventions in queries, graph consumers and qualification fixtures.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## What Changes

- Add optional strict common `evidence: [{path, digest?}]` metadata in the single registry/schema/conformance contract.
- Export a pure exact-byte SHA-256 helper distinct from architecture citation normalization, with real packed API compatibility checks.
- Integrate the already Luna-implemented and Sol-approved support revision `95652c0261841c090cdb67564a1118e475a0261d` as a completed bounded cycle. The unfinished parent `bounded-architecture-context` retains actual query and selected evidence-file I/O ownership.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `architecture-artifact-contract`: Optional strict evidence reference carrier and exact raw-byte evidence pins, without changing required metadata or existing kinds.

## Impact

Changes the registry, generated artifact schema/generator, public helper/exports, documentation, package tests and a CLI changeset. No file reads, evidence scanning, index/query commands, provider or pin refresh is introduced by this support slice.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### Product analysis and admission

Implements owner-approved/applied `CHG-ARCHITECTURE-ARTIFACTS` under epic #129/#133 R3. Reuses the complete 55-artifact model review at tree `fa65f755109b2e65995e2bf2a93aa14cffee98ed` and public inspect/impact evidence from the parent #133 proposal; no model bytes differ. Fresh public inspect/cite calls emitted this change's payloads. FR-ARCHITECTURE-CONTEXT, FR-ARCHITECTURE-ARTIFACTS and CON-STANDALONE-ARCHITECTURE are dependencies. Checked neighbors FR-ARCHITECTURE-GRAPH, QR-ARCHITECTURE-QUERY-LATENCY and UC-TRACE-ARCHITECTURE-CHANGES retain graph/query/impact ownership. BR-PRODUCT-DEFINITION-AUTHORITY remains unchanged; no product drift is found.

<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

Sol independently reviewed exact support source and its packed compatibility, schema/helper agreement and 256 binary/subarray probes. This change records its separate native integration/sync; it does not mark the remaining twelve parent query tasks complete or claim evidence-file freshness qualification.
