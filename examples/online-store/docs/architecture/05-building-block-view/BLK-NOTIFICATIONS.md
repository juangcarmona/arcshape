---
id: BLK-NOTIFICATIONS
type: building-block
title: Notification service
summary: Notification service
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Read OrderPlaced events and request customer email delivery. Repeated email is possible after
  redelivery; no durable consumer deduplication store is modeled in this minimal example.
part-of: BLK-SHOP
---

# Notification service

Read OrderPlaced events and request customer email delivery. Repeated email is possible after redelivery; no durable consumer deduplication store is modeled in this minimal example.
