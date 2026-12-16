<!-- pdac-scope: cited -->

# Tasks

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## 1. Admit the core registry contract

- [ ] 1.1 Record the exact accepted #130 registry, graph-envelope, section/profile rules and conformance fixtures revision and evidence; verify implementation notes use its field names, relation cardinalities, and version rules before core graph work begins.

## 2. Establish shared scoped source inventory

- [ ] 2.1 Implement normalized root/exclusion resolution and deterministic source discovery; verify overlapping roots deduplicate and repository-relative scope is stable.
- [ ] 2.2 Integrate the same scoped inventory with existing section loading and reader/export selection, including callers with an explicit project root; verify custom-root exclusions are honored, legacy narrative and typed section membership work, and unsupported typed output is reported rather than silently omitted.
- [ ] 2.3 Include every authored source inside effective scope regardless of Git tracked, untracked, or ignored status unless an effective declared exclusion selects it out; diagnose traversal and symlink escape and verify inclusion, exclusion, and tree byte immutability with fixtures.

## 3. Compile deterministic graph snapshots

- [ ] 3.1 Implement registry-backed artifact identity, authored lifecycle labels, explicit exact-status selection, source/field locations, qualified references, and canonical serialization; verify default current-only selection, explicit proposed/superseded selection, filtered relation/global-rule provenance, and byte-identical graph output across reversed discovery order and repeated runs.
- [ ] 3.2 Implement authored relations, derived inverse relations, endpoint/deployment semantics, runtime `uses-interfaces` resolution to interfaces, and `steps[].relationship` resolution to connection (`LINK`) identities; verify provenance is retained and global rules do not expand into synthetic per-artifact edges.
- [ ] 3.3 Add duplicate, malformed, unknown-target, wrong-kind/cardinality, unsupported-version, and relation-cycle diagnostics; verify composition and supersession cycles fail while valid runtime call cycles remain representable.

- [x] 3.4 Complete documented `connections` inverses for source/destination elements and optional interfaces at the registry/compiler owner, preserving exact authored field/endpoint/line reasons; clarify existing deployment inverse spellings without inventing new relationship names.
- [x] 3.5 Preserve the already admitted context `product-ref` as a qualified external graph edge and visible native-query/publication stub, without local-target validation, provider invocation, copied bodies, external-owned inverses or authority claims. Verify equal-looking local/external IDs remain distinct.
- [x] 3.6 Add an independent manually authored contract oracle for every documented relation/inverse, including repeated endpoint targets, interface reasons and explicit external bindings. Advance compiler identity, reject old incomplete caches, and verify same-input filesystem/provided-byte/virtual/history parity and affected fixture counts. Run actual focused query/publication checks; keep citation-index and full S/L qualification open.

<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

## 4. Add content freshness and explicit index lifecycle

