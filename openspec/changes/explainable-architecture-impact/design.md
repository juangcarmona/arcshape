<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md and the capability delta for intent and behavior. The implementation uses the admitted #132 byte compiler (`7230e40d422b2b163502d436ae5141ae6d9270fe`), raw-inventory guard (`d2fdd9a285b260ad0636af1b6d005a45c804295d`) and virtual consumer producer (`531a729bcae91eeccda3c960697e1ffe46c8b4f7`); #133 bounded query API admitted through `3e3e342f87653e03a0219c5990fb015b45a34880`; and #134 citation evaluator (`194753977fd669b69ee2c4c1c25b8dfc91ef91dc`) with byte guard (`f969dd1d5bfe38e49678b8a6e734a8a484515ce3`), graph/scope coherence guard (`1f1d88fcc5c75b5e63046dae2ef43499d27f63e8`) and consumer selection repair (`829daadd53b7ed8026035fb1e07feb1776f2894f`). These are callable runtime inputs, not checked planning tasks. No separate dependency index is introduced.

## Goals / Non-Goals

Produce explainable current/history/proposal reach with bounded reasons and distinct coverage. Avoid graph geometry as authority, undocumented code inference, automated proposal promotion, history checkout/extraction, arbitrary historical tool execution and product-definition copies.

## Decisions

### 1. Share the compiler and bounded query engine

Implement a lazy impact command and focused reach, comparison and historical-source adapters. Reuse #133's admitted selection/budget/cursor machinery through an internal shared report helper if needed, preserving existing command behavior and public aliases. Reuse #132's registry edge compiler and validation. If historical blobs require a source-provider boundary, factor the existing byte-to-artifact/graph stage once so filesystem and object inputs use the same code; prove byte-equivalent F-CORE output for the existing filesystem compiler before admitting the change. Do not copy relation interpretation, invent semantic edges from ordinary links or maintain a historical second compiler.

For native citations, call #134's `evaluateArchitectureCitationSources({ graph, scope, sourceBytes, consumers, source })` against each coherent state and pass the selected `consumerPaths.paths` in the filesystem verifier. The evaluator owns marker parsing/resolution, pin statuses and as-of-state observations. Use #132's `createProposalGraph` virtual scope and source bytes for proposal evaluation; retain its base-current guards independently. The optional ProductShape path uses #135's public `resolveProductMetadata` API from `product-provider-v1.mjs`, admitted from `d40b21e1d428e8836f18c5edeb98add1ee8d83e0` and `7df3c4f2677e5fdbbc0a62cbb8e50bc562dd12b4`; the runtime package-export union is ported by `99717a7`. The #135 full-context-envelope and safe permission-config read follow-ups are ported at `9d97e1c7c4e280ab350ee8ae62b9af5749c559a5` and `b669ecfc4e2543239f02bf6adc05fb338e8b4bba`; integrated explicit-provider acceptance remains to be verified. #142's five-warmup/100-fresh-CLI S/L protocol and thresholds are the required later performance test; no performance result is inferred from implementation tests.

An invalid after-state can still expose safe diagnostic projections and base paths. Keep `graph: null`/invalid semantics intact: a separately labeled partial candidate projection is never a fresh validated graph, is never cached as valid and cannot pass verification. Unknown/invalid endpoints remain diagnostics and explicit unresolved paths. This distinction is essential for deletion analysis when current consumers still refer to the removed identity.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

### 2. Bounded paths explain their own scope

Default direction is incoming (dependants), depth two, all declared relation families and at most 500 distinct qualified identities admitted to traversal or candidate work across selected before/current/proposed states, including the seed. Reaching the cap stops deterministic canonical neighbor admission; omitted-candidate count is a lower bound unless the reader actually enumerated it. Repeated state/path expansion counts separately against the finite 1,500 expansion-work ceiling. Expose `--direction incoming|outgoing|both`, repeated relation filters and nonnegative depth, preserving admitted #133 flag conventions. Relationship filters are explicit and use the registry's names. A root may exist only before a removal; it is unknown only when absent from every available requested state.

