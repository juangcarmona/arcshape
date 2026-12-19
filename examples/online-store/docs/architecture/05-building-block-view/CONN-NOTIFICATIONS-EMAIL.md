---
id: CONN-NOTIFICATIONS-EMAIL
type: connection
title: Notifications requests email
summary: Notifications requests email
arc42-section: '05'
status: current
schema: arcshape/v1
source:
  element: BLK-NOTIFICATIONS
destination:
  element: PTN-EMAIL
interaction: >-
  HTTPS send-email request to third-party provider; uncertain response may require retry and
  duplicate mail.
---

# Notifications requests email

HTTPS send-email request to third-party provider; uncertain response may require retry and duplicate mail.
