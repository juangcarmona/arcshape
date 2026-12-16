---
title: Architecture adoption rollout evidence
epic: 129
change: qualified-architecture-adoption-rollout
status: partial
---

# #143 adoption rollout evidence

This record binds the new package guide to the exact source and tarball tested. It records local Linux adoption evidence and the remaining release gates; it does not announce a release or stable eligibility.

## Source and packed package

The guide/package-source checkpoint is commit `fbdd68235591b65f385a3a100a83cb694d522328`, tree `7fdd0600c8a4265b7696bf38c4aac0534c19c561`. The package was packed from that clean source, installed from the resulting local tarball, and replayed without changing the source checkpoint.

| Field             | Observed value                                                     |
| ----------------- | ------------------------------------------------------------------ |
| Package           | `@arcshape/cli@0.4.0`                                              |
| Tarball           | `arcshape-cli-0.4.0.tgz`                                           |
| SHA-256           | `467fa45f3716cbc9d8f2d18c6fb1e77f7d704dc5fa2239c61de4b6d22726f37c` |
| Packed / unpacked | 1,073,913 / 4,824,935 bytes                                        |
| Entries           | 406                                                                |
| Shipped guide     | `ADOPTION.md`, 4,038 bytes                                         |
| Replay host       | Linux, Node.js `v22.22.1`                                          |

The package remains version `0.4.0` in this source checkpoint. `.changeset/clear-adoption-route.md` records a minor changeset for the new adoption/runtime surfaces; no version was assigned, package was published, or release was approved. `.changeset/pre.json` is absent. The publishing workflow selects prerelease mode on push only when that file exists, but it contains no prerelease publish job; the manual `publish-current-stable` recovery explicitly selects stable mode. See [the release workflow note](../../releasing.md).

## Exact packed replay

The package smoke test was run with the repository's CI browser environment because this host's default Chromium sandbox configuration cannot launch the browser:

```sh
GITHUB_ACTIONS=true PUPPETEER_SKIP_DOWNLOAD=true \
  LD_LIBRARY_PATH=/home/juan/.cache/arcshape-browser-libs/extracted/usr/lib/x86_64-linux-gnu \
  npm test -- --run tests/package-smoke.test.mjs --maxWorkers=1
```

Result: 1 test passed in 83.74 seconds. It installed an npm tarball produced by this source, resolved the public package exports, and exercised the packed CLI including its snapshot renderer. The guide itself was replayed from the exact SHA-256 tarball above in a separate temporary consumer fixture.

| Guide step                                                                     | Exact packed result                                                                                             |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Standalone `init --no-agents --yes`                                            | Exit 0                                                                                                          |
| Agent capability `update --providers codex,claude --dry-run`, then `--yes`     | Both exit 0                                                                                                     |
| Upgrade `--dry-run --format json`, `--apply`, repeated `--apply`, `--rollback` | All exit 0                                                                                                      |
| Strict validation and native citations on the clean initialized project        | Exit 0; `valid: true`; native citation coverage empty                                                           |
| Interactive site build                                                         | Exit 0; output contains the `#/explorer` route                                                                  |
| Flat legacy upgrade in a dirty Git fixture: dry run, apply, repeat, rollback   | All exit 0; authored bytes were preserved, the tracked local edit stayed dirty, and the untracked note remained |

Rollback retained the owned `.arcshape` journal state. The flat legacy fixture was used only for the upgrade flow; its navigation links were not rewritten as part of migration. No authored document, ADR status, product binding, or citation pin was changed by upgrade.

The optional product variant installed the same ArcShape tarball plus public `@prodshape/cli@0.26.0`. In a disposable repository with `product-provider.enabled: true`, one current `FR-ARC42-DOCUMENTATION` pin, and ProductShape rooted at `custom/product`, `validate --strict --citations --format json` exited 0 with `valid: true`. The report preserved the provider's `available`, `0.26.0`, and `current` result for the one checked citation. This is a Linux fixture result, not a platform-wide provider qualification.

