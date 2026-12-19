# Design

<!-- pdac-scope: cited -->

## Context

See proposal.md for the accepted product scope and specs for observable outcomes. A01 registry/conformance APIs are admitted at `5b960285`; the integrated package `4dbc0ca` preserves the digest and conformance aliases and passed real packed imports without ProductShape. The #132 core graph/read/proposal API was independently Sol-approved at `855fc7313745b2342f496fb2cb5dd782fb27708c`; feature-only integration `f0540e4bc00496db2b91d4c5b3137eb0af8920c3` preserves its exact runtime source and adds only the graph package alias to the existing export union. CLI dispatch is lazy. Citation-cache metadata and S/L performance remain pending; this admission does not close #132.

The optional evidence-reference carrier and raw-byte helper are implemented and Sol-approved at `95652c`. Their bounded native integration `architecture-evidence-references` was synced/archived at `79ad255`; the shared main specification is authoritative. This change adds selected-file evidence checks and bounded query commands; final acceptance and performance evidence remain pending.
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Goals / Non-Goals

**Goals:** make deterministic selection useful with small contexts, expose exact omissions and review limits, preserve whole authored units, and obtain real end-to-end evidence.

**Non-Goals:** semantic search, embeddings, an LLM/service/daemon, product-provider implementation, source-code dependency inference, automatic approval, pin updates or persisted query state. Existing diagram publication remains unchanged.

## Decisions

### Consume the admitted evidence carrier

Consume the admitted `evidence` common metadata rather than introducing a private extension. It is an optional array of strict `{path, digest?}` entries; path is nonempty and repository-relative, digest when present is `sha256:` followed by 64 lowercase hex characters. Unknown entry properties/cardinalities and malformed paths/pins get located conformance diagnostics. Existing typed files stay valid without the field. The single registry, generated schema, helper and canonical contract documentation were extended together by the completed support cycle. A raw evidence hash is SHA-256 over exact supplied bytes; architecture citation normalization must not be reused for it.

The archived support slice owns representation and raw-byte primitive; it does not invent a reviewed pin. This query change owns the remaining selected-file behavior. Evidence source I/O is only for selected decision sources. Resolve paths within the actual repository, reject escaping traversal/absolute paths and symlink escapes before reads, and retain read/final-check identities. Missing, changed, unverified, unavailable and current-by-pin remain distinct. A path without a pin is never current-by-pin. The index never refreshes pins or scans every source-code file.
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

### Query the shared snapshot

Consume #132's admitted graph/source/location contract; do not write another discovery/compiler/cache implementation. The query layer adapts `compileArchitectureGraph`, `loadFreshArchitectureGraph` and `loadProjectScope` at one boundary while preserving qualified nodes/edges, compact globals, source inventory, locations and fingerprints. It does not redefine graph identity or inverse semantics. No artifact body belongs in discovery or cache serialization. Load only selected bodies using source byte locations and confirm bytes match the observed snapshot before output.

Query integration uses the graph-owned additions independently Sol-approved at `0b7b286cb7fc5d9a287858fc31cc1c07e8942767`: the fresh-loader result carries validated `scope` on memory and cache paths; `verifyArchitectureGraphSnapshot(snapshotResult)` validates the graph/scope provenance binding and rechecks through the existing scope authority; and `readRepositoryEvidence(scope, relativePath)` uses the descriptor-safe reader for repository-relative evidence outside configured source roots. It rejects symlink components, including symlinks whose targets remain inside the repository. Query commands consume these admitted helpers without copying compiler, cache, inventory-hash or freshness implementations.

