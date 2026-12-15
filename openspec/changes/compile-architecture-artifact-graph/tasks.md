<!-- pdac-scope: cited -->

# Tasks

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## 1. Admit and bind named contracts

- [ ] 1.1 Record the exact accepted #130 registry, graph-envelope, section/profile rules and conformance fixtures revision and evidence; verify the implementation notes use its field names, relation cardinalities, and version rules.
- [ ] 1.2 Record the exact accepted #134 A05-DIGEST-CONTRACT revision and vectors; verify the proposal-guard parser plan consumes that contract without creating a local digest dialect.
- [ ] 1.3 Record the exact accepted #142 A14-PERF-SEED revision, seed, and manifest API; verify planned measurements use its generated S/L fixtures and do not weaken source freshness.

## 2. Establish shared scoped source inventory

- [ ] 2.1 Implement normalized root/exclusion resolution and deterministic source discovery; verify overlapping roots deduplicate and repository-relative scope is stable.
- [ ] 2.2 Integrate the shared inventory with existing section loading and reader/export selection; verify legacy narrative and typed section membership work while unsupported typed output is reported.
- [ ] 2.3 Diagnose traversal and symlink escape, proposal/cache exclusions, ignored and untracked sources, and private/generated inputs; verify with fixture coverage and an ignored/untracked tree byte-immutability check.

## 3. Compile deterministic graph snapshots

- [ ] 3.1 Implement registry-backed artifact identity, lifecycle, source/field locations, qualified references, and canonical serialization; verify reversed discovery order and repeated runs produce byte-identical graph output.
- [ ] 3.2 Implement authored relations, derived inverse relations, endpoint/runtime/deployment semantics, and scoped global applicability; verify provenance is retained and global rules do not expand into synthetic per-artifact edges.
- [ ] 3.3 Add duplicate, malformed, unknown-target, wrong-kind/cardinality, unsupported-version, and relation-cycle diagnostics; verify composition and supersession cycles fail while valid runtime call cycles remain representable.

## 4. Add content freshness and explicit index lifecycle

- [ ] 4.1 Implement content-bound snapshot provenance and read-only fresh loading; verify same-size edits with restored timestamps, changed configuration/inventory, untracked additions, and concurrent edit retry/failure behavior.
- [ ] 4.2 Implement explicit index build/check using disposable metadata, relation, citation references, and body offsets; verify cache bytes contain no copied narrative bodies and writes stay inside declared cache paths.
- [ ] 4.3 Implement corrupt/missing/version/scope-mismatched cache fallback; verify read-only operations rebuild in memory or fail explicitly and do not mutate ignored, untracked, or authored files.

## 5. Add guarded virtual proposals

- [ ] 5.1 Implement complete-file proposal parsing and explicit replacement, addition, and removal guards using the admitted #134 digest contract; verify missing, stale, duplicate, conflicting, unused, malformed, and overlapping guards return located failures.
- [ ] 5.2 Build a separate virtual graph, strip proposal-only guards from artifact validation while retaining source locations, and recheck bases before returning; verify current graph bytes and source files remain unchanged.
- [ ] 5.3 Verify additions require absence, same-layer IDs collide, replacements preserve qualified identity only when explicitly guarded, and default graph/publication selection remains current.

## 6. Expose bounded graph entrypoints and integration

- [ ] 6.1 Add the graph/index API and command dispatch with per-command dynamic imports; verify a fresh cached metadata route avoids publication/browser dependencies while explicit compilation still loads its parser dependencies.
- [ ] 6.2 Run graph, inventory, freshness, and overlay conformance suites over the admitted fixtures and S/L seed manifests; verify all eight A03 acceptance assertions map to recorded evidence and snapshot provenance.
- [ ] 6.3 Run repository-level compatibility checks for the existing validation, reader, and site build paths; verify no existing section or authored Markdown behavior regresses.

## Workflow follow-up

- Review the implementation and evidence with the designated Sol reviewer; do not sync or archive before review.
- Refresh ProductShape citations after any cited product artifact changes, and verify all current OpenSpec documents have valid scope declarations and current citations.
