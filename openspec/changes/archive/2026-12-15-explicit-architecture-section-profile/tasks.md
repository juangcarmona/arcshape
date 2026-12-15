# Tasks

<!-- pdac-scope: cited -->

## 1. Carrier and public helper

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

- [x] 1.1 Add the optional non-empty unique section-profile field to the single registry source and generated project schema; verify generated schemas match and invalid profiles fail config validation.
- [x] 1.2 Implement and export the pure section coverage helper; verify legacy all-12 expectation, canonical declared order, partial profiles, missing/unlisted sets, malformed values and unchanged inputs.

## 2. Contract and conformance evidence

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

- [x] 2.1 Add conformance examples for omitted and declared profiles, invalid declarations, typed membership outside profile, and absent section folders; verify each example against the public contract without changing the existing artifact registry.
- [x] 2.2 Document profile semantics and limits in the canonical architecture contract and the ADDED OpenSpec requirement; verify all five existing contract requirements and Purpose remain intact.

## 3. Package and citation integration

<!-- pdac:cite id="BC-ARCHITECTURE-KNOWLEDGE" digest="sha256:015af3e739d6fa59acec0819c4ac8ad083499cf40924917787181addab7da073" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->

- [x] 3.1 Verify the helper is reachable from the packaged public entry point and run focused architecture-artifact, package-smoke and schema-generation checks.
- [x] 3.2 Run `npx prodshape citations verify --provider openspec`; fix stale, unresolved or unclassified current documents, then review the source diff and confirm no validator or reader policy was added.
