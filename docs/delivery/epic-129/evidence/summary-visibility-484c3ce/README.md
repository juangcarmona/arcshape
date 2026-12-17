# Dense overview summary visibility

At base `8a508d2f7e9546f5f0d3aef1c989081570e8b861`, dense overview tiles displayed
all 19 kind names in each summary. Twelve summaries expanded the center panel
and left little of the graph canvas visible. The change caps only the visual
summary at two lines; its complete text and title remain available.

The focused publication tests passed (2 passed, 20 skipped). Reverting only
`max-height` and `overflow` made the selected-node visibility test fail; the
candidate CSS was restored and re-hashed. Prettier, ESLint and `git diff --check`
passed. The regression and changeset are bound in the source hashes in
[`functional.json`](functional.json).

An ordinary file-based browser check used the existing L fixture and locally
generated reader. Chromium and Firefox at 1440×900 and 1920×1080 each retained
120 nodes and 300 visible relationships. With the center excluded, 3–4 nodes
were fully clipped-viewport visible and hit-testable. A normal coordinate click
selected one and opened its matching detail body in every case; browser/request
health was clean. The first exploratory probe counted the selected center as an
eligible node; the corrected report excludes it.

These are functional visibility observations, not the installed-package R3
qualification, a latency measurement, or an SLO result. The reader was built
from the modified local source tree (base commit plus the recorded shell edit),
not from a packed release archive. The raw report and command logs are retained
under `/home/juan/.cache/arcshape-140-target-visibility/`; paths and hashes are
in the JSON record.

## Before and after

Both captures show Chromium at 1440×900 on the same L-fixture route, with the
same selected center and expanded neighborhood. The before image is from the
retained packed source-links CLI using the original shell. The after image is
from the local source with only the visual summary bound changed.

Before: unbounded kind summaries push the canvas below most of the viewport.

![Before summary bound](before-summary-bound.png)

After: two-line summaries leave the expanded graph visible in the same route.

![After summary bound](after-summary-bound.png)
