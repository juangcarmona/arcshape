---
id: CONN-ORDERS-CATALOG
type: connection
title: Orders validates prices
summary: Orders validates prices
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

HTTPS catalog lookup before order commitment; catalog failure rejects the placement without committing.
