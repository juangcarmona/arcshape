---
title: Chromium camera touch observation
source: 5992d52a234d5dc4f1ed1cef18a566797d2c71bb
issue: 140
status: local-chromium-emulated-touch-only
observed-date: 2026-12-18
---

# Trusted canvas gestures

Chromium 156 at 1440×1000 received trusted emulated touch input through its browser protocol. An unzoomed gesture left the camera unchanged. After the visible toolbar zoomed from 100% to 125%, a one-finger canvas drag changed translation and a two-finger canvas pinch changed zoom to 202%. Three rendered identities, four relationship tuples, selected `BLK-CITATIONS`, its source-path metadata and the route stayed unchanged. The [capture](after-pinch.png) intentionally shows the zoomed, clipped canvas; it is gesture evidence, not a readability acceptance image.

The [corrected record](result.json), SHA-256 `92f7f85e8644dfa90e2222b6724982b7ef7bf06d857e7971d1d017ceebc4a87c`, preserves the [original observations](result-original.json) while correcting their provenance. The actual retained publication is the [5992d52 build](../navigation-5992d52/build-receipt.json), shell SHA-256 `b2c46ab8a4a7cc6c09a453a43f4a598caf24c7b09479e6925fea66607c93bf65`; `054ffb57` was only the checkout resolving the browser dependency. The publication JSON and HTML hashes are retained in the corrected record and independently checked against those actual files. [The actual observer](observe.mjs) remains unmodified, including its original mistaken attribution; it is execution evidence with host paths, not a portable installed command.

[Attempt accounting](pinch-attempt-accounting.json), [target attribution](target-attribution.json) and its [observer](target-attribution.mjs) distinguish the failed runs: contact `(224,394)` hit a sidebar label outside the canvas while `(308,394)` hit SVG. Runs 4/5 therefore did not deliver two canvas pointers and correctly failed their pinch assertion. Their logs and partial failed summary remain here. Run 6 used two in-canvas contacts, recorded trusted pointer events and two active contacts, and exited 0. Earlier selector/wait failures remain in `/home/juan/.cache/arcshape-140-touch-input/`; their intermediate observer versions were not archived.

Sol independently reviewed the corrected record and failure attribution. This establishes only the stated local Chromium emulation. Firefox/physical-device gestures, page-scroll distance, pinch-anchor accuracy, source-link navigation, performance and human acceptance are unverified. Console errors were not instrumented in the successful touch run; no console-clean claim follows.
