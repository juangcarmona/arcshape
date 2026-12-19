---
id: BLK-ORDER-DATA
type: building-block
title: Order database
summary: Keeps the recorded order, retry result and event intent within one persistence transaction.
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

This fictional store keeps the order's durable identity and its notification
intent together. Its [persistence contract](IF-ORDER-DATA.md) covers orders, line
items, idempotency results and outbox rows. Only [Orders](BLK-ORDERS.md) writes
through that boundary; the broker and notification consumer have no direct table
dependency.

Saving the line price matters because the catalog may change after the order
was recorded. Saving the retry result matters because a caller may lose the
successful response. Saving the outbox entry matters because publication can
fail after the order commits. Treating those writes as separate successes would
leave an incomplete order outcome or lose its event intent.

The design therefore places these records in one transaction. This is the
assumption behind the [outbox proposal](../09-architecture-decisions/ADR-SHOP-0001.md),
not evidence of an implemented database. Unique keys limit duplicate identities;
request-hash comparison and replay of the original result still belong to Orders.
No engine, backup policy, retention period or restore procedure is selected here.
