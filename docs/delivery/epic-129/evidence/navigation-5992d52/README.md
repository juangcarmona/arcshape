---
title: Shared selection across architecture map scopes
source: 5992d52a234d5dc4f1ed1cef18a566797d2c71bb
issue: 140
status: local-functional-observation
observed-date: 2026-12-18
---

# Scope, selection and preview

The composed navigation source keeps selection distinct from transient preview. In ArcShape's real metadata map, `BLK-QUERIES` retains its solid three-pixel accent outline and sole `aria-current` state while ordinary pointer hover illuminates `VIEW-QUERY-RUNTIME` and its actual relationships. The selected detail, route, seven artifact identities and fourteen rendered relationship identities remain unchanged. [The Chromium capture](chromium-1920-selected-and-preview.png) shows this state; Firefox was also exercised.

The fresh authored-view journey preserves exactly ten declared members, zero inferred edges and actual finite, positive world-space rectangle geometry through ordinary selection, Back navigation and opening the view's purpose. Opening that nonmember document does not expand the map; Fit selection becomes disabled. Both journeys passed in Chromium 156 at 1920×1080 and Firefox 157 at 1440×900, without observed page or console errors. The authored overview uses the visible Fit control, which can reduce text below the initial camera's readability floor.

The [build receipt](build-receipt.json) binds candidate `5992d52` to shell SHA-256 `b2c46ab8a4a7cc6c09a453a43f4a598caf24c7b09479e6925fea66607c93bf65` before and after generation. Canonical architecture bytes equal merged `9dd06b4`; source links deliberately target that reachable commit. The [authored-view raw receipt](receipt.json) has SHA-256 `bb8bb54c1848999c09e0fc86a7daec3dc63948a506fcd50a30261c366e135bac`; its actual observer is byte-identical to the [archived rectangle-coordinate observer](../navigation-54680e2/observe.mjs). The [selected/preview raw receipt](selected-preview-receipt.json) has SHA-256 `622ef467a9b8f7b401c97d65b635890ba4f8b87a0da29fd8d74bb48567ec4c00`, with its [actual observer](observe-selected-preview.mjs) retained here. Absolute host paths are execution provenance, not portable commands. Additional captures named in the raw receipts remain in the local execution directory.

These are local functional observations. They establish neither full transport/platform or density/latency qualification, executed pan/pinch gestures, nor human comprehension. The earlier rejected null-transform observation remains disclosed in the previous checkpoint; this fresh authored run uses actual rectangle coordinates.
