# PR #163: initial hosted failures

At source `045c01049f20f35310623be385308018190552bb`, [run 50062697186](https://github.com/juangcarmona/arcshape/actions/runs/50062697186) passed Linux and macOS on Node 22 and 24. Both Windows jobs failed; neither failure is treated as an infrastructure fault or a query-performance result.

- [Windows Node 24, job 154337337600](https://github.com/juangcarmona/arcshape/actions/runs/50062697186/job/154337337600): the upgrade preservation case exceeded its 5 s budget, followed by `ENOTEMPTY` during fixture cleanup. Its assertions cover ignored, hidden, untracked, dirty and stale-cache files. The follow-up gives only this case 20 s on Windows; other platforms retain 5 s, and all fixture contents and preservation assertions remain unchanged. The retained focused Linux run passed one case in 281 ms. It does not establish a Windows pass or the original timeout cause.
- [Windows Node 22, job 154337338076](https://github.com/juangcarmona/arcshape/actions/runs/50062697186/job/154337338076): the synchronous source-read fixture returned schema/field diagnostics for the injected invalid ID instead of the expected `SOURCE_CHANGED`. No graph was returned. The earlier bounded step passed the same case. Numeric file-identity precision and descriptor reuse are hypotheses, not established causes. The follow-up retains the mutation and expected result, adding a bounded failure ledger for the existing read seam; it changes no production reader behavior.

The separate [PR #162 post-merge Windows Node 24 job](https://github.com/juangcarmona/arcshape/actions/runs/50062317659/job/154336038207) failed a different case: explicit ProductShape metadata-query integration exceeded 20 s. That earlier result is preserved separately and does not explain either PR #163 failure. Its macOS Node 24 job and both macOS jobs in the subsequent PR #163 run at `7b29d4d` were cancelled before assignment. GitHub annotations explicitly report that a hosted runner was not acquired after multiple attempts and identify macOS ARM capacity constraints. These are unexecuted platform rows, not test passes or code failures. The annotation JSON files are retained beside the logs below.

Full downloaded logs, with CRLF normalized to LF, are retained locally under `/home/juan/.cache/arcshape-163-ci-followup/`. These are owner-local files, not repository-hosted artifacts:

| File                    | SHA-256                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| `pr163-windows24.log`   | `bd1e6dc57a547ddd7e0a4b9a8bb2146ec11fe9961329ee99024ff398b042dede` |
| `pr163-windows22.log`   | `0cef5909dd13d7d2e99ee7acd05982e6de02abb549584f66b4591ddc68f7fc64` |
| `post162-windows24.log` | `28cbcf97ca804c11306ed3a79bf84dbcece8b77dffebd4730cefe4d248dd976a` |

The upgrade focused log is `/home/juan/.cache/arcshape-142-standalone-completion/upgrade-timeout-fix/focused.stdout.log`, SHA-256 `e6738d3ede063ec69f445ad58630f58156cbbb837238cc988b533de063ec0b8c`; its adjacent `focused.exit-status.txt` records zero.

The final graph fixture passed locally (one case, 53 skipped), at test-file SHA-256 `4161032375854cfcb1aaf52c9ccb79963dbdb2b914bc4af2bb085accff3982d4`. Its log is `/home/juan/.cache/arcshape-142-standalone-completion/graph-after-read-diagnostics/focused.stdout.log`, SHA-256 `6ba8d0f7b4434ddcf5d30f0707dd518ab6dd15ab2b8e7661af629cfe76b719b1`. A deliberate temporary assertion mismatch verified the reporting path: the expected failure retained the original assertion error and emitted valid JSON containing the actual `SOURCE_CHANGED` diagnostic, one mutation, read bytes/hash, descriptor lifetime and numeric/BigInt identities and timestamps. Its stderr hash is `0f0275764bf75de7d7a1ceda6de41806a6f47d5085613e3a3304395691a15ec0`, with exit 1. The source was then restored to the exact passing hash. This deliberate instrumentation check is not a candidate regression or a Windows observation.

## Follow-up observation and correction

At `7b29d4ddb78d04d4208f727c46f6d4e468e249d0`, [Windows Node 24 job 154356442210](https://github.com/juangcarmona/arcshape/actions/runs/50068203805/job/154356442210) established the source-read cause. The held file had exact inode `13510798883501179`; the replacement had `13510798883501180`. Both became `13510798883501180` through Number-valued file stats. The existing mutation ran once on the intended descriptor, and no graph was returned. Earlier descriptor-reuse and precision hypotheses are superseded by this captured observation.

The correction consistently requests BigInt file identities for Windows path and handle comparisons, including configuration exclusions. POSIX calls, containment walks, source-change guards, retry behavior, public inventories and cache versions remain unchanged. Sol independently reviewed the source correction; focused Linux checks passed. Corrected Windows execution remains pending new-head CI.

The same job also failed the second `CTX-LOCAL` Explorer click (detail panel absent after the existing 5 s assertion budget) and the read-only impact integration (20 s). Their causes remain unproven. Failure-only browser state/error capture and bounded integration phase timings are added; their original assertions and timeouts are retained. Windows Node 22 and both Linux jobs passed; both macOS jobs were unexecuted because GitHub could not acquire hosted runners.

Complete required CI on the combined follow-up revision remains a separate gate.


## Combined source checks

The final combined source passed formatting, lint, type checking, build, product-model validation, generated-schema checks and targeted OpenSpec validation. Focused source-inventory, exclusion and read-only impact cases passed (three cases). The initial publication run failed before Firefox opened because the local process lacked `libgtk-3.so.0`; its log is retained. Supplying the existing browser-library directory through `LD_LIBRARY_PATH` allowed the same publication case to pass in Chromium and Firefox. This is local functional evidence, not Windows execution or browser-performance qualification. Logs are retained in `/home/juan/.cache/arcshape-163-combined-checks/`.

Sol independently reviewed the exact Windows source files, diagnostics and manual browser tooling. The new runner's measurement functions and three graph-selection helpers match the previous protocol after formatting. Its complete matrix remains unrun. The offline adopter component check passed against source `7b29d4d`: all 413 installed CLI files match the archive and 13 direct dependency versions match, with ProductShape absent. Its receipt is `/home/juan/.cache/arcshape-142-browser-qualification-install-check/receipt.json`, SHA-256 `fd2aa43d920f9f91eb6ec35cea8298b5340ded752eb85f0ccc7be169b9d16c36`; this does not qualify the later combined package. Setup-failure checks return nonzero and retain all sixteen unrun rows. Human sessions remain 0/6 and stable publication remains held.


## Hosted combined source and digest classification

At `73bd3f10ad50f0920822e18d6d2b7b228aa488da`, [Quality run 50075143930](https://github.com/juangcarmona/arcshape/actions/runs/50075143930) passed Linux Node 22/24, Windows Node 22/24 and macOS Node 24. The exact Windows identity correction and original source-change oracle passed. macOS Node 22 was cancelled before assignment; GitHub again reported hosted-runner acquisition failure and macOS ARM capacity constraints. This is five successful platform jobs and one unexecuted row, not a complete platform pass. End-to-end journeys, CodeQL, dependency audit and license checks also passed.

The Secrets scan rejected one previously unreviewed digest match. A faithful local scan using the pinned TruffleHog 3.99.2 image and exact PR base/head identified one unverified `ProtocolsIO` Git finding at `73bd3f1:docs/delivery/epic-129/evidence/browser-7049210/outcome.json:33`. Its value equals `probe.protocolSha256` and the SHA-256 of the separately retained 5,054-byte protocol file. The correction adds only that immutable commit/file/line/value tuple to the existing classifier. Source type, detector, verification state, raw value and secret-part equality remain mandatory; changed or unexpected findings remain blocked. The existing Docker-backed negative classifier checks and classification of the retained real result against the exact PR range pass. Raw scanner output is retained privately with mode 0600 under `/home/juan/.cache/arcshape-163-combined-checks/secret-review/`; no secret values were printed. Required CI on the follow-up commit remains pending.
