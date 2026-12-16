---
pdac-scope: cited
---

# Design

## Context

The seed test generates two reproducible outputs for each profile and reads their contents back before its suite-level recursive cleanup runs. Windows CI reaches the assertions successfully, but deleting the combined fixture tree exceeds Vitest's default 10-second `afterAll` timeout.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## Goals / Non-Goals

**Goals:** Keep recursive cleanup awaited and give it a finite 120-second deadline with enough margin for Windows to remove the large fixture inventory.

**Non-Goals:** Reduce fixture size, skip or weaken assertions, change the generator's actual-byte postconditions, or alter any query/performance targets.

## Decisions

Pass `120_000` as the explicit timeout argument to the suite's existing Vitest `afterAll` hook. This changes only the hook deadline; Node's recursive `rm` still removes the same temporary root, and a cleanup that exceeds the new bound still fails the test run. A larger timeout at the full-test command or a skipped cleanup would hide the failure outside its source, so neither is used.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## Risks / Trade-offs

- [A future cleanup regression could take longer than the current Windows workload] → Keep the explicit 120-second bound finite; the hook continues to fail if deletion cannot finish within it.
- [The Linux host does not reproduce Windows filesystem timing] → Run the full local test suite to verify cleanup and assertions remain active, while keeping Windows qualification tied to the actual CI result.
