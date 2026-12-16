---
id: VIEW-deployment
type: architecture-view
title: Reservation deployment
summary: Deployment view of the same reservation block, target, and environment.
arc42-section: "07"
status: current
schema: arcshape/v1
includes:
  - BLK-reservation
  - DEP-reservation
  - NODE-app
  - ENV-production
---

# Reservation deployment

Deployment view of the same reservation block, target, and environment.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The [deployment](DEP-reservation.md), [target node](NODE-app.md), and [environment](ENV-production.md) locate the reservation service.

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
