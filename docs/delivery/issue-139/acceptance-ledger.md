# Issue #139 acceptance ledger

This ledger reconciles the published #139 acceptance criteria with evidence
that was actually executed or is explicitly recorded. It is not a feature
completion or release qualification. Repository: `juangcarmona/arcshape`
(GitHub ID `1421716074`). Source under review: `2c71a2f59838277bada3d6989e9ff3322b33a03f`.

## Executed evidence on this source

Command:

```sh
GITHUB_ACTIONS=true PUPPETEER_SKIP_DOWNLOAD=true \
  LD_LIBRARY_PATH=/home/juan/.cache/arcshape-browser-libs/extracted/usr/lib/x86_64-linux-gnu \
  npm test -- --run tests/architecture-publication.test.mjs \
  -t 'matches the admitted F-CORE graph|selected implicit custom reader root|loads only the sections declared by the shared project profile|reports narrative sections even when the graph has no typed artifacts|records explicit body-free ProductShape observations'
```

Result: **5 passed, 7 skipped** in `tests/architecture-publication.test.mjs`.
The F-CORE browser assertion launches Chromium and Firefox. Safari/WebKit is
outside the accepted matrix. This is a focused run, not the full publication
test file or repository suite.

The F-CORE assertion compares 25 manually listed artifact identities and
authored relations with the generated manifest, then compares its selected
nodes and edges with the shared graph compiler's lifecycle projection. It also
checks a stale citation, current/proposed/superseded status selection, absent
consumer-body text across generated files, and arithmetic reconciliation of
body representation byte counts for both folder and snapshot output. Browser
checks cover folder output by file and under `/preview/docs/`, snapshot output
by file and HTTP, narrative/deep-anchor and artifact routes, browser history,
script-disabled fallback navigation, no external HTTP requests, and lazy unit
loading on the F-CORE fixture.

The other executed assertions cover a declared one-section profile; legacy
narrative output with zero typed artifacts, deterministic repeated snapshot
bytes, and dirty source changes under unchanged Git HEAD; explicit body-free
ProductShape observations and exact consumer pins; and a selected custom reader
root with its graph identity, citations, body resource, fallback, alias, and
invalid-config behavior. ProductShape observation uses a test provider fixture;
it is not qualification of an installed provider package.

## Criterion reconciliation

| Criterion                                   | Evidence and disposition                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A11-AC1 — graph parity                      | **Pass for the admitted F-CORE fixture.** The executed assertion compares generated identities and authored edges with a hand-authored oracle, and generated nodes/edges with the shared compiler projection. It checks lifecycle selection and a stale citation. This does not establish parity for every repository/profile or every citation state. |
| A11-AC2 — routing and source moves          | **Partial.** F-CORE exercised artifact and deep narrative routes, `/preview/docs/`, and Back/Forward. No assertion moved an artifact source and rebuilt while proving its qualified-ID route remained stable.                                                                                                                                          |
| A11-AC3 — static modes                      | **Pass for the exercised modes.** Chromium and Firefox ran folder output by file and HTTP, plus snapshot output by file and HTTP. The assertion checks no external requests; JavaScript-disabled folder fallback remained readable. No Safari/WebKit result is required or claimed.                                                                    |
| A11-AC4 — unsafe and excluded content       | **Partial.** The executed F-CORE build confirms its excluded consumer-body sentinel is absent from every folder file and snapshot HTML. The bounded run did not exercise the criterion's script-like Markdown, external consumer paths, or invalid-graph diagnostics. No broad safety/audit conclusion follows.                                        |
| A11-AC5 — desktop file and hosting parity   | **Partial.** Reader artifact and narrative routing were exercised in folder file/HTTP and snapshot file/HTTP modes. Explorer interactions were exercised only over the non-root HTTP folder route; desktop visual acceptance is owned separately by #140. The full file-mode Explorer graph/detail interaction was not established here.               |
| A11-AC6 — snapshot and source safety        | **Partial.** Repeated identical legacy snapshot builds produced identical bytes; editing source under unchanged HEAD changed the inventory fingerprint and snapshot bytes. F-CORE checks consumer-body exclusion. The executed assertions do not establish all post-build edit/site-label behavior or every excluded/private source case.              |
| A11-AC7 — on-demand detail                  | **Partial.** F-CORE browser assertions show the folder overview starts without unit JavaScript requests, selecting an artifact loads a unit, and navigating to Explorer does not load more units. The F-PERF-L selected-body flow was not measured, so large-profile behavior remains unqualified.                                                     |
| A11-AC8 — deterministic offline publication | **Partial.** Deterministic repeated bytes, dirty-source provenance change, local-resource browser behavior, consumer-body exclusion, and F-CORE body-byte accounting were exercised. Complete S/L measurement, repeated controlled timing, final latency qualification, and human acceptance are outstanding.                                          |

The separate recorded S/L sample in
[`fperf-folder-publication.json`](evidence/fperf-folder-publication.json) is
indicative, not SLO qualification. It records a **43,581,734-byte F-PERF-L
initial index** and explicitly lacks warm/cold repetitions, controlled host
isolation, percentile aggregation, and user acceptance. The large-profile
sample covered the overview only; selected-body loading on F-PERF-L and a
post-fix S/L snapshot rebuild were not measured. Its historical test entries
refer to older source commits and are not attributed to this source revision.

Real-reader acceptance remains **0/6**, stable is **false**, and performance,
full provider/package qualification, broad audit, and remaining platform or
mode coverage are not inferred from the focused run. No OpenSpec task checkbox
or issue acceptance checkbox is changed by this ledger.

## Native tracking state

At this source revision, native `openspec status --change
graph-backed-architecture-publication --json` reports **4/14 complete**.
Completed tasks are 1.1, 1.2, 4.1, and 4.3. The other ten remain open. In
particular, the source-move/resource-resolution work, final S/L qualification,
and final evidence/citation integration are not made complete by this
reconciliation. The focused command above is the only test command run for
this ledger; no full 589-test rerun was performed.
