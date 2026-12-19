---
id: VIEW-SHOP-PERSISTENCE
type: architecture-view
title: Shop data ownership and persistence contracts
summary: Compare service-owned stores and the transaction boundary for order, idempotency and outbox data.
arc42-section: '05'
status: current
schema: arcshape/v1
includes:
  - BLK-CATALOG
  - BLK-ORDERS
  - BLK-CATALOG-DATA
  - BLK-ORDER-DATA
  - IF-CATALOG-DATA
  - IF-ORDER-DATA
  - CONN-CATALOG-DATA
  - CONN-ORDERS-DATA
view-profile:
  purpose: >-
    Inspect catalog and order data ownership through their declared persistence contracts. This
    selected view omits HTTP interactions and messaging; SQL table descriptions remain contract
    text.
  perspective: static
  scope: BLK-SHOP
related-views:
  - VIEW-SHOP-COMPONENTS
  - VIEW-SHOP-CHECKOUT
  - VIEW-SHOP-EVENTS
notation:
  language: uml
  diagram: component
  elements:
    BLK-CATALOG: component
    BLK-ORDERS: component
    BLK-CATALOG-DATA: component
    BLK-ORDER-DATA: component
    IF-CATALOG-DATA: interface
    IF-ORDER-DATA: interface
  relationships:
    CONN-CATALOG-DATA: usage
    CONN-ORDERS-DATA: usage
---

# Shop data ownership and persistence contracts

Catalog and orders each own a separate store. The catalog service reads product data; the order service owns order, idempotency and outbox persistence. Neither service reaches directly into the other's database.

The [order persistence contract](./IF-ORDER-DATA.md) explains the transaction boundary that prevents a committed order from losing its pending event. The [catalog persistence contract](./IF-CATALOG-DATA.md) defines the product fields and revision behavior used to validate an order.

The store symbols are logical software components. This view does not assert a deployment topology, a particular database engine or a shared database instance. HTTP dependencies and messaging are intentionally shown in the related views.

<!-- arcshape-view: VIEW-SHOP-PERSISTENCE -->
