---
title: Focused architecture review from the installed package
epic: 129
issues: [132, 140, 143]
status: functional-checks-passed
tested-at: 2026-12-17
---

# Installed package checkpoint

Source `8801437c30d0234dd093615cd416d3d4f4e25b12`, CLI tree
`fb0f61d98301f54a1c4d1086a66cd3593e8967b5`, produced the tested
`@arcshape/cli@0.4.0` archive SHA-256
`cb9d2c18c6e04cdc08ee480f6c8dd58f76183bb0e1546e552d0528ceef85e13b`.
All [413 installed files](installed-binding.json) match that archive byte for byte.
Sol reviewed the combined source and independently verified the package bindings.

- [Standalone and recovery](standalone-and-recovery.json): 25 plain CLI commands
  exited zero, two returned their expected conflict exit 1, and two installed-module
  children reached real prepared/published checkpoints before `SIGKILL`. Plain CLI
  resume/reapply/rollback and strict validation passed; authored inventories and
  later user edits were preserved. One real offline package installation supplies
  five isolated fixtures, not five independent installation checks.
- [Canonical guide and optional provider](guide-and-provider.json): all 19 commands
  exited zero. ProductShape was absent from the standalone fixture. The explicit
  variant used public ProductShape 0.26 at `custom/product`; both current and
  proposed consumers retain current pins. [Actual proposal JSON](provider-proposal-validation.json)
  verifies the overlay, provider and scoped citations. Current graph bytes and the
  authored proposal remained unchanged. Fixtures link the already verified payload;
  the provider comes from its existing installation.
- [Desktop observations](browser-observations.json): Chromium 156 and Firefox 157
  passed initialized-reader and F-CORE journeys over non-root HTTP at 1920×1080.
  Toolbar filtering exposes the three actual authored composition edges; pointer
  preview highlights the literal interface relationships; selected source text
  loads and the selected node stays inside its canvas and viewport. All four
  journeys have empty console/page/request/HTTP/external-error lists. This is
  functional evidence, not timing or the complete transport/platform matrix.
- [Current OpenSpec citations](openspec-citations.json): 66 current documents,
  627 current citations, zero unclassified documents, errors or warnings. The
  [verification record](review.json) identifies the integrated 39-case citation
  suite and repository quality checks. Separate F-CORE eight-journey and mobile
  Explorer coverage is bound to the unchanged [reviewed shell](../../../issue-140/evidence/lookup-reuse-c4a9601/review.json).

The [historical construction run](../index-d20-bea4/construction.json) measures
the unchanged index component: p95 S 1757.804 ms and L 10459.502 ms against
3000/15000 ms. The [archive comparison](comparison-to-measured-index.json) finds
only shell/validation differences, and the [actual import trace binding](index-component-binding.json)
checks all 33 loaded files, including dependencies, against the measured install.
Neither changed module was loaded by index construction. This supports reuse of
that identified component result; it is not a new whole-package p95 measurement.

The earlier optional-provider circular-report defect is repaired and covered by
the integrated regression. A later private probe used the wrong native coverage
field; its actual JSON was valid. Correcting that oracle and rerunning produced
the 19-command receipt above. Earlier failed probes and the incomplete ENOSPC
construction trial remain retained rather than counted as passes.

The standalone receipt's pending optional-provider entry describes only its own
run; the separate provider receipt completes that check for this archive. Query
and UI latency targets, broader qualification and real readers remain open.
Readers are 0/6; stable publication remains held. No release or merge is implied.

![Actual Chromium composition filter](chromium-fcore-toolbar-authored-composition-1920x1080.png)
