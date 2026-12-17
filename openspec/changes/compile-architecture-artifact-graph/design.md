<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md for motivation and specs/architecture-graph-index/spec.md for observable contracts. The current `loadDocs.mjs` owns twelve-section parsing, with a constrained frontmatter parser and separate supporting-document handling. `validate.mjs` consumes that loader, while `arcshape.mjs` eagerly imports command handlers including site and browser-related dependencies. The graph must extend these paths compatibly and remain the shared source for later consumers.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## Goals / Non-Goals

**Goals:** Define clear internal boundaries for scope resolution, shared discovery, graph compilation, fresh snapshot loading, explicit cache operations, and guarded in-memory overlays. Preserve a deterministic public envelope that can later be consumed by query and publication work.

**Non-Goals:** Implement #133 query rendering, total result budgets, cursors, or pagination. Implement #134's digest verifier or signature rules. Generate a second authored model, perform semantic architecture approval, mutate Markdown, or require ProductShape at runtime.

## Decisions

1. **Keep the graph pipeline in distinct pure/read-only stages.** `resolveScope(config, CLI roots)` normalizes roots and scope; `discoverSources(scope)` returns a sorted repository-relative inventory and diagnostics; `compileSnapshot(inventory, bytes)` creates the immutable graph envelope; `loadFreshSnapshot(scope)` validates freshness and returns a fresh snapshot plus cache status; `selectLifecycle(snapshot, statuses)` creates a status-specific view; `overlay(base, complete proposals, guarded removals)` returns a separate virtual graph. Git status and `.gitignore` do not decide inclusion: every in-scope authored file, including ignored and untracked files, participates unless the effective declared exclusions select it out. These boundaries follow the supplied grounded analysis. Alternatives were a single loader that mixes file access and graph semantics, or a parser per consumer; either would make inventory, freshness, and behavior diverge.

2. **Make canonical serialization independent of machine and traversal order.** Sort paths, qualified identities, diagnostics, and relation tuples by fixed rules. Exclude host absolute paths and volatile run timestamps from canonical identity and fingerprint inputs. Include normalized scope, relevant configuration, inventory paths and content digests, and admitted registry/compiler versions in snapshot provenance. Retain source-relative locations and body byte offsets for consumer retrieval. Do not copy narrative bodies into the cache.

3. **Use portable content hashing as the correctness path.** Enumerate classified files and hash bytes actually read, then compare inventory and observed file state before publication of a result. On a detected concurrent change, retry the whole operation once; after a repeated change return `SOURCE_CHANGED`. Recheck returned-source bytes immediately before output. Stat fields may accelerate later only behind an explicit qualified filesystem contract and correctness-preserving fallback. A two-pass check is evidence about observed bytes and detected changes, not an atomic repository transaction or protection from every undetectable ABA sequence.

4. **Keep cache disposable and opt-in for writes.** Only the plain explicit `index` build writes cache data, replacing it atomically under declared metadata/cache paths. `index --check` is strictly read-only: it neither builds nor repairs cache data and never creates, edits, or removes a cache-local `.gitignore`; it reports missing, corrupt, stale, or current state. Read-only graph operations can use a valid content-bound cache or rebuild fully in memory, and otherwise fail explicitly. Cache corruption, version mismatch, scope mismatch, changed inventory, or source digest mismatch makes the cache unusable. Any ignore rule is confined to the cache directory; no root ignore changes are allowed.

5. **Resolve graph semantics from the admitted registry, not local inventions.** Preserve authored relation provenance and derive inverses once. Retain endpoint element/interface identities and runtime relation/direction from the registry. Runtime scenario `uses-interfaces` resolves to interface identities; each `steps[].relationship` resolves to a connection (`LINK`) identity. A global applicability wildcard remains one scoped rule; missing applicability stays unknown. Only composition and supersession cycles are rejected. Product identities remain external references. Unknown IDs, malformed metadata, wrong kinds/cardinalities, unsupported versions, duplicates, and unsafe paths are located diagnostics, not silently discarded data.

6. **Treat overlays as guarded replacement snapshots.** Parse complete proposed files. Validate replacement ID and digest against actual current bytes; additions require target absence; removals require explicit expected-base ID/digest inputs. Reject missing, conflicting, duplicate, unused, malformed, or stale guards and replace/remove overlap. Preserve proposal source locations while excluding proposal-only guard metadata from ordinary artifact validation. Recheck the base before returning the virtual result. Never infer fresh guards, update sources, or promote a proposal.

