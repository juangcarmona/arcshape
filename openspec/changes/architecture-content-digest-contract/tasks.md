<!-- pdac-scope: cited -->

# Tasks

<!-- Implementation remains gated on root admitting the actual committed and reviewed #130 architecture-artifact registry contract revision. Do not mark planning or approval as implementation evidence. -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

## 1. Digest helper and conformance vectors

- [ ] 1.1 After root admits the actual #130 registry contract revision, implement the pure byte normalizer and `sha256-v1` helper at `packages/cli/src/architecture-artifacts/citations/digest-v1.mjs`; verify the resulting marker namespace and that input bytes are not mutated.
- [ ] 1.2 Add fixture-driven tests for the exact LF, CRLF, lone-CR, Unicode NFC/NFD, BOM, trailing-whitespace, and included-marker byte vectors in `design.md`; verify each expected `sha256-v1` result and public PDaC digest payload parity.
- [ ] 1.3 Document the pure helper API, normalization rule, namespace separation, and strict-UTF-8 caller boundary; verify examples and listed vector digests against the implemented helper.

## 2. Bounded slice verification

- [ ] 2.1 Run the focused digest tests and applicable CLI package checks; verify the standalone helper has no ProductShape runtime import and that invalid UTF-8 target bytes are handled by the separate strict-validation boundary rather than a text-reencoding shortcut.
- [ ] 2.2 Sync only the implemented digest-helper requirement to the main `architecture-content-digest` spec and validate the resulting OpenSpec change; verify deferred parser, resolver, CLI, self/cycle-diagnostic, and full citation-state requirements remain assigned to later #134 work.