Use deterministic breadth-first traversal with canonical edge/source ordering, per-path cycle protection and shared identity/work bounds. Keep up to four distinct shortest meaningful typed paths per candidate, identified by ordered located edges and state provenance; report alternative-path truncation when encountered. No claim is made to enumerate all possible paths. Derived inverse views retain the authored relation/field provenance and are not mistaken for extra authored facts. Explicit interface implementation/delegation can form a path; composition/editorial nesting does not grant it implicitly. Compact global applicability is lazily merged in canonical order and stops when identity admission is bounded; do not materialize N-squared edges or silently claim complete neighbor enumeration.

Output `schema: arcshape/impact-v1` includes request, state provenance, changes, bounded candidates/reasons, citation observations, coverage, diagnostics and continuation. No bodies by default. Text and JSON use the same 16 KiB total serialized UTF-8 envelope and whole-unit paging as #133; metadata, paths, provider observations and diagnostics count toward the cap. If the requested page cannot fit, return a compact bounded response with the actual required minimum and explicit truncation. Text comparison output includes state revisions, artifact and edge changes, citation/provider observations, coverage, omissions and a resumable cursor that reuses the original query options. A continuation binds normalized query, immutable historical object ID, current/proposal inventory fingerprints and stable last-unit order. Re-resolve the current snapshot before accepting continuation; a changed symbolic base ref is also checked against the originally bound object. Invalid/stale cursor fails rather than mixing revisions.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

### 3. Compare identities, content, paths and edges separately

With no --against, report current structural reach. With --against, compare that explicit base against the actual working state, or an explicitly guarded proposal overlay atop it. Preserve `before`, `current` and `proposed` labels; never call a proposal deployed/running architecture. A stable identity with a new path is a move; different digest is a content change, with declared metadata field and exact body-byte changes recorded independently. A simultaneous metadata and body edit reports both; frontmatter-only changes do not become body changes. Both content and path facts can coexist. Edges compare normalized semantic identity with authored source provenance retained; source-path changes alone do not turn a move into a deployment/composition semantic change.

Retain base and after graph/citation populations. For removed identities/edges, include before-state incoming paths and consumers, not only after-state nodes. Native pin status comes from #134's parser/resolver/report logic over that state's source provider; do not reduce it to exit code or silently repin. Report before-state pins as observations at the historical object, current pins at the current snapshot and navigation/lifecycle independently.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

### 4. A bounded read-only historical object adapter

Resolve an explicit revision once to a commit object ID using argv-only Git with end-of-options protection. Use Git's read-only object/tree operations, NUL-delimited paths, raw blob bytes and disabled replacement objects. Disable lazy fetching and interactive/network behavior; feature-probe a supported no-lazy-fetch mode and report history unavailable when the local Git cannot enforce it. The current environment has Git 2.53.0 and accepts `git --no-lazy-fetch --version`; that observation is not universal platform qualification. Never checkout, worktree-add, stage, stash, reset, auto-fetch, run filters/hooks, invoke historical package tools or extract historical files to the repository or a temporary tree.

The adapter reads the historical `.arcshape/config.yaml` first (absence means the documented legacy default), validates it with the explicitly supported `arcshape/v1` adapter, then selects historical architecture/consumer roots and exclusions. Do not substitute current roots or execute historical schema/compiler code. Treat tree paths as Git POSIX paths, preserve case and literal names, and validate path containment independently of host drive rules. Historical executable blobs are data, not commands. Selected symlink/gitlink or unsupported mode semantics make affected historical coverage unavailable with a located explanation, not silent omission. Excluded entries do not become selected leaks.

Use bounded asynchronous child processes and explicit total object/path/output/time ceilings, with actionable unavailable diagnostics. Initial public limits: 128 MiB selected blob bytes, 100,000 selected entries, 30 seconds per complete historical read, 16 MiB per blob; validate limits before allocating/decoding where possible. These support the accepted S/L datasets while bounding accidental pathological history. They are resource limits, not permission to pretend omitted history is complete. Missing shallow/promisor objects cause unavailable history without network recovery. A process failure/timeout is distinct from an empty architecture.

Historical byte sets feed the same compiler and citation parser/resolver logic as filesystem sets through the shared source abstraction. Immutable object IDs are historical provenance, not semantic approval. Verify object identity and selected content coherence once, without an invented current-filesystem freshness claim.

<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->

### 5. Guarded proposals and final current source verification

