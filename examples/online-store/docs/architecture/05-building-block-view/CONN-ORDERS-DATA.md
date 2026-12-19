---
id: CONN-ORDERS-DATA
type: connection
title: Orders commits transaction
summary: Keeps the order and its retry result and event intent inside the same commit boundary.
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-ORDERS
destination:
  element: BLK-ORDER-DATA
  interface: IF-ORDER-DATA
interaction: SQL transaction writes the pending-payment order, key result and outbox event atomically.
---

# Orders commits transaction

The dependency on [order persistence](IF-ORDER-DATA.md) joins the durable order,
idempotency result and outbox intent. Splitting them into separate commits could
leave a recorded order without recoverable notification work. Rollback leaves
no partial order; a lost response after commit requires recovery of the original
result through the [order API](IF-ORDERS.md), not an assumption of rollback.
