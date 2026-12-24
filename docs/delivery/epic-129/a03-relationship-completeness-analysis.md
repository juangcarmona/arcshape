---
title: Shared relationship completeness audit
status: plan-ready-source-pending
issue: 132
---

# Contract omissions

At candidate source `3583f8028b896aee59dffbf2fba5ca9c396d9c16`, the canonical contract promises endpoint `connections` inverses but `source`/`destination` lack an inverse in the registry. The existing twenty-inverse test derives its expected relation names from that registry, so it cannot detect an omitted declaration. Incoming traversal of authored endpoint edges already works; the defect is incomplete promised derived projection, not total loss of reachability.

An independent public API fixture also compiled a valid current CTX binding to `productshape:CAP-RESERVATIONS`: metadata retained `product-ref`, but graph edges were empty and depth-one native context returned no external reference/stub. The output omitted the binding entirely while still returning the local body. The provider was absent and no subprocess was needed for this reproduction. [Actual observation](evidence/product-binding-graph-probe.json).

The native existing graph change is refined at `c5f765eb1465cfc50cf0d5652516c4f704c54588` in the isolated relationship-projection worktree. Only its four planning artifacts changed. Strict native validation passed. It specifies registry/compiler-owned endpoint inverses with exact source-field reasons, one qualified external product-ref edge without external-owned inverse or provider invocation, compiler-version cache invalidation, and a manual independent contract oracle. Three exact deployment inverse spellings will also be clarified. The product baseline is unchanged: FR-ARCHITECTURE-GRAPH and FR-PRODUCT-DEFINITION-LINKS already require those behaviors, and the latter current digest was independently inspected.

Sol plan review and Luna implementation are pending. The graph source is not admitted on the strength of this note. Historical/provided/virtual compilation must retain one owner, with actual same-input parity and corrected fixture counts. Citation lookup in the index and full S/L performance remain separate open requirements. #137 currently extracts explicit product bindings from selected node metadata, which avoids losing its optional provider seam while the canonical fix is prepared; it must not duplicate graph rules.
