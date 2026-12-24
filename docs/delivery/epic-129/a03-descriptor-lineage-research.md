---
title: Descriptor anchored traversal research
status: analysis-only
issue: 132
---

# Descriptor anchored traversal research

The existing graph already batches both discovery checks and inventory reads32 at a time. Merely adding concurrency is not a new experiment. Full-component lstat/realpath checks remain the measured dominant cost; the compact-cache experiment reduced bytes but materially worsened decode time/RSS and is deferred from the candidate. No implementation or performance admission follows from this note.

## Primary evidence

Linux describes directory descriptors as stable references across rename, and documents proc-fd-based alternatives to descriptor-relative calls. O_NOFOLLOW only protects the last path component, so one such flag on a multi-component path does not by itself establish containment. [Linux open(2)](https://man7.org/linux/man-pages/man2/open.2.html)

/proc/self/fd exposes the current process's descriptors through procfs links with access checks; opening those links can still fail for permissions. [Linux proc_pid_fd(5)](https://man7.org/linux/man-pages/man5/proc_pid_fd.5.html)

Node22.22.1 exposes FileHandle.fd, descriptor stat/read/close, directory/file open flags and path-based filesystem operations. [Pinned Node22.22.1 filesystem API](https://nodejs.org/download/release/v22.22.1/docs/api/fs.html)

## Candidate inference requiring design and adversarial review

A Linux-only, capability-probed internal path could anchor each non-symlink directory to a live descriptor and open each child as a single name relative to that held directory through /proc/self/fd. Directory opens would require directory/no-follow semantics; leaf opens would retain nonblocking/no-follow, regular-file fstat and actual-byte hashing. No native addon, external daemon, new serialized language or timestamp hash reuse is proposed. All selected return-byte/evidence and final inventory/config guards remain.

This is different from caching ancestor checks and later opening ordinary multi-component paths. The latter can accept a newly redirected parent; the proposed anchor would keep the opened directory identity stable during use. It still must prove that logical configured paths remain mapped to those identities when results become observable. Directory move-out/replacement/move-back, root replacement, role containment and file identity changes need explicit tests; an anchored descriptor is not an atomic filesystem snapshot or proof that a directory's current name remains in scope.

Keep the current deterministic discovery owner for logical aliases, cycles, exclusions, roles and diagnostics. Do not retain all directories or files indefinitely: define descriptor-depth/count limits and batch closure, close on every error/cancellation, and preserve actual body memory bounds. Symlinked paths, unavailable/untrusted procfs, unsupported flags, permission/resource uncertainty and unsupported platforms must use the existing complete portable path or fail explicitly; never skip a guard. A fallback must replay the whole observation rather than combine half of each backend into a verified snapshot.

The implementation would have to preserve exact same-input public graph/cache bytes and diagnostics, including canonical F-CORE at both logical placements, unrelated/ignored/untracked additions and source moves. Existing path-bound race injection must be adapted to actually trigger on descriptor-relative paths; keeping green tests whose hook no longer fires is invalid evidence. Every actual selected source still uses the strict shared reader, and source changes retry the complete operation once. Review must explicitly compare new and old race behavior, not infer security from descriptor use alone.

No latency improvement is established. First measure syscall counts, actual full S/L scans, cache parse/checksum and selected query work in a throwaway copy. Only a reviewed concrete design and meaningful adversarial fixtures could authorize production implementation; final four-CPU fresh-CLI100-sample protocol remains unchanged. This option is separate from the conditional timestamp profile research and may be rejected if equivalence, portability or cost does not justify it.

## Controlled IO diagnostic, 2026-12-16

A throwaway Linux-only synchronous descriptor traversal was exercised against the current
A14 L producer (registry `a03-2`), fixed seed, manifest inventory
`dc565abde63e2767b8d028e01eed70e23892d568a3e671fa2b5d48ae9c2b1e11`.
Fresh Node22.22.1 processes were restricted with `taskset -c 0-3`; Node reported four
available CPUs. These are three diagnostic samples, not the accepted 100-sample protocol.
The prototype scanned 12,002 regular files / 64,536,151 bytes, including the two selected
code-evidence files; every raw file digest/size matched the producer manifest. Actual
portable `loadProjectScope` scanned 12,000 architecture/consumer files / 64,526,604 bytes.

| Observation | Three fresh-process observations (ms) | Median (ms) |
| --- | --- | --- |
| Prototype descriptor IO and raw hashing | 389.15, 353.40, 337.51 | 353.40 |
| Existing full portable source scope | 6645.81, 6552.42, 6431.13 | 6552.42 |

The prototype performs 21 directory opens, 12,002 file opens/reads, 12,022 fstats and
12,023 closes, plus one initial realpath. This is a cost-isolation experiment: it omits
configuration parsing, role projection, exclusion/alias/cycle behavior, descriptor/path
rebinding final checks, cache decoding, query traversal and source-race equivalence.
It is not a security-reviewed backend, interchangeable implementation, query latency,
performance admission or production change. Raw files match; semantic equivalence is
unproved. Its only supported inference is that repeated complete ancestry work dominates
an avoidable portion of present source discovery/read cost, consistent with earlier
measured syscall attribution. Full graph serialization and three snapshot scans also
remain independent costs.

Artifacts: `evidence/anchored-scan-L-repeat.jsonl`,
`evidence/portable-scan-L-repeat.jsonl`; temporary exploratory implementation
`/tmp/root-anchored-scan-diagnostic.mjs`. Do not promote that prototype. A concrete native
plan, portable fallback contract, genuinely firing adversarial race tests and Sol review
must precede any production backend; final S/L/query/index protocols remain unchanged.
