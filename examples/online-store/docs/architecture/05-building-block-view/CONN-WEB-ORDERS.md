---
id: CONN-WEB-ORDERS
type: connection
title: Storefront creates order
summary: Carries a stable submission identity so a lost response can be recovered without creating another order.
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

This dependency places durable order creation behind [Orders](IF-ORDERS.md).
A lost HTTP response leaves the outcome uncertain, so an identical retry keeps
its key and payload. Reusing the key with changed content is a conflict; using a
new key can describe another order. A successful response says nothing about
subsequent email delivery.
