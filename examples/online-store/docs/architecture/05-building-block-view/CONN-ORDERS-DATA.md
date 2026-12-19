---
id: CONN-ORDERS-DATA
type: connection
title: Orders commits transaction
summary: Orders commits transaction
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

SQL transaction writes the pending-payment order, key result and outbox event atomically.
