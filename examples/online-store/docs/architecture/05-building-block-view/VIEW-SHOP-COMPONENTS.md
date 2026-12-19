---
id: VIEW-SHOP-COMPONENTS
type: architecture-view
title: Shop services and messaging contracts
summary: Review internal services and their declared API, publication and subscription dependencies.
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
  - VIEW-SHOP-CHECKOUT
  - VIEW-SHOP-EVENTS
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

This overview combines the storefront, catalog, orders, notification service and message broker. It is useful for reviewing the complete set of internal service contracts; for a particular change, start with the smaller [synchronous order](./VIEW-SHOP-CHECKOUT.md) or [notification](./VIEW-SHOP-EVENTS.md) view.

The two store components are omitted here to keep service communication readable. They have their own [persistence ownership view](./VIEW-SHOP-PERSISTENCE.md), reusing the catalog and order service identities.

These are UML software components and provided interfaces. Independent deployability does not make them internal C4 components of one container. The view does not describe physical hosts, chronological event delivery or runtime observations.

<!-- arcshape-view: VIEW-SHOP-COMPONENTS -->
