---
id: FR-ARCHITECTURE-CITATIONS
type: functional-requirement
title: Create and Verify Architecture Citations with Content Signatures
status: active
derived-from:
- UC-CITE-ARCHITECTURE
- UC-VALIDATE-ARCHITECTURE
verification:
- scenario: A body or relevant metadata change makes a consumer citation stale.
- scenario: A file move preserving identity remains resolvable.
- scenario: Unsupported digest versions and an unavailable product provider cannot be reported as verified.
- scenario: Verification leaves consumer signatures unchanged.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
- TERM-ARCHITECTURE-CITATION
---

## Requirement

ArcShape must provide its own explicit architecture citation contract, creation and verification. A citation records stable target identity and a versioned, reproducible content signature. Whole-artifact content is the initial review unit. The signature normalization rules, hash algorithm, namespace, parsing rules and compatibility policy must be published with reproducible fixtures. Architecture citations must not alter or impersonate the PDaC citation grammar. Verification distinguishes current, stale, missing, malformed, unsupported and unavailable results, and never silently repins a citation. Configured consumer roots may include specifications, plans and other Markdown outside the architecture tree. Signatures detect content drift and do not certify approval or semantic validity.

The proposed first architecture digest version reuses the public PDaC byte normalization: replace CRLF and lone CR bytes with LF, preserve all other bytes including a leading BOM, then compute SHA-256. The architecture marker retains its own versioned namespace; equal inputs have equal digest payloads under the public conformance vectors. Invalid target UTF-8 is separately diagnosed and cannot be reported current. No PDaC grammar or hash behavior is changed.

Typed relationships and reviewed content pins express different facts; a pin is not mandatory for every edge. Whole-file changes, including metadata or marker edits, remain conservative drift. A marker-only explanation cannot make a stale citation current. Self/cyclic pinned citations have explicit diagnostics, independently of legal runtime call cycles.

## Rationale

Traceable dependencies need both a stable address and evidence of the content previously reviewed.
