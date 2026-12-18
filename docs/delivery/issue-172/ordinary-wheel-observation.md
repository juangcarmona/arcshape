# PR #172 ordinary wheel test observation

The Linux CI run `50224509710` / job `154899677996` found that Playwright's `page.mouse.wheel()` can return before the browser dispatches the wheel event. The test read its event observation immediately, so it sometimes saw only the unchanged camera transform. The retained CI log was `linux22-154899677996.log`, SHA-256 `83e43d28153e81dd1bdb7abc29bb816d167c11252448077aa55865bf0ef6391d`.

The regression test now polls for the listener's actual ordinary-wheel observation before asserting that the event is trusted, not prevented, and leaves the camera transform unchanged. The modified-wheel trusted/cancelled/anchor assertions are unchanged.

The focused camera movement test passed in Chromium and Firefox at 1440x900 and 1920x1080 on this candidate. Local raw output is retained at `/home/juan/.cache/arcshape-172-wheel-observation/logs/camera-wheel-cf.log` (SHA-256 `eb588d762ae2b4ca098b0fd936dd543cc945c90a81e6a160d48ca0500b595c13`). This verifies the bounded test synchronization only; it does not claim a production behavior change.
