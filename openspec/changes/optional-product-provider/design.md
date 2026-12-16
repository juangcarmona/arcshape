---
pdac-scope: cited
---

# Design

## Context

See proposal.md and the new capability for scope. Existing `verifyProductCitations` checked a fixed directory, invoked a private path by name, captured up to 16 MiB without a time bound and reported every exit-zero process as verified. The shared adapter now resolves the public package metadata/bin, requires the qualified 0.26.0 and declared Node `>=22.0.0` contract, and runs explicit bounded public reads. Linux qualification uses the actual installed package and a valid draft overlay; all supported operations and exercised failures are inventoried for filesystem invariance. Actual Windows execution remains unqualified; the literal-argument subprocess regression remains in the suite.

Runtime work waits for reviewed #132 graph reference stubs and #134 status-model revisions. Their contracts stay authoritative; adapter integration cannot redefine native statuses or manufacture producer admission.

### Admitted producer inputs

Implementation admission records #132 graph/provider stubs at `855fc7313745b2342f496fb2cb5dd782fb27708c` and #134 integrated citation status model at `3420311052ebeef2314e7b36df0e22d9bd406bbd` (including its integrated verifier ancestry `8fab013`, `42cd5d0`, `684c23e`, `6dd89e7`). The graph's external reference identity is provider-qualified; the native citation verifier returns `arcshape/citations-v1` with native statuses and provider diagnostics independent. Canonical graph reference identities remain `productshape:<ID>`; `prodshape:<ID>` is only an explicit legacy adapter/transport alias, never a second provider authority. The ProductShape adapter exposes a separate versioned operation result (`arcshape/product-provider-v1`) with independent availability without rewriting native statuses. Unknown product IDs are `missing`; a missing, unsupported or failed CLI remains provider availability/cause, not a native citation state.

## Goals / Non-Goals

**Goals:** One explicit optional boundary; byte/time-bounded public operations; usable original diagnostics; executable F-PRODUCT and standalone evidence; an auditable authority transition.

**Non-Goals:** Product schema extension, a product graph cache, automated semantic correspondence, automated replacement or approval, private ProductShape implementation imports, install/network activity, provider-dependent native queries or publication.

## Decisions

### Public package boundary and supported operations

Qualify exactly the repository-declared `@prodshape/cli` 0.26.0. Resolve its public package metadata and declared JavaScript bin from the target repository installation; execute through `process.execPath` with explicit arguments and repository cwd. Compare an explicitly supplied path with the bin's canonical filesystem target so directory symlink aliases to that same public bin remain valid; a different or missing path is rejected. An explicitly supplied path remains an explicit test/integration input, not a way to silently accept an unknown package version. No imports of private implementation modules or repository-supplied compatibility code.

The initial operation table is:

| Operation                   | Public invocation                                         | Output boundary                                                                                                    |
| --------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Selected metadata           | `inspect <ID> --format json`, cwd repository              | Validate id/type/title/status/path/digest and relation arrays; no body                                             |
| Selected explicit expansion | `context <ID> --depth 1 --format json --root <repo>`      | Require `product-definition-as-code/context/v1alpha1`; return the selected body once, related metadata and bounded process metadata |
| Existing PDaC checks        | `citations verify <consumer> --root <repo> --format json` | Require `product-definition-as-code/citations/v1alpha1`; retain all original per-citation statuses and diagnostics |

`inspect` has no `--root`; cwd is part of its public contract. The provider handles its configured product root; no hardcoded model-path availability test and no draft-directory scanning. Public `graph` is excluded because it writes. Do not claim the public commands avoid internal compilation: ArcShape avoids preloading unrelated bodies into its own result/context.
The caller's context envelope counts the UTF-8 bytes of the complete serialized adapter outcome, including content, coverage and process metadata. `coverage.bytes` records that complete success envelope. Captured stdout is parsed internally and never copied into the returned process object; citation reports remain structurally present once. If a selected context cannot fit, return `envelope-overflow` with the minimum complete response size instead of truncating the body.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### Explicit invocation and bounded process ownership

The adapter receives a deliberate operation request. A default native query never invokes it merely because ProductShape is installed or referenced. Explicit provider configuration can permit access; it does not silently expand product bodies on native queries. Explicitly disabled configuration prevents invocation and yields a visible disabled cause when checks are requested.

Use asynchronous Node subprocess capture with no shell. Default each call to 5 seconds and 1 MiB combined stdout/stderr; callers can pass explicit finite positive limits for a larger deliberate batch. Enforce captured-byte limits while streaming, terminate on overflow/timeout and await process settlement. Validate input identifiers/consumer paths and output shape before projecting. Preserve bounded stderr, exit/signal and cause separately; never echo environment secrets. A query may impose a tighter remaining deadline/output budget. Provider work is reported separately from the native query SLO.
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### Versioned result and honest state projection

Expose an `arcshape/product-provider-v1` outcome carrying operation, actual package version, provider availability/cause, selected references/content or public citation report, original diagnostics, process limits/result and coverage. Availability values distinguish disabled, absent, available, unsupported and unavailable. A failed operation retains its concrete timeout/overflow/spawn/process/JSON/schema cause; an available package does not imply a successful operation.

