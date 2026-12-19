---
id: RISK-DUPLICATE-EMAIL
type: risk
title: Email can repeat after uncertain provider response
summary: Tracks the gap between provider acceptance and consumer acknowledgement that permits repeated notification.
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

This is a design risk in a fictional example, not a recorded incident. Consider
the [email request](../05-building-block-view/CONN-NOTIFICATIONS-EMAIL.md): the
provider accepts it, its response is lost, and Notifications stops before the
event is acknowledged. The broker can deliver the event again. A new request may
then send a second email even though only one order exists.

## Why retry does not remove the exposure

Acknowledging before the email request would avoid that redelivery window by
accepting another failure: the process could stop after ACK without requesting
email at all. Acknowledging after success preserves recovery attempts, but cannot
make an external provider part of the broker's transaction.

The example has no durable consumer deduplication store and no selected provider
idempotency guarantee. The five-attempt dead-letter rule bounds poison-message
attempts; it does not resolve uncertainty about provider acceptance or guarantee
one email per order.

Review this risk when choosing provider idempotency support and deduplication
retention. Such choices are possible future mitigations, not modeled capabilities
or accepted decisions. Until then the
[subscription contract](../05-building-block-view/IF-CONSUME.md) and
[outbox proposal](../09-architecture-decisions/ADR-SHOP-0001.md) explicitly accept
possible duplicate email. No likelihood, financial impact or production incident
count is asserted.
