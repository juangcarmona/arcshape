# Compact desktop architecture reading

Source `411f1fc6a0db398625e5c2d970429c7f358bbe44`, repository
`juangcarmona/arcshape` (1421716074). [Receipt](receipt.json) binds the source,
checks and original screenshots. This refines the existing first Component
vertical; owner review remains open before another diagram family. No release.

The owner found oversized box text and wasted margins in the desktop tour.
Automatic Explorer fitting now stops at 16 screen pixels for titles, while
retaining the original world geometry, metadata readability and manual zoom.
The Component drawing renders at its natural size; its focused workspace fits
the content. Smaller gutters and compact section/catalog cards use desktop width.
An intermediate-width stacked inspector stays below the drawing when scrolling.

The same real views were measured at 1600×1000 before and after the change:

| Surface | Before (`cb35292`) | After (`411f1fc`) |
| --- | --- | --- |
| Two-node Explorer, Fit visible | 35.40px largest text | 16px largest text |
| Embedded Component labels | 17.56px | 14px |
| Focused Component labels | 23.41px | 14px |
| Five-view catalog | 1024px wide, one column, 747px high | 1568px wide, two columns, 400px high |

Font sizes use the actual SVG screen transformation, rather than logical font
declarations. The graph's 16.0000006px result is within floating-point tolerance.
These are presentation measurements, not latency benchmarks or a comprehension
study. Sparse graphs still contain only their declared entities.

![Compact focused Component with canonical knowledge](after-uml-focused.png)

[Previous focused Component](before-uml-focused.png),
[compact catalog](after-catalog.png), [previous catalog](before-catalog.png),
[compact two-node graph](after-two-nodes.png),
[previous two-node graph](before-two-nodes.png).

## Verification

- Formal reading/navigation: Chromium 14 passed; Firefox 13 passed and one
  explicit Chromium-only CDP touch skip. Includes font floors/caps, full-node
  bounds, manual zoom, definition/source return, selection, history, themes,
  script-free reading and the 780px stacked-inspector regression.
- Existing native/C4 navigation: 10 passed per browser. Formal notation and
  canonical IDs, graph geometry, profile contracts and accepted definitions
  are preserved.
- Focused notation/inspector/colour/static contracts and packed clean install:
  37 passed across five files. A broader publication check passed all 30 cases;
  it started at `58ac74a`, before the final scoped inspector breakpoint fix.
  The final-source browser checks above cover that fix explicitly.
- Format, ESLint, TypeScript, build and generated schema checks pass. Strict
  OpenSpec validation passes; the proposed Product Change has zero errors or
  warnings, and all 699 OpenSpec citations remain current.
- npm dry-run: 427 files / 5,121,049 unpacked bytes, within unchanged budgets.
- Sol approved this source for the bounded desktop owner preview.

The live preview runs in a user systemd service at port 8865, reachable over
LAN/VPN. Its working directory is the source-bound generated Component site.
Screenshots demonstrate appearance; the browser journeys verify interaction.
Hosted CI and owner acceptance remain separate from local qualification.

Two superseded attempts are recorded in the receipt: an exploratory publication
run mixed a temporary font expectation with the restored generator, and a local
build/packed attempt omitted this host's existing Chromium launch environment.
Neither is counted as a pass. Corrected runs pass; no production sandbox policy
changed.
