# A03 design analysis from Terra

Read-only analysis against R3 root752501b and exploratory A01873f1b1, 2026-12-15. Actual A01 helper/schema revision, digest and performance seed require separate admission. This is planning input, not implementation or qualification evidence.

## Boundaries

- resolveScope(config, CLI roots): normalized scope and diagnostics.
- discoverSources(scope): sorted repository-relative units/classification and diagnostics, shared with reader/export.
- compileSnapshot(inventory, bytes): immutable version/scope/snapshot/sources/artifacts/authoredEdges/inverseEdges/globalRules/citations/diagnostics.
- loadFreshSnapshot(scope): graph plus cache status; read-only rebuild in memory or fail.
- overlay(base, complete proposals, guarded removals): separate virtual graph plus diagnostics.
- A04 owns result rendering, total UTF-8 envelope budget and snapshot-bound cursors.

Canonical fixed-order JSON sorted by paths, IDs and edge tuples. Fingerprint scope, compiler/contract versions and every classified source path/content digest, including relevant config/consumer sources. Store metadata, hashes, citation references and byte body offsets, never full bodies.

## Inventory and graph

Include ignored/untracked inputs; de-duplicate overlapping roots. Exclude cache/private/generated/templates and default proposals. Diagnose symlink escape/traversal. Inventory ordinary relevant narrative and ambiguous typed inputs rather than silently dropping them. Exact selection shared with site/export.

Use admitted registry for edges, including endpoint.element/interface and runtime step.relationship/direction. Preserve file/field/order provenance. Resolve local and arcshape IDs consistently; productshape stays external with no local collision. Derive and label inverse edges without duplicate authored owners. Wildcard remains one scoped global rule, not N-squared edges; absent applicability remains unknown. Only composition and supersession cycles fail. Identity survives moves.

## Guarded virtual proposals

Parse whole files. Matching IDs need replaces.id matching qualified proposal identity and digest of current actual source bytes. Additions require absence. Removal requires matching explicit --expect-base ID=digest. Reject missing/unused/duplicate/conflicting expectations, remove+replace overlap, absent base, malformed version and ID collision. Stale bytes return PROPOSAL_BASE_STALE. Remove proposal-only metadata before ordinary artifact validation, preserve its original source location separately. Validate resulting graph in memory and recheck base before output; never generate fresh guards or promote.

## Freshness and truth limits

Portable default re-enumerates paths and hashes actual classified input bytes. Compare pre/post inventories and per-file identity/stats during reads. Recheck selected/returned source bytes against hashes immediately before output. On observed race restart entire operation once, then SOURCE_CHANGED. Cache corrupt/version/scope/inventory/hash mismatch means memory rebuild or explicit failure. Only explicit index writes atomically, including a cache-local ignore file; never ignore all .arcshape.

Stat/ctime shortcuts require explicit filesystem/platform qualification and fail-closed fallback. Neither ctime nor double scan universally proves an atomic cross-file snapshot against undetectable ABA or edits after final verification; bound claims to bytes observed and detected races. Measure real S/L datasets and do not weaken freshness to meet proposed p95.

## Startup and adversaries

Current CLI eagerly imports all handlers and rendering dependencies. Dynamically import per command, with compiler/validators absent from fresh cached-query path if possible. Avoid jsdom/DOMPurify/Mermaid/Puppeteer there. Do not assume timings.

Test reversed discovery determinism; overlapping roots, exclusions and symlink escape; same-size restored-mtime, untracked/deletion/config/cache changes; injected discovery/read/recheck races and retry exhaustion; qualified ancestry/endpoints/steps; global versus unknown applicability; valid calls versus invalid composition cycles; ignored-file-inclusive tree byte immutability; every guard failure; BOM/line-ending byte vectors; subprocess import graph and existing CLI behavior.

A04 cursor binds version, snapshot fingerprint, normalized filter/order and last whole ID; reject mismatches explicitly.
