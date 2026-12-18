# Authored presentation capture

This evidence is bound to Explorer source `0630465425aa396cd5b62455f75f9486c65e853c`.
It uses the actual `docs/architecture` publication, including current
`VIEW-QUERY-RUNTIME` (`12e9d64607967ef4df7c5bc8f9313575f606fea35ff5d78ea6dff2e28d90d3d0`).
The focused test source is SHA-256
`304272007f863bf2973b9795ad89f4bed5fe323ec8652d81785531b866560a07`.

The interactive build produced 12 sections, 34 units and 1,391,590 rendered source-unit HTML
bytes. These are generated HTML bytes, rather than canonical Markdown bytes. `build-stdout.log` is the unmodified build output. The publication
manifest SHA-256 is `091311c3a4792bf1867f17886c44ad47d01d04b3e1bb13cd6145486300836383`;
the generated `index.html` SHA-256 is
`499eb5d2bacc4f342e2cce8c34669058f129a2559c02eaf3ef927840e39443a5`.

Chromium and Firefox at 1440×1000 each showed the same ten independently
expected members in Overview, Focus and Columns. The focused run also checked
the exact four containment tuples and five connection endpoint tuples, labels,
provenance and counts; selected `BLK-QUERIES` remained selected. The one body
request was the selected detail unit. No further unit requests occurred while
switching presentation or relationship perspective. Both engines had no page
errors or external requests. The subsequent deliberate selection of
`IF-ARCH-QUERIES` loaded a second unit before the Back/Forward assertion.

`capture-raw.json` and `capture-stdout.log` preserve the browser run. The raw
report's `bodyRequestsAfterSwitches: 2` is sampled after the later intentional
selection; the request URLs and per-snapshot counts show one load through the
perspective switches and the second load only for `IF-ARCH-QUERIES`. This
interpretation is recorded here without rewriting the captured report.

The final multi-view capture is attempt 4. Earlier private helper attempts 1 and 2
failed on an observer ReferenceError and a tuple-oracle mismatch; attempt 3 passed.
The first readable-Columns helper attempt also failed before the retained attempt 2.
Those earlier logs remain in the private capture directory; they are not passing
evidence or product failures.

The full-fit Columns screenshots show the fit-all framing, not a text-size
claim. `readable-columns.json` records a second real-doc capture before fit-all:
effective title text was 13.90px and 13.91px, and headings 11.12px and 11.13px
in Chromium and Firefox. Two ordinary zoom-in clicks raised headings to
17.38px and 17.39px; a background drag changed the camera transform without
changing the ten members or selection. The screenshots distinguish default,
zoomed and panned states.

The focused Vitest run passed 2 tests (25 filtered); its raw output is
`focused-test.log`. These captures do not establish the full S/L performance,
density-cap or human-comprehension qualification.
