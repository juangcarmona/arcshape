---
id: SOL-idempotency
type: solution-approach
title: Store idempotency key with reservation
summary: The reservation owner persists the key with the result.
arc42-section: "04"
status: current
schema: arcshape/v1
rationale: >-
  Persisting the key beside the result allows a retry to return the original outcome after a lost
  response.
motivated-by:
  - CONSTRAINT-idempotency
---

# Store idempotency key with reservation

The reservation owner persists the key with the result.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The [idempotency concept](CONCEPT-idempotency.md) describes the rule; [ADR-0001](ADR-0001.md) records its proposed decision state.

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
