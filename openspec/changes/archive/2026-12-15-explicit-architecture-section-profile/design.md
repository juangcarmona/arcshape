# Design

<!-- pdac-scope: cited -->

## Context

See proposal.md for the motivation and specs/architecture-artifact-contract/spec.md for the observable behavior. The project configuration schema is generated from the architecture-artifact registry; the public contract and package smoke checks already use `packages/cli/src/architecture-artifacts/index.mjs` as their entry point.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Goals / Non-Goals

**Goals:** Add one optional profile carrier and one public pure coverage helper, with the registry remaining the source for section codes and schema constraints.

**Non-Goals:** Implement diagnostics or severity for missing/unlisted coverage; change file discovery, canonical section path matching, reader publication, product-provider behavior, artifact identity or the twelve-section arc42 guidance.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Decisions

- Add `section-profile` as an optional top-level project-config list, sourced from one registry constant and generated into the existing project schema. Items are unique section codes from the existing `ARC42_SECTIONS` registry; a present list cannot be empty.
- Export `sectionCoverageFor(config, observedSections)` from the existing architecture-artifacts entry point. It returns `profileSource` (`legacy-default` or `declared`), canonical-order `expectedSections`, unique canonical-order `observedSections`, `missingSections`, and `unlistedSections`. It returns fresh arrays, does not mutate either input, and rejects malformed profile or observation values instead of treating invalid values as valid coverage.
- With no profile, expected sections are all twelve for legacy compatibility. A declared profile is only the expected set; it does not gate discovery, create directories, or require actual content. Observations outside it stay visible in `unlistedSections`, never auto-join the expected set.
- The helper receives observed membership from its caller. A typed artifact's `arc42-section` remains membership metadata, not a declaration of a new section; existing canonical containing-section checks remain authoritative where a containing section is known. Missing and unlisted results are data for downstream policy, not diagnostics from this producer slice.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Risks / Trade-offs

- A complete legacy expectation can report missing sections for an adopter that previously had no profile. The helper exposes this expectation without assigning severity; #136 owns validation policy.
- A producer profile cannot prove content quality or completeness. The helper reports only set membership supplied by its caller.

## Migration Plan

No migration is required. Existing configuration remains valid and receives the legacy expectation. Adopters opt into partial expected coverage by adding `section-profile` with the section codes they intend to cover.
