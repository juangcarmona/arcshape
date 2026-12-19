---
id: CONN-WEB-ORDERS
type: connection
title: Storefront creates order
summary: Storefront creates order
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-WEB
destination:
  element: BLK-ORDERS
  interface: IF-ORDERS
interaction: HTTPS POST with a stable idempotency key across retries.
---

# Storefront creates order

HTTPS POST with a stable idempotency key across retries.
