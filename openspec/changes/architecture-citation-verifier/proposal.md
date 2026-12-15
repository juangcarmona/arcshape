# Architecture citation creation and verification

<!-- pdac-scope: cited -->

## Why

Architecture consumers need stable target identities and explicit reviewed-content pins so edits and moves can be assessed without silently accepting drift. This delivers the remaining A05/#134 behavior of owner-approved and natively applied `CHG-ARCHITECTURE-ARTIFACTS`, following epic #129 R3.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

## What Changes

- Publish and parse the independent `arcshape:cite` whole-artifact comment grammar, using the admitted `sha256-v1` byte contract without changing PDaC.
- Add read-only creation to stdout and verification over configured Markdown consumer roots, with stable-ID resolution, locations, navigation diagnostics and six explicit outcomes.
- Detect malformed/unsupported live markers, invalid target UTF-8 and self/cyclic pins. Preserve legal topology cycles and every source/consumer byte.
- Export a reusable parser/verifier contract for validation, impact and Explorer consumers. Create a single owned F-CITATIONS fixture with independent expected states.

<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

## Capabilities

### New Capabilities

- `architecture-citations`: Native comment grammar, readable creation, read-only consumer verification, statuses and pin-cycle diagnostics.

### Modified Capabilities

None. The existing `architecture-content-digest` four requirements remain unchanged; this change adds target validity and resolution around that admitted pure helper.

## Impact

Affected areas are `packages/cli/src/architecture-artifacts/citations/`, lazy CLI dispatch, packed public exports, public architecture documentation and F-CITATIONS tests. Use the existing `marked` lexer for actual Markdown comment tokens; no additional language, service or ProductShape dependency is introduced. Existing `validate` remains owned by #136 and consumes this API later.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### Product analysis and authority

The complete model was reviewed for the parent change; this worktree has the same 55-artifact model tree `fa65f755109b2e65995e2bf2a93aa14cffee98ed`. Fresh public `inspect`, `impact` and `cite` calls were run for FR-ARCHITECTURE-CITATIONS, UC-CITE-ARCHITECTURE, TERM-ARCHITECTURE-CITATION, FR-CLI-COMMANDS, CON-STANDALONE-ARCHITECTURE, BR-PRODUCT-DEFINITION-AUTHORITY and TERM-ARCHITECTURE-ARTIFACT before drafting. These are dependencies, not edits to canonical intent.

<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

Checked neighbors FR-ARCHITECTURE-VALIDATION, UC-VALIDATE-ARCHITECTURE, FR-ARCHITECTURE-IMPACT, FR-ARCHITECTURE-EXPLORER and UC-TRACE-ARCHITECTURE-CHANGES retain their separate owners (#136, #137, #139/#140); no validation mode, impact command or Explorer delivery is claimed here. The optional ProductShape adapter belongs to #135, not the native architecture namespace. No product-definition drift or additional owner decision was found.

### Start and completion admission

Planning uses admitted A01 registry/conformance and A05-DIGEST-CONTRACT. Resolver/CLI implementation must consume an actually Sol-admitted #132 ID/source/freshness revision; provisional working code is not admission. F-CORE compatibility is exercised against #131's single owned fixture after its review. These are specific implementation/integration gates, not a requirement to wait for unrelated whole-issue closure. All seven A05 acceptance criteria remain unrun until actual evidence exists.
