---
id: IF-ORDER-DATA
type: interface
title: Order persistence contract
summary: Order persistence contract
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-ORDER-DATA
interface-contract: >-
  SQL transaction writes orders(orderId, customerId, email, status, total, currency),
  order_lines(orderId, productId, quantity, unitPrice), idempotency(key, requestHash, orderId),
  outbox(eventId, payload, publishedAt). Unique constraints on orderId, eventId and scoped
  idempotency key. Rollback leaves no partial order.
---

# Order persistence contract

SQL transaction writes orders(orderId, customerId, email, status, total, currency), order_lines(orderId, productId, quantity, unitPrice), idempotency(key, requestHash, orderId), outbox(eventId, payload, publishedAt). Unique constraints on orderId, eventId and scoped idempotency key. Rollback leaves no partial order.
