---
title: Exact-package adoption replay
epic: 129
issues: [138, 140, 143]
status: partial
tested-at: 2026-12-17
---

# Packed adoption checkpoint

Root replayed `@arcshape/cli@0.4.0`, archive SHA-256
`5e12e9be9e1bf742b386f73120cddac91c6aebc69b3b0ec5a8bbedb3331f6551`,
on Linux with Node 22.22.1. It was packed at clean source
`c2e629c1b6f72f8085d05b91c88e269e92e5e1e8`; the CLI source tree
`5b4365cfe0364c1c3f71ead1095a941786d64501` also belongs to merged
`e7e88a719fe2778b63da187c39c27de47569c81c`. These receipts identify that
archive, not later packages containing the query or Explorer repairs.

- [Standalone and optional-provider commands](standalone-and-provider.json):
  18 commands exited zero. Upgrade reported applied, already-applied and
  rolled-back; authored inventories remained equal, the originally absent
  config was absent again after rollback, and the edited managed skill was
  preserved. Native citation verification had an empty citation scope.
- [Dirty flat legacy layout](dirty-flat-upgrade.json): the plain and JSON dry
  runs, apply, repeated apply and rollback passed. All 16 inventoried authored
  files and the dirty/untracked Git status remained unchanged, including an
  ignored local note. Generated upgrade journals and config are deliberately
  outside that authored inventory; the config was absent after rollback.
- The optional variant used actual public ProductShape 0.26.0, explicitly
  enabled, with root `custom/product`. Its one real emitted citation was current
  and the provider available. The provider package was linked from its existing
  installation; this was not an independent provider installation matrix.
- [Browser observations](browser-observations.json): Chromium 156.0.8078.4
  and Firefox 157.0 opened both the initialized reader and the installed
  F-CORE example over local HTTP at 1920×1080. Hover highlighted the literal
  interface implementation edge; controls displayed actual authored composition
  edges; selected source text loaded. No console, page, request, HTTP or external
  request errors were observed in those four journeys.

The recorded screenshots also exposed a defect: selecting the reservation
service expanded its neighborhood while leaving the selected node outside the
canvas viewport. The browser receipt proves the listed interactions, not that
this visibility defect passed. Its repair and new captures are separate evidence.
Screenshot paths in the raw receipt refer to retained local originals.

These ordinary functional replays ran with lowered CPU and idle I/O priority
while the separate full CLI performance protocol was active on the shared host.
They do not establish isolated timings, S/L latency targets, the complete browser
or compatibility matrix, interrupted/conflicted recovery, six-reader outcomes
or stable eligibility. Real readers remain 0/6; stable publication remains held.
