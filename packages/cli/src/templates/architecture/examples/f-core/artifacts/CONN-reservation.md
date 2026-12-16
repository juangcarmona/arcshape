---
id: CONN-reservation
type: connection
title: Client reservation request
summary: The client sends a reservation request to the owning implementation.
arc42-section: "05"
status: current
schema: arcshape/v1
source:
  element: PTN-client
destination:
  element: BLK-reservation
  interface: IF-RESERVE
interaction: HTTPS request and response; the client may retry after a timeout using the same idempotency key.
---

# Client reservation request

The client sends a reservation request to the owning implementation.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The [reservation client](PTN-client.md) calls [IF-RESERVE](IF-RESERVE.md) on the [reservation service](BLK-reservation.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
