---
id: BLK-CATALOG-DATA
type: building-block
title: Catalog database
summary: Stores product facts behind the catalog service instead of sharing tables with order callers.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Persist product IDs, display names, current prices and catalog revisions; only Catalog service
  writes this database.
part-of: BLK-SHOP
implements-interfaces:
  - IF-CATALOG-DATA
---

# Catalog database

The fictional catalog's persisted facts are product identity, display name,
price, currency and revision. The [persistence contract](IF-CATALOG-DATA.md) is
private to [Catalog](BLK-CATALOG.md); the storefront and Orders reach those facts
through the public catalog API.

That ownership avoids two sources of pricing rules: a service contract for one
caller and direct SQL assumptions for another. It also means database unavailability
is translated through Catalog rather than hidden by a caller bypassing the service.

Product IDs remain unique and price updates advance revision. A revision makes
change visible; it is not a reservation or a guarantee that a previously displayed
price is still current. Historical order prices belong in the
[order database](BLK-ORDER-DATA.md), not in a query against today's catalog rows.

The example selects no database engine, replication scheme or product editing
workflow. Its table description explains the data boundary without claiming a
complete relational model or operational deployment.
