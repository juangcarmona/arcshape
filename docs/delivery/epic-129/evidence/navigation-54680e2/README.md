---
title: Authored-view navigation on ArcShape architecture
source: 54680e257e033ae26a6ca8999aadedb1917498f9
issue: 140
status: local-functional-observation
observed-date: 2026-12-18
---

# Architecture view navigation

This local pre-merge candidate uses ArcShape's canonical ten-member query-path view. Chromium 156 at 1920×1080 and Firefox 157 at 1440×900 preserve exact declared membership, deterministic card positions, selection, Back navigation and source links. Opening the view's purpose/source document does not add that document to its member map, and Fit selection becomes disabled. The grid infers no relationships. Both cases report zero page/console errors.

[Chromium overview](chromium-1920-authored-overview.png) and [Firefox overview](firefox-1440-authored-overview.png) show the actual architecture. The observer uses the visible Fit control before these overview captures; explicit fit may reduce text below the initial camera's readability floor. Pan and zoom remain available.

The [unaltered raw receipt](receipt.json) has SHA-256 `19cb6e985a47b3a75d43f2a31d92a52e485221cdf37d3344897a68efdf7f7c1e`. The [build receipt](build-receipt.json) binds unchanged shell `89b400962c4187f66227269f4701b8d22f17d8ff04e22f90edc021ecebb9e6c4`, candidate provenance and canonical documentation equal to merged `9dd06b4`; source hyperlinks deliberately use that reachable merged revision. The raw receipt also records two purpose-panel screenshots retained locally. [The actual observer](observe.mjs) contains this host's dependency/output paths and is archived execution evidence, not an installed command.

Sol independently reviewed this exact chooser source and its regression assertions. The authored fixture passed in Chromium (9.26s); inherited F-CORE journeys passed in both engines, with the original Firefox missing-library launch failure retained separately from its successful environment-corrected rerun. These observations establish local behavior, not hosted CI, complete transports/platforms, density/latency qualification or human acceptance.
