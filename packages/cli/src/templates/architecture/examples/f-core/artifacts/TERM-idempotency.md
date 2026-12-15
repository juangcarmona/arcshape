---
id: TERM-idempotency
type: technical-term
title: Idempotency key
summary: A client-supplied token that identifies retries of one intended operation.
arc42-section: "12"
status: current
schema: arcshape/v1
definition: >-
  A client-supplied token that lets a service recognize repeated attempts at the same intended
  operation.
---

# Idempotency key

A client-supplied token that identifies retries of one intended operation.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The [idempotency concept](CONCEPT-idempotency.md) applies this term to the [reserve contract](IF-RESERVE.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
