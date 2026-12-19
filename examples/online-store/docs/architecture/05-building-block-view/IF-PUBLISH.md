---
id: IF-PUBLISH
type: interface
title: Event publication v1
summary: Event publication v1
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-BUS
interface-contract: >-
  Publish topic shop.orders.v1 with eventId, eventType=OrderPlaced, schemaVersion=1, orderId,
  customerEmail, createdAt. Confirm only after durable broker acceptance. Publisher retries can
  duplicate delivery; no exactly-once or global ordering guarantee. Additive optional fields remain
  compatible within v1.
---

# Event publication v1

Publish topic shop.orders.v1 with eventId, eventType=OrderPlaced, schemaVersion=1, orderId, customerEmail, createdAt. Confirm only after durable broker acceptance. Publisher retries can duplicate delivery; no exactly-once or global ordering guarantee. Additive optional fields remain compatible within v1.
