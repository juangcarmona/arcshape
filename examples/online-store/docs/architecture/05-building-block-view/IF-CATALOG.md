---
id: IF-CATALOG
type: interface
title: Catalog API v1
summary: Catalog API v1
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

GET /v1/products and GET /v1/products/{id} return productId, name, unitPrice, currency, revision. Missing product: 404; unavailable dependency: 503. Order placement uses server-side current prices, never a client-provided total. Additive response fields are compatible in v1.
