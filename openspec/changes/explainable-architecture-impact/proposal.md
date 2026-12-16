<!-- pdac-scope: cited -->

# Proposal

## Why

Engineers need to see why a declared architecture change reaches a scenario, decision, quality/risk concern or cited consumer, including relationships that existed before a deletion. A bounded structural report must expose its limits rather than imply semantic approval.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="UC-TRACE-ARCHITECTURE-CHANGES" digest="sha256:ffff09b0d51cc1f3181c816ad306f19f3981c86283bfc7f4e197cf426836fc7c" -->

## What Changes

- Add the existing CLI's `impact --id` with explicit direction, typed relation filtering, depth and text/JSON, sharing #133's bounded discovery/output conventions and #132's graph rather than creating another index.
- Compare an explicit Git revision to the actual working/proposed state, using stable identities to separate additions, content changes, moves, removals and changed edges. Preserve before-state incoming paths and citation consumers when targets disappear.
- Read historical configuration and source blobs from Git objects through a documented contract adapter without checkout, extraction, auto-fetch or historical-tool execution. Missing objects or unsupported historical scope remain unavailable.
- Apply #132's guarded virtual proposal/removal contract, keeping invalid/stale proposal diagnostics and useful bounded paths in one non-successful report. Preserve unknown/untyped architecture, consumer, provider and truncation coverage independently.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

## Capabilities

### New Capabilities

- `architecture-change-impact`: Bounded explainable structural reach and explicit working/proposed-versus-historical comparison with preserved before-state evidence.

### Modified Capabilities

None. Shared compiler/query/citation helpers may need a source-provider boundary, preserving their existing requirements and single authority.

## Impact

Owns #137 (A08) under epic #129 R3. Expected implementation areas are lazy CLI dispatch, graph traversal/report projection, a read-only bounded Git-object source adapter and focused history/proposal fixtures. No UI proposal overlay, promotion engine, semantic code-dependency graph or new authoring language is introduced.

## Product authority and analysis

Implements accepted CHG-ARCHITECTURE-ARTIFACTS, merged in #144 at c987797b1973194f4fce3f5abd6668d7e636e7a8. The whole 55-artifact model was read during epic analysis. Public inspect/impact and full source texts were checked for every artifact cited here. Actor, architecture bounded-context and domain-term neighbors were reviewed and left unchanged; #135 owns optional product projection and #136 owns verification policy. Product intent is not copied into an architecture-owned definition. No product drift/model edits are proposed.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## Named inputs and readiness

#132 graph855fc7313745b2342f496fb2cb5dd782fb27708c and full S/L producer e85c8a3c4ffcd9d32e461cf827a42e4c963d2cb0 are admitted. #133 runtime ef8efa1013fa92eeb4e2d8e8944f59765ade4448 is not yet admitted and is receiving additional assurance. #134 e2676801ba6598b78b8fb047018fe106687bedbc has four actual review blockers under correction; its report/state API is not admitted. Record both actual reviewed API revisions before impact implementation. #135 is required for complete optional-product paths without blocking standalone behavior. Source admission permits isolated candidate integration, not stable eligibility or release-line merge.
