# Claude review follow-up for PR182

Repository: `juangcarmona/arcshape` (1421716074). Reviewed base: `153f114`.
This addresses H0–H4 from the pasted Claude review. [Source digests and checks](receipt.json)
bind the local evidence to the implementation. PR180 remains merged and is not rewritten.

| Finding | Disposition and evidence |
| --- | --- |
| H0: Windows Node24 test timeouts | Confirmed in CI run 50472722152 / job 155737245147: exactly three new integration cases exceeded 5000 ms. This suite now uses the existing 20000 ms Windows integration allowance; other platforms retain 5000 ms. Latency qualification targets are unchanged. New hosted Windows qualification is pending. |
| H1: parallel connection titles | Confirmed by the [failing regression before the fix](inspector-before.log). Each peer now retains all canonical connection IDs/titles and source links, in incoming and outgoing groups. Located facts remain available and projection does not mutate the graph. The inspector loads no narrative until requested. |
| H2: boundary counts | Accepted as a distinction between graph arcs and authored facts. `outsideViewEdgeCount` retains its raw meaning for compatibility. New `outsideViewRelationshipCount` deduplicates inverse arcs by authored provenance and excludes view-authored membership/profile facts. The real CLI reports raw 4/4/8 and logical 2/2/2 for incoming/outgoing/both in the minimal fixture. No claim is made to reproduce the reviewer's 76/38 simulation. Counts remain direction/depth observations, not complete dependency or impact totals. |
| H3: 1024-byte minimum | Documentation now distinguishes the accepted request floor from the required response size. Both graph and context return bounded `BUDGET_TOO_SMALL` and succeed when retried at their reported `requiredMinimum`, preserving whole units. No default or budget guard was weakened. |
| H4: changeset category | The additive CLI feature is marked minor, consistent with comparable additions. No package version, tag or release is produced. |

## Verification

- [102 query tests](queries.log): 24 authored-view cases plus 78 existing query cases. New coverage includes real CLI counts in both commands and every direction, context cursor binding, and exact-budget retry for graph/context. Existing missing/wrong/outside/filtered-view failures, body isolation and source freshness remain covered.
- [26 projection/inspector tests](inspector.log): both peer directions, all connection identities/titles, unchanged canonical graph, distinct source links and no eager body requests.
- [Installed-package smoke](package.log) passes without ProductShape, including the actual `--view` commands and publication compatibility. The first local invocation lacked this host's established `GITHUB_ACTIONS=true` browser settings and failed Chromium sandbox startup; the recorded successful rerun changes no package code or assertions.
- Format, lint, type checking and build pass. All 27 OpenSpec changes validate; both changed specifications also pass strict validation. Provider-aware validation reports 699 active citations current, zero errors/warnings. Historical archived citations are outside that current-change gate.
- Actual tarball: 427 files / 5,155,324 unpacked bytes, below the unchanged 440-file / 5 MiB ceilings.
- The [real CLI observations](boundary-cli.jsonl) are executed child processes, not a graph simulation.

## Desktop walkthrough

[Selected component and both connection links](01-parallel-connections.png) →
[the second connection's canonical source](02-canonical-source.png).

The browser starts in arc42 section 05, follows its focused-order link, selects
Orders, and opens the additional connection source. This is an isolated copy of
the fictional shop with one extra explicit Orders–Catalog connection; the
accepted sample architecture is unchanged. The screenshot is a regression case,
not a claim that the shop implements an availability guarantee. Both links are
visible before narrative loading; opening the source requests one body. The
[receipt](tour.json) records zero page errors and zero external requests.

The existing port 8865 preview remains on the merged reader. These captures do not
silently replace it with an unmerged candidate. Arc42 remains the entry; R6, the
single canonical model and the human checkpoint before another notation family
remain in force. Performance task 4.2 and hosted qualification remain separate.
No additional independent model review is claimed for this follow-up.
