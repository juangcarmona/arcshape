<!-- pdac-scope: cited -->

# Proposal

## Why

Architecture validation and the reader currently interpret section-oriented Markdown independently, so typed identity, relationships, and source coverage cannot yet serve as one reliable basis for discovery and review. This change delivers the shared graph, disposable index, freshness lifecycle, and guarded read-only proposal overlay already defined in the applied `CHG-ARCHITECTURE-ARTIFACTS` Product Change.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## What Changes

- Discover configured architecture sources once and expose the same classified inventory to graph compilation and reader/export selection, preserving untyped narrative and reporting unsupported typed output.
- Compile deterministic, scoped graph snapshots with stable identities, authored and derived relations, locations, lifecycle, diagnostics, and global rules. Complete the documented endpoint `connections` inverses and preserve declared `product-ref` bindings as qualified external edges in that same projection.
- Add explicit disposable index creation/checking and content-bound freshness; read-only callers rebuild in memory or fail without writing managed state.
- Write the existing version-2 cache envelope as compact JSON plus its final newline to reduce disposable cache bytes without changing its schema or graph/query output.
- Reduce repeated post-read directory observations only inside the private native-current CLI inventory, retaining full per-file pre-read containment and descriptor binding, final immutable-lineage confirmation, complete byte hashing and whole-path fallback. Public readers and product policy remain unchanged.
- Add complete-file virtual proposal replacements, additions, and removals guarded by admitted digest contracts and expected base content; keep current and proposed graphs distinct.
- Preserve existing `loadDocs` behavior for legacy section documents while allowing typed supporting artifacts to carry section membership.
- Keep query presentation, output budgets, pagination, and cursors in #133; keep signature implementation and verification in #134.

## Capabilities

### New Capabilities

- `architecture-graph-index`: Shared source inventory, deterministic graph snapshots, disposable index/freshness management, and guarded virtual proposal overlays.

### Modified Capabilities

None. No existing OpenSpec capability describes the architecture artifact graph or index. This proposal introduces only behavior already present in the applied product requirement cited above.

## Impact

Expected code areas are `packages/cli/src/arc42-site/loadDocs.mjs`, new graph/index modules under `packages/cli/src/`, the CLI command dispatcher, and focused unit/fixture coverage. The current dispatcher eagerly imports handlers; graph/query command startup will need a reviewed import boundary so fresh cached lookup can avoid publication/browser dependencies. No new runtime service or mandatory ProductShape dependency is introduced.

Core inventory and graph compilation start when the #130 registry/graph-envelope contract is admitted with its exact revision and evidence. The #134 A05-DIGEST-CONTRACT is required only before guarded proposal-overlay work; its pure digest helper is sufficient for that slice, while its full verifier remains outside this change. The #142 A14-PERF-SEED is required only for the S/L measurement and qualification task. These narrower gates do not serialize unrelated core work, and an issue's open/closed state alone is not admission evidence.

### Product definition impact review

This change implements `FR-ARCHITECTURE-GRAPH` from the applied `CHG-ARCHITECTURE-ARTIFACTS` Product Change. `prodshape impact FR-ARCHITECTURE-GRAPH` reported four direct neighbors—`TERM-ARCHITECTURE-ARTIFACT`, `TERM-ARCHITECTURE-DOCUMENTATION`, `UC-DEFINE-ARCHITECTURE-ARTIFACTS`, and `UC-TRACE-ARCHITECTURE-CHANGES`—and thirteen transitive neighbors: `ACT-AI-ASSISTANT`, `ACT-REPOSITORY-MAINTAINER`, `BC-ARCHITECTURE-KNOWLEDGE`, `BR-PRODUCT-DEFINITION-AUTHORITY`, `TERM-APPROVED-PRODUCT-DEFINITION`, `UC-CREATE-ADRS`, `UC-CREATE-ARCHITECTURE-DIAGRAMS`, `UC-CREATE-ARCHITECTURE-DOCS`, `UC-CREATE-C4-DIAGRAMS`, `UC-LINK-PRODUCT-DEFINITION`, `UC-MAINTAIN-ARCHITECTURE-DOCS`, `UC-REVERSE-ENGINEER-ARCHITECTURE`, and `TERM-ARCHITECTURE-VIEW`. The direct terms and use cases are already reflected in the graph requirement. The transitive neighbors were checked and are excluded from this slice because graph construction does not change their product behavior; impact reachability is not a semantic claim.

No product-definition drift was found: the graph, index, shared inventory, and proposal overlay are explicitly covered by `FR-ARCHITECTURE-GRAPH`. The broader impact path through product authority does not make ProductShape a runtime requirement.

### Relationship completeness refinement

The integrated source audit found two omissions within accepted intent: documented endpoint `connections` inverses are absent from the registry/compiler, and a valid context `product-ref` survives in internal metadata but disappears from graph edges and public native context. This refinement completes the shared projection rather than adding a second product resolver or a new authored relationship format. The existing external-reference boundary remains: no provider invocation, imported product body, external-owned inverse, or inferred product approval.

<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

The current public product impact for `FR-PRODUCT-DEFINITION-LINKS` identifies `BR-PRODUCT-DEFINITION-AUTHORITY`, `TERM-APPROVED-PRODUCT-DEFINITION` and `UC-LINK-PRODUCT-DEFINITION` directly. Their authority and standalone semantics remain unchanged. The product requirement already requires unavailable explicit references to remain distinguishable; no product baseline edit is needed. Implementation remains in Luna's apply phase after exact plan review.

### Remaining index reference completion

At isolated candidate `22a0d1bb20cf9c2a4d08932ef2bfeb9cfc0594d8`, the graph/index
stores typed metadata, relations, source hashes and body offsets, but does not yet
store the citation lookup data required by task 4.2. Complete that existing promise
using the admitted native citation parser. This is derived located reference data,
not a second verifier, product parser, narrative corpus or decision approval.
Keep the public graph projection unchanged and reject old incomplete cache envelopes.
The accepted graph requirement and Product Change already cover this work; there is
no product-definition change. Full performance and export qualification remain open.

The same acceptance pass found that guarded overlays discard valid superseded
relation targets before validating the future state. Repair that shared-owner
defect against the complete F-CORE history, preserving explicit lifecycle views
and all current byte/base guards. This is completion of the existing guarded
proposal contract, with real validation and impact consumers included.

### Private inventory feasibility screen

The remaining query bottleneck justifies the bounded disposable complete-pass experiment in design decision 9/task 4.14. Sol and Terra reviewed its staged scope. This measures feasibility before considering a worker-backed query path; it adds no production backend, package export, authoring format or product behavior. The accepted graph/freshness contract and product citations remain unchanged.
