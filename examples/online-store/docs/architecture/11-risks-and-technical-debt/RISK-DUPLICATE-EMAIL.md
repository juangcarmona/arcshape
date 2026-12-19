---
id: RISK-DUPLICATE-EMAIL
type: risk
title: Email can repeat after uncertain provider response
summary: Email can repeat after uncertain provider response
arc42-section: '11'
status: current
schema: arcshape/v1
exposure: >-
  Provider accepts email but its response is lost, and the consumer crashes before recording
  completion. A broker redelivery can send another email. Review when selecting provider idempotency
  support and deduplication retention.
affects:
  - BLK-NOTIFICATIONS
  - BLK-BUS
  - CONN-NOTIFICATIONS-EMAIL
---

# Email can repeat after uncertain provider response

Provider accepts email but its response is lost, and the consumer crashes before recording completion. A broker redelivery can send another email. Review when selecting provider idempotency support and deduplication retention.
