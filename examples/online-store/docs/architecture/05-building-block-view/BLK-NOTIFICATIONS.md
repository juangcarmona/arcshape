---
id: BLK-NOTIFICATIONS
type: building-block
title: Notification service
summary: Consumes recorded-order events without making email delivery part of the order commitment.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Read OrderPlaced events and request customer email delivery. Repeated email is possible after
  redelivery; no durable consumer deduplication store is modeled in this minimal example.
part-of: BLK-SHOP
---

# Notification service

Notifications turns an `OrderPlaced` event into an email request in this fictional
shop. The event describes an order recorded as `pending-payment`; it is not proof
of a charge or stock allocation. Notifications does not write order or catalog data.

The service depends on the [broker subscription](IF-CONSUME.md). In the static
diagram that usage points toward the broker, while the message itself travels
from broker to consumer. The email request crosses a second boundary to the
[external provider](../03-context-and-scope/PTN-EMAIL.md).

## Acknowledgement cannot make email atomic

Acknowledging only after a successful email request permits redelivery after
failure. If the provider accepted the request but its response was lost, retrying
can send the same message again. The example deliberately models no durable
consumer deduplication store and no provider idempotency guarantee.

The subscription limits failed attempts before dead-lettering. That stops an
unreadable event from being retried indefinitely; it does not establish a recovery
workflow or prove customer receipt. The
[duplicate-email risk](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md)
records the remaining gap.
