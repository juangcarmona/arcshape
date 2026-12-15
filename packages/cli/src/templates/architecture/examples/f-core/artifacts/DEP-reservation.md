---
id: DEP-reservation
type: deployment
title: Reservation service deployment
summary: Places the reservation service on the production application node.
arc42-section: "07"
status: current
schema: arcshape/v1
software: BLK-reservation
target: NODE-app
environment: ENV-production
---

# Reservation service deployment

Places the reservation service on the production application node.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

This places [BLK-reservation](BLK-reservation.md) on [NODE-app](NODE-app.md) in [ENV-production](ENV-production.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
