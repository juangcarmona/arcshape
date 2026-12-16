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

| Work                  | Sol-reviewed source                                                                    | Integrated behavior                                                                                                      | Remaining work                                                             |
| --------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| #130 contract         | `5b960285e0e4c7e61f1cdf2700efbe48714e2ebc`                                             | Nineteen kinds, registry-backed validation and generated schemas, qualified identities and typed relationships           | Complete integrated acceptance audit                                       |
| #130 profiles         | `51855db4dac65d46d5ed6eef10b09364f146ab5d`                                             | Optional explicit section profile and pure coverage helper; native requirement synchronized and archived                 | Reader/validator integration                                               |
| #131 templates        | `3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050`                                             | Focused family templates and progressive routing; standalone canonical example                                           | Executable product-bound variant with #135                                 |
| F-CORE states         | `f5f698b52041e4ac528852633896b733aaf8e601`                                             | Twenty-five units, synthetic current/superseded decisions; original proposed decision preserved                          | Real reader outcomes                                                       |
| #132 graph            | `855fc7313745b2342f496fb2cb5dd782fb27708c`                                             | Shared source inventory, deterministic graph, lifecycle selection, explicit metadata index and guarded virtual proposals | Citation references in cache; full S/L performance and acceptance evidence |
| #132 traversal        | `2d6c08318d0b92c32d871269a839232419bde867`                                             | Bounded path checks, deterministic serial traversal and retained source guards                                           | More optimization; observed timings do not meet query targets              |
| #132 raw digest reuse | `e31ec2f16c04407b53810027d5025aabbe81a102`                                             | Reuse raw SHA-256 only when no CR byte makes v1 normalization an identity                                                | Full query S/L qualification                                               |
| Explicit reader roots | `29c13c59358dbe527857dd685146e1b820353620`, `428b2568a6b0c3062d7081b156fd2421307d1192` | Preserve explicitly chosen custom roots and avoid redundant default traversal                                            | Latest hosted Assurance passed; actual alias repair awaits fresh platform matrix                                        |
| Scope/security repair | `01f13f53675899b58126ea48c4f59010e097eba7`                                             | Linear root normalization; fail closed for empty/absolute root overrides; preserve malformed HTML test                   | Hosted CodeQL passed at 7eaa91f and f9a5cff                                                 |
| Shared query inputs   | `0b7b286cb7fc5d9a287858fc31cc1c07e8942767`                                             | Scope-bound snapshot verifier and guarded selected-evidence reads                                                        | Integrated via reviewed query slice below                                       |
| #133 evidence         | `95652c0261841c090cdb67564a1118e475a0261d`                                             | Optional reviewed raw-byte pins, schema and public digest API                                                            | Integrated selected-evidence query behavior                                |
| #134 digest           | `535ae41e31922435bf3b2fe85dd4eb02b8f8e7bf`                                             | Whole-byte v1 normalization and SHA-256, with independent public vectors                                                 | Integrated via reviewed citation slice below                                                      |
| #134 parser           | `57b17646644c89f868f4106a567b2f28c778ce33`                                             | Live rendered-comment recognition and original source locations                                                          | Extended by reviewed full parser/verifier slice below                                             |
| #133 queries | `6ee12e3089cc18977fa1b2065ef196b0e25087b7` | Metadata discovery, whole-unit bounded context, decision coverage/evidence, bound cursors and lazy CLI | Actual S/L latency qualification; native performance task remains open |
| #134 full citations | `6dd89e726939efda2ca64f07debbca608b6c6d63` | Read-only create/verify CLI and public APIs; six native states, independent navigation/lifecycle, live-comment locations and pin cycles | Integrated platform qualification; issue remains open |
| Reader path aliases | `16d2a38c1320b72a7748c18b2e8597b5ed378ab1` | Logical/canonical temp-root aliases with consistent POSIX/native separator checks; scope authority retained | Real Windows/macOS hosted confirmation |
| #142 fixtures         | `e85c8a3c4ffcd9d32e461cf827a42e4c963d2cb0`                                             | Real S/L producer, manifests, expected queries and selected evidence workload                                            | Complete final qualification and six actual readers                        |
| Fixture cleanup       | `a0003601deb80aa921a574c7e47d015079ab7f06`                                             | Awaited bounded cleanup for large fixtures                                                                               | Remaining hosted matrix result on its individual PR                        |

