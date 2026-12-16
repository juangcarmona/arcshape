# Design

## Context

See proposal.md and `specs/architecture-validation/spec.md`. The current `validate.mjs` delegates its layout check to `loadDocs`, which requires a navigation README and all twelve arc42 sections; `--links` adds local link checks and `--citations` adds a ProductShape subprocess. The current ProductShape wrapper maps every zero subprocess exit to `verified`, including stale-only reports. At initial planning, the shared graph compiler and native citation report had not yet been admitted. Their reviewed public APIs are now present; the admission checkpoint below records the actual inputs.

<!-- pdac-scope: cited -->
<!-- pdac:cite id="UC-VALIDATE-ARCHITECTURE" digest="sha256:222be6b568529cfe9288598e20d04ecd3a82acd0811cb5bc721c456fa021604d" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Goals / Non-Goals

**Goals:** Define one policy over the existing command, preserve its public fields and compatibility outcomes, report incomplete checks honestly, and validate proposals as read-only overlays.

**Non-Goals:** Define the #132 graph compiler or #134 citation report APIs, build another parser/compiler, require ProductShape for standalone use, approve architecture decisions, or assert implementation conformance.

## Decisions

### Check-by-mode-by-flag matrix

The two flags compose independently. “Run” means the check is selected; provider-specific statuses still reflect the actual resolver result.

| Mode          | `--links` | `--citations` | Structure | Typed graph                | Markdown links | Native citations | Product citations                                                                     | Coverage |
| ------------- | --------- | ------------- | --------- | -------------------------- | -------------- | ---------------- | ------------------------------------------------------------------------------------- | -------- |
| Compatibility | absent    | absent        | Run       | Run when typed units exist | Skipped        | Skipped          | Not requested                                                                         | Report   |
| Compatibility | present   | absent        | Run       | Run when typed units exist | Run            | Skipped          | Not requested                                                                         | Report   |
| Compatibility | absent    | present       | Run       | Run when typed units exist | Skipped        | Run              | Explicitly requested                                                                  | Report   |
| Compatibility | present   | present       | Run       | Run when typed units exist | Run            | Run              | Explicitly requested                                                                  | Report   |
| Strict        | absent    | absent        | Run       | Run when typed units exist | Run            | Run              | Not requested; fail only if product verification is required by discovered references | Report   |
| Strict        | present   | absent        | Run       | Run when typed units exist | Run            | Run              | Not requested; fail only if product verification is required by discovered references | Report   |
| Strict        | absent    | present       | Run       | Run when typed units exist | Run            | Run              | Explicitly requested                                                                  | Report   |
| Strict        | present   | present       | Run       | Run when typed units exist | Run            | Run              | Explicitly requested                                                                  | Report   |

The #130 profile source `51855db4dac65d46d5ed6eef10b09364f146ab5d` is admitted and present here. Consume optional top-level `section-profile` through public `sectionCoverageFor(config = {}, observedSections = [])`, which returns profileSource, expectedSections, observedSections, missingSections and unlistedSections as fresh sorted arrays. Absence preserves all-twelve legacy requirements. Missing means missing from the declared expected set; observed sections outside that set remain visible and discovered typed units still validate. Typed membership does not declare section coverage. #136 integrates this one producer into the existing loader and does not invent a profile format. Typed graph checks apply to discovered typed units only. Untyped narrative remains supported in either mode and does not become an artifact error merely because it lacks frontmatter.

In compatibility mode, existing source/layout failures and selected check errors keep their documented exit behavior. A stale-only ProductShape result retains its warning and exit-zero policy, but its status/text is `stale`, never `verified`. In strict mode, every required stale, missing, malformed, unsupported, or unavailable check fails with exit 1. Invalid flags and invalid invocations return 2. Readable input findings, including the current loader's missing-source/layout diagnostics, remain validation failures with exit 1.

Selected citation outcomes have the following exact policy; an unselected check remains visibly skipped/not-requested and does not count as verified:

| Selected citation/check outcome                                      | Compatibility severity / exit                               | Strict severity / exit                         |
| -------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| Native pin current                                                   | No finding / 0                                              | No finding / 0                                 |
| Native pin stale                                                     | Warning, status stale / 0                                   | Error, status stale / 1                        |
| Native pin missing, malformed, unsupported or unavailable            | Error retaining exact state/cause / 1                       | Error retaining exact state/cause / 1          |
| Product pin current                                                  | No finding / 0                                              | No finding / 0                                 |
| Product pin stale with no other failing check                        | Preserve original warning, status stale / 0                 | Error, status stale / 1                        |
| Product pin tampered or unresolved                                   | Error preserving original state/cause / 1                   | Error preserving original state/cause / 1      |
| Explicit required product check unsupported or unavailable           | Error with operation/provider cause / 1                     | Error with operation/provider cause / 1        |
| Product check not applicable: no selected product references         | No provider requirement, not-applicable / 0                 | No provider requirement, not-applicable / 0    |
| Required product check not requested because `--citations` is absent | Not-requested coverage, no compatibility check selected / 0 | Error, required verification not requested / 1 |

