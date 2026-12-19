---
id: CONN-ORDERS-CATALOG
type: connection
title: Orders validates prices
summary: Obtains server-side pricing before commitment instead of trusting the browser or sharing catalog tables.
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-ORDERS
destination:
  element: BLK-CATALOG
  interface: IF-CATALOG
interaction: >-
  HTTPS catalog lookup before order commitment; catalog failure rejects the placement without
  committing.
---

# Orders validates prices

Orders uses the [catalog API](IF-CATALOG.md) rather than the browser's displayed
total or direct catalog SQL. The lookup precedes order commitment; catalog
unavailability rejects this placement without committing. A successful lookup
does not allocate stock or lock a previously displayed price. The saved
[order lines](IF-ORDER-DATA.md) preserve the price used for the recorded order.