7. **Select lifecycle labels without fallback or promotion.** The stored/cacheable snapshot retains the authored lifecycle value. Normal graph and publication views select exact `current` status. Callers may request an explicit list of admitted lifecycle statuses; the resulting view carries a fingerprint of that selection, retains the complete source inventory, and filters nodes, owned authored/derived relations, and global rules consistently. A missing current identity remains missing even if a proposed or superseded artifact shares its conceptual role. Proposal overlays remain separate snapshots; they do not mutate or replace the current snapshot.

8. **Protect lightweight command startup.** The current dispatcher statically loads site and rendering handlers. Graph query routes should use per-command dynamic imports, with a fresh cached metadata path isolated from Markdown/browser rendering packages where feasible. Explicit compilation may load its parser dependencies. Do not claim startup or latency results until the admitted #142 seed is used in its measured environment.

   The standalone CLI's explicit index build may use the existing fully verified synchronous path and byte readers for each complete inventory pass. Keep the public `runArchitectureIndex` default asynchronous and preserve custom `loadScope` behavior. This changes scheduling only: retain canonical containment, pre/post path checks, descriptor identity checks, source-byte hashing, the complete inventory, and the existing retry-once `SOURCE_CHANGED` behavior. The measured latency qualification remains open.

9. **Bound discovery and stage private inventory optimizations.** Resolve sorted child paths in batches of at most 32, collect outcomes in input order and process sorted depth-first so roles, alias/cycle ownership and diagnostics remain deterministic. Public scope loaders and public/external-evidence readers retain the existing full-component pre/post checks. A private native-current CLI inventory may consolidate only repeated post-read ancestor checks for regular, non-symlink paths: preserve full fresh ancestor resolution and descriptor dev/ino binding before every read, then fresh canonical-target containment and leaf identity checks immediately afterward. Record directory identities immutably within that one inventory attempt and confirm every observed lineage before making its scope or captured bytes available. A changed identity invalidates the whole attempt; never refresh its trusted entry. Symlink/alias/unsupported topology, incomplete lineage or the attempt-local lineage bound restarts the complete existing verified inventory path with retained buffers discarded. Never mix partially optimized and fallback inventories, share observations between A/B or retries, memoize mutable parent resolutions, trust Git status, or substitute timestamps for content. Both complete inventories still enumerate and hash all classified bytes, configuration, roles, exclusions and supplementary selections. This first step does not remove any pre-read ancestor check, change graph/cache formats, or claim latency qualification. A larger discovery-based pre-read optimization requires separate design and implementation admission.

   **Disposable worker feasibility screen.** Sol and Terra reviewed the staged design (private source SHA-256 `7f219577b0def9d12ac2b111ff842a9770dd68540087f525c2c3d8eead0ef52e`). This admits only the isolated pass experiment, with no production backend.

   Pin source `2d007b3a4b1e7d52c8666ff0b171f5c67ddeed91` (or its verified identical-tree merge), exact runtime tree and owned S/L fixture manifests. Historical ~4.8 s and ~6.5 s observations belong to earlier revisions; 750 ms is a target, not a measured baseline.

   First screen complete inventory passes in a disposable temporary copy, outside repository/package exports. Compare the exact current private lineage reader, a true no-worker serial implementation of the complete synchronous per-file transaction, and that same complete transaction with 1/2/4 built-in Node workers. Worker=1 includes worker overhead and is not the serial reference. Use one process at a time; predeclare a small balanced repetition order. No list/impact query backend is part of this first screen.

   The owner performs actual sorted DFS, configuration, role/exclusion selection and alias/cycle ownership. Keep batches <=32, applicable capture caps, raw/normalized digests, byte lengths and deterministic inventory ordering. The existing 20,000 bounds apply to capture entries and attempt-local observed directories, not the total inventory file count. Directory-lineage overflow or unsupported topology requires whole-attempt trusted serial fallback, never inventory truncation. Capture overflow (20,000 entries or 64 MiB) instead clears and fails the collector; preserve the existing verified-query fallback for a future query backend. This pass-only screen reports capture failure explicitly without pretending to execute that query fallback. Preserve located source-read diagnostics.

   Merge immutable directory observations (path, canonical target and device/inode) from owner discovery AND every worker's pre/post resolution. Merge by deterministic path and reject conflicting identities without overwriting; source-change disposition takes precedence over unsupported fallback. Confirm the full union at the owner before accepting any scope or captured bytes. Identify replies by generation, pass and owner-list position/path; missing, duplicate, malformed or mismatched replies invalidate the whole attempt. Bound in-flight jobs AND bytes. Transfer only dedicated worker-owned ArrayBuffers, never pooled Buffer slabs.

   Reset observations, bytes and generation at every pass/retry boundary. Drain or terminate and await ALL workers before fallback, retry or return; discard partial results. A worker/protocol failure uses an explicit distinct fail-closed diagnostic in this disposable probe; it must not masquerade as SOURCE_CHANGED. Ordinary source changes retain retry-once semantics. Stable-input inventory/diagnostic parity is required without claiming identical outcomes under concurrent mutation. Retain all A/B, selected-source and external-source barriers for any future query backend.

   Record complete pass wall time including startup, serialization, transfer, final confirmation and shutdown; owner/worker CPU; process-wide peak RSS including workers, measured without summing overlapping thread RSS; and retained/captured bytes. Compare ordered inventory fields/digests, bounded diagnostics, input manifest identities and captured/uncaptured confirmation-pass modes. Exercise one ordinary owned source change, unsupported fallback and worker/protocol failure. Stop on parity failure or absent useful scaling. This screen establishes neither reliable query medians nor SLO qualification.

   Only a promising screen and Sol/Terra review justify a separately proposed query backend. The later engineering trial would use 20 serially spawned queries per count/reference over S/L list and impact, including startup/shutdown; its proposed gates are L median improvement >=20% on both inputs, S regression <=10%, peak RSS growth <=25%, and exact output/fingerprint/cache parity. That trial and the full 100-run qualification are not admitted by this amendment.

   No descriptors retained across reads or phases, stat/ctime shortcuts, shared mutable parent facts, daemon, dependencies, new authoring language or broad adversarial workflow.

