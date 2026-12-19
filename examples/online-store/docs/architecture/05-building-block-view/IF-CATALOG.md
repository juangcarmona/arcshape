---
id: IF-CATALOG
type: interface
title: Catalog API v1
summary: Distinguishes missing products from unavailable lookups and supplies server-side pricing facts.
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-CATALOG
interface-contract: >-
  GET /v1/products and GET /v1/products/{id} return productId, name, unitPrice, currency, revision.
  Missing product: 404; unavailable dependency: 503. Order placement uses server-side current
  prices, never a client-provided total. Additive response fields are compatible in v1.
---

# Catalog API v1

The two consumers of this fictional API have different reasons to read it:
the [storefront](BLK-WEB.md) displays products, while [Orders](BLK-ORDERS.md)
obtains prices before committing a request. Neither needs direct access to the
catalog database.

## What callers can conclude

- A product response supplies the current product facts, including currency and
  revision. It does not reserve that price for a later order.
- A `404` identifies a missing product; it is not interchangeable with an empty
  successful result.
- A `503` means the dependency could not supply an answer. Orders cannot turn
  that failure into a price supplied by the browser.

Additive response fields are compatible in v1. Changing the meaning of price,
currency or revision would be a different compatibility question, not an
additive extension. Pagination, freshness intervals and a price-lock protocol
are not specified. Persisted line prices in the
[order contract](IF-ORDER-DATA.md) describe the values used for a recorded order.
