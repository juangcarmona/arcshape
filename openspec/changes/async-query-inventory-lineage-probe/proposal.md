# Proposal

<!-- pdac-scope: cited -->

## Why

The current spawned CLI query measurements miss the accepted S/L latency targets, while the filesystem freshness checks and cache validation are required behavior. A bounded POSIX-only experiment will test whether asynchronous independent observations reduce component time without weakening those checks; it will not change product targets or public CLI behavior.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## What Changes

- Add a private, opt-in query-transaction mode for a POSIX async-lineage experiment. The ordinary CLI remains on its current synchronous-lineage path.
- Preserve each path's complete resolution, open/fstat/read/close, post-read leaf and canonical identity checks, and final confirmation of every observed ancestor. Keep full independent A/B inventories, source capture limits, cache validation, retry, fallback, external-evidence confirmation and output buffering.
- Keep independent paths bounded in batches of 32; consume results, diagnostics, hashes and source-capture bytes in deterministic input order. Do not retain resolutions between paths or snapshots.
- Compare ordinary functional output and source identities, then make at most one warmup and three diagnostic observations per mode when the host window is available. These observations are not the spawned-process S/L qualification.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is an internal feasibility experiment with no spec-level behavior change. `.openspec.yaml` sets `skip_specs: true`; existing graph, context and latency requirements remain controlling.

## Impact

Implementation scope is limited to a private POSIX mode in `packages/cli/src/architecture-artifacts/graph-core.mjs` and focused transaction tests. The mode is selected through the existing `runArchitectureGraphQueryTransaction` internal options; `queries.mjs`, public APIs and CLI routing are unchanged. No public flag, package export, cache format, dependency, product requirement or default execution path is added or changed.

The full 55-artifact ProductShape model was reviewed. The relevant authority is `QR-ARCHITECTURE-QUERY-LATENCY`; `FR-ARCHITECTURE-CONTEXT` and `FR-ARCHITECTURE-GRAPH` describe the freshness and graph behavior to preserve. Structural neighbors checked through ProductShape impact are `UC-EXPLORE-ARCHITECTURE`, `UC-TRACE-ARCHITECTURE-CHANGES`, `UC-VALIDATE-ARCHITECTURE`, `FR-ARCHITECTURE-IMPACT`, and `FR-CLI-COMMANDS`; none receives a requirement change. The impact graph is structural, not a semantic approval.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-IMPACT" digest="sha256:4de961e25c2fc3d492a941598883157f44ab9d88eedcc20affaf6717112a1c49" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->
<!-- pdac:cite id="UC-TRACE-ARCHITECTURE-CHANGES" digest="sha256:ffff09b0d51cc1f3181c816ad306f19f3981c86283bfc7f4e197cf426836fc7c" -->
<!-- pdac:cite id="UC-VALIDATE-ARCHITECTURE" digest="sha256:222be6b568529cfe9288598e20d04ecd3a82acd0811cb5bc721c456fa021604d" -->
