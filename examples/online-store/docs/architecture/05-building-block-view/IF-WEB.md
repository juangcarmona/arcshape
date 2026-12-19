---
id: IF-WEB
type: interface
title: Storefront HTTPS
summary: Exposes the customer entry point while leaving order commitment authoritative at the order API.
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-WEB
interface-contract: >-
  GET /shop serves the storefront. An authenticated customer can browse and submit an order. Error
  pages do not imply successful order creation.
---

# Storefront HTTPS

This fictional HTTPS boundary serves the shop experience. It assumes an
authenticated customer, but does not choose a login protocol, identity provider
or session implementation.

Browsing uses the [catalog contract](IF-CATALOG.md); order submission reaches
the [order contract](IF-ORDERS.md). The web response is therefore a presentation
of downstream outcomes, not an independent source of order state. In particular,
an error page or interrupted request cannot establish that no order was recorded.

For an uncertain submission outcome, the meaningful recovery is the same order
request with its existing idempotency key. A newly generated key would no longer
identify that original attempt. Authentication failures, browser state management
and page-specific error presentation remain outside the specified contract.
