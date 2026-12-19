---
id: ADR-SHOP-0001
type: architecture-decision
title: Use a transactional outbox for order events
summary: Proposes durable event intent beside the order to avoid losing notification work between two systems.
arc42-section: '09'
status: proposed
schema: arcshape/v1
decision: >-
  Propose atomically storing each pending-payment order, idempotency result and OrderPlaced outbox
  row, then asynchronously publish with retry. Consumers must account for at-least-once delivery;
  this minimal example accepts possible duplicate email and claims no exactly-once effect. This is a
  fictional example proposal, pending human acceptance, not evidence of an implemented deployment.
decides-for:
  - BLK-ORDERS
  - BLK-ORDER-DATA
  - BLK-BUS
  - IF-PUBLISH
---

# Use a transactional outbox for order events

This is a proposed decision for a fictional shop. No human acceptance,
implementation or deployment is evidenced here. The order contract describes the
target behavior this choice is intended to support.

## Problem and proposed boundary

The [Order service](../05-building-block-view/BLK-ORDERS.md) needs to record a
pending-payment order and make its notification event available later. A database
commit and broker publication are different operations. Completing only one would
either lose the event intent or expose an event whose order was not committed.

Keep the order, retry result and event intent within the
[order persistence transaction](../05-building-block-view/IF-ORDER-DATA.md). After
commit, the dispatcher publishes the outbox entry through the
[broker contract](../05-building-block-view/IF-PUBLISH.md). A broker outage then
leaves publication work pending instead of making email availability part of the
customer's order response.

## Alternatives and costs

Publishing directly after the order commit is simpler but leaves a failure gap:
the process can stop after recording the order and before publishing. Publishing
before commit reverses the gap and can expose an event without a durable order.
Neither ordering alone coordinates both outcomes.

The outbox adds pending work and recovery concerns inside Orders. A lost publisher
confirmation can repeat publication, and a lost consumer acknowledgement can
repeat email. This proposal therefore accepts at-least-once delivery and the
[duplicate-email risk](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md), rather
than claiming an atomic effect across the database, broker and external provider.

Before acceptance, review dispatcher recovery, outbox retention, idempotency-key
scope and behavior after uncertain commit outcomes. The
[retry quality target](../10-quality-requirements/QSC-ORDER-RETRY.md) is one useful
acceptance condition; it does not establish notification delivery. Payment,
stock allocation and shipping are outside this decision.
