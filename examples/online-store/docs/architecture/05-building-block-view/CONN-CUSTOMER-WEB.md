---
id: CONN-CUSTOMER-WEB
type: connection
title: Customer opens storefront
summary: Places customer interactions at the storefront boundary rather than exposing internal services.
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: PTN-CUSTOMER
destination:
  element: BLK-WEB
  interface: IF-WEB
interaction: HTTPS browser requests.
---

# Customer opens storefront

The [customer](../03-context-and-scope/PTN-CUSTOMER.md) enters through the
[storefront contract](IF-WEB.md), not through SQL or broker access. A failed page
or request does not reveal whether a submitted order committed. Recovery of an
uncertain order uses the [existing keyed request](IF-ORDERS.md), not a fresh order
identity.