10. **Coalesce raw and normalized digest work only when normalization is identity.** Inventory loading already computes SHA-256 over every raw byte. When that same byte sequence contains no carriage return (`0x0d`), reuse its raw hex digest for the `sha256-v1:` citation digest because the admitted v1 normalizer leaves every such byte unchanged. If any carriage return exists, call the admitted `computeArchitectureDigestV1` helper unchanged, covering both CRLF and lone-CR conversion. This preserves BOM, binary, subarray, and trailing-byte semantics without changing the helper API or skipping raw content reads. The alternative is to normalize and hash every file independently, which repeats allocation and hashing on the common no-CR path; no cache, timestamps, or Git metadata participate in this optimization.
11. **Normalize configured roots with fail-closed linear path handling.** Reject absolute, empty, or separator-only roots before canonicalization so trimming cannot turn an unsafe absolute selection into the repository root. Remove valid trailing separators with a single backwards scan, then apply the existing leading `./` normalization and deduplication. Preserve relative-root behavior while making long trailing-separator input linear rather than relying on a backtracking suffix regex.

12. **Complete declared relationships at the shared owner.** Add the existing documented inverse name `connections` to endpoint relationship metadata and derive it from each authored source/destination element and optional interface, retaining the original field, endpoint and line as the reason. Distinct endpoint reasons remain distinct; neither editorial placement nor an interface owner creates an extra inferred connection. Make `product-ref` an explicit registry-backed external relation for the already admitted context binding; retain its qualified provider ID and field location without requiring a local target or deriving an inverse that claims external product authority. `external-ref` retains its existing semantics. Do not copy graph rules into context, impact, validator or Explorer handlers. Clarify exact existing deployment inverse names in the contract (`deployment-assignments`, `deployed-software`, `assignments`).

<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

13. **Qualify semantic completeness independently of implementation metadata.** Write expected ownership/inverse tuples from the accepted contract, not by iterating the registry to generate the expected result. Include source/destination elements and interfaces, repeated endpoint targets with different reasons, all other documented inverses, and equal-looking local/external IDs with provider absent. Advance compiler identity so old caches cannot masquerade as complete new projections. Keep filesystem/provided-byte/historical/virtual paths on the one compiler and update affected fixtures with actual authored/derived counts and source-qualified parity. Public query and publication probes must expose the external binding/stub without provider work; a visible unchecked reference is not verified product content. Citation lookup data and full S/L performance remain separately open tasks.

