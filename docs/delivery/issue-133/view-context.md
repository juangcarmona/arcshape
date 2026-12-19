# Authored-view context qualification

Repository: `juangcarmona/arcshape` (1421716074). Source: `c456a3cd0ca134b52263dc2f7d9069e9adf340b1`.
This completes the bounded A04-VIEW-CONTEXT slice of #133/#129. Existing view
profiles came from merged PR178; no canonical schema or product change is needed.
Arc42 remains the reader entry. No version, tag or release is published.

From a repository containing the shop example:

```sh
arcshape graph --id BLK-ORDERS --view VIEW-SHOP-CHECKOUT --format json
arcshape context --id BLK-ORDERS --view VIEW-SHOP-CHECKOUT --depth 0
```

Graph returns metadata first; context deliberately reads selected member bodies.
Both reuse authored includes facts and return located membership reasons. Paths
cannot bridge unrelated views. Coverage names the view/profile, counts unavailable
members and encountered outside-view edges, and keeps relation counts bound to
the whole snapshot. This boundary cannot establish decision/impact completeness;
decision-purpose closure is a separate request. Default output stays within 16 KiB.

Qualification at the source above:

- 96 query regressions pass: 18 authored-view cases plus 78 existing query cases.
  Cases include shop/profileless graph/context pagination, qualified view-bound
  cursors, 1024-byte text/JSON bounds, missing/wrong/filtered views, outside focus,
  lifecycle-unavailable members, relation/direction/type filters and read-only CLI.
- The actual npm tarball installs and runs graph/context --view without ProductShape;
  body/metadata, membership, reviewComplete and byte assertions pass in the existing
  installed-package smoke. The earlier smoke invocation used npx incorrectly;
  the final run uses the fixture's required `npm test` command.
- Format, lint, types, build, strict OpenSpec and all 699 current citations pass.
  Package observation: 427 files / 5,151,982 unpacked bytes, below unchanged ceilings.
- Independent Sol review approved the source and confirmed the continuation/text
  and installed-package checks. Hosted CI and integration remain separate.

Task 4.2 and spawned-process S/L targets remain open. No new performance claim,
notation family, inferred C4 level, second graph, backend or provider dependency
is introduced. Raw query and installed-package logs are adjacent.

Integration: PR180 merged at `9b2f0cf7a24b27c6040b62505cda73cb3934482f`
after all 14 applicable checks passed. Its tree equals the reviewed 076b8ef tree.
The query source above is unchanged; the combined tree 90e7a332 repeats all 96 query
checks and the installed-package smoke successfully. Adjacent logs now retain that
replay. The resulting package contains 427 files / 5,152,558 unpacked bytes. Release
automation explicitly skipped publication of the parent merge.

## Adversarial review follow-up

The [H0–H4 disposition and new evidence](review-follow-up/README.md) supersede the
96-test/package-size observation for the follow-up source. Earlier logs remain
historical. Windows qualification must come from the new hosted commit, not the
previous green Node22 result. No version or release is published.
