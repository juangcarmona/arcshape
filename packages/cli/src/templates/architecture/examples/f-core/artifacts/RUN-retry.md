---
id: RUN-retry
type: runtime-scenario
title: Retry after response loss
summary: A repeated request returns the first successful reservation.
arc42-section: '06'
status: current
schema: arcshape/v1
steps:
  - order: 1
    relationship: CONN-reservation
  - order: 2
    relationship: CONN-reservation
    direction: destination-to-source
---
# Retry after response loss

A repeated request returns the first successful reservation.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
