---
id: BLK-CATALOG-DATA
type: building-block
title: Catalog database
summary: Catalog database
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

Persist product IDs, display names, current prices and catalog revisions; only Catalog service writes this database.
