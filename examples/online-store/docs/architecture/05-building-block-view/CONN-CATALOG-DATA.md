---
id: CONN-CATALOG-DATA
type: connection
title: Catalog reads product data
summary: Keeps database failures and schema knowledge behind the catalog service boundary.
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

[Catalog](BLK-CATALOG.md) owns this SQL dependency. Its callers use the public API
rather than these tables, so storage details stay behind one service boundary.
An availability error propagates to Catalog; it must not be confused with a
missing product. The [persistence contract](IF-CATALOG-DATA.md) supplies current
facts, not historical order prices or stock reservations.
