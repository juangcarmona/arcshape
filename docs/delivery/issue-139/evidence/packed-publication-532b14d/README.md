---
title: Issue #139 packed S/L publication accounting
classification: evidence
---

# Packed S/L publication accounting

This capsule records bounded current-publisher accounting for issue [#139](https://github.com/juangcarmona/arcshape/issues/139), continuing [#129](https://github.com/juangcarmona/arcshape/issues/129), against source `532b14d337a0c5436e14f26dc15247dc7a29ec81` (tree `7fcef9c2b7adcd434c3a01ab71423f274cf1b5a7`). The exact `@arcshape/cli@0.4.0` tarball was created with `npm pack --ignore-scripts`, then executed from its unpacked directory. The tarball is 1,110,387 bytes, SHA-256 `b1b5b4e2d5b5a84264690279755143f0d906c1b3e22ecde25887bbf14df69463`, with 413 files and 4,989,423 unpacked bytes. Execution used a temporary, owned `node_modules` symlink to the existing lock-identical dependency tree; the lock SHA-256 was `f97f15fd412b2136494164bf682dedf70237cae8783d043b2f568ce577ab73a9`. This is packed-artifact execution, not fresh-install qualification.

## Source binding

The documentation capsule is based on `df80c415be716cad72b8ee820b12430f9b2eca72` (tree `2e4459f77e40007caf9d503011609bb8c622a451`). Its `packages/cli` tree is exactly `e5a6a8e73d6ecf726cfb49f2bab16890138be3a9`, the measured packed source subtree. The four measured runtime files and lockfile match by SHA-256 at both revisions:

| File                                                | SHA-256                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `packages/cli/src/arc42-site/generate.mjs`          | `937d1a0f76a8b2c5fb857a826ce86be156e6602a45bc25dcc479aaf20d765e1f` |
| `packages/cli/src/arc42-site/publication.mjs`       | `43c6e66c6fb0f1f383dd77ec682b85ba21698390d10c8b9d5f3edaba3b41add3` |
| `packages/cli/src/arc42-site/shell.mjs`             | `05682e373aba837d055eb37e5b74e883664d874e8475c3b17c6bee73f1bad92a` |
| `packages/cli/src/arc42-site/publish-directory.mjs` | `37e574adb98bfa7345ecf2e55441ab4cc12534b9f75ad203054f822e9c664199` |
| `package-lock.json`                                 | `f97f15fd412b2136494164bf682dedf70237cae8783d043b2f568ce577ab73a9` |

This binds the measurements to the integrated documentation/test revision while keeping the measured production CLI subtree unchanged. Any production/runtime change requires new S/L measurements.

## S/L publication accounting

All byte counts below are UTF-8 bytes unless identified as total output-file bytes. `Unit body` counts the concatenated rendered unit HTML, not the authored Markdown source. `Folder representations` sums folder unit resources, fallback pages, the no-script index, and the 2-byte snapshot-unit map; it is not the complete output directory size. `Snapshot representations` sums the snapshot unit map and no-script representation; it is not the snapshot file size. Complete folder output bytes include every output file.

| Measure                                               |                       S |                        L |
| ----------------------------------------------------- | ----------------------: | -----------------------: |
| Source artifacts / authored relationships / consumers |     1,000 / 5,000 / 200 |  10,000 / 50,000 / 2,000 |
| Source inventory files / bytes                        |       1,217 / 8,027,417 |      12,017 / 69,063,274 |
| Generated units                                       |                   1,013 |                   10,013 |
| Folder and snapshot unit bodies; complete parity      | 7,412,190; 0 mismatches | 62,383,154; 0 mismatches |
| Folder logical representations                        |              16,635,839 |              141,894,436 |
| Complete folder files / bytes                         |      2,029 / 26,102,928 |     20,029 / 232,054,736 |
| Snapshot logical representations                      |               8,171,601 |               69,955,056 |
| Snapshot file bytes                                   |              12,720,853 |              111,064,535 |

For both profiles the complete snapshot unit range was compared against all generated folder unit bodies: 1,013/1,013 for S and 10,013/10,013 for L, with no mismatches. Source and folder inventory digests are retained in the compressed original evidence index. Snapshot file SHA-256 values are S `592b5af45f544a444d8bbe0e4f9c56daff5b5713d3f194bcddddc6189db18222` and L `38bcf35f968d3571160a86261b9da2845aa77d5d1e00597cdee28de5c2dac52c`.

## Folder browser request checks

Chromium and Firefox each loaded the S and L folder publications. In all four cases, the overview caused zero unit requests, selecting the first visible artifact caused exactly one unit request, and selecting it again caused no extra request. The selected resource body text matched the expected visible text.

| Profile | Unit resource file and HTTP response body | Rendered unit HTML | Visible body text |
| ------- | ----------------------------------------: | -----------------: | ----------------: |
| S       |                               8,161 bytes |        7,446 bytes |       6,883 bytes |
| L       |                               6,971 bytes |        6,336 bytes |       5,856 bytes |

HTTP response body lengths matched the selected `.js` resource-file lengths. These are response-body measurements; headers and transport framing were not counted, so these are not wire-byte totals. The retained per-browser logs include request counts, selected ID, byte counts, and pass status.

## Inventory provenance and retained raw evidence

The source inventory for each profile records relative paths, file sizes, and SHA-256 values. The folder inventory records every generated output file, size, and SHA-256. The original 8,208,497-byte `evidence-index.json`, which embeds those full inventories, is retained locally at `/home/juan/.cache/arcshape-139-publication-532b14d/evidence-index.json`; its SHA-256 is `f513c8c0db503f75f2373c00e32e97dee156ed2cf03726337a2f94ed56d40958`. The capsule includes a deterministic gzip copy at [`raw/evidence-index.json.gz`](raw/evidence-index.json.gz), 1,921,413 bytes, SHA-256 `11992809295374999c7f2a91a45820108a48f3968daf59fb3412129aca5c301a`. This retains the complete inventories once rather than duplicating their rows in separate files.

The full source/folder inventory rows are also retained in the original local accounting records (`S-accounting.json`, `L-accounting.json`, and the four `*-inventory.ndjson` files) under that cache directory. The source full-inventory equality check used a reconstructed prebuild inventory: the seed manifest and its listed-file hashes, the 14-file augmentation inventory, and manifest self-hash were combined and compared to the measured postbuild full source inventory. It was not a directly observed full-tree prebuild inventory; the equality result is bounded by that reconstruction method.

Small raw seed, folder, snapshot, browser, and packed CLI help logs are included under [`raw/logs/`](raw/logs/). The original raw reports, scripts, package tarball, and compressed generated outputs remain in the local cache. Compressed output archives: `S-output.tar.gz`, 2,507,486 bytes, SHA-256 `40f71450d77b8915a3235d1bf55aa82339a685ad6ce4edb2b8bbc418b1851e2a`; `L-output.tar.gz`, 18,745,505 bytes, SHA-256 `dc4b7602de0823c25eb4faec1e6a53fc917948e067dc24501ad667b7058cdf29`. They are local-only because the complete output file inventories and summary accounting are already preserved here. The capsule's [`cache-artifact-sha256.manifest`](cache-artifact-sha256.manifest) binds the retained top-level cache artifacts, accounting records, helper scripts, and raw logs; the embedded index carries the per-source-file and per-output-file hashes. The local cache itself remains intact with its original seed/output directories and detailed raw reports.

## Scope and remaining gates

This evidence supports current S/L packed publication body, output, parity, and four browser-functional request checks. It does not establish a fresh npm installation, latency or percentile targets, throughput, memory use, broader browser/platform coverage, or human acceptance. Native task 5.2 also requires the proper-environment repository checks, current docs/help and release-intent review, and all required current-head CI; those are not claimed complete by this capsule. Current CI and any integration-specific full checks remain independent gates.
The retained build and browser records preserve output and assertions but not the original full shell argument vectors or wall-clock durations for the S/L seed, build, and browser-driver invocations. This capsule therefore reports no elapsed-time result and does not claim reproducibility of those invocations from the small logs alone. The packed-artifact creation command is retained in the package record: `npm pack --ignore-scripts --pack-destination <own-cache>/package ./packages/cli`.

Native task 5.3 remains separate: refresh current public ProductShape citations, run strict OpenSpec change validation and current-provider enumeration, and inspect the complete source diff for classifications, citation freshness, and claims within evidence. The separate #142 latency/platform/human qualification also remains outstanding.
