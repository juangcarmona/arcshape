---
id: CONN-WEB-CATALOG
type: connection
title: Storefront reads catalog
summary: Supports product presentation without making displayed prices authoritative for order commitment.
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-WEB
destination:
  element: BLK-CATALOG
  interface: IF-CATALOG
interaction: HTTPS GET catalog requests.
---

# Storefront reads catalog

The storefront depends on the [catalog API](IF-CATALOG.md) to display products.
The usage arrow describes that dependency; product data returns in the opposite
direction. An unavailable lookup is not an empty catalog. The price shown while
browsing is not a reservation: [Orders](BLK-ORDERS.md) performs its own lookup
before commitment.
