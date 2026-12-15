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

9. **Bound source-discovery concurrency without reusing mutable filesystem facts.** For each already-resolved directory, sort entries as today, then resolve child paths through the existing full-component containment check in batches of at most 32. Collect each batch in input order and process its outcomes sequentially in sorted depth-first order so role checks, symlink-alias/cycle ownership, and diagnostic ordering remain deterministic. Keep the existing per-file descriptor-bound read and post-read path/identity check; do not memoize parent resolutions across files or operations, trust Git status, or substitute timestamps for content. This keeps work bounded while overlapping independent filesystem waits. The alternative is to preserve serial entry checks, which is simpler but leaves each directory's independent checks waiting one at a time; a shared mutable path cache would save more calls but risks accepting a replaced ancestor. This changes neither the public graph envelope nor the cache format.
10. **Coalesce raw and normalized digest work only when normalization is identity.** Inventory loading already computes SHA-256 over every raw byte. When that same byte sequence contains no carriage return (`0x0d`), reuse its raw hex digest for the `sha256-v1:` citation digest because the admitted v1 normalizer leaves every such byte unchanged. If any carriage return exists, call the admitted `computeArchitectureDigestV1` helper unchanged, covering both CRLF and lone-CR conversion. This preserves BOM, binary, subarray, and trailing-byte semantics without changing the helper API or skipping raw content reads. The alternative is to normalize and hash every file independently, which repeats allocation and hashing on the common no-CR path; no cache, timestamps, or Git metadata participate in this optimization.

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
