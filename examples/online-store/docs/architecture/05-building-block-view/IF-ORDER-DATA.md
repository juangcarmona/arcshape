---
id: IF-ORDER-DATA
type: interface
title: Order persistence contract
summary: Makes order state, retry identity and publication intent succeed or roll back as one unit.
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

The fictional schema groups four kinds of record for one commitment:

| Record | Why it belongs in the transaction |
| --- | --- |
| `orders` and `order_lines` | Preserve the order and the line prices used to calculate its total. |
| `idempotency` | Bind the request key and hash to the durable order identity. |
| `outbox` | Preserve an event intent even if the broker is unavailable after commit. |

The contract requires all these writes to commit together or leave no partial
order. Unique order IDs, event IDs and scoped idempotency keys protect identities;
they do not by themselves decide whether two payloads match. That comparison and
the recovery of the original result belong to [Orders](BLK-ORDERS.md).

Publication occurs outside the database transaction. An outbox row can therefore
represent work awaiting publication even though the order already exists. Losing
a broker confirmation can also lead to another publication attempt; one logical
row is not a claim of one physical message delivery.

Isolation details, key scope, retention and recovery after an uncertain database
response are not fully specified. They need review before implementing the
[proposed outbox choice](../09-architecture-decisions/ADR-SHOP-0001.md); this document
is not an engine configuration or an executed transaction test.
