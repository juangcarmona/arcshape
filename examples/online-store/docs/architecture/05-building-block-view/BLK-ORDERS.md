---
id: BLK-ORDERS
type: building-block
title: Order service
summary: Owns order identity and commitment, then dispatches notification events independently of the HTTP response.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Record orders pending payment, durable idempotency results and event outbox records; dispatch
  pending events.
part-of: BLK-SHOP
implements-interfaces:
  - IF-ORDERS
---

# Order service

Orders is the commitment boundary of the fictional shop. It checks quantities
and current catalog prices before writing the order. The client supplies intent,
not an authoritative total. The [API contract](IF-ORDERS.md) distinguishes a
successful record from validation, conflict and dependency failures.

## One result, two later activities

The proposed design commits the order, line prices, idempotency result and outbox
entry through [one persistence boundary](IF-ORDER-DATA.md). A retry with the same
key and payload refers to that result. A conflicting payload must not silently
reuse the old result or create a second order.

The dispatcher is part of Orders, not a separately modeled service. It publishes
pending outbox entries through the [broker contract](IF-PUBLISH.md) after the order
transaction. The order response does not wait for an email request, and broker
unavailability does not itself undo an already committed order. Publication retries
may repeat an event even when only one logical outbox entry exists.

This separation trades immediate notification for recoverable publication work.
Dispatcher scheduling and outbox retention remain unspecified. The
[outbox ADR](../09-architecture-decisions/ADR-SHOP-0001.md) is a proposal, and the
[retry target](../10-quality-requirements/QSC-ORDER-RETRY.md) has not been measured.
No step authorizes payment or allocates stock.
