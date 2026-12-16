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

## Reviewed follow-up

Sol also admitted complete task 2.2 at
`7f45bb9dcce0457282d866294758c50fa68e4125`. Six actual public Obsidian adapter
tests pass. The added cases load an existing v1 files-only manifest without
converting its bytes during preview, and remove an included source while
preserving orphan destination bytes and the original ownership digest.
Existing cases cover the managed sidecar, optional provenance, copies, repeats,
read-only preview and local-edit conflicts. No new runtime change was needed.

Reviewed `a46d31feed776d31e98aab8a7f6d682ccdf45484` adds actual named
missing-target and absent-provider assertions to sanitized Confluence output.
The provider's owned local binding is removed and a fresh fixture resolution
root confirms absence; it remains distinct from checking not being requested.
The author passes the actual test in 20.80 seconds. Task 3.2 remains open for its
narrow public-native-creation fixture requirement; the broad state-set gap is
resolved. Platform and complete adapter matrices remain separate.

The public-native-creation gap is resolved at Sol-admitted
`7d5ad5efe3d16ffca0e04c1905bf14882e4a6bbb`: all five native pins originate
from the actual CLI against valid targets. Ordinary edits, rename, removal and
encoding mutation derive the recorded states. An exact five-ID public verifier
map precedes the sanitized adapter assertions. This completes task 3.2's named
native/product state set; other matrix and platform tasks remain open.
