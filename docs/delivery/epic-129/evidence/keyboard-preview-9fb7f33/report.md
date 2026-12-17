# Keyboard preview regression evidence

Scope: the existing F-CORE publication journey, folder-static branch, Chromium 156.0.8078.4 and Firefox 157.0. A temporary 300px maximum canvas height creates vertical clipping; its prior inline style is restored before the rest of the journey. A real ArrowRight lookahead, ArrowLeft return, and hit tests choose a nonselected node that will scroll under the stationary pointer. This is functional fixture calibration, not performance or human acceptance evidence.

The observed ArrowRight records trusted boundary enters and no pointermove, verifies the focused preview and exact displayed incident edges, then checks real pointer movement within that node, movement to another node, pointer exit, and focus exit. Existing selection and journey checks remain.

Frozen test SHA-256: `043b38c74349d65682a9de561a76b00629135ce4962771febe190acb428edecb`. Candidate shell SHA-256: `9fb7f332189fabdfb6a4f69aa9504a16fcb0087fdd5d15ed20b070fc0ffd54fb`.

Against old shell from HEAD a6d8346 (SHA-256 `484c3ce5b066c0a0136ca98ffbe2230635a7631eac2b97c2e6a9af7bb865a54b`), both browsers failed the focused-preview assertion as expected: source ADR-0002, destination BLK-platform, entered IF-RESERVE. Chromium scrollTop changed 114 to 379; Firefox 0 to 379. Both reported trusted boundary enters and zero pointermoves, with IF-RESERVE previewed and an incorrect incident edge set. `old-source.log` contains full diagnostics. `source-restoration.log` records candidate restoration.

`calibrated-1.log` and `calibrated-2.log` retain earlier fixture failures; `calibrated-3.log` records candidate pass before final scroll diagnostics. `final-candidate.log` records the frozen test run. Desktop screenshots `arcshape-140-folder-static-{chromium,firefox}-keyboard-priority.png` were captured on the candidate before final scroll diagnostics.
