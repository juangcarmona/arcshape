---
id: QSC-reservation
type: quality-scenario
title: Reservation retry correctness
summary: A repeated request returns the same reservation without duplicate writes.
arc42-section: "10"
status: current
schema: arcshape/v1
stimulus: A client times out after the service commits and retries the same key within 30 seconds.
response: The service returns the original reservation within 250 ms and creates no additional reservation.
concerns:
  - STK-household
uses-scenario:
  - RUN-retry
---

# Reservation retry correctness

A repeated request returns the same reservation without duplicate writes.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

This scenario serves [STK-household](STK-household.md) and measures the recovered outcome in [RUN-retry](RUN-retry.md). [ADR-0002](ADR-0002.md) is a synthetic current decision example related to this quality condition; [ADR-0001](ADR-0001.md) remains proposed.

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
