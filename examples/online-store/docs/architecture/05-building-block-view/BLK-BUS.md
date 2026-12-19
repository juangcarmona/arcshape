---
id: BLK-BUS
type: building-block
title: Message broker
summary: Message broker
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Persist published events and provide durable consumer-group delivery with explicit
  acknowledgement.
part-of: BLK-SHOP
implements-interfaces:
  - IF-PUBLISH
  - IF-CONSUME
---

# Message broker

Persist published events and provide durable consumer-group delivery with explicit acknowledgement.
