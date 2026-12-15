<!-- pdac-scope: cited -->
# Tasks

## 1. Canonical contract and schema

- [x] 1.1 Author `docs/architecture/08-crosscutting-concepts/artifact-contract.md` with the 19-kind field registry, optional project config/namespace/lifecycle policy, relation matrix, inverse rules, legacy compatibility, attribution and source/license notes; verify all A01 contract decisions are explicit and cross-linked from the architecture index.
- [x] 1.2 Add versioned project-config and artifact JSON Schemas plus package export paths; verify valid and invalid schema fixtures against the schemas.
- [x] 1.3 Add and export registry, parser and conformance helpers for artifact markdown, relations and project configuration; verify public API behavior with unit tests and malformed-input cases.

## 2. Conformance fixtures and evidence

- [x] 2.1 Add valid graph-envelope and mixed legacy/typed fixtures covering a block reused in structure/runtime/deployment, local context, product namespace collision and omitted sections; verify expected identities and authored/derived relationships.
- [x] 2.2 Add invalid fixtures for duplicate IDs, wrong relation endpoints, composition and supersession cycles, required-section mismatch, unsupported versions/status, implicit interface implementation, mixed wildcard ADR scope and unknown applicability; verify diagnostic code, file and field for each.
- [x] 2.3 Add valid call-cycle and explicit descendant-interface fixtures; verify runtime cycles are accepted and only declared interface implementation is accepted.
- [x] 2.4 Review README metadata, nested block README, body examples, ADR IDs and links against compatibility fixtures; run relevant test suite and formatting/lint checks.

## 3. Citation freshness

- [x] 3.1 Refresh this change's OpenSpec citations after final planning text changes; verify with `prodshape citations verify --provider openspec` and confirm each changed document is classified and current.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BC-ARCHITECTURE-KNOWLEDGE" digest="sha256:015af3e739d6fa59acec0819c4ac8ad083499cf40924917787181addab7da073" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->
