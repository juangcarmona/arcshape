# Proposal

<!-- pdac-scope: cited -->

## Why

Engineers and assistants need to find architecture from concise metadata, retrieve the relevant detail and see what remains unknown before changing a design. The approved product scope already calls for bounded context; the current CLI has no native artifact discovery/context command family.

## What Changes

- Add `artifacts list`, `artifacts show <id>`, `graph`, and `context --id <id>` with text/JSON output, explicit relation filters/direction/depth, total UTF-8 byte bounds and snapshot-bound continuation.
- Complete #133 A04-VIEW-CONTEXT using optional `--view <id>` on graph/context. Reuse authored membership and existing profiles, expose inclusion provenance and prevent traversal through unrelated views. Graph is metadata-first; context deliberately reads selected bodies. No schema, renderer or product-model change.
- Add the decision-purpose profile over declared applicability, decisions and ancestry, reporting unknown legacy coverage and omitted/stale/unverified evidence honestly.
- Consume the admitted optional canonical `evidence` carrier and raw-byte helper from the completed `architecture-evidence-references` support cycle; actual selected-file I/O remains part of these queries.
- Keep native queries read only, model-independent and standalone. Product-provider expansion is a separate explicit opt-in integration owned by #135.

## Capabilities

### New Capabilities

- `architecture-context-queries`: metadata discovery, selected detail, bounded graph/context results, decision coverage and source-consistent continuation.

### Modified Capabilities

None. The additive artifact-contract evidence requirements are now owned and synced by `architecture-evidence-references`; this change consumes that support.

## Impact

This implements A04/#133 under owner-approved/applied `CHG-ARCHITECTURE-ARTIFACTS`, R3 and the existing architecture-authority boundary. The unchanged product tree is `fa65f755109b2e65995e2bf2a93aa14cffee98ed`, already reviewed as a whole; focused canonical requirements were reread and public ProductShape impact expansion was repeated before drafting.

Affected artifacts: FR-ARCHITECTURE-CONTEXT, FR-CLI-COMMANDS and QR-ARCHITECTURE-QUERY-LATENCY own retrieval, commands and measured budgets. UC-TRACE-ARCHITECTURE-CHANGES, TERM-ARCHITECTURE-ARTIFACT, FR-ARCHITECTURE-ARTIFACTS and FR-ARCHITECTURE-GRAPH ground the journey, unit, additive carrier and consumed graph. CON-STANDALONE-ARCHITECTURE and BR-PRODUCT-DEFINITION-AUTHORITY constrain optional integration.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="UC-TRACE-ARCHITECTURE-CHANGES" digest="sha256:ffff09b0d51cc1f3181c816ad306f19f3981c86283bfc7f4e197cf426836fc7c" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

Checked neighbors left to their owners: FR-ARCHITECTURE-CITATIONS/#134, FR-ARCHITECTURE-IMPACT/#137, FR-ARCHITECTURE-VALIDATION/#136, FR-ARCHITECTURE-UPGRADE/#138, FR-ARCHITECTURE-EXPLORER/#139/#140, FR-PRODUCT-DEFINITION-LINKS/#135 and FR-ASSISTED-WORKFLOWS/#76. Existing diagram, onboarding, ADR-authoring, publishing and sync use cases and actor/domain definitions are unchanged. This change consumes their canonical identities instead of redefining those behaviors.

The evidence-carrier support source `95652c` was Sol-approved, integrated without runtime changes at `3d9e5cd`, and synced/archived by `architecture-evidence-references` at `79ad255`. Historical tasks 1.1–1.3 are complete; the remaining twelve query tasks still require their actual inputs. Core query implementation requires actual reviewed #132 graph/source/freshness APIs. #142 A14-PERF-SEED gates real S/L measurements, not unrelated core work. #131 supplies the single canonical F-CORE journey fixture; provider implementation remains non-gating collaboration. Native graph draft APIs are provisional until reviewed.

Product definition drift: none identified. This adds the evidence carrier needed to implement already accepted context/evidence semantics; no new product authority or approval policy is introduced. Required named input revisions and executed acceptance evidence remain distinct from planning completion.
