---
title: Integrated authored presentations and guarded output
source: 532b14d337a0c5436e14f26dc15247dc7a29ec81
issue: 140
status: bounded-functional-evidence
---

# Integrated functional checks

The candidate combines the reviewed presentation shell (`0630465`, SHA-256
`05682e373aba837d055eb37e5b74e883664d874e8475c3b17c6bee73f1bad92a`)
with the reviewed guarded snapshot writer (`a7bf13c`, SHA-256
`937d1a0f76a8b2c5fb857a826ce86be156e6602a45bc25dcc479aaf20d765e1f`).
The production files retain those exact bytes after the clean three-way merge.

The selected run passed nine tests across two files, with 21 filtered tests,
in 55.85 seconds (56.45 seconds wall time). It includes both authored-view
journeys in Chromium and Firefox, six actual-CLI publication/source-race cases,
and the moved-source/invalid-route/retry/history journey in both browsers.
The [receipt](receipt.json) records the exact command and before/after source
hashes. The unmodified [log](focused.log) has SHA-256
`636fcf74daaa91b178417bb76e0d786a4c1d675a1b304d47798d4a16da83a18e`.
The temporary dependency link was removed and the checkout remained clean.

These are functional integration checks. They do not establish full-scale
latency, a fresh dependency installation, human comprehension or release eligibility.
