---
title: Building block view
arc42-section: '05'
description: How the shop separates interactive ordering, durable data and asynchronous notification.
---

# 5. Building block view

The shop separates work that must succeed before recording an order from work
that can retry afterwards. The catalog owns product information and prices;
orders owns the accepted order and its outbox; notifications owns the request
for customer email. The message broker decouples notification delivery from
order acceptance.

## How the services fit together

The overview shows five software components and their provided contracts. A
solid attachment identifies a provider; a labelled dashed arrow identifies a
usage dependency. It does not show message chronology or physical deployment.
Select Orders to inspect its API, the contracts it uses and the proposed outbox
decision without leaving the explanation.

<!-- arcshape-view: VIEW-SHOP-COMPONENTS -->

## Record an order

The storefront can browse products without creating an order. On submission,
the order service validates current catalog prices and records a pending-payment
order. It must not trust the browser's calculated total. A failed catalog read
prevents acceptance; a temporarily unavailable notification service does not.

For just this synchronous path, open the [focused order view](./VIEW-SHOP-CHECKOUT.md).

Select **Order service** to inspect its boundary, then **Order API v1** for the
retry and conflict contract. The [runtime scenario](../06-runtime-view/RUN-PLACE-ORDER.md)
explains the order of the calls and the transaction commit.

## Deliver the notification

After the transaction commits, the outbox dispatcher retries event publication.
The notification service consumes through a separate subscription contract.
Publication, subscription and email delivery are independent failure points;
none of them is silently treated as an exactly-once operation.

<!-- arcshape-view: VIEW-SHOP-EVENTS -->

The arrows show which software depends on which contract. Event delivery runs
from broker to consumer during runtime. The [risk of repeated email](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md)
explains the failure window that this small design leaves unresolved.

## Follow a different concern

- [Data ownership and persistence](./VIEW-SHOP-PERSISTENCE.md): which service owns each store and what commits atomically.
- [Complete service contract view](./VIEW-SHOP-COMPONENTS.md): review all internal service dependencies together.
- [Outbox decision](../09-architecture-decisions/ADR-SHOP-0001.md): proposed choice, alternatives and consequences.

This is a fictional design. Payment processing, inventory allocation and shipping
are outside scope. Physical deployment is not defined. The service and store
identities remain the same across these views; selecting a shape opens its
knowledge in place, with a source document available for deeper explanation.