### Remaining disposable citation lookup data

The delivered core graph at `22a0d1b` has no citation lookup metadata in its index.
Complete task 4.2 at the existing explicit index owner, using the admitted
`parseArchitectureCitations` syntax/location parser from #134. Keep the public
`arcshape/graph-v1` graph, ordering, relationship counts and compiler projection
unchanged. Version the disposable cache envelope independently: version 2 at
`.arcshape/cache/index-v2.json`, retaining the existing JSON wrapper representation.
This is not the excluded dictionary/tuple experiment. An old or missing v2 index
continues the current read-only in-memory rebuild or explicit unavailable path;
read-only operations never migrate, remove or rewrite v1 data.

Add a versioned `citationReferences` record beside the graph in the cache envelope.
It binds its complete sorted coverage to the graph inventory fingerprint and an
explicit native-parser projection version. Include every selected architecture or
consumer Markdown source once, even with no native citations, whether tracked,
ignored or untracked. Known excluded/cache/private-proposal sources stay excluded.
Read source bytes through the graph-owned reader and compare actual length/raw
digest to that exact inventory. Invalid UTF-8 produces a located unavailable
source observation, never zero checked references. Recheck the whole source
snapshot before publishing the explicit index. Retain the current atomic output
and no root-ignore mutation policy.

Each located reference contains its source path, source digest, original UTF-16
start/end offsets, one-based line/column, parser syntax state, optional parsed
qualified target ID/hash, and bounded diagnostic codes/locations. Do not copy raw
Markdown/comment text, diagnostic snippets, navigation labels or arbitrary
attribute values into the index. In particular, a malformed unclosed comment must
not store the rest of the narrative as its raw marker. Preserve malformed and
unsupported observations as syntax data. They are not graph relationship errors,
pin freshness, provider availability, navigation validity or approval. A valid
runtime relationship cycle remains valid independently of citation syntax.

Checksum both the graph and citation lookup metadata and validate version, shape,
source inventory membership, unique source coverage and source hashes before
accepting the cache. A checksum is accidental-corruption detection, not a
signature or authority to rewrite sources. Missing, corrupt, duplicate, stale or
incomplete lookup data makes that cache unusable. Rebuilding the explicit index
must be deterministic from the same source bytes. No PDaC marker grammar is
implemented or inferred: explicit product relationships remain graph metadata,
and any product citation verification still belongs to the single public #135
adapter. No provider invocation is added to index build/check or default queries.

Keep parser loading lazy at the explicit index-construction boundary so a fresh
valid-cache metadata query does not import Markdown/HTML parsers merely to read
the located index. Remove the existing eager query-to-citation-verifier import
for metadata-only commands through a command-specific lazy boundary; preserve
the current actual verifier for operations that need citation observations.
This completes the existing lightweight-startup task 6.1 rather than introducing
another verifier. The current source-byte freshness guards and selected-byte
checks remain. This completion does not introduce timestamp reuse, a new walker,
descriptor backend, graph-body preload or S/L performance claim. Query/verifier
consumers keep their existing results; they may only reuse lookup data after an
owner-scoped parity test establishes identical observations, never as cached
freshness or decision approval.

### Compact representation of the existing v2 cache

Write the existing `.arcshape/cache/index-v2.json` envelope as compact JSON plus
one final LF. Preserve the current envelope version, key order, field values,
graph and citation-reference digests, graph/compiler/contract identities, and
atomic temporary-file replacement. This changes only whitespace in newly
written cache files; graph, query, validation, and publication output remain
unchanged. Do not add a cache version, timestamp shortcut, dependency, or new
serializer.

Keep reading existing pretty-printed v2 files. The current JSON parser and
semantic digest checks accept either whitespace representation. Both
`index --check` and cached read-only queries must accept valid old v2 files
without rewriting them. Preserve all corruption, freshness, source-capture, and
read-only checks. Prove this through the actual index build, check, and cached
query paths: compare parsed envelope data and public outputs, retain old-cache
bytes across check/query, and run the existing malformed-cache regressions.
Measure the byte difference against the exact prior pretty serialization on a
small owned fixture as a size diagnostic only; task 6.4 remains the separate
full S/L performance qualification.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

### Preserve the full validation universe for proposals

