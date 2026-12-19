---
id: IF-CONSUME
type: interface
title: Order event subscription v1
summary: Order event subscription v1
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-BUS
interface-contract: >-
  Consumer group notifications receives shop.orders.v1 messages at least once until ACK. ACK after
  the email request succeeds. Failed attempts are redelivered; poison messages go to a dead-letter
  queue after five attempts. Email may be duplicated across the provider-response-loss crash window.
---

# Order event subscription v1

Consumer group notifications receives shop.orders.v1 messages at least once until ACK. ACK after the email request succeeds. Failed attempts are redelivered; poison messages go to a dead-letter queue after five attempts. Email may be duplicated across the provider-response-loss crash window.