For native-current CLI queries, use a private transaction with two complete, same-options inventory observations. Snapshot A captures bounded source bytes and supplies cache validation or graph compilation, selected-body reads and a buffered query result. Snapshot B follows result construction and verifies the complete scope and graph binding before any output, including source-derived errors, cursors and omissions. Then verify selected external evidence. Retry the whole operation once after a changed snapshot, then return `SOURCE_CHANGED` without partial output. Captures over 64 MiB/20,000 files or otherwise incomplete fall back to the existing fully verified loader and final scope check; this fallback can perform more than two observations. Historical, proposal, removal, expected-base and ProductShape queries remain on their existing verified paths. The public fresh loader still returns only a verified graph; its twelve-name facade exposes no tentative transaction API, and package exports block the private graph core. Functional parity and fewer full inventories do not establish the separate S/L latency qualification in task 4.2.
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->

### Additive in-process metadata snapshot handle

Export `openArchitectureMetadataSnapshot({ root, statuses, scopeOptions })` from the existing `@arcshape/cli/architecture-artifacts/queries` subpath. Synchronously validate and deep-copy root/statuses and the allowlisted `roots`, `readerDocsDir`, `supplementaryRoots`, and `supplementaryFiles` scope options before the first await; reject unsupported proposal/provider/history options. Load through the admitted fresh graph API, then derive canonical root, lifecycle statuses/fingerprint, compiler/contract identity, node metadata and original-edge relation counts from the returned graph. Deep-detach and freeze all prepared metadata. Final-verify that exact loaded object against `loaded.scope.root` and the captured options before synchronously exposing the opaque handle. The loader retains its internal two attempts; only a final-verification `SOURCE_CHANGED` triggers one full reopen, with all prepared state discarded. Other diagnostics preserve their details and fail immediately.

The handle exposes only immutable snapshot identity and `lookupArtifactMetadata(id, { maxBytes = 16384 })`. Validate identities against the existing artifact ID/provider rules and require `Number.isSafeInteger(maxBytes) && maxBytes >= 1024`. A successful lookup returns a complete JSON-safe metadata envelope, deeply frozen and UTF-8 bounded, marked `snapshot-as-of`; body, evidence, history, proposals, provider expansion and live refresh are outside this API. Return an explicit whole-item omission if the metadata unit does not fit. If even the minimum complete success/omission envelope cannot fit, return `BUDGET_TOO_SMALL` with the actual required UTF-8 byte length. Unknown IDs and invalid requests use stable error codes while preserving diagnostic details. Later source edits do not mutate a handle; callers explicitly open a new verified snapshot. Existing CLI operations remain unchanged.

Preparation and lookup are separate timing intervals. For secondary direct-lookup observations, use five warmups and 100 timed lookups of predetermined metadata IDs from the S/L manifest. Each lookup interval includes ID validation, map access, result assembly, complete envelope serialization and UTF-8 byte accounting; report preparation separately. This observation is named `metadata-lookup` and cannot be relabelled as CLI discovery, show, context or impact or used in their qualification rows.

### Exact CLI and filter behavior

Publish `artifacts list`, `artifacts show <id>`, `graph`, and `context --id <id>` with `--format text|json` (text by default), metadata-only `--search`, repeatable `--type/--section/--tag/--status`, and explicit relation filters, `--direction incoming|outgoing|both` and nonnegative `--depth`. Metadata search is case-insensitive substring matching only over title/summary/tags, ordered by qualified ID; it never searches bodies. Values within a filter combine with OR and different filters combine with AND. Default context depth is one; depth zero selects only requested roots. Bare local identities qualify as arcshape; external identities stay external stubs unless explicit provider expansion is requested through the future optional adapter. Reject unknown flags, missing values and incompatible filters instead of ignoring them.

Zero means a valid complete or explicitly bounded result, including a valid empty metadata search with its scope. Unknown identities, unusable graphs, changed sources and stale cursors exit one with a named diagnostic. Malformed invocations/values exit two. Bounded success is never semantic approval.
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

### Budget the complete serialized result

