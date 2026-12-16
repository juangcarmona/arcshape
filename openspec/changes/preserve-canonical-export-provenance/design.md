<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md for intent. At candidatef9a5cff, base reader/Confluence pages use loadDocs, while Obsidian collectMarkdown and Confluence include collection have independent walkers. A component-only Marked/DOMPurify probe retained readable anchors but removed citation comments. Current commands already have destination manifests, conflict rules and opt-in writes; this change preserves those controls.

## Goals and boundaries

Use one allowed source projection and truthful reference mapping across existing targets. This work supplies adapters and fixture evidence; it does not introduce another authored graph, publish to a real service, rewrite source links or add a new diagram language. #139 owns publication unit selection/routes, #134 native observations, #135 optional product observations and #138 upgrade operations. The standalone adapter path can start after actual #139 API admission; integrated completion requires #135/#138 evidence.

<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Decisions

### Shared pure projection and supplementary includes

Reuse or factor #139's actual pure source/publication projection into a shared helper; never invoke site build as a dry-run because it writes outputs. Keep selected architecture bodies, canonical repository paths, qualified IDs, lifecycle and citation observations separate from target rendering. Use the same snapshot/safe byte-reader owner. No target may independently recurse source trees.

Preserve explicit --include for supplementary Markdown through an operation-scoped declared include selection under the graph owner's containment/exclusion policy. Exclusions and default-current typed lifecycle remain authoritative. Files outside architecture-role roots remain supplementary and cannot become typed architecture authority. Reject selected cache/private proposal roots under the same known inventory rules; do not infer ProductShape private layout or expand product bodies. Include-only nonarchitecture Markdown remains permitted when explicitly selected and allowed; report its supplementary role and unchecked citation state. If the admitted producer lacks an include-safe public seam, add it once to that shared owner with tests before either adapter calls it. This keeps explicit include intent without preserving an unsafe walker.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

### Stable destination mapping

Keep existing relative/common-root destination mapping and Confluence page IDs; identify each emitted unit by sourcePath, optional qualified ID, destinationPath/page mapping, lifecycle and source digest. Reject collisions, escaping paths and ambiguous mapping before writes. Do not silently relocate legacy destination files when adding an include; surface existing ambiguous mappings as conflicts. Source-to-target links use this mapping. Unsupported qualified routes become readable ID plus repository-relative source link and a limitation, not a broken promise of external Explorer interactivity.

Obsidian keeps .arcshape-sync.json version1 files digest semantics compatible. Add an optional provenance object with schema arcshape/export-provenance-v1 and unit mappings; older manifests lacking it continue normally. Keep a generated readable _arcshape-provenance.md destination sidecar with an explicit generated/canonical-source notice, per-unit identity/source/lifecycle, citation observations and target limitations. Manage it through the same digest/conflict rules; refuse collision with any authored destination mapping. Never insert generated backlinks or provenance into copied Markdown. Report orphaned files without deleting them.

### Safe readable Confluence fallback

Build visible provenance from source observations before sanitization, using escaped text through the existing renderer/sanitizer path. Append a compact source/provenance section per page: qualified identity where available, canonical path, actual observation, as-of source/graph digest, navigation/lifecycle distinctions and unchecked/unsupported limitations. Keep readable authored link labels. Do not inject a native marker into output as proof of verifiable round trip. Native and PDaC reports remain separate; no ProductShape body expansion.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-SYNC-ARCHITECTURE-DOCS" digest="sha256:eea2764fd67e5e75df376230b55b8ae83eb194be5cea3056b2a0905f31872b9e" -->

### Observation and write boundaries

Default export does not spawn ProductShape. Explicit optional product checks use #135's shared adapter and preserve its availability and per-reference status/cause. No selected check yields unchecked, not current. A signature is content drift evidence, never decision approval. Bind the projection to #132 scope/snapshot helpers and actual selected byte checks, retry whole operation once, then fail SOURCE_CHANGED. Recheck before first target mutation; do not promise a multi-page transaction after external network writes. Existing destination version/conflict handling applies to subsequent remote writes.

Keep current CLI exit behavior: successful projection/sync0, source/scope/mapping/destination conflict or operational failure1; invalid invocation2 through the existing command dispatcher. Target feature limitations may coexist with a successful explicitly partial projection, but must be in the result and readable provenance. Coverage states whether selected units/citations were checked; empty counts never imply verification.

### Compatibility and fixtures

Audit reader/diagram bundle/native preview, ADR template/section09, Obsidian and both Confluence paths in an executable inventory table listing source selector, supported identities/links/markers and explicit limitations. Preserve public command arguments and add only optional repeatable --status and explicit product-check selection consistent with actual #139/#135 flags. Unknown or invalid states fail invocation; default current.

Exercise F-LEGACY/F-MIXED and canonical25-file F-CORE. Produce native current, stale, unavailable and moved-navigation cases through the public creation/verifier APIs. For product cases use the public provider fixtures, never a private parser. Compare ordinary Markdown and #139 folder/snapshot provenance; test actual sanitization result. Apply #138's actual configuration-only upgrade to a fixture and compare ADR/diagram paths; unsupported localized/out-of09 cases remain declared conflicts, not invented file moves. Real external sync is out of this delivery; mocks return deterministic destination version/ownership data.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

## Acceptance mapping

| A13 criterion | Evidence |
| --- | --- |
| AC1 | Legacy/mixed Markdown + fixture exports preserve section/ADR/diagram links and source hashes. |
| AC2 | Native/product state cases, moved navigation and actual sanitized fallback retain identity and observations. |
| AC3 | Local vault and mocked single/multipage Confluence mappings, destination conflicts, no copied product definitions. |
| AC4 | Actual upgrade fixture pre/post links, explicit unsupported mapping conflicts. |
| AC5 | Ordinary Markdown, #139 folder/snapshot and target reference parity; absent-provider limits visible. |
| AC6 | Qualified route fallback, existing ADR/native/Mermaid links, canonical source byte checks. |
| AC7 | Excluded cache/consumer/proposal and script-like metadata, typed outside layout, located limitations. |

## Risks and trade-offs

- External formats lose interactive behavior and comment markers → visible generated provenance and explicit target limitations; no round-trip claim.
- Existing include mapping can be ambiguous → preserve known mapping or fail visibly before writes, never infer a relocation.
- Separate destination writes are not one transaction → retain per-file/page ownership/version conflicts and report partial results accurately.
- Optional provider and upgrade inputs are not yet integrated → leave their acceptance tasks unchecked until actual producer evidence exists.

## Migration plan

First admit actual #139/#134 producer APIs and run the local compatibility fixtures. Existing v1 Obsidian manifests load without conversion; provenance is optional added destination metadata. Rollback uses source control/package rollback and the existing destination ownership rules, never destructive vault or remote reset. No authored file migration is included.
