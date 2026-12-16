---
title: Architecture artifacts candidate progress
epic: 129
status: partial
---

# Epic #129 isolated candidate

Current verified source checkpoint: `afa5505079102c68316c00c5f4b7fd0ab97658dd`.
The complete standard pipeline passes **518 tests / 50 files**, schema generation,
formatting, lint, typecheck and build. Earlier checkpoints below are historical evidence.
Default native validation passes **20/20 items**; the actual current-document provider
enumerates **57 documents / 554 current citations**, zero diagnostics. The actual pack
inventory is **4,682,799 unpacked bytes / 402 files**, compressed 1,042,371 bytes,
SHA1 `21e38cb27d3e1693df0142688b007cff7329bcba`.

Required product-context source `36c536b` is now Sol-admitted and integrated at
`f73f87a`. The independent failed-context, failed-citation, wrong-consumer and
nine-reference operation-accounting probes pass, as does the actual packed CLI
after the final fix. Context tasks 3.5–3.7 are complete; the provider change remains
**13/15** because full downstream and current-platform qualification are open.
The original rejected `b278b7c` is superseded by this reviewed correction.

An independent actual canonical 25-unit F-CORE probe found an outstanding graph
defect outside those passing standard tests: a valid guarded interface proposal
fails because current-only filtering drops superseded `ADR-0000` before validating
current `ADR-0002.supersedes`. A03-AC6 is failed, not inferred green from the suite.
The graph owner is repairing the full validation universe before explicit lifecycle
presentation, together with the previously promised derived citation lookup data.
No complete proposal, issue or release eligibility follows from this checkpoint.

At hosted `f0e92d0`, Ubuntu22/24, CodeQL, Security and portal passed; macOS22/24 and
Windows22/24 failed. Their link-check failures mixed lexical and canonical repository
roots. Sol-approved source `1316b9b` now supplies the selected canonical reader root;
its regression accepts contained alias links and rejects escapes. macOS publication
fixtures now canonicalize their own temporary directories at reviewed `b695e4b`, without
relaxing production output policy. Independent Sol publication checks pass **9/9**,
including the eight Chromium/Firefox folder/snapshot and file/static cells. Fresh hosted
qualification is required; Windows also exposed specific functional fixture timeouts,
which are distinct from the unchanged R3 query performance targets.

The reviewed generated project-validator optimization at `7c07d64` is integrated.
Its five tracked native tasks are complete and archived with `skip_specs: true`;
there are no specification changes. Sol independently checked 58 AJV parity cases and
verified that only two lightweight AJV runtime helpers load. Five local cached-CLI
samples improved from 368.56 ms to 243.28 ms median with identical responses; these
are diagnostic observations and do not establish S/L eligibility.

At hosted `80acd39`, Ubuntu22/24 and macOS22/24 now pass; Windows24 failed only the
520-node fixture's 30-second allowance, and Windows22 additionally exceeded two
five-second multi-process provider fixtures. The isolated Windows graph-fixture
allowance at reviewed `4bb9529` is integrated without changing resource or latency
requirements. The two narrower functional allowances remain under repair. CodeQL,
Security and portal pass. Assurance failed before journeys ran because apt received
HTTP403 from the runner's Microsoft Ubuntu26 repository during browser installation;
the same job is retried without relaxing installation or test checks. Upgrade and
export implementations remain active. No feature merge, issue closure, stable
eligibility or human result is claimed.

Repository: `juangcarmona/arcshape`, ID `1421716074`. The owner authorized full native OpenSpec cycles, Luna implementation and Sol review. Product scope is accepted through merged PR #144 (`c987797b1973194f4fce3f5abd6668d7e636e7a8`); baseline security repair #145 is also merged.

This branch combines reviewed source slices. It is not complete epic delivery or stable-release eligibility. The [release isolation record](release-isolation.md) remains in force: feature work stays outside the release line while #142/#143 eligibility is pending. No version, publication, deployment or human study is claimed.

## Integrated source admissions

Original reviewed source revisions remain the provenance references, including where aggregate commit messages were subsequently wrapped without changing source trees.

