---
title: Crosscutting concepts
arc42-section: '08'
description: 'Illustrative online-store architecture: crosscutting concepts.'
---

# 8. Crosscutting concepts

The order contract requires an idempotency key and rejects reuse with a changed payload. The order and its outbox record commit atomically. Broker publication is retried separately. Notification delivery can be duplicated after an ambiguous provider response.

