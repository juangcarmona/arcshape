# Producer contracts reconciled for issues 140 and 141

This is a retrospective source-contract reconciliation at candidate revision
`ad7a0b95b9ddd41c24f5e9ce9fba6c4e492d4b7d`. It records the
interfaces the explorer (#140) and provenance export (#141) consume. It does not establish that
these contracts were admitted before core runtime work, so #140 task 1.1 retains that unmet
chronology condition. Sol independently verified the seven source hashes, mappings and adjacent
input boundaries; this record completes #141 task 1.1, which has no before-runtime condition.
No new tests ran for this documentation review.

## Accepted producer inputs

| Producer         | Contract consumed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Source anchors                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #131 templates   | The registry is the authority for `arcshape/v1` artifact kinds and their required common and kind-specific fields. The template catalog routes to per-kind guidance; guidance derives the supported kinds from the registry. F-CORE supplies an independent identity/relationship oracle.                                                                                                                                                                                                                                                                                                                                               | Accepted template source revision `3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050`; [registry](../../../../packages/cli/src/architecture-artifacts/registry.mjs), [catalog](../../../../packages/cli/src/templates/architecture/catalog.md), [guidance](../../../../packages/cli/src/templates/architecture/guidance.mjs), [routes](../../../../packages/cli/src/templates/architecture/routes.mjs).            |
| #134 citations   | The public citation verifier reports six independent pin states: `current`, `stale`, `missing`, `malformed`, `unsupported`, and `unavailable`. Navigation resolution is a separate observation; it is not lifecycle approval, and neither is a ProductShape observation.                                                                                                                                                                                                                                                                                                                                                                | [verifier](../../../../packages/cli/src/architecture-artifacts/citations/verify.mjs), [citation creation](../../../../packages/cli/src/architecture-artifacts/citations/create.mjs), [publication state projection](../../../../packages/cli/src/arc42-site/publication.mjs). Source lineage includes `515c22a`, `47c1e02`, `2855a6d`, and `1312c16` (all `Refs #134`).                                   |
| #139 publication | Folder and snapshot builds emit `arcshape/publication-v1`: graph/compiler/contract versions, scope and inventory fingerprints, source revision and renderer, roots, coverage, nodes, edges, external references, units, and resources. Nodes retain qualified artifact IDs; `unitKey` maps to a source unit, and resource keys map to `units/<key>.js`. The shell routes by qualified ID (`#/artifact/<encoded-id>`) and loads only allowlisted units, retrying failed loads. Product observations are included only after explicit `--include-product`; they are observations as of that publication, not historical product approval. | [publication producer](../../../../packages/cli/src/arc42-site/publication.mjs), [build and provider option](../../../../packages/cli/src/arc42-site/generate.mjs), [shared projection](../../../../packages/cli/src/arc42-site/export-projection.mjs), [route and loader](../../../../packages/cli/src/arc42-site/shell.mjs). Source lineage includes `ea774b0`, `3d7b9ac`, and `8cab437` (`Refs #139`). |

The source files above are bound to this candidate by SHA-256: registry
`aeac19bc3d4206439a58938973899c61b7e1c2c098900b8569e434fcdb1b4bcc`, citation verifier
`0b8a15d9477dd88013c847484909f8a20d5ec73a8340b5be4c7cd9e21b03e674`, publication producer
`43c6e66c6fb0f1f383dd77ec682b85ba21698390d10c8b9d5f3edaba3b41add3`, generator
`077e3edd73d68b7cc30883ad113e716611241723b7df7e74b0bf85201da116bd`, projection
`047509db43334768cc88312ee4fca38d9df220f6f63e31bff370bca9550ea7fe`, and shell
`84f1cea21d3b4401c48180730b7602c3e32df0b3437a02583eb1d42f5622e5af`.

## F-CORE identity and body mapping

The [F-CORE relation manifest](../../../../packages/cli/src/templates/architecture/examples/f-core/expected-relations.json)
has SHA-256 `e972a516c29b9ee3a555e1727c4fc517cb549b50af425f5344d1ba1b542c7b4b` and declares 25
qualified artifact identities and 44 authored edges. The existing
[conformance record](f-core-graph-conformance.json) reports 25 nodes, 44 authored edges and 44
derived inverse edges; it is bound to source revision `754ff0866d076d5971b7cb413393644b7ac2eaaa`
and reviewed core revision `855fc7313745b2342f496fb2cb5dd782fb27708c`. That record is a local
Linux conformance probe, not full issue, platform, or performance qualification.

The existing [publication test](../../../../tests/architecture-publication.test.mjs) compares the
published IDs and authored edges with the fixture oracle, checks graph order/status and source
coverage, and verifies that bodies are loaded from emitted unit resources rather than copied into
the initial page. Its fixture contains 25 typed artifacts plus 13 overview/section sources (38
units). A qualified ID remains the route identity; the unit key is derived from the source path,
so a path move can change the unit key while preserving the ID and route. The existing
[routing test](../../../../tests/architecture-publication-routing.test.mjs) exercises that mapping
for file and `/preview/docs/` builds and the resource-load retry. These are existing assertions at
the source revision above; this reconciliation did not rerun them.

## Explicit adjacent inputs and remaining boundaries

- #135's accepted compatibility boundary is the public
  [`product-provider-v1` adapter](../../../../packages/cli/src/product-provider-v1.mjs): provider
  use is explicit and optional; no copied product model or default provider invocation. The
  later [packed-provider qualification](optional-provider-packed-15cf.md) binds the real supported
  provider to reviewed `15cf9ed` and its six required OS/Node jobs, retaining Windows skips.
  #135 is now closed; the completed native provider change is synchronized and archived.
  This updates provider status only and does not expand adjacent acceptance.
- #138's accepted upgrade is configuration-only profile append. Its existing evidence does not
  authorize treating authored-file moves as that upgrade. Current OpenSpec tasks 3.3 and 3.4
  remain open; the full packed matrix and complete repo/native/provider validation are unfinished.
- Native citation freshness, navigation resolution, publication lifecycle, and optional
  ProductShape observations remain distinct fields and authorities. No consumer may infer one
  from another.

The issue records remain controlling for completion: [#140 task reconciliation](../../issue-140/evidence/task-reconciliation-4438.md)
and [#141 task reconciliation](../../issue-141/evidence/task-reconciliation-85d4.md). This record
clarifies their producer inputs; it does not supply #140's missing chronology condition or claim the
broader task, package, platform, or human qualification matrices complete.
