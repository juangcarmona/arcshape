---
id: QSC-ORDER-RETRY
type: quality-scenario
title: Order retries preserve identity
summary: Order retries preserve identity
arc42-section: '10'
status: current
schema: arcshape/v1
stimulus: >-
  A customer repeats an identical successful order request three times within 30 seconds after
  losing the first response.
response: >-
  All successful responses identify the same orderId; exactly one order and one logical outbox event
  exist for the idempotency key. Illustrative target, not a measured result.
concerns:
  - BLK-ORDERS
  - IF-ORDERS
  - BLK-ORDER-DATA
uses-scenario:
  - RUN-PLACE-ORDER
---

# Order retries preserve identity

All successful responses identify the same orderId; exactly one order and one logical outbox event exist for the idempotency key. Illustrative target, not a measured result.
