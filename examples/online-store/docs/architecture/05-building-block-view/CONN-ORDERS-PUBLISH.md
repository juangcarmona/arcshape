---
id: CONN-ORDERS-PUBLISH
type: connection
title: Order dispatcher publishes event
summary: Moves committed outbox intent to the broker while leaving room for uncertain acceptance and retries.
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-ORDERS
destination:
  element: BLK-BUS
  interface: IF-PUBLISH
interaction: Asynchronous broker publication from the outbox; durable publisher confirmation and retries.
---

# Order dispatcher publishes event

Publication follows the [order transaction](IF-ORDER-DATA.md). The static usage
points toward the broker; it does not make publication synchronous with the
customer response. Broker failure leaves work pending. Losing a durable
confirmation can repeat an already accepted event, as allowed by
[publication v1](IF-PUBLISH.md). Neither case should create another order.