Forward explicit proposal paths and repeatable --remove/--expect-base inputs to the admitted #132 overlay mechanism. Replacement/removal requires the expected current content; additions require absence. Use its diagnostics verbatim and preserve safely available base/candidate explanations with exit 1 if guards or structural validation fail. Do not fill missing expected digests or incorporate files. Document manual incorporation: re-run guarded validation immediately before editing current artifacts, review proposal-only metadata/lifecycle and preserve any newer current content; Git cannot merge two differently named files by intention.

The whole command uses one current source snapshot, selected byte checks and the shared final snapshot guard, including after historical/provider work. Retry the whole operation once after observed current drift; repeated drift returns SOURCE_CHANGED, not partial mixed-snapshot success. Current-only and historical queries are read-only: no graph-cache refresh, cursor file, ignore change, checkpoint or Git mutation. Test hidden/ignored/untracked data and Git index/HEAD/ref bytes, not just tracked git diff.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

### 6. Coverage, product authority and exit policy

Keep typed artifact coverage, relevant untyped narrative, consumer-root visibility, unresolved relations, provider availability, bounded traversal and report omissions as separate report fields. Do not call missing consumer roots a complete empty population. Preserve #133's unknown applicability/current-decision limitations and expose motivating/current decision paths when known. Acknowledging a limitation is not resolving it.

Default native reach never loads/spawns/installs a product provider. Explicit product expansion delegates to #135's public adapter. Its current observations keep current-provider provenance; they do not prove historical product state. An unsupported requested historical product verification is unavailable rather than certified against today's baseline. Never copy product intent into architecture definitions.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

Exit 0 means the requested valid structural query/comparison ran with honest declared bounds; graph reach is not semantic completeness. Exit 1 means unknown identity, invalid graph/proposal guard, unavailable requested comparison/provider check or repeated source change, even if a separate partial/current report is useful. Exit 2 means invalid invocation/options/cursor shape. A stale snapshot-bound cursor is operational failure, matching #133. Native stale-pin observations are review evidence rather than a second global validator policy; the report always retains them and does not claim verified compatibility. #136 remains owner of strict validation policy.

### 7. Acceptance and evidence

| Issue assertion | Required evidence                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A08-AC1         | Fixed history base, interface content change/deletion, independently expected scenario/concept/ADR/quality/risk and before-only consumers |
| A08-AC2         | Stable-ID file move and separate deployment reassignment, located distinct changes                                                        |
| A08-AC3         | Runtime cycle, typed filters, depth/visit/path limits, deterministic omissions/cursors                                                    |
| A08-AC4         | Missing/shallow/promisor history with dirty/untracked workspace; no lazy fetch, HEAD/index/ref/file mutation                              |
| A08-AC5         | Guarded uncommitted replacement/removal, current/proposed decisions and consumers, stale guards fail with available paths                 |
| A08-AC6         | Partial consumer roots/untyped narrative, bounded S/L visit workload, qualified performance evidence                                      |
| A08-AC7         | Historical roots/config changes, unsupported versions/modes/missing objects, no historical execution and truthful partial coverage        |

Use the canonical F-CORE model plus a deterministic local F-HISTORY Git fixture with explicitly recorded commit IDs and a dirty proposal. Keep separately authored expected graph paths/change manifests rather than deriving expected results from the implementation under test. Exercise installed packed CLI and the actual optional provider path after admission. Final performance uses #142's four-CPU/Node22/SSD protocol, five warmups and 100 fresh CLI samples, depth at most two and visits at most 500, targets S500/L1000 ms. One-shot instrumentation is not qualification.

## Risks / Trade-offs

- Historical source-provider refactor could diverge from filesystem behavior → one compiler, byte-equivalent F-CORE graphs and located error parity before integration.
- A valid deletion can leave an invalid after-state → keep safe partial projections explicitly invalid and preserve before-state paths; never clear diagnostics.
- Path alternatives can explode → bounded deterministic shortest reasons with explicit omissions, not all-path claims.
- Historical paths/resources/providers may be unsupported → separate unavailable scope and non-success requested comparison, no fallback to current roots or network.
- Current edits during historical reads → shared final source check and one full retry; no atomic-global-filesystem claim.

## Migration Plan

Review this native plan, record actual #133/#134 producer admissions, then implement through Luna and obtain Sol source review. Preserve existing CLI aliases and help behavior and add a minor CLI changeset. Sync/archive only actual completed tasks; keep binding performance and integrated optional-product gaps explicit. Isolated candidate admission is distinct from #142/#143 eligibility, real-reader stable gate and any release-line merge/publication.
