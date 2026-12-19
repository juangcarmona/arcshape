---
id: RUN-PLACE-ORDER
type: runtime-scenario
title: Place order and notify
summary: Place order and notify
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

The customer submits the storefront form with an idempotency key. The recorded
scenario starts when the storefront calls the order API.

| Step | Interaction | Guarantee or failure |
| --- | --- | --- |
| 1 | Storefront requests an order | Retries retain the same idempotency key. |
| 2–3 | Orders reads current catalog prices | A missing product or unavailable catalog prevents order creation. Client prices are not trusted. |
| 4 | Orders commits its persistence transaction | Order, lines, idempotency result and outbox row commit together or roll back together. |
| 5 | Order API returns the recorded order | The state is `pending-payment`; this is not a successful charge. |
| 6 | Outbox dispatcher publishes `OrderPlaced` | It retries after failure; publication can duplicate delivery. |
| 7 | Broker delivers to the notifications group | Delivery travels from broker to consumer, opposite to the consumer's static usage dependency. |
| 8 | Notifications requests email delivery | Provider-response loss can leave the delivery outcome ambiguous. |
| 9 | Notifications acknowledges the event | Redelivery before acknowledgement can request another email. |

The contract does not claim exactly-once effects, stock reservation, payment or
shipping. [Duplicate email](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md)
remains an explicit risk. The [outbox decision](../09-architecture-decisions/ADR-SHOP-0001.md)
is a proposal, and the [retry quality scenario](../10-quality-requirements/QSC-ORDER-RETRY.md)
states an unmeasured design target.
