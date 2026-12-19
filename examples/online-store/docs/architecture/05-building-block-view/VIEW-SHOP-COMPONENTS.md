---
id: VIEW-SHOP-COMPONENTS
type: architecture-view
title: Shop services and messaging contracts
summary: Shop services and messaging contracts
arc42-section: '05'
status: current
schema: arcshape/v1
includes:
  - BLK-WEB
  - BLK-CATALOG
  - BLK-ORDERS
  - BLK-NOTIFICATIONS
  - BLK-BUS
  - IF-CATALOG
  - IF-ORDERS
  - IF-PUBLISH
  - IF-CONSUME
  - CONN-WEB-CATALOG
  - CONN-WEB-ORDERS
  - CONN-ORDERS-CATALOG
  - CONN-ORDERS-PUBLISH
  - CONN-NOTIFICATIONS-CONSUME
view-profile:
  purpose: >-
    Inspect internal software components and declared usage dependencies; messaging arrows describe
    usage, not event flow.
  perspective: static
  scope: BLK-SHOP
related-views:
  - VIEW-SHOP-PERSISTENCE
notation:
  language: uml
  diagram: component
  elements:
    BLK-WEB: component
    BLK-CATALOG: component
    BLK-ORDERS: component
    BLK-NOTIFICATIONS: component
    BLK-BUS: component
    IF-CATALOG: interface
    IF-ORDERS: interface
    IF-PUBLISH: interface
    IF-CONSUME: interface
  relationships:
    CONN-WEB-CATALOG: usage
    CONN-WEB-ORDERS: usage
    CONN-ORDERS-CATALOG: usage
    CONN-ORDERS-PUBLISH: usage
    CONN-NOTIFICATIONS-CONSUME: usage
---

# Shop services and messaging contracts

Inspect internal software components and declared usage dependencies; messaging arrows describe usage, not event flow.
