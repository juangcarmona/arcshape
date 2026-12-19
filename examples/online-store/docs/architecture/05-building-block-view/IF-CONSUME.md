---
id: IF-CONSUME
type: interface
title: Order event subscription v1
summary: Connects consumer acknowledgement to successful email requests and makes redelivery limits explicit.
arc42-section: '05'
status: current
schema: arcshape/v1
owner: BLK-BUS
interface-contract: >-
  Consumer group notifications receives shop.orders.v1 messages at least once until ACK. ACK after
  the email request succeeds. Failed attempts are redelivered; poison messages go to a dead-letter
  queue after five attempts. Email may be duplicated across the provider-response-loss crash window.
---

# Order event subscription v1

The fictional `notifications` group receives the events accepted through
[publication v1](IF-PUBLISH.md). These are separate contracts: durable publication
does not mean that a consumer has finished handling the event.

The consumer acknowledges after the email request succeeds. Before that ACK,
redelivery remains possible. A provider response lost after acceptance is an
ambiguous outcome: another attempt may be needed, but it may repeat the email.
Neither an ACK nor a provider success proves that the customer read the message.

Five failed attempts route a poison message to a dead-letter queue. This bounds
automatic attempts under the declared contract; it does not specify a replay
workflow, an operator or a recovery deadline. A permanent payload error and a
temporary provider outage may need different handling, but no additional policy
is selected here.

The [static dependency](CONN-NOTIFICATIONS-CONSUME.md) points from consumer to
broker. The [runtime scenario](../06-runtime-view/RUN-PLACE-ORDER.md) records message
delivery in the opposite direction and ACK back toward the broker. The
[remaining duplicate-email risk](../11-risks-and-technical-debt/RISK-DUPLICATE-EMAIL.md)
must be read alongside the retry rule.
