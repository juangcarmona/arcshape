---
id: BLK-platform
type: building-block
title: Booking platform
summary: Owns the booking architecture boundary and shared reservation contract.
arc42-section: "05"
status: current
schema: arcshape/v1
responsibility: Defines booking contracts and delegates reservation operations to child blocks.
---

# Booking platform

Owns the booking architecture boundary and shared reservation contract.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The [reservation service](BLK-reservation.md) implements the platform-owned [reserve interface](IF-RESERVE.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
