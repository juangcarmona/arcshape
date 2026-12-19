---
id: VIEW-SHOP-MAP
type: architecture-view
title: Shop architecture map
summary: Shop architecture map
arc42-section: '05'
status: current
schema: arcshape/v1
includes:
  - BLK-SHOP
  - BLK-WEB
  - BLK-CATALOG
  - BLK-ORDERS
  - BLK-NOTIFICATIONS
  - BLK-BUS
  - BLK-ORDER-DATA
  - BLK-CATALOG-DATA
  - PTN-CUSTOMER
  - PTN-EMAIL
  - IF-WEB
  - IF-CATALOG
  - IF-ORDERS
  - IF-PUBLISH
  - IF-CONSUME
  - IF-ORDER-DATA
  - IF-CATALOG-DATA
  - CONN-CUSTOMER-WEB
  - CONN-WEB-CATALOG
  - CONN-WEB-ORDERS
  - CONN-ORDERS-CATALOG
  - CONN-ORDERS-DATA
  - CONN-CATALOG-DATA
  - CONN-ORDERS-PUBLISH
  - CONN-NOTIFICATIONS-CONSUME
  - CONN-NOTIFICATIONS-EMAIL
  - RUN-PLACE-ORDER
  - ADR-SHOP-0001
  - QSC-ORDER-RETRY
  - RISK-DUPLICATE-EMAIL
view-profile:
  purpose: >-
    Navigate actors, components, contracts, usage records, runtime, proposal, quality and risk using
    their canonical identities.
  perspective: static
  scope: BLK-SHOP
---

# Shop architecture map

Navigate actors, components, contracts, usage records, runtime, proposal, quality and risk using their canonical identities.