| Work                  | Sol-reviewed source                                                                    | Integrated behavior                                                                                                                     | Remaining work                                                                   |
| --------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| #130 contract         | `5b960285e0e4c7e61f1cdf2700efbe48714e2ebc`                                             | Nineteen kinds, registry-backed validation and generated schemas, qualified identities and typed relationships                          | Complete integrated acceptance audit                                             |
| #130 profiles         | `51855db4dac65d46d5ed6eef10b09364f146ab5d`                                             | Optional explicit section profile and pure coverage helper; native requirement synchronized and archived                                | Reader/validator integration                                                     |
| #131 templates        | `3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050`                                             | Focused family templates and progressive routing; standalone canonical example                                                          | Executable product-bound variant with #135                                       |
| F-CORE states         | `f5f698b52041e4ac528852633896b733aaf8e601`                                             | Twenty-five units, synthetic current/superseded decisions; original proposed decision preserved                                         | Real reader outcomes                                                             |
| #132 graph            | `855fc7313745b2342f496fb2cb5dd782fb27708c`                                             | Shared source inventory, deterministic graph, lifecycle selection, explicit metadata index and guarded virtual proposals                | Citation references in cache; full S/L performance and acceptance evidence       |
| #132 traversal        | `2d6c08318d0b92c32d871269a839232419bde867`                                             | Bounded path checks, deterministic serial traversal and retained source guards                                                          | More optimization; observed timings do not meet query targets                    |
| #132 raw digest reuse | `e31ec2f16c04407b53810027d5025aabbe81a102`                                             | Reuse raw SHA-256 only when no CR byte makes v1 normalization an identity                                                               | Full query S/L qualification                                                     |
| Explicit reader roots | `29c13c59358dbe527857dd685146e1b820353620`, `428b2568a6b0c3062d7081b156fd2421307d1192` | Preserve explicitly chosen custom roots and avoid redundant default traversal                                                           | Latest hosted Assurance passed; actual alias repair awaits fresh platform matrix |
| Scope/security repair | `01f13f53675899b58126ea48c4f59010e097eba7`                                             | Linear root normalization; fail closed for empty/absolute root overrides; preserve malformed HTML test                                  | Hosted CodeQL passed at 7eaa91f and f9a5cff                                      |
| Shared query inputs   | `0b7b286cb7fc5d9a287858fc31cc1c07e8942767`                                             | Scope-bound snapshot verifier and guarded selected-evidence reads                                                                       | Integrated via reviewed query slice below                                        |
| #133 evidence         | `95652c0261841c090cdb67564a1118e475a0261d`                                             | Optional reviewed raw-byte pins, schema and public digest API                                                                           | Integrated selected-evidence query behavior                                      |
| #134 digest           | `535ae41e31922435bf3b2fe85dd4eb02b8f8e7bf`                                             | Whole-byte v1 normalization and SHA-256, with independent public vectors                                                                | Integrated via reviewed citation slice below                                     |
| #134 parser           | `57b17646644c89f868f4106a567b2f28c778ce33`                                             | Live rendered-comment recognition and original source locations                                                                         | Extended by reviewed full parser/verifier slice below                            |
| #133 queries          | `6ee12e3089cc18977fa1b2065ef196b0e25087b7`                                             | Metadata discovery, whole-unit bounded context, decision coverage/evidence, bound cursors and lazy CLI                                  | Actual S/L latency qualification; native performance task remains open           |
| #134 full citations   | `6dd89e726939efda2ca64f07debbca608b6c6d63`                                             | Read-only create/verify CLI and public APIs; six native states, independent navigation/lifecycle, live-comment locations and pin cycles | Integrated platform qualification; issue remains open                            |
| Reader path aliases   | `16d2a38c1320b72a7748c18b2e8597b5ed378ab1`                                             | Logical/canonical temp-root aliases with consistent POSIX/native separator checks; scope authority retained                             | Real Windows/macOS hosted confirmation                                           |
| #142 fixtures         | `e85c8a3c4ffcd9d32e461cf827a42e4c963d2cb0`                                             | Real S/L producer, manifests, expected queries and selected evidence workload                                                           | Complete final qualification and six actual readers                              |
| Fixture cleanup       | `a0003601deb80aa921a574c7e47d015079ab7f06`                                             | Awaited bounded cleanup for large fixtures                                                                                              | Remaining hosted matrix result on its individual PR                              |

## Latest integration verification

The hosted remote head `bef24ebd576873c3ef1b8f256ba6d2db2c2295dd` passed **all six Ubuntu, Windows and macOS / Node22 and24 jobs**, repository conventions, product model, CodeQL, Security, Assurance and portal checks. Earlier platform failures were corrected without exceptions or weakened product timing requirements. Later local source additions below require a fresh hosted run; the green remote head does not qualify them.

The local candidate now includes the Sol-approved provided-byte compiler (`7230e40`, `d2fdd9a`), optional public ProductShape adapter (`7df3c4f`), and the shared publication producer (`987d46d`). Sol approved the subsequent publication root/anchor repairs (`a564d57`, `60cefb9`) and the native evaluator/proposal source-state repairs through `531a729` and aggregate `1312c16`, including mixed-snapshot rejection and automatic consumer selection. The complete-envelope/tags/searched-root query repairs through `3e3e342` are also source-approved. These are bounded source admissions, not completed issue acceptance. They preserve canonical source ownership and separate pin freshness, navigation and lifecycle.

Independent root checks actually passed:

