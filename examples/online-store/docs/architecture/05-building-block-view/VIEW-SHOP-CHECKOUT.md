---
id: VIEW-SHOP-CHECKOUT
type: architecture-view
title: Create an order — synchronous dependencies
summary: Explain the synchronous service contracts needed before an order can be recorded.
arc42-section: '05'
status: current
schema: arcshape/v1
includes:
  - BLK-WEB
  - BLK-CATALOG
  - BLK-ORDERS
  - IF-CATALOG
  - IF-ORDERS
  - CONN-WEB-CATALOG
  - CONN-WEB-ORDERS
  - CONN-ORDERS-CATALOG
view-profile:
  purpose: Explain the synchronous service contracts needed before an order can be recorded.
  perspective: static
  scope: BLK-SHOP
related-views:
  - VIEW-SHOP-COMPONENTS
  - VIEW-SHOP-PERSISTENCE
notation:
  language: uml
  diagram: component
  elements:
    BLK-WEB: component
    BLK-CATALOG: component
    BLK-ORDERS: component
    IF-CATALOG: interface
    IF-ORDERS: interface
  relationships:
    CONN-WEB-CATALOG: usage
    CONN-WEB-ORDERS: usage
    CONN-ORDERS-CATALOG: usage
---

# Create an order — synchronous dependencies

The storefront reads the catalog for browsing. Creating an order calls the order API; the order service reads catalog prices again before committing. The browser's displayed price is not the authority for the recorded total.

This view isolates the synchronous dependency chain. The broker and notification service cannot prevent an otherwise valid order from being recorded; their work starts after the durable order/outbox transaction. Persistence is explained in the [data ownership view](./VIEW-SHOP-PERSISTENCE.md).

The dashed arrows mean usage of a provided interface. They do not specify HTTP response timing or a sequence of messages; those details belong to [Place order and notify](../06-runtime-view/RUN-PLACE-ORDER.md).

<!-- arcshape-view: VIEW-SHOP-CHECKOUT -->
