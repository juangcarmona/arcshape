---
id: BLK-ORDER-DATA
type: building-block
title: Order database
summary: Order database
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Store orders, idempotency results and outbox rows in one database transaction; only Order service
  writes this database.
part-of: BLK-SHOP
implements-interfaces:
  - IF-ORDER-DATA
---

# Order database

Store orders, idempotency results and outbox rows in one database transaction; only Order service writes this database.