## Actual verification

The integrated source revision `116c428b96eb5c88c7c9f8b478fe756324a56f73` (tree `92dd7203a880a7ef373af6c9d1b2f5d1bd587caa`) passed schema generation, formatting, lint, typecheck, **390 tests in 48 files**, and build with `GITHUB_ACTIONS=true PUPPETEER_SKIP_DOWNLOAD=true VITEST_MAX_WORKERS=4`. The first combined query run found an outdated expected exports list in the package test; the corrected run preserves and executes both query and citation public aliases. Earlier citation-only integration passed 365/46. Native citation change synchronization preserved all five archived payloads and every established spec, adding ten requirements; its 11 tasks are complete. Current-provider enumeration after archive found **40 documents / 306 current citations**, no diagnostics. These are local Linux source checks, not final candidate qualification or hosted CI.

The first hosted combined run at `f91b688488c5492ac10578bed7fcb69df92cef90` passed Security and portal checks but found two new CodeQL findings (root-normalization ReDoS and malformed-HTML test construction) and an Assurance example-publication regression (explicit translated docs root lost its navigation index). Hosted CodeQL then passed at `7eaa91f364dc88478df3007330dd4eab1cf9a787`. The separate reader-root repair and redundant-traversal guard are admitted and integrated above; the exact Death Star browser journey passed 2/2 locally, with configured scope/exclusion/consumer-only boundaries independently checked. Hosted Assurance passed at f9a5cff, where the matrix exposed logical/canonical temporary-path failures on Windows and macOS. Their source repair is now admitted above; a fresh actual platform matrix remains required. No exception or security threshold was weakened.

Sol independently reviewed the admitted source slices, including actual packed public APIs, parser regressions, path/FIFO races, scope provenance and traversal concurrency. The combined package test preserves every existing alias and exercises profile, graph, evidence and digest APIs without ProductShape.

The [independent F-CORE probe](evidence/f-core-graph-conformance.mjs) compares the actual compiler to the separately authored manifest: 25 identities, 44 authored edges, representative inverse expectations, repeat/opposite-creation-order byte equality, stable identity/content after moving IF-RESERVE and located referring fields after deletion. [Observed results](evidence/f-core-graph-conformance.json) record the exact revision. Run from a checkout with installed dependencies:

```bash
node docs/delivery/epic-129/evidence/f-core-graph-conformance.mjs
```

Single-run traversal measurements and a bounded cost probe identify remaining work; they are not p95 measurements. Final performance uses the accepted four-CPU reference protocol and full datasets. Required browser engines are Chromium and Firefox; Safari/WebKit is excluded by owner choice. No automated result substitutes for the accepted three technical plus three non-technical reader study.

## Continuing work in precedence

Full #133 query and #134 citation APIs are Sol-admitted and integrated. Adversarial review resolved actual parser/navigation contexts, source races, coverage, cursor and budget defects; no full API admission relied on task boxes alone. #134's implemented contract is synchronized and archived, while #133's unqualified performance task remains open. Luna is implementing #135 optional public ProductShape integration and #139 graph-backed publication against these admitted inputs. #136 validation is prepared; reviewed plans for #137 impact, #138 safe upgrade and #140 desktop Explorer await their actual named runtime inputs. #76 guidance, #141 external projections, #142 final qualification and #143 rollout remain explicit deliverables. The separate compact-cache implementation has no admitted speedup or SLO claim.

Checked native tasks represent actual delivered slices only. OpenSpec synchronization/archive, local checks, source review, hosted checks, main integration and release eligibility remain separate evidence states. Issues remain open while their integrated acceptance is incomplete.
