---
id: CONN-NOTIFICATIONS-CONSUME
type: connection
title: Notifications subscribes to orders
summary: Notifications subscribes to orders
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

Consumer dependency on the broker subscription contract; messages travel from broker to consumer and acknowledgements travel back.
