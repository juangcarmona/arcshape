---
id: PTN-CUSTOMER
type: participant
title: Customer
summary: Interacts with the shop through browsing and keyed order submission, without access to internal services.
arc42-section: '03'
status: current
schema: arcshape/v1
category: actor
boundary: Human outside the shop software boundary using the web storefront.
---

# Customer

The customer in this fictional shop sees products and submits an order through
the [storefront](../05-building-block-view/BLK-WEB.md). The actor is outside the
software boundary; no internal database or broker access is implied by taking
part in the scenario.

An interrupted submission can leave the customer unsure whether the order exists.
The [order contract](../05-building-block-view/IF-ORDERS.md) makes an identical
keyed retry the route to the original result. It does not make a new order safe
merely because the customer did not see the first response.

The result is a pending-payment record. This example does not describe checkout
payment, stock reservation, fulfilment or how customer authentication is provided.
