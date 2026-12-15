---
id: RISK-reservation
type: risk
title: Idempotency record loss
summary: Losing a committed key can allow a retry to duplicate a reservation.
arc42-section: "11"
status: current
schema: arcshape/v1
exposure: A restore or retention error removes a committed key while its reservation remains active.
affects:
  - BLK-reservation
  - CONCEPT-idempotency
---

# Idempotency record loss

Losing a committed key can allow a retry to duplicate a reservation.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

This exposure affects [BLK-reservation](BLK-reservation.md) and [CONCEPT-idempotency](CONCEPT-idempotency.md); the related [retry-window debt](DEBT-retry-window.md) tracks mitigation work. [ADR-0002](ADR-0002.md) is a synthetic current decision example related to this risk; [ADR-0001](ADR-0001.md) remains proposed.

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
