---
id: ADR-SHOP-0001
type: architecture-decision
title: Use a transactional outbox for order events
summary: Use a transactional outbox for order events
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

Propose atomically storing each pending-payment order, idempotency result and OrderPlaced outbox row, then asynchronously publish with retry. Consumers must account for at-least-once delivery; this minimal example accepts possible duplicate email and claims no exactly-once effect. This is a fictional example proposal, pending human acceptance, not evidence of an implemented deployment.
