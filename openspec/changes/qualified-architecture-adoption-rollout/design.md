<!-- pdac-scope: cited -->

# Design

## Context

The candidate is intentionally isolated from main under docs/delivery/epic-129/release-isolation.md. Existing `publish.yml` has protected stable publication and a manual stable recovery path. When `.changeset/pre.json` exists, push-triggered release selection chooses prerelease mode, but this workflow has no prerelease publish job; the manual recovery operation explicitly selects stable. No `.changeset/pre.json` exists in the current repository snapshot. This change documents and replays adoption/release evidence; it does not modify release protections or create a new publishing channel.

## Decisions

### One canonical adopter route with linked detail

Create a concise package-shipped adoption guide and link it from README, CLI reference/help and release notes. The short route names package update, capability update and architecture migration as separate operations; detailed supported flags, JSON/exit compatibility, recovery and target limitations live in linked granular references. Initial drafts explicitly label pending surfaces. At completion every command uses actual delivered help and replayed output; no speculative hashes, markers or version numbers are presented as tested.

<!-- pdac:cite id="FR-ONBOARD-REPOSITORY" digest="sha256:ad28a7a6a80b8c334af9daa92a36c929b812c654611bebe10aac9b487072ef98" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

### Candidate support and compatibility table

Record the actual package and contract/schema versions, Node and qualified provider versions, native digest compatibility, legacy/mixed/partial profiles, strict/compat validation, explicit provider behavior, full folder versus snapshot capabilities, file/static non-root paths, exports and recovery limits. Safari/WebKit is excluded; Chromium and Firefox are required. Separate committed adopter configuration from ignored disposable cache/output/checkpoints according to the actual implemented owners. Explain guarded proposal incorporation and immediate base revalidation. ProductShape remains optional and content signatures never imply approval or correctness.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

### Replay exact packed bytes and actual conflicts

Build the candidate tarball and record its SHA-256, source commit/tree, Node/environment, commands, actual exits and relevant outputs. Use a temporary standalone and dirty legacy fixture; replay the canonical guide, not a separately invented happy path. Exercise missing/stale index behavior, bounded decision/impact context, proposal guards, compatible/strict validation, reviewed native pins, upgrade dry-run/selected apply/idempotence/rollback/crash recovery/conflicts and Explorer inspection. Reuse #142's exact qualification artifacts while performing this guide replay; do not duplicate or quietly relax that protocol. Product-enabled replay uses the qualified public adapter and configured baseline.

### Evidence and eligibility record

Maintain a non-personal candidate eligibility table tied to immutable source/packed evidence. For each required platform/browser/performance/safety/upgrade/provider/reader row, record passed, failed or not-run and its evidence path/environment. Stable eligibility is false if any required row is missing/failed, including the actual six-reader study. An explicit accepted product-policy revision is the only alternative to the accepted requirement; neither a reviewer nor a source-only green check can waive it. Store non-identifying study aggregates; do not upload recordings/participant data to agents. Missing human results remain missing.

Incomplete public features stay isolated on the candidate branch outside the release line before eligibility, as currently implemented. This delivery does not retrofit an unreviewed workflow gate or claim an automated attestation of human identity. Existing protected approvals remain final publication controls. If partial shipment is proposed, obtain an explicit accepted scope/eligibility change and demonstrate actual isolation before any release-line merge; no implicit prerelease route exists.

<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

### Version rationale and no publication

Evaluate actual delivered compatibility changes, including public exports, default lifecycle, JSON/exit/flag migrations and supported legacy behavior against the existing0.4.0 baseline and package release policy. Prepare the appropriate Changesets/version rationale from those facts without assigning a speculative release number during planning. Preserve existing pending changesets and Version Packages ownership. Release notes link exact successful and blocked evidence. Preparing a tarball, green CI, an eligible record, a version commit and publication are distinct; this change does not publish npm/site, merge a version PR or claim real-adopter acceptance.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-AGENT-CAPABILITY-DISTRIBUTION" digest="sha256:df30499fca2ce723bbccc3a1a8d590a5fc69b2f9532472b01c3accba8327dc04" -->

## Acceptance mapping

| A15 criterion | Evidence                                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------- |
| AC1           | Exact packed standalone/legacy guide replay with actual flags, markers, exits and conflicts.                      |
| AC2           | Boundary audit of provider/dependency/signature/authority and mode support against actual source.                 |
| AC3           | Evidence-linked version rationale and explicit passed/failed/not-run candidate rows.                              |
| AC4           | Documented interruption/stale/conflicted-plan recovery replay preserves user content.                             |
| AC5           | Short canonical optional-product route and standalone route reach actual tools and Explorer without full preload. |
| AC6           | Timing/environment/browser/human claims match actual #142 artifacts; no automatic approval claim.                 |
| AC7           | Missing required row yields ineligible; pre.json freeze/manual stable behavior and isolation remain explicit.     |

## Delivery sequence and risks

Early drafting may use admitted #130. Final support, replay and readiness require completed #76/#140/#141/#142 at the actual candidate. A mismatch belongs to its owning runtime change and must be fixed there before replay; prose cannot manufacture success. Check links and package contents, actual help and all documented paths. The current scope is documentation/qualification delivery (skip_specs), not a new runtime or publisher design. Publication and human sessions remain external real actions with their existing controls.
