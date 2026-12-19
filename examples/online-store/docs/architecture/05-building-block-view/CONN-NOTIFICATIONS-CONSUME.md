---
id: CONN-NOTIFICATIONS-CONSUME
type: connection
title: Notifications subscribes to orders
summary: Expresses the consumer dependency while distinguishing broker delivery from acknowledgement in the reverse direction.
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-NOTIFICATIONS
destination:
  element: BLK-BUS
  interface: IF-CONSUME
interaction: >-
  Consumer dependency on the broker subscription contract; messages travel from broker to consumer
  and acknowledgements travel back.
---

# Notifications subscribes to orders

Notifications depends on the [broker subscription](IF-CONSUME.md), so the usage
arrow points toward the broker. Events travel broker-to-consumer; ACK travels
back after the email request succeeds. Redelivery before ACK can repeat the
external request. The [runtime scenario](../06-runtime-view/RUN-PLACE-ORDER.md)
records those directions explicitly instead of treating usage as event flow.
