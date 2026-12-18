---
id: CONSTRAINT-idempotency
type: constraint
title: Retry safety
summary: Repeated requests with the same idempotency key produce one reservation.
arc42-section: "02"
status: current
schema: arcshape/v1
statement: A retry carrying the same idempotency key must not create a second reservation.
applies-to:
  - IF-RESERVE
  - BLK-reservation
---

# Retry safety

Repeated requests with the same idempotency key produce one reservation.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

This constraint applies to the [reserve contract](IF-RESERVE.md) and [reservation service](BLK-reservation.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
