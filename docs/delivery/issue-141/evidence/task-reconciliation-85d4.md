# Export task reconciliation

Luna inspected the candidate at `85d4d68db0954a3b3fdc436a54cd5d714528c127`;
Sol confirmed these two complete task criteria on 2026-12-16. No new tests ran
for this reconciliation. Relevant runtime and tests match public candidate
`b9876891f522fc24a7a936c6506bb0a79f278ea8`, whose Windows Node 22 quality job
[passed](https://github.com/juangcarmona/arcshape/actions/runs/49770275780/job/153326975734).

| Task                    | Evidence                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3 Shared projection   | `projectAllowedArchitectureUnits` in `publication.mjs` serves publication and `export-projection.mjs`. Export uses shared inventory, exact includes, selected-byte length/digest checks, whole-operation retry and final freshness verification. `tests/canonical-export-projection.test.mjs` covers include boundaries and actual source-change retry. No writing site build is invoked. |
| 2.3 Confluence adapters | `export-provenance.mjs` escapes canonical labels and observations before single/multipage adapters sanitize. `tests/confluence-single.test.mjs` checks final sanitized supplementary provenance. `tests/confluence-pages.test.mjs` covers complete page mappings, repeated sync, remote-edit conflicts and versioned updates.                                                             |

This supplements [installed-public-cli.md](installed-public-cli.md): its real
packed single-page matrix and these adapter-level mapping/conflict tests are
distinct evidence. Neither proves a live service or the complete installed
conflict/provider matrix.

`tests/export-provenance-states.test.mjs` separately verifies actual public
ProductShape current/stale/unresolved preconditions and their final sanitized
Confluence labels. Native content/navigation states include moved targets and
invalid-encoding unavailability. The exact admitted result is recorded in
`docs/delivery/epic-129/evidence/query-qualification-followup.json` under
`sanitizedExportStates`. These results do not alone complete tasks 2.4 or 3.2;
provider absence and remaining adapter/output cells stay explicit.
