---
id: BLK-WEB
type: building-block
title: Web storefront
summary: Keeps browsing and order submission separate from pricing authority and durable order state.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: Serve the browser storefront and call catalog and order contracts.
part-of: BLK-SHOP
implements-interfaces:
  - IF-WEB
---

# Web storefront

The storefront is the customer's entry point in this fictional shop. It reads
the [catalog API](IF-CATALOG.md) for presentation and sends the customer's order
intent through the [order API](IF-ORDERS.md). A displayed total is not authority
to commit that price: Orders obtains current prices itself.

## Response loss is an uncertain outcome

A failed page load or lost response does not establish whether an order was
committed. A retry of the same submission retains its idempotency key and payload;
creating a fresh key could describe another order. Changing the payload while
reusing the key is a conflict, not a way to amend an existing order.

The [HTTPS boundary](IF-WEB.md) assumes an authenticated customer. Session handling,
login and key generation are left unspecified; no identity component is implied.
The storefront owns neither database writes nor broker publication. Its success
message can describe the recorded `pending-payment` order, but cannot claim email
delivery, payment or stock allocation.
