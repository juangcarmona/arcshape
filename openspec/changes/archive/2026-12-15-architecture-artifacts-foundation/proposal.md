<!-- pdac-scope: cited -->
# Proposal

## Why

ArcShape needs one reusable, versioned contract for typed architecture artifacts and their relationships so that later templates, validation, graph, citation and reader work share the same semantics. This change materializes the accepted CHG-ARCHITECTURE-ARTIFACTS product intent for child issue #130; it does not implement downstream graph compilation or user-facing workflows.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BC-ARCHITECTURE-KNOWLEDGE" digest="sha256:015af3e739d6fa59acec0819c4ac8ad083499cf40924917787181addab7da073" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->

## What Changes

- Publish the canonical v1 metadata, namespace, optional project config, lifecycle, artifact-kind and typed-relationship registry under `docs/architecture` and package the matching machine-readable schema and reusable helpers with the CLI.
- Define the complete 19-kind vocabulary, endpoint/cardinality/ownership/inverse rules, and constraints for identity, local/product authority, standalone context and partial section coverage.
- Add deterministic conformance fixtures and tests for valid relationships, invalid IDs/endpoints/cycles, legacy and mixed documents, typed-file boundaries, explicit interface implementation, and unknown applicability.
- Preserve existing README metadata, narrative, ADR IDs and links. Required `arc42-section` mismatch and unsupported contract/status versions produce located actionable diagnostics.

## Capabilities

### New Capabilities

- `architecture-artifact-contract`: Versioned architecture artifact metadata, kinds, optional project configuration, lifecycle and typed relationship contract.

### Modified Capabilities

- None. This change introduces the first OpenSpec capability for the new contract; existing section guidance remains compatible.

## Impact

Affected areas are `docs/architecture/`, new `packages/cli/src/architecture-artifacts/` registry/schema/validation modules, packaged JSON schema, and CLI conformance tests/fixtures. No runtime dependency on ProductShape is introduced. The ProductShape impact review started from the five cited artifacts above and checked their direct and transitive structural neighbors; graph, citation, context-provider, validation, upgrade, Explorer, query-performance, CLI and reader consumers are intentionally left to their owning children (#132–#143, #76). Those impact results are structural reachability, not claims of semantic impact.
