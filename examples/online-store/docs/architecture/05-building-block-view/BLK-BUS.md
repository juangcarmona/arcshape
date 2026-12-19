---
id: BLK-BUS
type: building-block
title: Message broker
summary: Separates durable event acceptance from consumer completion while allowing retries and duplicate delivery.
arc42-section: '05'
status: current
schema: arcshape/v1
responsibility: >-
  Persist published events and provide durable consumer-group delivery with explicit
  acknowledgement.
part-of: BLK-SHOP
implements-interfaces:
  - IF-PUBLISH
  - IF-CONSUME
---

# Message broker

The broker decouples order commitment from notification work in this fictional
design. Orders uses [publication](IF-PUBLISH.md); Notifications uses a separate
[subscription](IF-CONSUME.md). A publisher confirmation concerns broker acceptance,
not email delivery or consumer acknowledgement.

The useful distinction is between three points: the order transaction exists,
the broker has durably accepted its event, and the consumer has acknowledged
processing. A failure between those points can leave work to retry. A lost
publisher confirmation can repeat publication; a lost consumer acknowledgement
can repeat delivery. Neither situation implies another order should be created.

At-least-once delivery accepts those duplicates instead of promising an atomic
transaction across the order database, broker and email provider. There is no
global ordering guarantee. The subscription's dead-letter rule bounds poison
message attempts, but recovery ownership and retention are not specified here.

The broker appears as a software component with an owned contract. That notation
does not identify a broker product, cluster size, deployment topology or measured
availability. The [outbox proposal](../09-architecture-decisions/ADR-SHOP-0001.md)
explains why this boundary exists.
