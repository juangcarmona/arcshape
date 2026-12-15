---
id: BLK-reservation
type: building-block
title: Reservation service
summary: Creates reservations and returns the stable result for retries.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: >-
  Validates reservation requests, stores outcomes with idempotency keys, and serves the reservation
  contract.
part-of: BLK-platform
implements-interfaces:
  - IF-RESERVE
---

# Reservation service

Creates reservations and returns the stable result for retries.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The service implements [IF-RESERVE](IF-RESERVE.md), receives requests through [CONN-reservation](CONN-reservation.md), and is placed by [DEP-reservation](DEP-reservation.md). [ADR-0002](ADR-0002.md) is a synthetic current decision example for this block; [ADR-0001](ADR-0001.md) remains proposed.

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
