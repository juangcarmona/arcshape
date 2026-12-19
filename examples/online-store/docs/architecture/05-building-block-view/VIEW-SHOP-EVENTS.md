---
id: VIEW-SHOP-EVENTS
type: architecture-view
title: Notify a customer — asynchronous dependencies
summary: Explain publication and subscription responsibilities after an order has been recorded.
arc42-section: '05'
status: current
schema: arcshape/v1
includes:
  - BLK-ORDERS
  - BLK-NOTIFICATIONS
  - BLK-BUS
  - IF-PUBLISH
  - IF-CONSUME
  - CONN-ORDERS-PUBLISH
  - CONN-NOTIFICATIONS-CONSUME
view-profile:
  purpose: Explain publication and subscription responsibilities after an order has been recorded.
  perspective: static
  scope: BLK-SHOP
related-views:
  - VIEW-SHOP-COMPONENTS
  - VIEW-SHOP-PERSISTENCE
notation:
  language: uml
  diagram: component
  elements:
    BLK-ORDERS: component
    BLK-NOTIFICATIONS: component
    BLK-BUS: component
    IF-PUBLISH: interface
    IF-CONSUME: interface
  relationships:
    CONN-ORDERS-PUBLISH: usage
    CONN-NOTIFICATIONS-CONSUME: usage
---

# Notify a customer — asynchronous dependencies

The order service publishes its durable outbox event. The notification service depends on the broker's subscription contract and requests email delivery when a message arrives. Separate publication and subscription interfaces make these responsibilities visible.

The consumer-to-broker arrow is a static usage dependency. The event is delivered in the opposite direction during runtime. At-least-once delivery can repeat the email request; see the [duplicate-email risk](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md) and the [proposed outbox decision](../09-architecture-decisions/ADR-SHOP-0001.md).

The external email provider is outside this internal software view. Its [boundary](../03-context-and-scope/PTN-EMAIL.md) and the [delivery interaction](./CONN-NOTIFICATIONS-EMAIL.md) remain explicit records in the same architecture.

<!-- arcshape-view: VIEW-SHOP-EVENTS -->
