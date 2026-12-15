---
pdac-scope: cited
---

# Proposal

## Why

The F-CORE example set currently contains a proposed ADR but no current or superseded decision, so it cannot exercise the accepted reader-comprehension task of distinguishing those states. Add explicitly synthetic decision-state examples so the fixture can test navigation and labels without asserting real approval or runtime conformance.
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

## What Changes

- Preserve the existing proposed `ADR-0001`; add synthetic superseded `ADR-0000` and current `ADR-0002`, with an explicit acyclic supersession link and ordinary Markdown navigation among related quality, risk, interface, and block artifacts.
- Expand the F-CORE expected identity/authored-edge manifest and semantic tests to cover the added states and links while retaining the original 23 artifact identities and all 19 artifact kinds.
- Keep these files as qualification fixtures only. They do not attest real human approval, production decisions, deployed behavior, or runtime conformance; existing reader support for every typed supporting file is not claimed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This fixture-only change does not alter product or system behavior; `skip_specs: true` is set in the native change metadata.

## Impact

The change is limited to the packaged F-CORE architecture template, its expected graph manifest, and fixture validation tests. The product anchors are `QR-READER-COMPREHENSION` and `FR-ARCHITECTURE-ARTIFACTS`; their direct and transitive impact neighborhoods were inspected. The architecture reader, architecture artifact behavior, and their related use cases and terms are left unchanged.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Product definition drift

None. The change adds examples and tests, without changing any product requirement or claiming that existing reader tooling can yet consume all typed artifact metadata.