- [ ] 4.1 Implement content-bound snapshot provenance and read-only fresh loading; verify same-size edits with restored timestamps, changed configuration/inventory, ignored and untracked source changes, and concurrent edit retry/failure behavior.
- [ ] 4.2 Implement plain explicit `index` build using disposable metadata, relation, citation references, and body offsets; verify cache bytes contain no copied narrative bodies and writes stay inside declared cache paths with atomic replacement.
- [ ] 4.3 Implement strictly read-only `index --check`; verify missing, corrupt, stale, and current cache states are reported without creating, changing, or deleting cache data or a cache-local `.gitignore`.
- [ ] 4.4 Implement corrupt/missing/version/scope-mismatched cache fallback for read-only graph operations; verify they rebuild in memory or fail explicitly and do not mutate ignored, untracked, or authored files.
- [ ] 4.8 Complete task 4.2's remaining located native citation lookup data in the independent version-2 cache envelope, using the admitted #134 parser and graph-owned safe reads; document the representation and verify deterministic source/offset/hash/syntax observations, complete zero-reference coverage, invalid-UTF8 limits, and unchanged public graph bytes against a manually authored reference oracle.
- [ ] 4.9 Verify old/incomplete/tampered/duplicate/out-of-scope lookup metadata cannot qualify a cache; exercise actual source changes, restored timestamps and added/removed ignored or untracked consumers, malformed long comments, and syntax examples in live/fenced/escaped/raw-HTML comments. Prove index build stays within owned paths, all read-only check/query fallback variants retain full recursive inventories, fresh cached metadata avoids parser/browser imports, and no ProductShape invocation occurs. Run actual packed public CLI and shared graph/citation/history/proposal/reader checks; keep full S/L performance open.
- [x] 4.5 Overlap sorted per-directory source-path containment checks in fixed batches of at most 32 while processing outcomes in deterministic sorted depth-first order; verify graph bytes and diagnostics match the sequential baseline on F-CORE and adversarial race/symlink/cycle/add/delete/config/exclusion fixtures, then record scoped S/L discovery timings without claiming full A03-AC7 qualification. Evidence: F-CORE graph JSON SHA-256 `96cdbcd69862d1757df97999141b330f76dab5cbc8285cd17113d842ec4b4d51`; traversal diagnostics match the sequential fixture exactly; the bounded race suite and repository verification pass. On Linux x86_64 (`bastion`, Node v22.22.1), default-seed scoped discovery took 976.3 ms for S (1,000 artifacts/200 consumers; 1,200 inventory files) and 7,556.9 ms for L (10,000/2,000; 12,000 inventory files), with zero traversal/configuration diagnostics. These are single-run discovery diagnostics, not A03-AC7 qualification.
- [x] 4.6 Reuse the already computed raw SHA-256 as the normalized citation digest only when the bytes contain no carriage return; use the admitted v1 helper for all other bytes. Verify literal digest vectors and equality with the helper for BOM, binary, subarray, trailing-byte, LF, CRLF, and lone-CR inputs, and preserve F-CORE graph bytes. Evidence: 8 fixed vectors (empty, ASCII, BOM/UTF-8, binary/trailing bytes, LF, CRLF, lone CR, Buffer subarray) match both literal raw/v1 digests and the admitted pure helpers; F-CORE serialization remains at SHA-256 `96cdbcd69862d1757df97999141b330f76dab5cbc8285cd17113d842ec4b4d51`; graph suite passes 27 tests.
- [x] 4.7 Keep root normalization linear and reject absolute or empty roots before trimming; replace sanitizer-like regex in the malformed `--!>` test fixture with direct terminator construction. Verify large valid slash suffixes in a bounded child, located unsafe-root diagnostics, and unchanged `NONCANONICAL_COMMENT_TERMINATOR` behavior. Evidence: bounded child completed normalization of 200,000 trailing separators and preserved the valid relative root; `/`, `////`, and an absolute root each return located `SOURCE_ROOT_ESCAPE`; the citation parser test still reports `NONCANONICAL_COMMENT_TERMINATOR` for `--!>`.

## 5. Add guarded virtual proposals

- [ ] 5.1 Bind proposal guards to the admitted #134 pure helper at `535ae41` (normalized whole-byte `Uint8Array`, SHA-256 v1, 64 lowercase hexadecimal characters); verify its vectors and do not wait for or implement the full verifier.
- [ ] 5.2 Implement complete-file proposal parsing and explicit replacement, addition, and removal guards using the admitted #134 digest contract; verify missing, stale, duplicate, conflicting, unused, malformed, and overlapping guards return located failures.
- [ ] 5.3 Build a separate virtual graph, strip proposal-only guards from artifact validation while retaining source locations, and recheck bases before returning; verify current graph bytes and source files remain unchanged.
- [ ] 5.4 Verify additions require absence, same-layer IDs collide, replacements preserve qualified identity only when explicitly guarded, and default graph/publication selection remains current.
- [ ] 5.5 Repair the actual canonical F-CORE proposal/lifecycle defect using the full coherent validation universe before explicit current/proposed selection. Verify empty and valid guarded IF-RESERVE overlays preserve current ADR-0002 superseding superseded ADR-0000 and distinct proposed ADR-0001, while actual referenced-target removal and stale/duplicate guards still fail. Exercise filtered and unfiltered inputs, real validate/impact consumers, effective citation scope and full Git/cache/saved-state immutability without changing authored history or promoting lifecycle.

## 6. Expose graph entrypoints and qualify integration

- [ ] 6.1 Add the graph/index API and command dispatch with per-command dynamic imports; verify a fresh cached metadata route avoids publication/browser dependencies while explicit compilation still loads its parser dependencies.
- [ ] 6.2 Run graph, inventory, freshness, and overlay conformance suites over the admitted #130 fixtures; verify A03 acceptance assertions AC1–AC6 and AC8 have recorded evidence.
- [ ] 6.3 Run repository-level compatibility checks for the existing validation, reader, and site build paths; verify no existing section or authored Markdown behavior regresses.
- [ ] 6.4 After admission of the exact #142 A14-PERF-SEED revision, seed, manifests, and named measurement environment, run S/L index and query measurements; verify A03-AC7 reports source bytes, cache bytes, freshness status, and measured construction results without weakening correctness.

## Workflow follow-up

- Review the implementation and evidence with the designated Sol reviewer; do not sync or archive before review.
- Refresh ProductShape citations after any cited product artifact changes, and verify all current OpenSpec documents have valid scope declarations and current citations.
