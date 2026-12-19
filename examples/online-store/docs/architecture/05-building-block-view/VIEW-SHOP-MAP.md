---
id: VIEW-SHOP-MAP
type: architecture-view
title: Shop architecture map
summary: >-
  Inspect traceability between shop services, contracts, participants, runtime, decision, quality
  target and risk.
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

Use this knowledge map when asking what a change might affect. It includes contracts, participants and explanatory records as well as software blocks. Its node positions are navigation aids, not deployment locations or a C4 decomposition.

For example, a change to the order retry contract should lead to the [order service](./BLK-ORDERS.md), [order API](./IF-ORDERS.md), [retry quality scenario](../10-quality-requirements/QSC-ORDER-RETRY.md) and [runtime](../06-runtime-view/RUN-PLACE-ORDER.md). Changing notification acknowledgement should instead prompt review of the [delivery risk](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md).

Start with a [focused order view](./VIEW-SHOP-CHECKOUT.md), [notification dependencies](./VIEW-SHOP-EVENTS.md) or [persistence ownership](./VIEW-SHOP-PERSISTENCE.md) when explaining the architecture itself. The map complements those views; its full collection of records is not a substitute for their purpose or grouping.
