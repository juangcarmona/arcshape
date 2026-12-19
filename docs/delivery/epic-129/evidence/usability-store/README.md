# Live diagram usability and online-store walkthrough

Production source `b1a30c68695d8efbf9c2230b5cb9af79547bcfaf`; test refinement
`ebe42803c2fcdd768e123bf1ad8f9c71946cd100`. Repository
`juangcarmona/arcshape` (1421716074). This is the existing first Component vertical,
not another notation family, a release or owner acceptance.

[Three-review findings and disposition](../../usability-adversarial-review.md).
The reader distinguishes its actual live canvas, groups compact camera controls,
labels its inspector and discloses secondary map controls. The real shop exposed
shared connector routes; distinct geometric attachments now separate them.

## Walkthrough

The example is fictional: storefront, catalog, orders, notifications, broker and
service-owned data. Its 33 canonical artifacts supply two formal Component views
and the semantic map. Payment, stock allocation and shipping are outside scope.
The ADR stays proposed; quality is a design target, not a measured result.

1. [Arc42 services and selected responsibility](01-arc42-services.png).
2. [Live diagram and order contract](02-live-contract.png).
3. [Persistence view, same canonical services](03-persistence.png).
4. [Independent view catalog](04-view-catalog.png).
5. [Related knowledge at readable camera scale](05-knowledge-readable.png).
6. [Thirty-member semantic overview](06-map-overview.png).

![Arc42 with services, contracts and selected knowledge](01-arc42-services.png)

[Open the shop preview](http://192.168.0.3:8865/shop/index.html#/section/05?a=light)
on LAN/VPN. The existing ArcShape documentation remains at the port's root.
The user systemd preview service survives the tool session.

## Measurements and boundaries

The actual 1600×1000 [tour receipt](tour.json) records routes, screen transforms,
zero page errors and zero external requests. The Explorer tools with selected
details occupy 62.91px rather than the provisional 117.61px. Formal labels are
approximately 14px; readable graph scale keeps metadata above 12px.

The full semantic overview fits all thirty members and reduces text to about
10px; it is not claimed to be an optimal initial reading scale. Reset camera
restores readable text, with pan and zoom available. The next bounded refinement
under #140 must distinguish overview from reading scale more clearly. This
limitation is preserved rather than hidden by a cropped screenshot.

Independent Sol review approved the production source. Final SVG inspection of
both shop views and the ArcShape view found zero shared collinear segments and
zero diagonal segments, with interface attachment error below 0.001px. This is
qualification of those examples, not proof for arbitrary connector density.

Current browser/contract results and source-bound artifacts are listed in
[receipt.json](receipt.json). Browser evidence is separate from owner acceptance,
latency qualification and hosted CI. Task 2.4 remains open before another family.
No accepted product definition, package version, dependency or release changed.

## Final checks

- Browser journeys: Chromium 28 passed; Firefox 27 passed and one explicit
  Chromium-only CDP touch skip. Cover existing navigation/C4 and the shop.
- Contract/example/notation/inspector/static checks: 39 passed across five files.
- Full publication suite: 30 passed. Earlier disclosure setup and geometric
  pointer-calibration failures are retained in separate logs. The final fixture
  requires an actual repeatable camera reveal and trusted input, rather than
  assuming that returning focus reverses a previous pan. No assertions were
  removed or product timing limits relaxed.
- Example CLI validation: valid, twelve sections, zero diagnostics, links checked.
- Format, ESLint, TypeScript, build, schema generation and commit checks pass.
  Strict OpenSpec validation passes; all 699 OpenSpec citations remain current;
  the seven-artifact proposed Product Change has zero errors/warnings.
- npm dry-run: 427 files / 5,126,612 unpacked bytes, within unchanged budgets.

The local preview is qualified for the bounded owner review. Hosted CI will run
on the final PR head; local evidence does not establish that result in advance.
