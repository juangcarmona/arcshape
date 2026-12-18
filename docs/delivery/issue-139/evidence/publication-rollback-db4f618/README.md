---
title: Bounded architecture publication rollback and source-preservation checks
source: db4f618b5175a7767b992af8d057ecd64dda425e
issue: 139
status: partial-functional-evidence
observed-date: 2026-12-18
---

# Publication rollback integration

At source `db4f618b5175a7767b992af8d057ecd64dda425e`, the actual CLI publication tests passed six selected cases with 22 skipped in 40.23 seconds. The command was:

```sh
LD_LIBRARY_PATH=/home/juan/.cache/arcshape-browser-libs/extracted/usr/lib/x86_64-linux-gnu \
GITHUB_ACTIONS=true PUPPETEER_SKIP_DOWNLOAD=true \
TMPDIR=/home/juan/.cache/arcshape-139-publication-rollback-integration/tmp \
./node_modules/.bin/vitest run tests/architecture-publication.test.mjs \
  -t 'restores an owned publication when staged directory replacement fails|preserves an owned snapshot when its staged write fails|reports narrative sections even when the graph has no typed artifacts|retries provider-time source races after observations and preserves prior publication on recurrence|retries one changed-source publication and preserves the prior snapshot after a second race|builds graph and bodies from the selected implicit custom reader root'
```

The exact output is retained in [focused.log](focused.log), SHA-256 `742c36c2be1b72eb7cf06372b6855251dd4df9231067fd94a2bb6660ee694c4b`. The generator source is SHA-256 `937d1a0f76a8b2c5fb857a826ce86be156e6602a45bc25dcc479aaf20d765e1f`; the test source is `0c321b244f81e6702716143d137a18afc0dfb6a5911d51351c55dd05c7e6b53a`; the CLI changeset is `9e1081f48a2f2a01829ef38da363dce8f878b2b0a613c6d6bef4a21e1dd00a00`.

The folder rollback case injects failure after the previous publication has moved aside and the candidate rename is attempted. It verifies the rename sequence, the restored full publication byte inventory, the unrelated sibling file, and all 13 files in the authored architecture fixture. The snapshot case similarly inventories those 13 authored files before and after the initial successful build, then verifies prior snapshot bytes and sibling preservation through a partial staged-write failure, an exclusive-create collision with a pre-existing sentinel, and a rename failure. It also confirms an unowned output path is rejected without changing its bytes. The two existing source-race cases verify one retry followed by `SOURCE_CHANGED` and preserve the prior snapshot; the narrative case checks repeated output bytes.

The companion [hostile-content rendering evidence](../publication-safety-7e87d11/README.md) records the existing Chromium/Firefox folder/snapshot rendering checks. Together these observations cover the bounded task 4.2 inputs and failure paths; they do not establish transactional filesystem snapshots, power-loss durability, arbitrary concurrent-writer safety, cross-platform rename behavior, or full performance/reader qualification.
