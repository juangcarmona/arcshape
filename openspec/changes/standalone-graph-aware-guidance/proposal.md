<!-- pdac-scope: cited -->

# Proposal

## Why

Installed architecture guidance still delegates authority to a prohibited external workflow and encourages broad ADR reading. Assistants need a complete local method that selects relevant metadata and evidence before proposing a change.

<!-- pdac:cite id="FR-ASSISTED-WORKFLOWS" digest="sha256:dec4833cbf02197877c50ac901357e2a9873069a2be6537f6bf484f1b80e775a" -->
<!-- pdac:cite id="FR-AGENT-CAPABILITY-DISTRIBUTION" digest="sha256:df30499fca2ce723bbccc3a1a8d590a5fc69b2f9532472b01c3accba8327dc04" -->

## What Changes

- Make canonical packaged ArcShape entries standalone, at most4KiB each, with an at-most2KiB routing overview and detailed task/family references loaded on demand.
- Teach discovery, decision context, selected evidence, impact, guarded proposals, validation, explicit semantic review, citation drift and safe upgrade/recovery; preserve existing sessions, section09 ADR history and diagram/sync responsibilities.
- Project the same sources through every registered provider using existing capability lifecycle operations, preserving custom files and keeping package/instruction/document migration separate.
- Explain unknown/unclassified/stale/omitted evidence stops and the untrusted-evidence boundary. Optional product bindings remain public/explicit and never become a prerequisite.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-ADR-WORKFLOWS" digest="sha256:6f479459643bc604dfd2e5b249581dd8e5ddf47b42794f68da65fb6a95579c74" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## Capabilities

### New Capabilities

- `graph-assisted-authoring`: Compact local task procedures for bounded architecture reasoning, proposal review and safe adoption assistance.

### Modified Capabilities

None. Existing agent-capability-distribution lifecycle/ownership and arc42-section-guidance content/routing contracts remain authoritative; this capability adds the end-to-end assisted procedure rather than another distribution system or reference catalog.

## Impact

Owns #76 (A10) under epic129 R3. Expected canonical files are packages/cli/assets/capabilities/skills/*, local references and existing capability/package fixture tests. No retired Toolkit content may be installed, loaded, copied, renamed or restored; do not inspect that source to rewrite it. Generated provider installs are outputs only. No bespoke LLM API or token-savings benchmark is added.

## Product authority

Implements CHG-ARCHITECTURE-ARTIFACTS accepted through merged #144 at c987797b1973194f4fce3f5abd6668d7e636e7a8. The whole 55-artifact model was read during epic analysis; public inspect/impact and full text were checked for each cited source. Documentation actors/journeys, architecture bounded context and domain-term neighbors retain their existing ownership and are not changed. No product-definition drift or direct baseline edits are proposed. Source admission permits isolated candidate integration, not release-line merge or stable eligibility.

## Named readiness

#131 templates3ff8fc7, #133 actual queries6ee12e3 and #134 report/CLI6dd89e7 are Sol-admitted. #136 validation and #138 upgrade runtime contracts remain start inputs; their reviewed plans do not establish implementation. #135 public provider is a completion input. Any instructions for pending commands stay explicitly proposed until the actual producer is admitted; full implementation/replay waits for the required runtime APIs.