- Identical frozen F-CORE source bytes produce identical filesystem/provided-byte graph JSON:25 nodes,85 edges; mismatched provided bytes fail with `SOURCE_CHANGED`.
- The packed CLI installs and executes the combined native graph, query, citation and optional-provider exports; the absent-provider path stays standalone. This does not qualify an installed compatible provider on every supported platform.
- The current publication, graph and citation integration passed **54 tests in3 files**, including Chromium/Firefox folder/snapshot local-file and non-root HTTP journeys, custom reader roots, current native pins, and coherent virtual replacement/removal checks.

Earlier query runs are retained as failed evidence: they exposed an inaccurate minimum envelope, mutable trial coverage and two insufficient success-fixture budgets, alongside five-second functional timeouts. The source corrections now account for the complete final envelope and isolate trial state. Sol's focused query checks passed7 tests; the independent root continuation/coverage/race diagnostic passed9 with an explicit20-second functional timeout override, not the standard pipeline or product SLO.

At clean aggregate `1312c166e08b4778f7613cd4f985deaba58a0f5d`, the actual graph/citation retry suites passed37 tests in2 files; schemas, formatting, lint, typecheck and build passed. A separate public-API F-CORE probe returned metadata for20 units in7917 bytes, the exact four deployment identities in5257 bytes, a depth-zero interface in1684 bytes and the selected eleven-unit interface/decision/runtime/quality/risk chain in15963 bytes. Every response includes its searched scope; metadata includes tags; typed reasons retain source fields and lines. This checks selection and the16KiB total bound, not latency.

The candidate includes the #140 desktop/mobile Explorer, metadata filters, qualified routes, source-unit loading and expanded Chromium/Firefox CI setup. Sol approved the keyboard corrections at `bc2c7de`: arrows reach every visible branch and filter toggles preserve focus. The corrected study citation at `0ef90af` and finite package budget at `a1aad38` are also source-approved. Actual browser journeys passed; no real reader study or complete #140 qualification is claimed.

The last complete local pipeline at `521e77ff726e4aebb20d753de72a32cd30bffada` passed **391 tests in48 files**, schema generation, formatting, lint, typecheck and build. At that revision, all15 native OpenSpec items passed and306 pins across40 current documents were current. Those counts describe that revision, not the later local additions.

At exact source `3583f8028b896aee59dffbf2fba5ca9c396d9c16`, the complete standard pipeline passed **428 tests in 49 files**, schema generation, formatting, lint, typecheck and build. The prior full run at `d55e2b0` is retained as **421 passed / 3 failed**: two obsolete reader assertions and one insufficient packed-query success budget. The repaired assertions passed both a targeted **52-test** installed-package/reader/provider run and the complete pipeline.

The optional provider permission-file repair at `b669ecf` and successful complete-context envelope at `9d97e1` are Sol-approved and integrated. Independent real-ProductShape reproduction reduced an actual 8,966-byte duplicated response to 4,275 bytes under a 4,537-byte limit, with the selected body present once. Failure diagnostics still require the consuming interactive command's complete-envelope guard; the adapter's success-budget admission is not a claim that arbitrarily tiny failure envelopes fit.

At that same revision, default native OpenSpec validation passed **18/18** items. Strict-all validation passed 17 and failed one unchanged legacy diagram specification solely because four existing long-requirement warnings become failures in strict mode. Its bytes match merged main. The actual current-document provider enumerated **52 documents and 496 current citations**, with no stale, tampered, unresolved or diagnostic results.

## Continuing work in precedence

Sol admitted the complete delivered #137 runtime at `9ba7088903d6f49436b468c141823656fdd87670`.
The aggregate port `4704219` preserves the newer citation scope guards, provider fixes and
package budget. Actual integrated history/query/packed-CLI checks passed **44 tests in
three files**. Historical comparison, guarded proposals, before-only consumers, separate
body/field changes and complete bounded text/JSON reports are present. Full A08 acceptance,
filesystem invariance and S/L performance qualification remain open.

Sol admitted the #136 validator API at `0228d38ce2b7b12fe30afebc15e70f244bd678d6`.
The aggregate port `293cf2f` retains impact routing/documentation and adds the eight-cell
policy, section profiles, typed validation, read-only virtual proposals and effective
citation coverage. Independent provider-time proposal mutation fired twice, retried once,
then returned `SOURCE_CHANGED`; five targeted final regressions passed. The full Git/cache/
saved-state invariance task 3.3 remains open. The admitted API now enables actual #138 work.

