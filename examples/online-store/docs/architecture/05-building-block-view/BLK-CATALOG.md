---
id: BLK-CATALOG
type: building-block
title: Catalog service
summary: Provides current product and price information while keeping catalog storage private to its owner.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: Own the product catalog, published prices and catalog persistence.
part-of: BLK-SHOP
implements-interfaces:
  - IF-CATALOG
---

# Catalog service

For this fictional design, browsing and order placement use the same
[product contract](IF-CATALOG.md). That shared source avoids treating a price sent
by the browser as authoritative. Orders still decides whether to record an order;
Catalog supplies product facts rather than taking ownership of that transaction.

Only Catalog writes the [catalog database](BLK-CATALOG-DATA.md). Callers use the
API instead of depending on its tables, so a storage change need not become a
storefront or Orders change. The example does not model an administration workflow
for editing products.

A missing product is different from an unavailable lookup. Neither condition
allows Orders to invent a price from a stale browser submission. Revisions identify
catalog changes, but the contract does not promise a price lock between browsing
and placing an order. The order's saved line prices describe the values used at
commitment; stock reservation is outside this service's contract.