An independent actual canonical F-CORE probe at `80acd39` exposed a delivered
overlay defect: a valid guarded replacement of `IF-RESERVE` fails with
`RELATIONSHIP_TARGET_MISSING` at `ADR-0002.supersedes`, because the overlay first
drops superseded `ADR-0000` through current-only lifecycle selection and then
revalidates the filtered nodes. Lifecycle selection is not source deletion.

Validate guarded future-state artifacts against the complete coherent source
and lifecycle universe through the shared compiler, preserving authored history
and all relation targets. Apply replacement/removal/addition guards against
their declared eligible base identities and actual bytes. Derive explicit
current/proposed presentation only after structural validation, without silently
promoting proposed or superseded records or altering the canonical current
graph. When an API caller supplies an already lifecycle-filtered graph, recover
the complete validation universe through the graph-owned guarded source path or
return an explicit insufficient-snapshot diagnostic; never invent missing
history, ignore an unresolved reference or accept an unguarded base.

Cover real F-CORE 25-unit history, its current decision superseding an existing
superseded decision, a separate proposed decision, a valid guarded interface
replacement, empty overlay, actual referenced-target removal, stale guards and
both filtered/unfiltered base inputs. Verify current/proposed/history states,
qualified IDs, field provenance, effective citation consumers, original files
and the complete Git/cache/saved-state inventory. The fix belongs to the graph
owner and must be exercised through the real #136 validation and #137 impact
entrypoints, not patched separately in each consumer. This completes existing
tasks 5.2–5.4 and their accepted source-history semantics; no product drift or
weakened relation rule is introduced.

## Risks / Trade-offs

- [Portable content hashing increases warm-query filesystem work] → Preserve correctness first; use the admitted #142 measurements to target only qualified optimizations, and keep stale output impossible.
- [Legacy reader discovery and graph discovery may classify files differently] → Extract a shared inventory contract and verify both consumers from the same fixtures, including unsupported typed outputs.
- [A cache index could accidentally become a second source of truth] → Store only metadata, hashes, citations, and byte offsets; prove missing/corrupt cache recovery from sources.
- [Two-pass freshness cannot prove a globally atomic filesystem snapshot] → State and test the observed-change boundary precisely; return `SOURCE_CHANGED` for detected races without claiming unobservable guarantees.
- [Concurrent traversal may observe replacement races or overload slower filesystems] → Bound each directory batch to 32, keep descriptor-bound source reads and final scope comparison, and return existing located diagnostics when a filesystem operation fails rather than weakening checks. Do not claim atomic snapshots or p95 improvement from design alone.
- [Proposal guards and full-file parsing depend on another workstream's contract] → Do not invent a digest syntax or registry shape; block implementation until the exact #130, #134, and #142 named slices are admitted.

## Migration Plan

No authored-document migration is part of this change. Preserve `loadDocs` compatibility while graph consumers adopt the shared inventory. Keep index data disposable and regenerable. Rollback removes only declared generated cache data; it does not touch architecture Markdown, proposal files, or repository-wide ignore rules.

## Admission Gates Before Implementation

Core inventory and graph compilation require the root agent to admit the exact #130 registry, graph envelope, section/profile rules, and conformance fixtures revision with evidence. No guessed contract may replace that core input. Proposal-overlay guard implementation consumes the already admitted #134 pure A05-DIGEST-CONTRACT helper at `535ae41` (normalized whole-byte `Uint8Array`, SHA-256 v1, 64 lowercase hexadecimal characters) and its vectors; it does not wait for #134's full verifier. S/L measurement and qualification additionally require the #142 A14-PERF-SEED revision, seed, manifests, and named measurement environment; that gate does not block core implementation. After each relevant admission, bind the code to that input's exact field names and behavior.

## Open Questions

None remain in the graph/freshness/overlay approach specified by the supplied R3 analysis. The exact admitted input shapes are gates above, not assumptions to resolve locally.

### Normalized discovery exclusions

For the existing graph source inventory, a normalized POSIX discovery exclusion path may compare only static default subtrees by exact equality or a slash-delimited prefix. Keep custom exclusion comparisons and ignore-pattern semantics unchanged. Supplementary/configured roots with unestablished normalization, other inputs and Windows retain the existing comparator. This is a lexical optimization: every source observation, hash, identity, containment check, discovery order and public result remains unchanged. Verify exact subtree/child, near-prefix sibling, case difference and raw dot/absolute input fallback behavior against the existing scope semantics. It supports no latency claim by itself.
