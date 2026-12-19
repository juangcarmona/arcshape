---
id: CONN-CATALOG-DATA
type: connection
title: Catalog reads product data
summary: Catalog reads product data
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-CATALOG
destination:
  element: BLK-CATALOG-DATA
  interface: IF-CATALOG-DATA
interaction: SQL read of current products and prices.
---

# Catalog reads product data

SQL read of current products and prices.
