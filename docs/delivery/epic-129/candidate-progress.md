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

| Work | Sol-reviewed source | Integrated behavior | Remaining work |
| --- | --- | --- | --- |
| #130 contract | `5b960285e0e4c7e61f1cdf2700efbe48714e2ebc` | Nineteen kinds, registry-backed validation and generated schemas, qualified identities and typed relationships | Complete integrated acceptance audit |
| #130 profiles | `51855db4dac65d46d5ed6eef10b09364f146ab5d` | Optional explicit section profile and pure coverage helper; native requirement synchronized and archived | Reader/validator integration |
| #131 templates | `3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050` | Focused family templates and progressive routing; standalone canonical example | Executable product-bound variant with #135 |
| F-CORE states | `f5f698b52041e4ac528852633896b733aaf8e601` | Twenty-five units, synthetic current/superseded decisions; original proposed decision preserved | Real reader outcomes |
| #132 graph | `855fc7313745b2342f496fb2cb5dd782fb27708c` | Shared source inventory, deterministic graph, lifecycle selection, explicit metadata index and guarded virtual proposals | Citation references in cache; full S/L performance and acceptance evidence |
| #132 traversal | `2d6c08318d0b92c32d871269a839232419bde867` | Bounded path checks, deterministic serial traversal and retained source guards | More optimization; observed timings do not meet query targets |
| Shared query inputs | `0b7b286cb7fc5d9a287858fc31cc1c07e8942767` | Scope-bound snapshot verifier and guarded selected-evidence reads | Full #133 query commands and budgets |
| #133 evidence | `95652c0261841c090cdb67564a1118e475a0261d` | Optional reviewed raw-byte pins, schema and public digest API | Integrated selected-evidence query behavior |
| #134 digest | `535ae41e31922435bf3b2fe85dd4eb02b8f8e7bf` | Whole-byte v1 normalization and SHA-256, with independent public vectors | Full verifier and CLI |
| #134 parser | `57b17646644c89f868f4106a567b2f28c778ce33` | Live rendered-comment recognition and original source locations | Resolver/report/CLI acceptance |
| #142 fixtures | `e85c8a3c4ffcd9d32e461cf827a42e4c963d2cb0` | Real S/L producer, manifests, expected queries and selected evidence workload | Complete final qualification and six actual readers |
| Fixture cleanup | `a0003601deb80aa921a574c7e47d015079ab7f06` | Awaited bounded cleanup for large fixtures | Remaining hosted matrix result on its individual PR |

## Actual verification

The integrated source tree `209690cb77d5d3b7d95facb232ed59c605e39fd3` passed the proper-environment repository pipeline: schema generation check, formatting, lint, typecheck, **331 tests in 42 files**, and build. Native validation passed 15 items with four pre-existing long-requirement warnings; current-provider enumeration found **43 documents / 330 current citations**, no stale/tampered/unresolved citations or diagnostics. These are local Linux source checks, not final candidate qualification or hosted CI.

Sol independently reviewed the admitted source slices, including actual packed public APIs, parser regressions, path/FIFO races, scope provenance and traversal concurrency. The combined package test preserves every existing alias and exercises profile, graph, evidence and digest APIs without ProductShape.

The [independent F-CORE probe](evidence/f-core-graph-conformance.mjs) compares the actual compiler to the separately authored manifest: 25 identities, 44 authored edges, representative inverse expectations, repeat/opposite-creation-order byte equality, stable identity/content after moving IF-RESERVE and located referring fields after deletion. [Observed results](evidence/f-core-graph-conformance.json) record the exact revision. Run from a checkout with installed dependencies:

```bash
node docs/delivery/epic-129/evidence/f-core-graph-conformance.mjs
```

Single-run traversal measurements and a bounded cost probe identify remaining work; they are not p95 measurements. Final performance uses the accepted four-CPU reference protocol and full datasets. Required browser engines are Chromium and Firefox; Safari/WebKit is excluded by owner choice. No automated result substitutes for the accepted three technical plus three non-technical reader study.

## Continuing work in precedence

Full #133 context queries and #134 verifier are under implementation. Their reviewed contracts feed #135 optional public ProductShape integration and #136 validation, followed by #137 impact and #138 safe upgrade. Reviewed plans exist separately for #139 publication and #140 desktop Explorer; their runtime producer admissions are still required. #76 guidance, #141 external projections, #142 final qualification and #143 rollout remain explicit deliverables.

Checked native tasks represent actual delivered slices only. OpenSpec synchronization/archive, local checks, source review, hosted checks, main integration and release eligibility remain separate evidence states. Issues remain open while their integrated acceptance is incomplete.