For metadata, unknown ID is missing, not unavailable CLI. Preserve the observed public baseline location, lifecycle and exact digest. For citations, retain ProductShape's own `current`, `stale`, `tampered` and `unresolved` values and diagnostic codes verbatim; preserve unsupported/unavailable operation causes outside those native public states. Consumers map these through their admitted contract without erasing the original report. An exit-zero stale result is stale, never unqualified verified. An empty successful report has zero checked citations rather than a claim that explicit references were verified.

Baseline means the public baseline read by the qualified CLI, excluding draft overlays. Human acceptance is a maintainer responsibility, not inferable from `active`, a content hash, package presence or local Git HEAD. Report an available observed repository revision only as source provenance; never as acceptance attestation. Do not fabricate an approval actor or accepted revision for tests.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

### One shared adapter and bounded consumer integration

The existing `verifyProductCitations` wrapper delegates to the optional adapter; preserve citations/diagnostics/summary and documented existing API arguments while adding the versioned provider outcome. Replace `verified` with `stale` for stale-only reports, retain other original causes, and document the machine-readable migration. #136 owns policy/exit codes; do not make a blanket strict-mode decision here.

#132 continues to create provider-qualified stubs without invoking ProductShape. #133/#136/#137/#139 consume the same adapter explicitly; no second resolver, product index or digest implementation. Metadata projection is body-free. Expansion is selected and optional; discard unrelated requested bodies if returned unexpectedly and report the limitation. Existing native interactive byte budgets apply to complete selected product units as well as native content. Product unavailability never prevents native results from being returned with honest coverage.
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

### Decision context with required product meaning

A CTX `product-ref` replaces the local product definition. The canonical graph producer
owns its qualified external edge and source location; consumers use that graph and the
selected node metadata without compiling a parallel product graph. Decision-purpose
selection retains the required binding for every selected native decision input, even
though the external target is not an architecture-owned node. Optional term/navigation
references remain distinguishable from a required definition binding.

Default context never invokes ProductShape. It returns located qualified stubs marked
`not-requested`; a required unchecked, missing, stale, unavailable, omitted or filtered
source keeps `coverage.reviewComplete` false. Acknowledgements, provider installation,
metadata presence, lifecycle and matching names cannot clear that requirement. A local
standalone CTX definition with no required binding retains its native behavior.

For `context`, `--include-product` explicitly requests selected product expansion through
the one adapter and separate configuration permission. Expand at most eight distinct
qualified references for the native page being returned; report all remaining counts
without preloading unrelated bodies. Return each selected product body once, together
with public metadata, availability and bounded process observations. Product expansion
and public PDaC verification remain separate: only a corresponding current public
citation in that native consumer can satisfy a binding's pin-check requirement. A
current metadata digest or a different artifact's current citation is insufficient.
Original public report statuses and causes remain intact; no private PDaC grammar is added.

The complete native-plus-product success or failure response, process metadata,
diagnostics, cursor and omissions fit the existing 16-KiB default UTF-8 envelope in text
and JSON. Whole units may be omitted with exact counts and minimum-size guidance; never
truncate a product body or hide required omission. Metadata-only/error responses obey the
same final bound. Provider work is reported separately from native query timing. The
cursor binds the explicit request and relevant selection. Every awaited provider step
precedes the final native source/selected-byte guard; an observed source change retries
the whole operation once, then reports `SOURCE_CHANGED`.

This completes only the context portion of task 3.4. Validator, impact and publication
integrations retain their owning checks and admission evidence; no context-only result
marks all downstream consumers or packed/platform qualification complete.

### Executable F-PRODUCT and reviewed correspondence

Reuse F-CORE identities and architecture allocation, varying only fixture material whose local product meaning is deliberately bound. Use an authored synthetic accepted-baseline product fixture under a non-default configured root and a valid draft Product Change replacing a baseline identity and adding a draft-only identity. All actual provider operations must continue to resolve only the public baseline. This tests a boundary, not real human approval.

Document a manual reviewed correspondence from local CTX and representative CON/SH/PART/QA material to actual fixture product identities. Keep distinct architectural allocation and stable navigation in local artifacts; use PDaC citations emitted by the public CLI for equivalent product meaning. No matching-name heuristic, automatic promotion, product schema change or separate binding database. Removing provider availability leaves those references unresolved without restoring duplicate definitions. Fixture provenance makes clear that synthetic reviewed examples do not attest a production review.
<!-- pdac:cite id="UC-LINK-PRODUCT-DEFINITION" digest="sha256:2511a18abdca2bb4cd12734436bb2c2854d128f48c750475da7a7e6debdc2c8c" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Risks / Trade-offs

- Public CLI output may change: support exactly the qualified version/schema and fail visibly on unknown versions; extend the table only with new evidence.
- Public reads may have hidden side effects: compare complete recursive before/after fixture inventories including ignored/untracked paths for every supported operation and failure case. Never use product graph.
- A deliberately huge explicit provider request may overflow: bound capture, return the actual cause, and require a smaller request or an explicit finite limit. No implicit whole-product expansion.
- Cross-platform process semantics differ: retain and extend literal-argument Windows regression coverage, then qualify actual Windows separately from Linux tests.

## Migration Plan

Preserve the wrapper's existing fields and explicit caller behavior, add a versioned outcome, publish stale-only label migration, and update consumers through the single adapter. Packed standalone operations must execute with ProductShape absent. Integrated qualification records actual 0.26.0 package provenance, configured-root/draft exclusion, filesystem invariance and failure mapping. Source admission, CI, final candidate qualification and release eligibility remain separate. No publication or product-model mutation occurs in this change.
