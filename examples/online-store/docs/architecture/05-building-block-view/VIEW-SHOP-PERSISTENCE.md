---
id: VIEW-SHOP-PERSISTENCE
type: architecture-view
title: Shop data ownership and persistence contracts
summary: Shop data ownership and persistence contracts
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

Inspect catalog and order data ownership through their declared persistence contracts. This selected view omits HTTP interactions and messaging; SQL table descriptions remain contract text.
