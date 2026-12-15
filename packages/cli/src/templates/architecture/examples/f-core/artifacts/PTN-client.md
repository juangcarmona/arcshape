---
id: PTN-client
type: participant
title: Reservation client
summary: A household-facing client outside the reservation service boundary.
arc42-section: "05"
status: current
schema: arcshape/v1
category: external-system
boundary: Calls the reservation interface over HTTPS.
---

# Reservation client

A household-facing client outside the reservation service boundary.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The client uses the [reservation connection](CONN-reservation.md) to call the [reserve interface](IF-RESERVE.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
