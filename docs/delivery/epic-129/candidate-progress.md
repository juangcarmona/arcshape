---
title: Architecture artifacts candidate progress
epic: 129
status: partial
---

# Epic #129 isolated candidate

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

The local candidate now includes the Sol-approved provided-byte compiler (`7230e40`, `d2fdd9a`), optional public ProductShape adapter (`7df3c4f`), and the shared publication producer (`987d46d`). Root reviewed the subsequent publication root/anchor repairs (`a564d57`, `60cefb9`) and the native evaluator/proposal source-state seams (`1947539`, `f969dd1`, `1f1d88f`, `2d3c6d9`); their final Sol review remains pending. They preserve canonical source ownership and separate pin freshness, navigation and lifecycle.

Independent root checks actually passed:

- Identical frozen F-CORE source bytes produce identical filesystem/provided-byte graph JSON:25 nodes,85 edges; mismatched provided bytes fail with `SOURCE_CHANGED`.
- The packed CLI installs and executes the combined native graph, query, citation and optional-provider exports; the absent-provider path stays standalone. This does not qualify an installed compatible provider on every supported platform.
- The current publication, graph and citation integration passed **54 tests in3 files**, including Chromium/Firefox folder/snapshot local-file and non-root HTTP journeys, custom reader roots, current native pins, and coherent virtual replacement/removal checks.

A separate query/citation run passed32 tests and failed5: three five-second functional test timeouts under shared-host load, and two byte-budget assertions after required `tags` and searched-root metadata were added. Root reproduced a1024-byte request returning `BUDGET_TOO_SMALL` with an incorrect claimed minimum of415 bytes, while the complete first-unit response needs1089 bytes. A precise complete-envelope sizing/minimum correction is in progress. This failed run is retained as failed evidence; it is not replaced by a pass claim.

The last complete local pipeline at `521e77ff726e4aebb20d753de72a32cd30bffada` passed **391 tests in48 files**, schema generation, formatting, lint, typecheck and build. At that revision, all15 native OpenSpec items passed and306 pins across40 current documents were current. Those counts describe that revision, not the later local additions.

## Continuing work in precedence

Luna is implementing #136 validation, #137 historical/proposal impact and #140 Explorer. The validator uses the actual optional provider and shared byte-evaluator APIs; it does not invent an independent proposal graph or citation grammar. Root's first Explorer screenshots required visual corrections and are not an approval. Full #139 publication still needs whole-operation source guards, provenance, resource accounting and downstream validation/provider qualification beyond its admitted producer.

Plans for #138 safe upgrade, #76 bounded guidance, #141 external projections and #143 rollout are Sol-approved. Their actual runtime prerequisites and final qualification remain open. No issue is closed on the strength of planning checkboxes or a bounded producer alone.

The separate compact-cache experiment remains excluded: its diagnostic L decode cost was approximately1.85 seconds versus0.59 seconds for v1, with higher peak memory. Those shared-host measurements are not qualified SLO results and provide no basis to admit it as a query-speed optimization. Full reference performance remains open.

Required browser engines are Chromium and Firefox; Safari/WebKit is excluded by owner choice. The accepted study with three technical and three non-technical real readers has not run. Automated journeys cannot substitute for those results. Feature PRs remain isolated from the release line while #142/#143 eligibility is incomplete.

OpenSpec synchronization/archive, source review, local checks, hosted qualification, main integration and release eligibility remain separate evidence states.
