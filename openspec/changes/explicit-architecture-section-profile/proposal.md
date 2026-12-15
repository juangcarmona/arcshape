# Proposal

<!-- pdac-scope: cited -->

## Why

The architecture contract currently has no producer-owned declaration of which arc42 sections a repository expects to cover. Add an optional profile so partial architecture scopes can be explicit while configurations without one retain the legacy complete expectation.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## What Changes

- Add an optional `section-profile` list of unique arc42 section codes to the existing project configuration contract and generated schema.
- Publish a pure helper that resolves legacy versus declared expectations and reports observed, missing and unlisted section membership without changing its inputs.
- Specify that the profile scopes expected coverage only. It does not configure discovery, require folders or typed units, or cause typed artifact membership to declare sections.
- Preserve discovered content outside a declared profile and report it as unlisted for downstream policy.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `architecture-artifact-contract`: define optional section profiles and expected-coverage semantics.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Impact

The owner-approved and applied `CHG-ARCHITECTURE-ARTIFACTS` Product Change supplies the product authority for this contract; merge acceptance is tracked separately by PR #144. This change owns only the carrier, public pure contract, schema, documentation and conformance. Validation policy and reader behavior remain with their downstream owners.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BC-ARCHITECTURE-KNOWLEDGE" digest="sha256:015af3e739d6fa59acec0819c4ac8ad083499cf40924917787181addab7da073" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-DOCUMENTATION" digest="sha256:3148ecba24f0d84c054d7860d68fff2c62b352ede2ce166a3405c7be088a7007" -->

Structural impact review covered the term, artifact capability, standalone constraint and their direct and transitive neighbors. The related validation, graph, context and reader requirements and their use cases remain owned by #132, #133, #136 and #139; they were checked and left out because this slice defines producer semantics without implementing consumers.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
