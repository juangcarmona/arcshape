<!-- pdac-scope: cited -->

# Tasks

<!-- Narrow admission: #130 commit 859e07f42aa31c65aeaed2243fcfd6dcddcfac75 supplies vocabulary/unit/namespace only. Its schemas and conformance helpers remain outside this slice. -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

## 1. Digest helper and conformance vectors

- [x] 1.1 Implement the pure byte normalizer and `sha256-v1` helper at `packages/cli/src/architecture-artifacts/citations/digest-v1.mjs`; verify the resulting marker namespace and that input bytes are not mutated.
- [x] 1.2 Add fixture-driven tests for the exact LF, CRLF, lone-CR, Unicode NFC/NFD, BOM, trailing-whitespace, and included-marker byte vectors in `design.md`; verify each expected `sha256-v1` result and public PDaC digest payload parity.
- [x] 1.3 Document the pure helper API, normalization rule, namespace separation, and that strict UTF-8 target validation is deferred to the later resolver; verify examples and listed vector digests against the implemented helper.

## 2. Bounded slice verification

- [x] 2.1 Run the focused digest tests and applicable CLI package checks; verify the standalone helper has no ProductShape runtime import and never decodes or re-encodes input bytes.
- [ ] 2.2 Sync only the implemented digest-helper requirement to the main `architecture-content-digest` spec and validate the resulting OpenSpec change after implementation review; verify deferred parser, resolver, CLI, self/cycle-diagnostic, and full citation-state requirements remain assigned to later #134 work.
