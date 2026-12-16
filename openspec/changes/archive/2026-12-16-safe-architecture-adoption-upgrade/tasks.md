<!-- pdac-scope: cited -->

# Tasks

## 1. Admit inputs and implement read-only planning

- [x] 1.1 Record admitted producer revisions: #130 section profiles `51855db4dac65d46d5ed6eef10b09364f146ab5d`; #131 templates `3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050`; #132 graph source `855fc7313745b2342f496fb2cb5dd782fb27708c` with provided-byte compiler and guard `7230e40d422b2b163502d436ae5141ae6d9270fe` / `d2fdd9a285b260ad0636af1b6d005a45c804295d`; actual #136 core at `293cf2fe597f5751b0a6db6545f90c6a2120ff86` plus its shared parser dependency `049ebe6cf16f02c0f011c052d0e405278301eda5` calls as `runValidate(args, { cwd, emit: false })`. Verified by importing the runtime, invoking compatibility validation (exit 0; graph, structure, and source snapshot verified), and enumerating the graph, profile, citation, proposal, and descriptor-safe evidence APIs.
- [x] 1.2 Implement content-based flat/directory/mixed-v1/v1 discovery and root/ADR/citation/diagram/capability/provider inventory; verify the complete documented layout matrix including explicit localized roots and out-of-09 ADR safe-mapping/conflict cases.
- [x] 1.3 Add upgrade --dry-run, versioned schema/plan identity and bounded text/full JSON reports; verify determinism, exact declared footprint and exits 0/1/2, plus whole-line 16 KiB text accounting.
- [x] 1.4 Implement the two closed migration rules with explicit profile input; verify absent config, idempotent equal profile, original-prefix append and parsed deep equality, and conflicts for different profile/unsupported YAML/unknown contracts; document supported cases and manual extraction.
- [x] 1.5 Verify read-only planning with actual hidden/ignored/untracked/Git index/cache inventories before/after, including stale/missing caches and no Git; document package/capability update separation and prove no default provider subprocess/network access.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

## 2. Implement guarded application with owned recovery

- [x] 2.1 Validate imported plans as untrusted closed operations and reconstruct permitted target bytes; verify altered payload/root, unknown versions/operations, arbitrary target requests, traversal/symlink/FIFO substitutions and collisions fail before target writes.
- [x] 2.2 Implement complete selected preflight, recognized exclusive operation ownership, durable bounded preimages and atomic per-file application; verify concurrent apply/apply-rollback serialization and unknown/dead-owner behavior using actual child processes.
- [x] 2.3 Implement recognized checkpoint resume and completed-operation idempotence before stale-plan rejection; verify real bounded child interruption after preparation and after target publication, exact reapply no-op and unrelated stale-precondition refusal.
- [x] 2.4 Implement explicit --rollback with owned postcondition and preimage checks; verify exact byte/absence restoration, repeated rollback, corrupt/redirected journals and later edits preserved in dirty/untracked and non-Git fixtures; document recovery/conflict commands.
- [x] 2.5 Verify all authored documents, current/stale native/product pins, ADR numbering/history/filenames, diagrams, external mappings and provider customizations remain byte-identical across apply/resume/rollback except declared configuration operations; document localized/out-of-09 manual conflict handling. Exact byte inventories cover ordinary apply/reapply/rollback and real prepared/published child interruption/resume; a separate public ProductShape fixture confirms one current record before provider loss and preserves its authored source/model/config through failed post-validation and rollback. See `evidence/preservation-and-packed-cli-52e946a.md`.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## 3. Integrate validation and qualify the packaged upgrade

- [x] 3.1 Integrate actual #136 pre/post validation with exact repairable-precondition policy, independent coverage and actionable failures; verify post-validation failure retains recoverable checkpoint state without unrequested rollback; document exit/report outcomes. A focused regression uses the real #136 API and qualified ProductShape provider, removes the adopter-local provider binding after target publication, confirms the post-validation failure retains an `applied` journal and target bytes, then explicitly rolls back to the exact original config.
- [x] 3.2 Integrate explicit optional #135 product checks without making them a standalone prerequisite; exercise absent and actual supported product-bound provider paths and preserve one product authority and unchanged pins.
- [x] 3.3 Exercise installed packed CLI dry-run/apply/reapply/interrupt/resume/rollback through the complete adopter matrix and A09-AC1..9; record exact revision/environment, unchanged authored/navigation bytes and every remaining integrated acceptance gap.
  - Four-pin installed lifecycle and final byte preservation now pass the combined root replay at `4a09811`; see `docs/delivery/epic-129/evidence/installed-followup-4a09811/review.json`. This task remains open for its complete adopter/platform matrix.
- [x] 3.4 Run appropriate full repository verification and native validation, verify complete current ProductShape provider enumeration and refresh only genuinely changed consumption citations; run conventional commit checks and obtain independent Sol source review before candidate admission.

<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Workflow follow-up

- Sync/archive only actual completed delivery tasks after review and preserve exact canonical spec history through the native OpenSpec workflow.
- Keep isolated candidate integration distinct from issue closure, #142/#143 qualification, real-reader stable eligibility, release-line merge and package publication.

## Installed functional follow-up — 2026-12-16

Sol accepted the source-guard ordering fix and strengthened cache-absence observation. Root passes 713 source tests in a fresh checkout, the two localized Git/non-Git journeys after the final test-only correction, quality checks, strict native validation and 644 current active citations. [Exact sources, oracles and limits](../../../../docs/delivery/issue-138/evidence/guard-order-b857432/review.json) distinguish the recording-provider instrument from real qualified provider acceptance. Tasks 3.3 and 3.4 stay open for complete installed/platform acceptance and current hosted analysis; this is a bounded functional increment.

## Final owned-scope acceptance — 2026-12-16

The preceding checkpoints retain their historical pending state. At reviewed
`f2c4973`, all six required OS/Node checks now pass; Linux/macOS each execute 716
cases, and Windows executes all 19 packed cases plus 683 other cases with 14
declared skips. [The hosted receipt](../../../../docs/delivery/epic-129/evidence/hosted-f2c4973/review.json)
records actual job IDs, resolved Node versions, required checks and merge
`b4b03b8`, whose tree equals the reviewed head. Sol confirmed no remaining owned
functional gap; [the acceptance map](../../../../docs/delivery/issue-138/acceptance-map.md)
binds AC1–AC9 without converting skipped cases or provider instrumentation into
qualification. Strict changed-native checks and 644 current citations retain
their earlier execution/source bindings. Tasks 3.3/3.4 are now complete for this
owned scope. Performance, other epic scopes, six real readers and stable
publication remain separate; the stable publisher was skipped.
