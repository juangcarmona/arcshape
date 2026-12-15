---
id: DEBT-retry-window
type: technical-debt
title: Fixed retry retention window
summary: The current implementation retains idempotency records for a fixed period.
arc42-section: "11"
status: current
schema: arcshape/v1
exposure: >-
  The fixed retention window can expire before a delayed client retry, increasing duplicate-write
  risk.
affects:
  - BLK-reservation
  - CONCEPT-idempotency
---

# Fixed retry retention window

The current implementation retains idempotency records for a fixed period.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The compromise affects [BLK-reservation](BLK-reservation.md) and [CONCEPT-idempotency](CONCEPT-idempotency.md), and is connected to [RISK-reservation](RISK-reservation.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
