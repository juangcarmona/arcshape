# Purpose-led architecture reading

Repository: `juangcarmona/arcshape` (1421716074). Production source: `4c29cfc9a73fbbf091d335318539a7e7ffd7039c`. This is a bounded owner preview within the current UML Component family, not a release or acceptance of another notation family.

## What changed

A canonical record gives an entity a stable identity across views and sources. That identity does not make an empty page useful. The fictional shop now explains responsibilities, boundaries, retry behavior, failure cases, proposed decisions and unresolved questions. The same canonical metadata remains authoritative; narrative adds reasoning instead of copying fields.

Section 05 starts with architecture prose and two focused views: synchronous order creation and asynchronous notification. Persistence ownership and the complete service-contract view are available separately. All four reuse canonical entities. Flat structural definitions are grouped under a collapsed Architecture elements folder; authored nested documents and direct source routes remain intact. The old Canonical records indexes are gone.

Selecting a component, interface, connection or participant immediately reveals its responsibility, contract, interaction or boundary without fetching a document body. Related links include canonical providers and connection endpoints. Reading deeper rationale remains explicit, cached and recoverable after a load error. No minimum word count is imposed on valid atomic knowledge.

## Walkthrough

The preview requires the owner's LAN or VPN:

- [Start in arc42 section 05](http://192.168.0.3:8865/shop/index.html#/section/05?a=light).
- [Read the Order API definition](http://192.168.0.3:8865/shop/index.html#/section/05/IF-ORDERS?a=light).
- [Read notification dependencies](http://192.168.0.3:8865/shop/index.html#/section/05/VIEW-SHOP-EVENTS?a=light).
- [Compare layout experiments](http://192.168.0.3:8865/experiments/index.html).

| Capture | What it demonstrates |
| --- | --- |
| [01](01-arc42-order.png) | Documentation, a focused live drawing and selected responsibility together. |
| [02](02-contract-and-rationale.png) | A selected interface with deeper architecture knowledge loaded explicitly. |
| [03](03-useful-source-document.png) | A useful source document: retry/rejection behavior, guarantees and open questions. |
| [04](04-notification-view.png) | A separate asynchronous purpose over shared canonical entities. |
| [05](05-data-ownership.png) | Persistence ownership without a second model. |
| [06](06-provider-ordering-prototype.png) | Experimental provider ordering at natural text size. |
| [07](07-landscape-prototype.png) | Experimental horizontal reading of the same scoped facts. |
| [08](08-notification-layout-prototype.png) | Notification layout comparison. |

`tour.json` records actual routes, viewport and source revisions. Captures 01–05 show the implemented reader; 06–08 show experiments. The captured Chromium tour reported no page errors or external requests and verified a prototype figure's navigation to its real source document.

## Verification

- Chromium: 28 passed. Firefox: 27 passed, one explicit Chromium CDP-only skip. These 55 passing journeys cover existing source/history/appearance/interaction behavior and the new reading paths.
- Five contract/example/notation/inspector/static test files: 41 passed, including primary facts without fetches and real-graph provider/endpoint links.
- Broad publication/transport replay: all 30 passed. This run started at `e9d65a1`, before the final UML provider/endpoint change in `4c29cfc`; the final contract and browser runs cover that delta. It is not presented as an immutable full-suite run of the final source revision.
- Example CLI validation: valid, twelve sections, zero diagnostics. The example contains 35 canonical artifacts and four formal Component views.
- Formatting, lint, type checking, build, strict OpenSpec and commit message checks passed. All 699 existing OpenSpec citations remain current; the proposed Product Change overlay has zero errors and warnings.
- Package dry run: 427 files / 5,129,080 unpacked bytes, within the existing 440-file / 5 MiB limits.
- Independent Sol review approved `4c29cfc` within this bounded vertical. This is not a substitute for the owner's visual review.

Raw logs and `receipt.json` retain provenance and hashes. `initial-browser-expectations.log` preserves the superseded run: tests expected closed responsibility text and old sample wording. Updated assertions verify intentionally visible facts, the exact contract key in metadata, and the deeper failure narrative separately. The actual missing provider/endpoint links were fixed upstream rather than hidden in tests.

## Layout findings and limits

The gallery compares nine variants across checkout, notification and full-service scopes, using compact, landscape and provider-partition layouts. It is a disposable comparison, not an adopted renderer change. Provider ordering can clarify direction but widens the full drawing from 514 × 508 to 1243 × 270 and checkout from 435 × 308 to 1164 × 168.2. Natural text size is retained; overflow scrolls rather than shrinking labels.

The shown baseline/partition variants passed checks for glyph/label intersections, shared segments and interface-circle endpoints. The reproduction also checks diagonal segments. The attempted compound adapter produced invalid geometry and is excluded from the gallery; that result does not establish that all compound layouts are unsuitable. [Reproduction and raw measurements](layout-probe/README.md).

Production ELK geometry was not changed by this increment. Dense knowledge-graph overview readability remains open under #140. Complete Archify retirement and adoption of a layout strategy remain open under #179. Owner task 2.4 remains unchecked before another diagram family. The shop is fictional, its ADR remains proposed, and no deployment, observed guarantees or measured delivery target is asserted. Accepted product and architecture definitions, dependencies and versions are unchanged.
