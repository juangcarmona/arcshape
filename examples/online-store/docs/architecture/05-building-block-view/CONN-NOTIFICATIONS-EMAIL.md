---
id: CONN-NOTIFICATIONS-EMAIL
type: connection
title: Notifications requests email
summary: Crosses the external provider boundary where response loss can conceal a successful email request.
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

The [external provider](../03-context-and-scope/PTN-EMAIL.md) can accept a request
whose response never reaches Notifications. Retrying may then duplicate email;
acknowledging early could instead lose the request. This interaction carries no
provider idempotency or inbox-delivery guarantee. The
[risk record](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md) explains why
broker retries cannot resolve that uncertainty.
