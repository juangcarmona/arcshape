# Tasks

<!-- pdac-scope: cited -->

## 1. Independently startable canonical evidence support

Historical tasks 1.1–1.3 were delivered by Luna at `95652c`, Sol-approved and integrated/synced/archived in `architecture-evidence-references` at `79ad255`. They remain checked as actual work; all twelve remaining tasks stay unchecked. The main artifact contract owns the representation and raw-byte API.

- [x] 1.1 Extend the admitted registry, generated artifact schema and public conformance API with optional `evidence: [{path, digest?}]`, preserving existing valid metadata; verify scalar/null/unknown-property/path/digest negatives are located and schema/helper results agree.
- [x] 1.2 Implement/export the exact raw-byte SHA-256 evidence primitive and document path/pin semantics in the canonical contract; verify empty/binary/BOM/CRLF/LF/subarray/immutability vectors and that no architecture-citation normalization is applied.
- [x] 1.3 Add real packed public-API compatibility coverage, including every existing contract/schema/digest/legacy alias and the evidence API, and a CLI changeset; verify generator --check, relevant tests and the actual installed tarball without ProductShape.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

## 2. Bounded query core after actual #132 admission

- [x] 2.1 Integrate the Sol-admitted graph/source/freshness API at one query boundary, preserving source byte locations, qualified IDs, registry relations and scope; consume the graph-owned consistent scope return, snapshot recheck and descriptor-safe repository evidence read helpers; verify no duplicate compiler/cache authority and no body in metadata discovery. The exact additive helpers were independently admitted at `0b7b286cb7fc5d9a287858fc31cc1c07e8942767`; query command review remains pending.
- [x] 2.2 Implement metadata-only `artifacts list`, selected `artifacts show`, graph and explicit context with published help/text/JSON, repeatable type/section/tag/status filters, metadata substring search and relation/direction/depth behavior; verify zero-depth, cycle, qualified-ID, metadata-only and invalid-argument cases against independent expectations.
- [x] 2.3 Implement exact serialized UTF-8 envelope budgeting, whole-unit omissions, bounded diagnostics/coverage and stateless snapshot/query/order-bound continuation; verify default16384 bytes/twenty-item ceiling, explicit >=1024 bounds, oversized/UTF-8-heavy identities/bodies, BUDGET_TOO_SMALL required minimum, changed cursors and pagination progress.
- [x] 2.4 Add explicit bulk graph metadata export outside the interactive budget while retaining default bounded interactive queries; verify no bodies, no source/cache writes and exact scoped graph parity.
- [x] 2.5 Add the public immutable in-process metadata snapshot handle over the admitted fresh-loader/verifier and existing metadata projection. Capture/deep-copy valid root, statuses and allowlisted scope options before awaiting; prepare detached metadata/counts and canonical lifecycle identity before final verification; verify the exact loaded snapshot; retry the full open once only for final-verification `SOURCE_CHANGED`. Enforce strict identity/budget validation, immutable `snapshot-as-of` whole-envelope results and body-free lookups. Verify races, caller mutation, diagnostic preservation, byte minima, public package import, concise package documentation and a patch changeset without changing default CLI behavior. Refs #133.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

- [x] 2.6 Complete A04-VIEW-CONTEXT through optional --view on graph/context using current authored membership/profile contracts. Verify metadata-first graph, explicit selected-body context, located inclusion reasons, no outside-view traversal, named missing/wrong/outside diagnostics, legacy compatibility, incompatible decision/bulk invocations, view-bound cursors, whole UTF-8 budgets and source-consistent read-only real CLI behavior. Update exact help/examples; leave performance task4.2 open. Refs #133/#129.

- [ ] 2.7 Resolve Claude review H0/H2/H3/H4: give repeated Windows integration fixtures the existing 20-second test allowance without changing query SLOs; distinguish raw boundary graph arcs from distinct located authored relationships excluding view metadata; clarify the accepted 1024-byte request floor versus required response minimum; declare the additive feature as minor. Verify real CLI direction cases, budget retry and view-specific context failures/continuation. Refs #133/#182.

## 3. Decision context, evidence and honest coverage

