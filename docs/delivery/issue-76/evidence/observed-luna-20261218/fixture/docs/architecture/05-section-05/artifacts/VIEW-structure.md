---
id: VIEW-structure
type: architecture-view
title: Reservation structure
summary: Structural view of the reservation owner, child service, client, and interface.
arc42-section: "05"
status: current
schema: arcshape/v1
includes:
  - BLK-platform
  - BLK-reservation
  - PTN-client
  - IF-RESERVE
  - CONN-reservation
---

# Reservation structure

Structural view of the reservation owner, child service, client, and interface.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The [platform](BLK-platform.md) contains the [reservation service](BLK-reservation.md), its [interface](IF-RESERVE.md), and [connection](CONN-reservation.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
