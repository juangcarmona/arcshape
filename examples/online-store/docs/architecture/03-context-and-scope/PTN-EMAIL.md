---
id: PTN-EMAIL
type: participant
title: Email provider
summary: Accepts external email requests across a boundary the shop cannot transact with its order database.
arc42-section: '03'
status: current
schema: arcshape/v1
category: external-system
boundary: Third-party email delivery API outside the shop software boundary.
---

# Email provider

This fictional external participant is the destination of
[notification requests](../05-building-block-view/CONN-NOTIFICATIONS-EMAIL.md).
The example selects no provider product or delivery API and assumes no provider
idempotency feature.

A successful request and customer receipt are different outcomes. More
troublingly, a lost response can conceal a successful acceptance. Notifications
then has no modeled way to distinguish a safe retry from a duplicate email.

That uncertainty is why the provider remains outside the order transaction and
why [duplicate email](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md) is
recorded as a risk. No claim is made about inbox delivery, read receipts or
an implemented provider integration.
