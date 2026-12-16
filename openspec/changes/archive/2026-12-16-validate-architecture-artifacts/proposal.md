# Proposal

## Why

`arcshape validate` currently checks the legacy section layout and optionally local links or ProductShape citations. It cannot validate the shared typed graph and native citations, and a stale ProductShape citation can still be labeled `verified` because the provider exits zero.

<!-- pdac-scope: cited -->
<!-- pdac:cite id="UC-VALIDATE-ARCHITECTURE" digest="sha256:222be6b568529cfe9288598e20d04ecd3a82acd0811cb5bc721c456fa021604d" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

## What Changes

- Extend the existing validator with typed graph, native citation, coverage, and read-only proposal checks through the admitted shared compiler and resolvers.
- Publish the exact compatibility/strict check matrix for `--links` and `--citations`, preserving legacy output fields and adding the `arcshape/validation-v1` JSON contract.
- Distinguish stale, skipped, unavailable, invalid, and current citation results; strict mode fails required non-current results without implicitly invoking ProductShape.
- Preserve useful legacy narrative and partial section layouts; typed violations fail in either mode, while strict does not require every Markdown file to be typed.
- Add fixtures for compatibility, strict policy, read-only proposal guards, and false-green boundaries.

## Capabilities

### New Capabilities

- `architecture-validation`: Validate typed architecture knowledge, citations, declared coverage, and proposed architecture overlays under explicit compatibility and strict policies.

### Modified Capabilities

None.

## Impact

This implements the validation behavior in owner-approved/applied `CHG-ARCHITECTURE-ARTIFACTS`. The directly relevant product artifacts are `UC-VALIDATE-ARCHITECTURE`, `FR-ARCHITECTURE-VALIDATION`, `FR-ARCHITECTURE-CITATIONS`, and `FR-CLI-COMMANDS`, cited above. Impact reports were checked for those artifacts. Their actor, authority, standalone, bounded-context, query-latency, and architecture-term neighbors were reviewed and left out because this change does not alter those contracts. ProductShape's model remains untouched.

Affected code includes `packages/cli/src/bin/validate.mjs`, the existing link and ProductShape adapters, the shared graph/citation APIs admitted by #132 and #134, and their CLI tests and user documentation. #135's optional provider mapping is consumed for integrated ProductShape verification; it is not required for the standalone core path.

### Named profile input

The #130 explicit profile producer `51855db4dac65d46d5ed6eef10b09364f146ab5d` is now admitted and present on this branch, with native synchronization/archive provenance `e3d608aad32417b7f11e9297dac414c8bc0bbef0`. Optional top-level `section-profile` and public `sectionCoverageFor(config, observedSections)` are the single carrier/helper; absence means all twelve sections. The #134 report source `6dd89e726939efda2ca64f07debbca608b6c6d63` is now admitted and present. The #135 runtime review and shared virtual-state citation seam remain named integration prerequisites; see the design checkpoint.
