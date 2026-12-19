---
title: Building block view
arc42-section: '05'
description: 'Illustrative online-store architecture: building block view.'
---

# 5. Building block view

These drawings project the same canonical Markdown identities. They are static UML Component views of software responsibilities and contract dependencies, not runtime message-flow diagrams or deployment drawings. The services are independently deployable units; they are not labelled as components inside a single C4 container. Persistence blocks represent software stores, not physical UML nodes.

## Services and contracts

<!-- arcshape-view: VIEW-SHOP-COMPONENTS -->

Select a shape to inspect its responsibility, contracts and related knowledge. Read [the order API](./IF-ORDERS.md) for retry behavior and the [runtime scenario](../06-runtime-view/RUN-PLACE-ORDER.md) for chronological delivery.

## Persistence ownership

<!-- arcshape-view: VIEW-SHOP-PERSISTENCE -->

These services and stores reuse their identities from the first view. Their dependencies do not introduce new definitions. The [architecture map](./VIEW-SHOP-MAP.md) also includes the customer, email provider, runtime, proposal, quality target and risk.

## Canonical records

- [Tienda web](./BLK-SHOP.md)
- [Web storefront](./BLK-WEB.md)
- [Catalog service](./BLK-CATALOG.md)
- [Order service](./BLK-ORDERS.md)
- [Notification service](./BLK-NOTIFICATIONS.md)
- [Message broker](./BLK-BUS.md)
- [Order database](./BLK-ORDER-DATA.md)
- [Catalog database](./BLK-CATALOG-DATA.md)
- [Storefront HTTPS](./IF-WEB.md)
- [Catalog API v1](./IF-CATALOG.md)
- [Order API v1](./IF-ORDERS.md)
- [Event publication v1](./IF-PUBLISH.md)
- [Order event subscription v1](./IF-CONSUME.md)
- [Order persistence contract](./IF-ORDER-DATA.md)
- [Catalog persistence contract](./IF-CATALOG-DATA.md)
- [Customer opens storefront](./CONN-CUSTOMER-WEB.md)
- [Storefront reads catalog](./CONN-WEB-CATALOG.md)
- [Storefront creates order](./CONN-WEB-ORDERS.md)
- [Orders validates prices](./CONN-ORDERS-CATALOG.md)
- [Orders commits transaction](./CONN-ORDERS-DATA.md)
- [Catalog reads product data](./CONN-CATALOG-DATA.md)
- [Order dispatcher publishes event](./CONN-ORDERS-PUBLISH.md)
- [Notifications subscribes to orders](./CONN-NOTIFICATIONS-CONSUME.md)
- [Notifications requests email](./CONN-NOTIFICATIONS-EMAIL.md)
- [Shop services and messaging contracts](./VIEW-SHOP-COMPONENTS.md)
- [Shop data ownership and persistence contracts](./VIEW-SHOP-PERSISTENCE.md)
- [Shop architecture map](./VIEW-SHOP-MAP.md)