Sol also approved the canonical provider-bin identity and bounded reader-fixture preparation
at `90c5843615233c2a55935590237bf61e4696d601`; they are integrated through `ac8e0f4`.
Its independent provider/reader run passed **36 tests on Linux**. The descriptor-bound
provider test-inventory helper `247eebf` is integrated at `c12c081`. These repairs address
actual hosted failures at remote `8937b75`: macOS rejected an alias of the same public bin;
Windows exceeded a fixture-setup deadline; CodeQL found the old test helper's race.
At that remote revision Ubuntu22/24, product/conventions, Security, Assurance and portal
passed, but macOS22/24, Windows22/24 and CodeQL failed. Fresh hosted results are required;
the older green `bef24eb` does not qualify these changes. The first full aggregate run at `ac8e0f415464917c1ccfba8767d2143b68ebc706` failed:
452 tests passed and 51 failed across 50 files. Root had omitted the admitted parser helper
and export needed by the validator. Exact approved dependency bytes were restored at
`049ebe6cf16f02c0f011c052d0e405278301eda5`; actual API import and 116 parser/validator
tests then passed. The full pipeline is being repeated; no full success is claimed yet.

The #132 relationship-completeness follow-up has implemented canonical endpoint inverses,
qualified product-definition edges and independent manual oracles. Sol exposed a consumer
edge-deduplication defect for two distinct endpoint causes; that correction precedes source
admission. Decision-context required product-source coverage is separately refined in the
remaining #135 integration. Full #139 publication has one confirmed renderer-asset fingerprint
omission under repair; coherent observations and source projection are not yet a whole-issue
admission. Exporters still require explicit supplementary include selection under one policy.

Plans for #138 safe upgrade, #76 bounded guidance, #141 external projections and #143 rollout are Sol-approved. The #138 runtime has started with the admitted validator. Other runtime prerequisites and final qualification remain open. No issue is closed on the strength of planning checkboxes or a bounded producer alone.

The separate compact-cache experiment remains excluded: its diagnostic L decode cost was approximately1.85 seconds versus0.59 seconds for v1, with higher peak memory. Those shared-host measurements are not qualified SLO results and provide no basis to admit it as a query-speed optimization. Full reference performance remains open. A separate generated-project-validator startup experiment reduced first validation from141ms to5ms in five local processes per mode, but has no production admission or full diagnostic-parity/SLO proof. The actual packed source has exceeded the old4,500,000-byte engineering guard; a Sol-reviewed provisional 5 MiB bound retains the 420-file limit and every separate user-facing budget. Final complete inventory and packed qualification remain open.

Required browser engines are Chromium and Firefox; Safari/WebKit is excluded by owner choice. The accepted study with three technical and three non-technical real readers has not run. Automated journeys cannot substitute for those results. Feature PRs remain isolated from the release line while #142/#143 eligibility is incomplete.

OpenSpec synchronization/archive, source review, local checks, hosted qualification, main integration and release eligibility remain separate evidence states.

## Verified checkpoint after validation cycle

At exact clean aggregate `f924cad4215c75c3e44cae493f325a8b256832e4`, the complete standard
pipeline passed **510 tests in 50 files**, schema generation, formatting, lint, typecheck
and build. This supersedes the earlier failing aggregate runs as current evidence; their
results remain above for traceability. The obsolete zero-reference provider assertion was
corrected at source `a7abe485` and independently approved by Sol with both zero-reference
and required-reference negative paths retained. The separate F-CORE expected-example
consumer was aligned with its three newly documented `connections` examples; all nine
family/template checks passed.

The candidate includes the admitted #132 relationship projection at `fbcae723`: 25 F-CORE
nodes, 44 authored edges and 44 derived edges, qualified product-definition edges, cache
compiler identity `a03-2`, and distinct endpoint cause preservation in graph/context.
Its combined graph/history/query/race integration passed **82 tests in four files**.
The #139 publication producer and renderer closure repair at `fb8f068` are included with
those external-reference stubs preserved. Actual combined publication/browser/installed
package checks passed **10 tests in two files**, including renderer mutation and lockfile
invariance. Full #139 downstream policy integration and S/L accounting remain open.

The native #136 validation change completed **11/11 tasks**, synchronized its five new
requirements without changing their meaning, and archived under
`2026-12-16-validate-architecture-artifacts`. The independent dirty-Git probe retained
143 file/directory/symlink records, index/cache/saved-state and ignored/untracked content
through five expected-success/failure cases. Sol independently accepted that bounded
proof. Native validation after archive passed **20/20 items**, and the real current-document
provider verified **57 documents / 554 current citations**, zero diagnostics. This is native
source-cycle completion; the issue's broader acceptance and platform qualification remain
open. An explicit repository product check correctly fails when required references exist
but the repository permission disables the provider; empty counts are not reported verified.

Upgrade and required product-context runtime implementations remain active in isolated
worktrees. Generated project-validator startup optimization is also implementing; no
improved S/L latency result is claimed. #141 has the admitted pure-projection API and a
prepared runtime checkout; #76/#143 await their actual runtime dependencies. Six real
readers remain unrun, and stable eligibility remains false.
