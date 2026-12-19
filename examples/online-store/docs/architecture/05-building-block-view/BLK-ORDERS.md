---
id: BLK-ORDERS
type: building-block
title: Order service
summary: Order service
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Record orders pending payment, durable idempotency results and event outbox records; dispatch
  pending events.
part-of: BLK-SHOP
implements-interfaces:
  - IF-ORDERS
---

# Order service

Record orders pending payment, durable idempotency results and event outbox records; dispatch pending events.
