---
pdac-scope: cited
---

# Tasks

## 1. Test-suite cleanup

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

- [x] 1.1 Set an explicit 120-second timeout on the existing awaited recursive `afterAll` cleanup without changing fixture generation or assertions; verify `GITHUB_ACTIONS=true npm test` completes and the cleanup hook passes.