Build candidate results in deterministic identity/edge order, serialize using the final text or JSON renderer, and count `Buffer.byteLength` on exactly emitted UTF-8 bytes including a final newline. The default total is 16384 bytes and discovery defaults to at most twenty items. `--max-bytes` accepts integers >=1024. The byte limit wins; never split a body, a UTF-8 sequence or a JSON value. Metadata may carry relation counts instead of unbounded adjacency. Whole-unit bodies that do not fit remain omitted with bounded count/reason summaries; large diagnostic/coverage sets obey the same budget. If even mandatory successful-result provenance cannot fit, emit a compact `BUDGET_TOO_SMALL` failure carrying the required minimum. Explicit `graph --bulk --format json` emits the complete scoped graph metadata outside the interactive budget; JSON format alone is not a request for unbounded list/context output.

Continuation is stateless and bound to format version, snapshot fingerprint, normalized filter/order and the last whole candidate position/identity. Validate it before resuming; changed snapshots or query shapes return an explicit stale/invalid cursor outcome. Cursor and omission representation must stay bounded even for oversized legal identifiers or many unknown sources, and pagination must make progress. Hash bindings may keep opaque cursor contents bounded; there is no server-side cursor store.
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

Bounded graph, decision-context and impact results construct relation-count metadata only for selected candidate identities before pagination, while counting their incident edges from the original ordered edge sequence. This retains counts for edges whose opposite endpoint is not selected, preserves duplicate occurrences and self-edge endpoint counts, and keeps relation-key order stable. Whole-graph list and bulk results continue to construct counts for every graph identity.

### Decision selection and honest completeness

`context --id IF-RESERVE --purpose decision` follows declared incoming applicability/decision edges and ancestry. It includes applicable current decisions, constraints, concepts, quality/risk and their evidence; compact globals apply within effective scope. Do not traverse unrelated view memberships into the entire graph. Proposed/superseded sources are distinct and only included when explicitly requested by status filters. Valid runtime call cycles terminate through visited qualified identities.

Use the graph's classification inventory to expose unknown applicability and relevant unclassified narrative in sections 02/04/08/09/10/11, separating pure navigation indexes and excluded/generated examples. Return bounded counts/stubs plus continuation, not a full legacy corpus preload. `reviewComplete` is false while relevant classification/applicability is unknown, required applicable detail is omitted, or required references/evidence are unresolved, stale or unverified. A transient `--acknowledge <warning-code>` records caller acknowledgement separately without clearing those conditions or writing state. Filtering out a required decision source also cannot produce complete compatibility.
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

### Freshness, races and standalone behavior

Read-only queries use #132 cache validation and in-memory fallback; they never create cache/ignore/checkpoint files. Before returning, recheck selected sources and selected evidence against observed bytes. Share the bounded observed-race protocol: retry the entire operation once, then SOURCE_CHANGED. Do not claim a cross-file atomic transaction against undetectable ABA or edits after final verification. Architecture inventory freshness and source-evidence freshness are separately reported.

Native operations neither import/invoke/install ProductShape nor fetch its bodies just because a package is present. Provider-unavailable results preserve unresolved external references. The future #135 adapter may supply explicit bounded expansion; it does not gate standalone delivery. Keep publication/browser dependencies off the fresh native query import path; legitimate compilation parsers remain allowed.
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### Measurement and acceptance

Use #131's single F-CORE source and independently authored expected paths. #142 A14-PERF-SEED supplies S/L and manifests only after its exact producer revision is reviewed. This gates measurements, not evidence-carrier or query implementation. On proven Linux x86_64/four logical CPUs/>=8GiB/localSSD/Node22 exact environment, use five warmups then one hundred fresh processes with warm OS cache/fresh index; report all samples, median/p95/max, input/output bytes and cache/freshness state. Query p95 targets are250/750ms S/L; depth<=2 decision visits<=500 targets500/1000ms. Secondary in-process10/25ms does not replace spawned timings. Separate missing/stale/first-after-edit/provider work. If targets miss, optimize and rerun or record the unresolved failure; never disable freshness or lower the threshold.
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

### Observed traversal coverage

