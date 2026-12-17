# Keyboard preview correction

Keyboard navigation can scroll a different node beneath a stationary pointer. The previous shell let that boundary event replace the focused node’s preview and highlighted relations. The corrected shell keeps keyboard priority until the pointer actually moves.

The frozen regression passes in Chromium and Firefox: **2 passed, 21 skipped**. Both browsers fail at the intended focused-preview assertion with the previous shell; the candidate was then restored byte-for-byte. See [the report](report.md), [final run](final-candidate.log), [old-source failure](old-source.log), and [source restoration](source-restoration.log). [The receipt](receipt.json) binds the source, test, logs and images by SHA-256.

These are local functional results on a calibrated 15-node F-CORE fixture with a temporary 300px canvas. The original canvas style is restored before the remaining journeys. The screenshots use the same candidate shell, captured before the final diagnostic-only test revision. They show the focused Booking platform and its adjacent relations while the reservation detail remains selected.

This does not qualify performance, replace the real ArcShape owner walkthrough, or close #140/#142. The failed hosted qualification on `82454ac7` remains separate evidence. Earlier fixture failures are retained locally and described in the report.

![Chromium keyboard preview](arcshape-140-folder-static-chromium-keyboard-priority.png)

![Firefox keyboard preview](arcshape-140-folder-static-firefox-keyboard-priority.png)
