---
id: IF-ORDERS
type: interface
title: Order API v1
summary: Order API v1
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

POST /v1/orders accepts customerId, email, product IDs, quantities and Idempotency-Key. The server validates current catalog prices, atomically commits the pending-payment order plus outbox event and idempotency result, then returns 201 with orderId and status. Retrying the same key and payload returns the original order; changed payload with the same key: 409. Invalid quantity: 422; unavailable catalog: 503 without committing an order. No payment or stock allocation guarantee.
