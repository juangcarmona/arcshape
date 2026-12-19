---
id: IF-ORDERS
type: interface
title: Order API v1
summary: Defines the commitment boundary for a pending-payment order and the identity reused after response loss.
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-ORDERS
interface-contract: >-
  POST /v1/orders accepts customerId, email, product IDs, quantities and Idempotency-Key. The server
  validates current catalog prices, atomically commits the pending-payment order plus outbox event
  and idempotency result, then returns 201 with orderId and status. Retrying the same key and
  payload returns the original order; changed payload with the same key: 409. Invalid quantity: 422;
  unavailable catalog: 503 without committing an order. No payment or stock allocation guarantee.
---

# Order API v1

This fictional contract makes the durable result more important than a particular
HTTP attempt. The caller supplies customer details and line intent; Orders obtains
current prices itself. A successful result identifies a `pending-payment` order,
without promising payment, stock or email delivery.

## Retry and rejection

| Situation | Meaning for the caller |
| --- | --- |
| First successful placement | The order, outbox event and idempotency result have committed before the `201` response. |
| Identical key and payload repeated | Recover the original order rather than create another one. |
| Same key with changed payload | `409` identifies a conflict; the key cannot be repurposed to edit the order. |
| Invalid quantity | `422` rejects the request. |
| Catalog unavailable | `503`; no order is committed for that placement. |
| Response lost | The caller cannot infer rollback; repeat the identical keyed request to recover its result. |

The contract does not assign a status code to every possible failure or define
idempotency retention and key scope in detail. Those remain review questions;
the [quality scenario](../10-quality-requirements/QSC-ORDER-RETRY.md) only exercises
the stated 30-second retry window. Event publication follows the separate
[outbox proposal](../09-architecture-decisions/ADR-SHOP-0001.md), after commitment.
