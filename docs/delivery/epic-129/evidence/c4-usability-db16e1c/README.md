# C4 navigation and stable inspection

Captured runtime source: `db16e1c7f511349867d0934d4ca282790e23ec1d`. The later `55c56ee` commit changes legacy tests only. PR177 is merged at `8292879`; this next candidate remains separate from CI integration, owner acceptance and package release.

## Walk the real architecture

Start in arc42 section03's original context diagram. Inspect the tooling system, open its declared view, then enter containers and the local application's six components. Ancestor links lead back through the declared hierarchy. Runtime and local deployment are related perspectives; neither is an extra software level. Components without authored code views report that absence. Return restores the original diagram and selection.

From the global Explorer, select a node to inspect it without rearranging the existing map. **Open this view** enters an authored architecture view; **Explore this neighborhood** deliberately changes the metadata-map anchor. These are different actions. Section tiles name their section and artifact count; **Back to arc42** returns to documentation. The first selection fits the smaller canvas to make room for details, while later visible-node selections preserve positions, camera and scroll. The explicitly chosen Focus presentation still centers selection and is labelled accordingly.

![Readable initial map](overview.png)

![Selected entity and explicit view action](selected.png)

![Named section filters and counts](sections.png)

![Optional larger map in dark appearance](dark.png)

The complete C4 path has separate [context](context.png), [containers](containers.png), [components](components.png) and [deployment](deployment.png) captures. [More map space](more-map-space.png) uses Hide filters and an explicit Fit visible graph action.

## What the evidence establishes

- Exact-source builds and Chromium 156.0.8078.4 / Firefox 157.0 each pass 10/10 real journeys at 1440×900 and 1920×1080. The suite includes original native figure/entity binding, context/container/component navigation, related runtime/deployment, keyboard/touch controls, exact node world geometry and screen/scroll stability, zoomed keyboard reveal, durable anchor history/reload, filter clearing, source=all round-trips, absent/unpublished levels and HTTP/local-file dark return. These journeys report no page errors or external runtime requests.
- Sol independently reviewed production, the final test adaptations and actual captures. F-CORE passes in both engines across folder/snapshot, file/non-root static hosting, arrows/wrap, history, touch, source retry, actual contrast, forced colors and reduced motion. The expected retry 503 is fixture evidence, not an unexplained runtime error. Camera and mobile focused regressions pass.
- `receipt.json` binds 65 PNGs and 179 generated files; nine representative PNGs are committed here. The full matrix remains at its recorded cache paths. `layout-1440.json` and `layout-1920.json` record an initial two-column workspace, followed by ordered 240px navigation, 840px/1320px center and 360px details after selection. The dark capture waits for actual dark appearance; map-space capture uses an explicit fit after collapsing the rail.
- Formatting, lint, typecheck, generated schemas, build, architecture structure/links and strict delivery specs have been checked. The final clean broader run passes 38/38 tests in four files (362.50s); its raw log and earlier failed runs are separate.
- All 60 original diagram assets remain byte-identical to 00937e2. No dependency, diagram language, extra canonical graph or product baseline was added. ProductShape remains optional.

## Corrections retained

The initial broad run found a missing local Firefox GTK library path, old assertions against the former empty details rail and controls, and genuine durable-anchor/camera regressions. The source now keeps the anchor through temporary filters and preserves an inspected anchor's zoom. Test changes operate the real disclosures and explicit reanchor action, retain full graph/cap/contrast checks via source=all, and strengthen return-focus/three-column geometry checks. They do not skip failed cases or relax zoom limits.

One earlier Chromium walkthrough failed after a hash-only dark navigation acted on the previous inspector before rerender. Its trace and raw log remain in the cache. The test now waits for semantic dark-route readiness and the canonical selected entity/link. The final complete Chromium and Firefox runs both pass without a timeout increase or retry setting.

The native verifier also detected two real stale owner-review pins after the C4 definition changes. Those pins were deliberately regenerated with the native create command after reviewing the changed sources; the separate live-consumer check now verifies 4/4 pins across two current documents. The captured db16 publication retains its earlier as-of observation, rather than claiming that later verification is live. A repository-wide scan still reports an intentionally missing ADR target in retained negative-fixture evidence under docs/delivery/issue-76; that historical fixture was not changed or presented as a global pass.

## Limits

This is functional implementation evidence. Owner recheck, remaining epic latency qualification, eventual PR CI/merge/site deployment and package publication are distinct. No owner acceptance, generic C4 notation certification or full latency qualification is inferred. Safari/WebKit and macOS ARM remain outside the required matrix. Broader Mermaid/group/edge binding coverage stays in the existing backlog. No package version, tag or release is authorized.

## Reproduce the repository walkthrough

At the captured source revision, build the folder site with `node packages/cli/src/bin/arcshape.mjs site build --format interactive --source-ref db16e1c7f511349867d0934d4ca282790e23ec1d --out <site-directory>`. Run `playwright test e2e/diagram-entity-walkthrough.playwright.mjs --browser=chromium --reporter=list` and again with `--browser=firefox`, setting `ARCSHAPE_PREVIEW_SITE` to that directory and `ARCSHAPE_PREVIEW_EVIDENCE` to a separate capture directory. The recorded local host also needs the existing GTK library path shown in the receipt. No new dependency or retry policy was installed for these checks.
