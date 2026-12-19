---
id: IF-PUBLISH
type: interface
title: Event publication v1
summary: Acknowledges durable event acceptance while allowing duplicate publication and unordered delivery.
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-BUS
interface-contract: >-
  Publish topic shop.orders.v1 with eventId, eventType=OrderPlaced, schemaVersion=1, orderId,
  customerEmail, createdAt. Confirm only after durable broker acceptance. Publisher retries can
  duplicate delivery; no exactly-once or global ordering guarantee. Additive optional fields remain
  compatible within v1.
---

# Event publication v1

In this fictional design, `OrderPlaced` means that an order was recorded, not paid
or fulfilled. The event gives [Notifications](BLK-NOTIFICATIONS.md) the order
identity and email address needed for its selected task. The payload is a message
contract, not permission to query Orders' tables.

The distinction between `eventId` and `orderId` matters: one identifies the event,
the other the order it describes. A publication retry can deliver the same event
again. The [outbox](IF-ORDER-DATA.md) is the source of that publication intent;
creating another order is not a publication recovery mechanism.

A publisher confirmation establishes durable broker acceptance only. If that
confirmation is lost, the publisher can be uncertain even though the broker
accepted the event. The contract permits retries and duplicates rather than an
exactly-once or global-ordering claim.

Optional additive fields remain compatible in v1. Changed field meanings or a
different required payload need a compatibility review. Payload retention and
access controls for `customerEmail` are not selected here; they cannot be inferred
from the diagram's broker symbol.
