# Evidence reference support design

<!-- pdac-scope: cited -->

## Context

The reviewed parent #133 tasks 1.1–1.3 added canonical evidence support at source `95652c0261841c090cdb67564a1118e475a0261d`. This bounded integration records and syncs that support independently while the query/selected-file I/O change remains unfinished. Reuse its exact source diff excluding only its parent tasks-progress hunk; no implementation redesign is introduced.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

## Goals / Non-Goals

**Goals:** One strict optional metadata carrier, reproducible exact-byte hashing, source-located schema/helper diagnostics and preserved packed API compatibility.

**Non-Goals:** Evidence file access, freshness checks, code indexing, query commands, approval receipts or automatic pin updates.

## Decisions

- The shared registry owns `evidence` and its strict array entries. Each entry has a nonempty repository-relative path, optional lowercase `sha256:<64 hex>` digest and no unknown fields. Generated schema and helper agree on lexical cross-platform path safety, malformed values and nested diagnostic fields. Existing required fields, kinds and identities are unchanged. Path metadata validation is separate from future filesystem containment checks.
- `digestEvidenceBytes` uses SHA-256 over the exact supplied Uint8Array view, including Buffer. It does not mutate, decode or normalize. Reusing the architecture citation normalizer would conceal CRLF/BOM evidence changes, so it remains a separate pure helper.
- Main and dedicated public aliases are exported through one exports object. Actual packed consumer calls exercise prior conformance/digest/schema/legacy aliases and the new evidence helper with ProductShape absent. A minor changeset describes the additive feature.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Risks / Trade-offs

- Lexically valid metadata can point to an unsafe or changed file → later selected-file queries must guard real paths and actual bytes before any freshness claim; this support API does not claim that behavior.
- A valid digest string can be mistaken for reviewed truth → it is an authored pin, without identifying or fabricating an approver. An absent digest remains unverified.

## Migration Plan

Optional additive metadata; existing artifacts remain valid without it. Preserve all prior aliases and accepted digest behavior. The parent query change consumes this admitted support rather than owning a second registry schema or independently editable requirement.