These exits describe the individual policy contribution; another selected error still makes the command fail. Ordinary navigation links are governed by the independent links column, not silently turned into required pins. Zero checked citations is reported as zero checked coverage rather than verified references. Unknown required source contracts and typed errors fail both modes regardless of citation flags.

`--citations` is the only request to run ProductShape. Strict mode without that flag does not start a provider subprocess. If selected live PDaC references or typed `productshape` bindings require checking, the result records `not-requested`/required and strict returns 1; without either, ProductShape is not applicable. Coverage distinguishes live citations from typed bindings that remain unverified. A missing model with explicit product references is unresolved/unavailable, never a current empty report. A present but empty model cannot erase unresolved references.

### One additive result shape

Keep `valid`, `docs`, `sections`, `title`, `diagnostics`, and optional `productCitations` at their current top level and types. Add `schemaVersion: "arcshape/validation-v1"`, `mode`, a named `checks` map, `coverage`, diagnostic counts, and provider/proposal provenance. Each check records status, whether it is required, and located diagnostics with stable code, severity, file, field or marker location, target, and corrective guidance. Keep legacy `diagnostics` as strings for existing callers; the structured check records are the new consumer contract. Text output follows the same status distinctions. The `productCitations` wrapper retains provider diagnostics and citation records but reports stale-only outcomes as `stale` even when the provider exits zero.

The top-level `valid` is the result under the selected mode. Exit 0 means the policy passed, 1 means its validation findings fail, and 2 means invocation is invalid or the requested operation cannot be run as requested outside existing documented validation failures. Unreadable sources and unsupported required contracts stay pinned by boundary fixtures before any classification change.

### Consume the admitted graph and citation contracts

One validator orchestrates the shared compiler from #132, native citation report from #134, existing loader and link checker, and the existing ProductShape adapter. Do not copy graph parsing, relationship rules, citation normalization, or coverage inference into `validate.mjs`. At implementation admission, record the exact named functions and report fields supplied by #132/#134; this proposal intentionally does not invent them. Typed graph violations fail in both modes and retain the actual compiler location. The compatibility wrapper translates old source/layout failures without discarding them.

### Proposal overlay stays virtual and guarded

`--proposal <directory>` asks the #132 shared compiler for a virtual overlay of current architecture units plus proposed additions/replacements; repeatable `--remove <id>` selects removals, including removal-only overlays without a proposal directory. Repeatable `--expect-base <id=sha256-v1:<64hex>>` supplies the shared compiler's exact guarded-base contract. The compiler's admitted manifest and overlay result own guard diagnostics and effective virtual consumer inventory. This validator reports structural, citation, freshness and coverage statuses; useful partial results do not override a stale base, missing removal target, or colliding addition. ProductShape applicability follows effective proposal consumers. For each proposal consumer with a live PDaC marker, the public verifier receives that exact repository-relative file path and the complete returned report is retained; typed `productshape` bindings remain explicitly unverified because citation verification does not resolve metadata bindings. The validator does not write files, pins, indexes, caches, or generated state, and it does not mark a proposal approved.

### Product provider is an optional bounded adapter

Core structure, graph, links, native citations, and proposal checks work without ProductShape. On explicit `--citations` only, use the admitted #135 public adapter, its shared `legacyProductCitationResult` status mapping, qualified ProductShape 0.26 operations, configured root, and five-second/one-MiB subprocess bounds. Preserve the provider's original statuses and diagnostics. Do not invoke private/hidden provider operations or guess provider aliases; typed ProductShape applicability uses the declared `productshape` namespace.

## Risks / Trade-offs

- [Compatibility drift] Existing invocations may rely on required twelve-section loading or output wording → preserve default layout checks and existing JSON fields, use the admitted declared-profile policy for partial layouts, document stale-status migration, and pin all flag/mode outcomes.
- [False success from partial inputs] Empty, excluded, or unavailable sources can resemble zero findings → report actual inventory and coverage, distinguish skipped from verified, and fail required incomplete checks in strict mode.
- [Integration contract drift] Planning against guessed #132/#134 APIs could cause duplicate logic → implementation waits for root admission of exact named interfaces and records their revisions first.
- [Provider ambiguity] Provider exit zero does not establish current citations → use #135's shared status mapping and preserve per-citation diagnostics.

