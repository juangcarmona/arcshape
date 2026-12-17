# Experiment tasks

<!-- pdac-scope: cited -->

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

- [x] Implement the private POSIX async-lineage probe behind existing transaction internal options; leave CLI/default routing unchanged.
- [x] Complete source review and focused stable-input parity/fallback checks. Record that injected callback-settlement failures and the wider replacement/config/external-evidence matrix were not exercised.
- [x] Run the bounded component comparison: four warmups total and twelve observations across S/L, three paired observations per profile. Record results and decide adoption.
- [x] Reject adoption: the probe was slower in both profiles. Keep the synchronous CLI path and leave performance qualification open.

See [results.md](results.md) and [the compact observation receipt](evidence/component-observations.json). This closes the experiment only; it does not qualify query latency or platform behavior.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->
