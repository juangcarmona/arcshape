---
id: BLK-SHOP
type: building-block
title: Tienda web
summary: A fictional boundary for browsing products, recording pending-payment orders and requesting customer email.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Fictional shop: browse products, record an order, notify the customer. Payment, stock allocation
  and shipping are outside this bounded example.
---

# Tienda web

This fictional shop follows one order from a product lookup to an email request.
It illustrates software boundaries and failure handling; there is no running
shop behind these records. A successful order response means a durable record
in `pending-payment`, not a purchase completed or a parcel promised.

The [storefront](BLK-WEB.md) presents the [catalog](BLK-CATALOG.md) and submits
requests to [Orders](BLK-ORDERS.md). Orders owns its transaction and hands later
notification work to the [broker](BLK-BUS.md). [Notifications](BLK-NOTIFICATIONS.md)
depends on a third-party email provider, so its availability is separated from
the order response.

Two boundaries matter when reading the example:

- Catalog data and order data have separate owners. An order captures its line
  prices; a later catalog update does not describe that recorded price.
- Recording an order and delivering its notification have different outcomes.
  Losing an email response must not be interpreted as losing the order.

Payment, stock allocation and shipping stop at this boundary. Authentication is
assumed by the storefront contract, but its implementation is not specified.
The [runtime scenario](../06-runtime-view/RUN-PLACE-ORDER.md) explains the selected
path. Its outbox choice remains [proposed](../09-architecture-decisions/ADR-SHOP-0001.md),
and the example supplies no deployment evidence or measured service levels.
