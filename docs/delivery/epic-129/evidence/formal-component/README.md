# Section 05 formal Component browser: first vertical

Status: local qualification complete; owner visual acceptance remains open.
PR: [#180](https://github.com/juangcarmona/arcshape/pull/180).

The final browser captures and focused checks bind source
`34baa4801f8ee5dfe8ff030715a76b3d526b2638`. The initial independent review,
packed installation and existing C4/native journey bind `ef8106948f962fc8284d681c56ebb43c32c4d583`;
`5f2ad6b` only adds its required issue-reference commit footer, with identical
Git tree `27aa3727d6101f558c41cf08b501b168ac669a75`.

Visual review of the initial narrow capture found that a globally sticky canvas
covered the one-column inspector. The strengthened title/body hit-test fails
against that original publication. Source `34baa48` confines sticky positioning
to the existing two-column container query; the complete formal browser cases
were rerun and the captures replaced. Independent Sol Chromium checks confirm
unobstructed title/body at 390px and 1440px. The receipt distinguishes both
revisions rather than relabelling earlier results. Hosted CI replays the full
existing and formal journeys at the final PR revision.

## What the owner can inspect

Start in arc42 **05 Building block view**. Its prose embeds the existing
VIEW-CLI-COMPONENTS view. Select the query module, its provided interface, or a
usage connection. The inspector resolves canonical identity, responsibility,
interfaces, connections, related quality scenarios and risks. Read definition
fetches the selected source body; Read document and scoped Explorer preserve a
return to the diagram. Focus diagram enlarges the same live SVG and inspector;
Fit shows the complete drawing, independently from deliberate zoom/pan.

The drawing has six components, one interface, two usage dependencies and one
provided-interface line derived from the explicit owner/implements facts. View
membership contains nine canonical records because the two connections are
connectors, not extra component boxes. Unconnected components have no additional
connections declared in this bounded view; the drawing does not assert their
architectural independence. No extra model, runtime sequence or UML Port is
inferred.

![Documentation and formal view](captures/formal-chromium-1440-combined.png)

![Complete fitted view with canonical knowledge](captures/formal-chromium-1440-focused-fit.png)

[1920px definition](captures/formal-chromium-1920-definition.png),
[dark](captures/formal-chromium-1440-dark.png),
[narrow](captures/formal-chromium-390-entity.png),
[Firefox fitted view](captures/formal-firefox-1440-focused-fit.png).

## Verification

| Check | Observed result |
| --- | --- |
| Schema generation, formatting, lint, types and TypeScript build | Passed |
| Initial full Vitest run | 807 passed; three failed: the old 420-file budget and two 5-second integration timeouts |
| Corrected affected tests | 55 passed across UML/upgrade; packed installation passed separately through `npm test` |
| Independent Sol initial review and visual-fix delta | Initial 32 passed; visual-fix delta approved; current root focused 32 passed |
| Formal Chromium | 6 passed: 1440/1920, retry/race, 390px, no-script, trusted CDP touch |
| Formal Firefox | 5 passed; Chromium-specific CDP touch case explicitly skipped |
| Existing C4/Explorer/native journey | 10 passed in Chromium and 10 in Firefox |
| Strict architecture validation with citations | Valid, zero errors and warnings |
| Accepted Product Definition | 55 artifacts, zero errors and warnings, source unchanged |
| Proposed CHG-ARCHIFY-RETIREMENT overlay | Valid, zero errors and warnings; still proposed |
| OpenSpec change | Strict validation passed; 72 consumers / 699 citations current, zero errors or warnings |
| Original assets | All 60 legacy JSON/SVG/PNG/Markdown companion files byte-identical to base; vendor asset bytes unchanged |

The full-suite failures were not counted as passes. Both affected integration
tests now allow 30 seconds for their multi-step source/graph setup; no latency
assertion changed. The package measured 426 files and 5,106,358 unpacked bytes.
Its finite file ceiling is now 440; the 5 MiB limit, API and required-asset checks
remain. One exploratory rerun through `npx vitest` supplied the wrong
`npm_execpath` to package smoke; that invocation is excluded. The subsequent
supported `npm test -- tests/package-smoke.test.mjs` passed.

The strengthened narrow check verifies that title and source text are not covered by another element after scrolling. The browser checks also verify actual glyph and label bounds, icon separation,
interface attachment and non-overlapping provided/usage paths. They also cover
same-live-SVG modal/camera preservation, keyboard and pointer selection, source
and Explorer return/history, selected-only/cached body loading, local-file and
non-root HTTP access, error recovery and stale-result isolation. The no-script
page contains the same readable notation without inactive interactive controls.
Touch input was browser-emulated in Chromium, not tested on physical devices.

Three independent geometry calculations agreed on normalized SHA-256
`26b6715dfb695f4ace1ba0aec325f85541963dab0fe2ddf9b47456c4b7a80288`.
ELK runs at build time with measured Arial 14px labels. Selection and camera
changes do not recompute the layout or load the full architecture corpus.

Reproduce the two publication modes and browser checks with:

```sh
node packages/cli/src/bin/arcshape.mjs site build --format interactive --out "$PREVIEW_ROOT/site" --source-ref "$SOURCE_SHA"
node packages/cli/src/bin/arcshape.mjs site build --format interactive --diagram-engine uml --out "$PREVIEW_ROOT/uml-site" --source-ref "$SOURCE_SHA"
ARCSHAPE_PREVIEW_SITE="$PREVIEW_ROOT/site" ARCSHAPE_FORMAL_PREVIEW_SITE="$PREVIEW_ROOT/uml-site" npm run test:e2e -- e2e/diagram-entity-walkthrough.playwright.mjs e2e/arc42-combined-reading.playwright.mjs --workers=1
ARCSHAPE_PREVIEW_SITE="$PREVIEW_ROOT/site" ARCSHAPE_FORMAL_PREVIEW_SITE="$PREVIEW_ROOT/uml-site" npm run test:e2e -- e2e/diagram-entity-walkthrough.playwright.mjs e2e/arc42-combined-reading.playwright.mjs --browser=firefox --workers=1
```

[Receipt](receipt.json) records source/provenance, output inventories, captures,
original asset digests and observed results. Desktop observations retain body
requests, camera and geometry outcomes. Full logs and the remaining captures
are retained locally with the generated sites. Hosted CI is a separate gate;
its final state is recorded on the PR rather than inferred from these local
checks.

## Scope and next decision

Explicit UML publication runs without the Archify viewer or vendor assets; a
standalone copied CLI build tests that absence. Other legacy figures retain the
exact selected PNG/SVG with honest provenance. This preserves readable output,
not full interactive parity. The old container figure now lives in its canonical
VIEW-CLI-CONTAINERS supporting document; old diagram-specific heading bookmarks
may therefore move. Existing C4 navigation was retested at that location.

Full vendor/package removal and additional families remain #179 work after the
owner checkpoint. Mermaid remains supported; PlantUML interoperability is not
implemented. No accepted product baseline was changed and no version, tag or
release was published. Owner review must assess notation, legibility, interaction
and the knowledge journey before expansion. That checkbox cannot be completed
by automated tests or the independent model review.
