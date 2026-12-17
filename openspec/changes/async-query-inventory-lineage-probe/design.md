# Design

<!-- pdac-scope: cited -->

## Context

See proposal.md for the performance motivation and unchanged product scope. The CLI query transaction currently selects POSIX synchronous lineage reads in `runArchitectureQueryForCLI`; the normal async library reader and Windows path are separate. `createInventoryLineage` in `graph-core.mjs` tracks per-attempt directory identities, reads each file with descriptor checks, then confirms recorded directories. The query transaction retains complete independent A/B inventories, cache validation, bounded source capture, retry-once and fallback behavior.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## Goals / Non-Goals

**Goals:** exercise asynchronous independent path observations behind an internal transaction option, preserve exact per-path safety checks and ordered results, and compare functional output against existing loaders.

**Non-Goals:** changing ordinary CLI routing, the public async API, Windows behavior, cache authority, product requirements, freshness semantics, filesystem coverage, or the published latency targets. This prototype does not qualify S/L performance or promise detection of every transient edit.

## Decisions

1. Add a private `async-lineage-probe` inventory mode used only by tests/component observations through the existing `runArchitectureGraphQueryTransaction` internal options. Keep `runArchitectureQueryForCLI` on `sync` and preserve default `runArchitectureQuery` behavior. Do not add a CLI flag, environment variable, package export, or new public API.

2. Implement an attempt-local async lineage with the existing 20,000-directory bound. Each `resolvePath` uses the ordinary async resolver and the existing BigInt/number identity wrappers. It observes each ancestor as the resolver performs its current lstat, canonical resolution, containment and target-lstat checks. It records only directory identities, marks conflicting repeated identities as changed, and marks unsupported symlink/alias/incomplete/overflow observations as unsupported. These flags are monotonic; changed takes precedence over unsupported.

3. Keep discovery depth-first and stateful traversal sequential. Existing independent candidate checks remain bounded to batches of 32. Consume each batch in the original sorted order so role ownership, alias/cycle decisions and traversal diagnostics remain deterministic. Do not cancel sibling observations after one failure: every scheduled check in the batch settles before the owner processes results.

4. For each inventory file, preserve the current checked-read sequence: full fresh ancestor resolution; canonical containment and regular-file validation; existing `O_RDONLY | O_NONBLOCK | O_NOFOLLOW` open flags; fstat file-type/dev/ino binding; full byte read; close; then the exact existing post-read canonical realpath, leaf lstat, target lstat, containment and opened-identity checks. Do not insert another post-read ancestor walk. After all discovery and file-read batches settle, perform one fresh confirmation of all recorded ancestors before returning a scope or accepting its source capture.

5. Async file callbacks return bytes or a per-path error without mutating inventory, diagnostics, hashes or capture state. The ordered owner consumes completed results in sorted input order, records diagnostics, computes digests and appends capture bytes in that order. This preserves output, capture-limit and fallback ordering despite variable completion times. The probe must wait for every scheduled callback, including failures, before confirmation, capture discard or fallback.

6. Preserve query-transaction handling: changed snapshots discard the attempt capture and produce the existing `SOURCE_CHANGED`/retry-once behavior; unsupported, incomplete or over-limit lineage uses the existing fully verified fallback after discarding its capture; external-evidence confirmation and output emission remain unchanged. A and B use distinct lineages. Cache parsing, graph digest and inventory validation stay intact.

7. Interleaving independent observations changes their temporal order compared with the synchronous lineage mode. The filesystem is not an atomic snapshot, so no equivalence claim is made for every transient edit or exact diagnostic timing. Stable-input checks should preserve bytes, ordered inventory, query output and fallback disposition. Initial implementation remains POSIX-only; Linux/glibc observations do not establish macOS, musl or other platform equivalence.

## Risks / Trade-offs

- [Observation interleaving] A transient replacement can fall between concurrent observations differently than in the sequential path → preserve every check, test ordinary replacements and retries, and report that the prototype does not guarantee identical transient timing.
- [Memory use] A 32-path read batch can hold multiple complete file buffers until ordered consumption → this component probe recorded RSS before and after each invocation but did not capture peak RSS; memory impact remains unqualified.
- [Failure settlement] Early rejection could let sibling checks continue past fallback or capture discard → callbacks must return explicit result/error records and the batch owner must settle all scheduled work before confirmation or fallback.
- [Ordering] Completion order can differ → mutate diagnostics, hashes, capture and output-facing collections only while consuming results in input order.
- [Fallback] Unsupported lineage or a changed directory can be misclassified → preserve monotonic flags and changed-over-unsupported precedence; compare existing verified fallback results and errors.

## Migration Plan

No deployment or adopter migration. The bounded comparison in [results.md](results.md) found the probe slower on both component profiles, so do not adopt it or promote it to the CLI path. The current public path remains unchanged; query-latency and platform qualification remain open. If later changes alter query semantics or targets, create the appropriate product change rather than extending this probe.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
