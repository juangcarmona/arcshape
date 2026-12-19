---
id: IF-CATALOG-DATA
type: interface
title: Catalog persistence contract
summary: Keeps product identity and price revisions readable through a service-owned persistence boundary.
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-CATALOG-DATA
interface-contract: >-
  Read products(productId, name, unitPrice, currency, revision). Product IDs are unique. Price
  updates increment revision. Availability errors propagate to the Catalog service; this contract
  does not reserve stock.
---

# Catalog persistence contract

This fictional persistence boundary supplies the product facts consumed by
[Catalog](BLK-CATALOG.md). Product ID uniqueness gives lookups a stable identity;
revision changes distinguish price updates. Neither fact amounts to stock
allocation or a price reservation.

The service owns the database boundary. [Orders](BLK-ORDERS.md) uses the
[catalog API](IF-CATALOG.md), not this SQL contract, and saves its own line-price
snapshot when recording an order. A later catalog row must not be mistaken for
the historical price on that order.

Availability errors reach Catalog so it can distinguish inability to answer from
a product that does not exist. Returning a fabricated empty result would erase
that distinction. The example defines no editing operation, isolation level,
replication freshness or database engine; the listed fields are a bounded data
contract rather than a complete schema migration.
