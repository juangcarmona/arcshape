<!-- pdac-scope: cited -->

# Proposal

## Why

Adopters need one short, replayable path from their current documentation to the delivered architecture tools. Release preparation must describe actual compatibility and evidence without letting an incomplete public feature enter the stable release line.

<!-- pdac:cite id="FR-ONBOARD-REPOSITORY" digest="sha256:ad28a7a6a80b8c334af9daa92a36c929b812c654611bebe10aac9b487072ef98" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

## What Changes

- Prepare one canonical short adopter route with linked detail: package update, capability update, upgrade dry-run/review/apply/recovery, intended validation policy, explicit citation review and Explorer inspection.
- Bring README/help/reference/examples/public product documentation into agreement with exact delivered flags, JSON/exit migrations, authority rules, provider matrix and publication/export limits.
- Prepare release notes, an evidence-linked compatibility/version rationale and an explicit eligible/ineligible candidate record. Replay the guide against the exact packed candidate, including recovery/conflict paths.
- Keep incomplete public features isolated from main until #142/#143 eligibility. Preserve current protected publishing approvals. If `.changeset/pre.json` exists, push-triggered release selection enters prerelease mode; this repository currently has no prerelease publish job and no `.changeset/pre.json` file. The manual `publish-current-stable` recovery dispatch explicitly selects stable mode. Neither condition changes the current candidate's ineligibility.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## Capabilities

### New Capabilities

None. This change prepares and verifies documentation/release evidence for existing accepted behavior; no new runtime behavior is introduced.

### Modified Capabilities

None. skip_specs is intentional for the documentation/qualification delivery work. Any discovered runtime mismatch is fixed under its owning feature change before replay, never by inventing a documentation-only contract.

## Impact

Owns #143 (A15) under epic129 R3. README, packages/cli/README, adopter/release guides, actual candidate help and Changesets/version rationale are in scope. Package/site publication, production deployment and real-adopter acceptance are outside this delivery. No speculative next version is assigned before evaluating actual compatible and breaking changes. No change to release approvals, automatic merge or publisher channels is proposed.

## Product authority

Implements CHG-ARCHITECTURE-ARTIFACTS accepted through merged #144 at c987797b1973194f4fce3f5abd6668d7e636e7a8. The whole 55-artifact model was read during epic analysis; public inspect/impact and full text were checked for each cited source. Documentation actors/journeys, architecture bounded context and domain-term neighbors retain their existing ownership and are not changed. No product-definition drift or direct baseline edits are proposed. Source admission permits isolated candidate integration, not release-line merge or stable eligibility.

## Named readiness

#130 actual contract/profile is admitted for early drafting. Final replay/readiness requires completed #76 guidance, #140 Explorer, #141 external compatibility and #142 qualification at exact candidate/packed bytes. Their plans, local source checks and synthetic studies are insufficient. Stable eligibility remains false while a required browser, platform, performance or actual six-reader row is missing/failed, unless an explicit accepted product-policy revision changes the requirement. Safari/WebKit is excluded by owner choice; Chromium and Firefox remain required.
