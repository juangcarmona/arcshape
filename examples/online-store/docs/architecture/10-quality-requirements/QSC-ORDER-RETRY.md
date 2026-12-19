---
id: QSC-ORDER-RETRY
type: quality-scenario
title: Order retries preserve identity
summary: Sets an unmeasured recovery target for repeated requests after a committed order response is lost.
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

This fictional quality scenario tests a design obligation, not a measured result.
Its failure point is after the order commits but before the customer receives
the response. It therefore asks whether retry can recover a success, rather
than merely whether a rejected request leaves no rows behind.

The stimulus holds the customer, key and payload constant while repeating the
request three times within 30 seconds. The meaningful outcome is the same
`orderId` in every successful response, one recorded order and one logical outbox
event for that key. The
[persistence boundary](../05-building-block-view/IF-ORDER-DATA.md) and
[API retry rules](../05-building-block-view/IF-ORDERS.md) must agree on that identity.

A future verification would compare returned identities and durable records after
the response-loss interruption. Counting broker deliveries would answer a
different question: the publication contract allows several deliveries of the
same logical event. Likewise, one email is not an acceptance condition here.

A changed payload with the same key is the API's conflict case, not an identical
retry. This scenario establishes no latency percentile, retention beyond its
30-second window or policy for reusing a key later. The
[runtime path](../06-runtime-view/RUN-PLACE-ORDER.md) supplies context, not evidence
that this condition has been executed or passed.