- [x] 3.1 Implement the deterministic decision-purpose profile over applicability/decisions/ancestry and compact globals, with explicit current versus requested historical/proposed states; verify the canonical IF-RESERVE and deployment routes using #131's single F-CORE source and independently authored paths, keeping unrelated views/bodies absent.
- [x] 3.2 Report bounded unknownApplicability/unclassifiedSources for relevant legacy sections02/04/08/09/10/11, distinguish navigation/exclusions and separate transient acknowledgement; verify unknown/filter-omitted/required-detail-omitted inputs cannot produce reviewComplete=true.
- [x] 3.3 Check selected declared evidence paths/pins on demand with repository/path/symlink and read-race guards; the graph-owned reader rejects all symlink components; verify raw-byte current-by-pin/changed/missing/unverified/unavailable states, zero implicit repin, no whole-code scan and incomplete required evidence keeps reviewComplete=false.
- [x] 3.4 Recheck selected returned source bytes before emission using the shared bounded observed-race protocol; verify retry-once/SOURCE_CHANGED and same-size/restored-mtime edits, plus no mutations to ignored/untracked source, consumer, cache, ignore or checkpoint files.
- [x] 3.5 Preserve standalone operation and lightweight imports, exposing provider stubs/explicit unavailable expansion without implicit invocation; verify absent/installed ProductShape makes no default subprocess/network call and fresh-cache queries omit publication/browser dependencies.
- [x] 3.6 Repair the reviewed decision-context profile to use registry-canonical artifact types and typed `applies-to`, `decides-for`, `concerns`, `affects`, and all legal interface-owner ancestry kinds; include bounded metadata-only warnings for current typed sources with unknown scope, and verify F-CORE global, quality, risk, building-block/participant/infrastructure owners, unrelated-source, acknowledgement, and body-omission behavior. The 16 KiB bound remains authoritative; a required source omitted by that bound stays incomplete. Refs #133.
- [x] 3.7 Add actual traversal observations to bounded graph and decision coverage without changing selection semantics: count distinct existing identities and maximum discovered BFS depth before filtering/pagination, count decision-profile discoveries without expanding disallowed types, and report selected compact globals separately from graph-wide scans. Verify deeper-than-requested decision closure, filtered/omitted records, compact globals, cycle termination, and the complete 16 KiB response envelope. Refs #133.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## 4. Integration and real measurement evidence

- [x] 4.1 Run actual packed F-CORE/F-LEGACY interaction and all A04 acceptance paths, record exact input revisions and assertion evidence, and document exits0/1/2 without semantic-approval claims; verify help and examples match the candidate.
- [ ] 4.2 After full A14 seed admission, run binding S/L spawned-process query/decision measurements on the proven reference environment, preserving raw samples, medians/p95/max, cache/freshness/input/output bytes; verify250/750ms and500/1000ms targets independently of secondary10/25ms in-process values, recording any miss rather than weakening checks.
- [x] 4.3 Refresh current citations after final implementation prose changes and run final relevant package/native checks; verify current-provider classification/pins, strict changed specs and complete test/build evidence before sync/archive.
- [x] 4.4 Reuse bounded snapshot-A source buffers within a private native-current CLI transaction. Compile or validate the cache and construct buffered results from A; verify the complete same-options snapshot B and graph binding, then selected external evidence, before output. Retry once then return `SOURCE_CHANGED`. Preserve the fully verified, potentially slower fallback for incomplete captures, including missing fallback scope, and keep historical, proposal, removal, expected-base and ProductShape queries on their existing paths. Verify output parity, two observations on the complete-capture path, mutation retry/no-partial-output and the public/private package boundary. The spawned-process S/L latency qualification remains separate in 4.2.
- [x] 4.5 After independent review of 2.5 and admission of the exact S/L manifest, record a separate five-warmup/100-sample in-process `metadata-lookup` observation using predetermined manifest IDs. Report preparation separately and include complete envelope serialization/UTF-8 accounting in each lookup interval; retain raw samples, median/p95/max, bytes, runtime, manifest and snapshot identity. Do not relabel or substitute these values for spawned CLI query rows or claim the target without qualifying evidence. Refs #133/#142.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

## Workflow follow-up

- Sync only implemented accepted deltas and archive after review and every tracked task is complete. Do not equate planning, source review, local tests, hosted checks, merge or publication.
- #135 owns qualified optional ProductShape expansion; #142 owns final cross-feature/browser/human qualification. Neither can be fabricated or marked passed by this standalone implementation.

Task 4.5 records a source-imported SDK diagnostic at `17e6856c`, reviewed by Sol: five warmups and 100 mixed-ID samples per S/L profile, separate absent-cache preparation, complete envelope sizing, raw identities/samples and manifest preservation. [Evidence and limitations](../../../docs/delivery/epic-129/evidence/metadata-lookup-17e6856/README.md) retain the exact protocol. This completes the bounded observation only; spawned CLI targets, installed-package qualification and reference-host acceptance remain open.
