---
id: RUN-PLACE-ORDER
type: runtime-scenario
title: Place order and notify
summary: Separates synchronous order commitment from asynchronous publication, email requests and acknowledgement.
arc42-section: '06'
status: current
schema: arcshape/v1
steps:
  - order: 1
    relationship: CONN-WEB-ORDERS
  - order: 2
    relationship: CONN-ORDERS-CATALOG
  - order: 3
    relationship: CONN-CATALOG-DATA
  - order: 4
    relationship: CONN-ORDERS-DATA
  - order: 5
    relationship: CONN-WEB-ORDERS
    direction: destination-to-source
  - order: 6
    relationship: CONN-ORDERS-PUBLISH
  - order: 7
    relationship: CONN-NOTIFICATIONS-CONSUME
    direction: destination-to-source
  - order: 8
    relationship: CONN-NOTIFICATIONS-EMAIL
  - order: 9
    relationship: CONN-NOTIFICATIONS-CONSUME
---

# Place order and notify

This fictional scenario begins when the storefront calls Orders. The customer
has selected product IDs and quantities; the storefront retains an idempotency
key for retries of that submission. No step below is an observed execution.

| Step | Interaction | Guarantee or failure |
| --- | --- | --- |
| 1 | Storefront requests an order | Retries retain the same key and payload. |
| 2–3 | Orders reads current catalog prices | A missing product or unavailable catalog prevents order creation. Client prices are not trusted. |
| 4 | Orders commits its persistence transaction | Order, lines, idempotency result and outbox row commit together or roll back together. |
| 5 | Order API returns the recorded order | The state is `pending-payment`; this is not a successful charge. |
| 6 | Outbox dispatcher publishes `OrderPlaced` | Publication can be retried and can duplicate delivery. |
| 7 | Broker delivers to the notifications group | Delivery runs opposite to the consumer's static usage dependency. |
| 8 | Notifications requests email | Provider-response loss can leave acceptance uncertain. |
| 9 | Notifications acknowledges the event | Redelivery before acknowledgement can request another email. |

## Where recovery changes

Before commitment, a failed catalog lookup leaves no order for that placement.
After commitment, a lost HTTP response calls for an identical keyed retry to
recover the recorded result. The
[quality scenario](../10-quality-requirements/QSC-ORDER-RETRY.md) describes that
second case; it is not a promise that later email will arrive.

The displayed order of steps follows one path. Publication is independent of
the HTTP response and has no specified completion deadline. Broker failure can
leave the outbox entry pending; a publisher retry can repeat an accepted event.
At the consumer boundary, the
[subscription](../05-building-block-view/IF-CONSUME.md) governs ACK and failed
attempts, while the [email risk](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md)
explains why another attempt can have a repeated external effect.

The [outbox choice](../09-architecture-decisions/ADR-SHOP-0001.md) remains proposed.
There is no exactly-once effect, stock reservation, payment or shipping step.
