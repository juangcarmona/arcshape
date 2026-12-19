---
id: CONN-ORDERS-PUBLISH
type: connection
title: Order dispatcher publishes event
summary: Order dispatcher publishes event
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

Asynchronous broker publication from the outbox; durable publisher confirmation and retries.