## Migration Plan

Ship additive JSON fields while preserving prior fields and compatibility exit policy. Document `schemaVersion`, structured check statuses, strict-mode selection, and the corrected stale label. Existing text callers retain compatibility mode; CI callers can opt into `--strict`. Keep strict mode free of implicit ProductShape subprocesses. Rollback removes the new policy/report layer while retaining the current command entry point; no data migration or authored-file rewrite is needed.

## Implementation input checkpoint

The branch starts from isolated candidate `370485ef7dbba22bd630ebc3fd5df96f65054cdb`, retaining every reviewed graph, profile, query and native-citation source slice. This is source admission, not final candidate qualification or release eligibility.

- Graph producer `855fc7313745b2342f496fb2cb5dd782fb27708c`, source-byte compiler `7230e40d422b2b163502d436ae5141ae6d9270fe`, and mismatch guard `d2fdd9a285b260ad0636af1b6d005a45c804295d`: public `@arcshape/cli/architecture-artifacts/graph` exports `loadProjectScope(root, options)`, `compileArchitectureGraph(root, options)`, `loadFreshArchitectureGraph(root, { statuses })`, `verifyArchitectureGraphSnapshot(snapshot)`, `readScopedSource(scope, inventoryItem)`, `compileArchitectureGraphFromSources(scope, Map<relativePath, Buffer>)`, and `createProposalGraph(baseGraph, proposalFiles, { root, removals, expectBase, ... })`. Compiler results carry `graph`, `diagnostics` and `scope`; source bytes are checked against the selected inventory's raw byte length and digest. A focused call on this repository returned a valid empty typed graph with no diagnostics. Keep inventory, exclusions, source roles, and fingerprints in this producer.
- Proposal-root alias repair `b138c2b6af5ca04bb4361e84db592f6167d60e5d` is present. Both caller-logical and physical absolute proposal paths retain containment checks; the prior alias rejection is not a new validation policy.
- Native citation producer `6dd89e726939efda2ca64f07debbca608b6c6d63`: `parseArchitectureCitations(text, { path })`, `createArchitectureCitation({ root, id, consumer })`, and `verifyArchitectureCitations({ root, consumers })`, exported by `@arcshape/cli/architecture-artifacts/citations`. Verification returns `schema: "arcshape/citations-v1"`, `source`, `coverage`, `counts`, `citations`, `diagnostics` and `exitCode`; each pin retains its exact status while navigation and lifecycle observations are independent. A focused call on the current proposal returned one selected consumer, zero pins, `coverage.empty: true`, and all outcome counts zero. This native contract has been synchronized and archived in the candidate.
- Profile producer and helper remain as recorded above. Actual validator integration fixtures must still exercise the APIs before checking admission tasks complete.
- The #135 provider runtime is admitted at `7df3c4f2677e5fdbbc0a62cbb8e50bc562dd12b4`. `verifyProductProviderCitations`, `legacyProductCitationResult`, and `readProductProviderPermission` are exported by `@arcshape/cli/product-provider-v1`. Runtime checks use only explicit `--citations` requests and preserve the provider's full report and cause, including one exact-target report per live proposal consumer.
- Proposal source-state and consumer inventory producer `531a729bcae91eeccda3c960697e1ffe46c8b4f7` is admitted and present. `createProposalGraph` returns `baseScope` for final filesystem freshness checks and an effective virtual `scope.inventory`: removed/replaced source paths leave that inventory, while explicit proposal paths receive architecture and consumer roles. Proposal native citations use `evaluateArchitectureCitationSources({ graph, scope, sourceBytes, consumers, source })` from the #137 producer and merge proposal-only bytes with exact base bytes read through the shared scope. The validator rechecks guarded proposal bytes and base scope, retrying the complete validation once on source drift.
- `runValidate(args, { emit: false })` returns the shared `{ exitCode, result }` without writing output, so other package workflows can consume the actual validation report without duplicating policy.

ProductShape 0.26.0's public raw-target verifier recognizes PDaC markers inside code examples and raw-text containers as well as live rendered comments. Shared live-comment namespace discovery decides whether PDaC verification is applicable/requested; it does not rewrite, filter or claim a different grammar for the provider's returned report. Typed `productshape` bindings are separately counted from admitted graph metadata and are never presented as checked/current by the PDaC citation operation. There is no private grammar or temporary projected consumer file. Relevant raw-target observations are recorded in root delivery evidence `a07-public-provider-marker-observations.md`.
