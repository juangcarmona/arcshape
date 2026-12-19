# Compact Explorer controls and real sidebar folding

Repository: `juangcarmona/arcshape` (1421716074). Production source: `bacf71fafd397ffb98d5be82d19345adc4382017`. This corrects the Explorer workspace, independently of Documentation's arc42 navigation. No model, renderer, notation family, dependency or version change.

## Owner-visible behavior

- Desktop scope/search fields are 28px tall instead of 40.8px. Map camera actions are 28px squares with distinct icons, accessible names and tooltips; the camera group measures 211.2px instead of 376px at 1600×1000.
- The sidebar toggle is a panel icon in the map's top line, beside Back to arc42, outside the sidebar it controls. Its accessible name and tooltip distinguish Collapse Explorer sidebar from Expand Explorer sidebar.
- Folding removes the entire 224px sidebar column, rather than leaving a 56px strip. The toggle remains keyboard reachable. Restoring/reloading retains the existing preference; folding preserves filters, selection, route and camera zoom.
- The closed section-filter disclosure uses its content width. Camera shortcuts remain available in map help. Inspector actions use compact desktop targets; coarse-pointer targets remain at least 44px.

[Open Explorer](http://192.168.0.3:8865/shop/index.html#/explorer?a=light), from the owner's LAN or VPN.

| Capture | State |
| --- | --- |
| [01](01-before.png) | Previous Explorer at 1600×1000. |
| [02](02-compact-expanded.png) | Compact controls and expanded filters. |
| [03](03-compact-collapsed.png) | Entire left sidebar hidden, selected component and restore toggle retained. |
| [04](04-filtered-expanded.png) | Restored sidebar with an active search and selected component. |

`before.json` and `tour.json` contain actual geometry, routes and source revisions. The captured current-only shop has 34 published entities; the owner preview also includes the proposed ADR. This lifecycle difference does not change the controls. The captured tour reports zero page errors and verifies a filter change while collapsed followed by restoring the same search.

## Verification

Final check results and command provenance are recorded in `receipt.json` and the adjacent raw logs. Across the final fixture scopes, Chromium covers 30 passing journeys and Firefox covers 29, plus one explicit Chromium CDP-only skip. The two contract/routing files pass all seven checks. Formatting, lint, type checking, TypeScript build and strict OpenSpec pass. A separate coarse-pointer browser probe confirms targets remain at least 44px. The new browser regressions measure actual controls at 1440px and 1920px, operate the toggle with Enter, assert full canvas-width recovery, preserve selection/route/zoom, reload while folded and restore the active search. Existing source/C4/history/appearance/static and Component reading paths are checked separately from these measurements.

The first broad replay was stopped after native-binding cases received a UML-only fixture, which deliberately lacks the legacy inspector. That was a test invocation error, not evidence that the binding contract passed. Its logs are retained as superseded. The subsequent broad run passed all formal and legacy-binding journeys, but its final shop case correctly rejected a current-only preview because the test requires a visibly proposed ADR. All three shop cases were then rerun successfully in each browser against a separate current+proposed preview. The 59 passing journeys aggregate these final scopes; they are not described as a single all-green broad run. The standalone tour initially used an ambiguous heading selector; the corrected selector addresses the actual selected-title element. Geometry and browser success do not establish owner visual acceptance or arbitrary graph readability. Dense overview refinement and complete Archify retirement remain open; owner task 2.4 remains open before another diagram family. No release.
