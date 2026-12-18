---
title: Bounded publication rendering and source-race checks
source: 7e87d1157151e557bb64f19eb4d3b7c237035f5b
issue: 139
status: partial-functional-evidence
observed-date: 2026-12-18
---

# Selected publication checks

At source `7e87d115`, test SHA-256 `8da91d5455606f7907b7d0e18c586dde275d993eb243e497d233a046f7de2ff2` and reviewed shell `b2c46ab8`, the [final rendering run](hostile-rendering-review-fixes.log) passed one selected case, with twenty-five skipped (25.04s wall). Its existing legacy-diagram journey exercises Chromium/Firefox, folder/snapshot, file/non-root HTTP, visible safe paragraphs and identity, inert active content, retained decoded descriptions and unchanged authored fixture bytes. Sol reviewed the final source and assertions. This is bounded fixture coverage, not a general safety audit or installed-package/platform qualification.

The [source-race/custom-root run](publication-race-and-custom-root.log), SHA-256 `5a02e58af3afcac58f2ef93703b5f573e497b68849b42911fcbee5742f522bb9`, passed three existing cases, with twenty-three skipped (18.72s wall). Provider-time mutation performs two observations and fails closed on recurrence while preserving the previous output. A standalone changed-source build retries once, fails after its second injected race and preserves the previous snapshot. The custom-root case checks selected graph/body/citation identity, normalized paths and invalid-schema rejection. These use the actual local CLI source; they do not prove general guarded-output failure handling or whole authored-tree immutability.

The [initial rendering failure](hostile-rendering-focused.log) compared raw quote encoding to browser-normalized markup; its [corrected normalization run](hostile-rendering-focused-retry.log) passed before the final visible/metadata assertions were added. The final rendering log SHA-256 is `1624c32e8a123d8acbd2391acd341ed2671513f6461761978ff5c29319957639`. Earlier logs retain their own earlier assertions; they are not final-source passes. Broader task 4.2, complete final qualification and human acceptance remain open.