The same exact ArcShape tarball was installed into a second enabled-provider fixture without installing ProductShape. The selected live pin produced exit 1 with `status: unavailable`, `availability: absent`, and `cause: provider-absent`; it was not treated as an empty or inapplicable report. The focused `tests/product-citations.test.mjs` suite passed 35/35, including the unsupported installed-version path.

## Evidence and open qualification

The exact package run establishes installability and the listed adopter operations on Linux/Node 22. It does not substitute for the wider matrix. The [9349 source record](evidence/completion-9349bcf.json) contains earlier full-source and packed-adopter evidence for a different tarball SHA (`5150f34aa817cc3ac98bc0197fd1e881c4a487a60888f6a4079a02e25c970f5e`); its eight ordinary adopter modes are historical evidence and are not attributed to this package hash.

| Qualification row                                               | State at this checkpoint                                                                                                                                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Exact-package Linux/Node 22 guide replay                        | Passed for the commands listed above                                                                                                                                                                               |
| Exact-package optional public ProductShape 0.26.0 fixture       | Passed for one current pin on Linux/Node 22                                                                                                                                                                        |
| Packed package smoke                                            | Passed, 1 test; browser launch required the recorded CI environment                                                                                                                                                |
| Product citation adapter tests                                  | Passed: 35/35, including absent and unsupported provider states                                                                                                                                                    |
| Current OpenSpec citation verification                          | Passed: 68 documents, 652 current citations, zero diagnostics                                                                                                                                                      |
| OpenSpec validation, default mode                               | Passed: 23/23 items                                                                                                                                                                                                |
| OpenSpec validation, strict-all mode                            | 22/23; the unchanged interactive-diagram spec emits four long-requirement warnings promoted to errors by strict mode. The same historical limitation is documented in [candidate progress](candidate-progress.md). |
| Latest completed hosted cross-platform/static run documented here | PR #152 passed its required checks at reviewed head `f2c4973a5db589b6fc4ff7b73cae53a6f4e5300b`; the merged tree is identical. Both Linux and replacement macOS Node 22/24 jobs passed 716 tests each. Both Windows jobs passed the packed tests and remaining suite, with 14 skipped cases each (including package smoke), which remain unqualified. The [run receipt](evidence/hosted-f2c4973/review.json) records the exact jobs. Its post-merge CI was still running at that receipt's checkpoint, and no stable package was published. This predecessor run does not qualify this exact tarball, the current source, S/L performance, the full browser matrix, or six-reader acceptance. |
| Chromium/Firefox reader qualification on this exact tarball     | Not run as a full browser matrix. The packaged snapshot smoke and interactive build are narrower checks.                                                                                                           |
| Required S/L query performance and cache/workload qualification | Not run for this exact package; no latency claim is made.                                                                                                                                                          |
| Six-reader study                                                | Not run; 0/6 reader outcomes recorded.                                                                                                                                                                             |
| Stable eligibility                                              | **False** until every required browser, platform, performance, compatibility, and reader row passes or the owner revises the policy.                                                                               |

The current source repository's `validate --strict` without `--citations` correctly reports `PRODUCT_CITATIONS_REQUIRED_NOT_REQUESTED` because selected product references exist. This is an explicit strict-policy result, not an empty or verified provider report. The optional enabled-provider fixture above is the successful requested path. ProductShape's current OpenSpec citation command was run separately and returned 68/68 documents and 652/652 current pins with zero diagnostics.

No timing result is extrapolated from the small fixtures, and the reader build's cache remains derived state rather than architecture authority. The package README documents snapshot/interactive output, non-root static paths, export limits, cache/config ownership, guarded proposals, and journal recovery. The [canonical short guide](../../../packages/cli/ADOPTION.md) links to those details.

This rollout remains an isolated feature branch. Source review, current hosted qualification, real-reader evidence, stable release, merge, issue closure, and publication remain separate gates.
