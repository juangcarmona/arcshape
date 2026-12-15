---
id: CONCEPT-idempotency
type: crosscutting-concept
title: Idempotency keys
summary: A key binds retries to one stored reservation outcome.
arc42-section: "08"
status: current
schema: arcshape/v1
statement: >-
  Persist each idempotency key with its completed result. A repeated key returns that result;
  conflicting request content is rejected.
applies-to:
  - IF-RESERVE
  - BLK-reservation
  - RUN-retry
---

# Idempotency keys

A key binds retries to one stored reservation outcome.

Evidence: this is an authored synthetic contract example, not a claim about a deployed system. The metadata status is authoritative; ADR-0001 remains proposed.

The rule governs [IF-RESERVE](IF-RESERVE.md), [BLK-reservation](BLK-reservation.md), and [RUN-retry](RUN-retry.md); see also the [term definition](TERM-idempotency.md).

Inference: the documented relationship and behavior follow from the synthetic contract above.

Uncertainty: the example has no production measurements or external validation.
