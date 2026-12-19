---
id: IF-CATALOG-DATA
type: interface
title: Catalog persistence contract
summary: Catalog persistence contract
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-CATALOG-DATA
interface-contract: >-
  Read products(productId, name, unitPrice, currency, revision). Product IDs are unique. Price
  updates increment revision. Availability errors propagate to the Catalog service; this contract
  does not reserve stock.
---

# Catalog persistence contract

Read products(productId, name, unitPrice, currency, revision). Product IDs are unique. Price updates increment revision. Availability errors propagate to the Catalog service; this contract does not reserve stock.