Expose additive `coverage.traversal.distinctVisitedIdentities` and `maximumDiscoveredDepth` from the actual bounded breadth-first work, before type/metadata filtering, pagination, or byte-budget omission. Depth is zero for each requested root. Count only existing qualified graph identities admitted to the traversal's visited set; for decision context, record an encountered identity even when its type is not expanded, while continuing to expand only the existing decision-profile types. Decision traversal remains the full declared applicability/decision/ancestry closure regardless of the ordinary `--depth` option. Report the number of selected compact global rules separately because they are admitted outside that BFS. Keep graph-wide unknown-applicability and unclassified-source scans distinct from traversal counts. These observations describe work, not completeness, freshness, or a new traversal limit.

Derive the counters from existing visited state instead of rescanning the graph or inferring depth from returned records. Preserve the existing filtering, global selection, omissions, cursor, source identity checks, required completeness fields, and 16384-byte default envelope. Tests should compare the same traversal counters across filtered and paginated responses and exercise cycles and decision ancestry deeper than the requested ordinary depth.
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## Risks / Trade-offs

### Authored-view reading boundary (#133 A04-VIEW-CONTEXT)

The owner reviewed the Component journey and authorized continuation of #129.
Use existing view IDs, authored includes edges and optional view-profile from the
merged C4 contract. `graph/context --id <focus> --view <view>` requires an available
architecture-view and explicit membership of the focus; missing/filtered views,
wrong kinds and outside focus have stable diagnostics. Unknown levels remain
rejected by the shared compiler/argument parser; never infer a level from arc42.

Restrict the existing traversal to explicit members, preserving direction, depth,
filters, original edges and whole-snapshot relation counts. Do not copy or compile
a second graph. Returned items identify their located includes fact; coverage
names the view/profile and counts encountered outside-view edges without implying
complete decision/impact coverage. Legacy views need no profile. Metadata-only
graph precedes optional selected-body context. Reject combining --view with the
decision-purpose closure or bulk export rather than silently pruning obligations.

Include qualified view identity in the cursor signature, preserve whole-unit
pagination and actual text/JSON UTF-8 budgets, and use the existing final freshness
verification/retry. Validate positive shop and F-CORE legacy cases, unrelated
membership bridges, missing/excluded/wrong views, outside focus, text/JSON, cursor
view changes, small budgets and real CLI reads without repository mutation.
Keep S/L performance qualification open; no new renderer, version or release.

Claude review follow-up: retain `outsideViewEdgeCount` as the raw directed-arc
observation for compatibility. Add `outsideViewRelationshipCount` for distinct
located authored facts, pairing inverse arcs through original endpoints and
source/field/line/endpoint/step index. Exclude facts authored by architecture-view
records from this architectural relationship count; membership is documentation,
not an outside software dependency. Counts describe encountered work under the
requested direction/depth, not global semantic completeness or connection totals.
Text prioritizes the logical count and names the raw graph observation separately.

1024 bytes is the accepted request floor, not a promise that a complete response
fits. Keep `BUDGET_TOO_SMALL` and its actual `requiredMinimum`, preserve 16KiB by
default, and verify retry at the reported minimum. Windows integration fixtures
may use the existing 20-second allowance; no latency target changes. This additive
CLI feature has a minor pending changeset; no versioning or publication is run.

- Complete byte envelopes and unknown-coverage diagnostics can leave fewer than twenty useful items; explicit continuation and BUDGET_TOO_SMALL preserve truth.
- Portable content freshness may cost more than proposed latency targets; actual S/L evidence determines optimization, not timestamp assumptions.
- Evidence paths are untrusted repository data; path/descriptor checks and no outside reads protect the boundary.
- Named graph APIs are admitted at the revision above; preserve their single freshness/compiler authority. Final performance and integrated acceptance remain separate.

## Migration Plan

Optional metadata is additive. Add a CLI changeset, keep legacy paths/commands, preserve author bytes and reviewed pins, and test the actual packed public APIs. No schema-changing migration or version bump is executed by this change. Source commits, local checks, hosted qualification and publication remain separate.
