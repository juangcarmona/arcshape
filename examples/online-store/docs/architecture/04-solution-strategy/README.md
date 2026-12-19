---
title: Solution strategy
arc42-section: '04'
description: 'Illustrative online-store architecture: solution strategy.'
---

# 4. Solution strategy

Separate catalog ownership, order recording and notification delivery. A transactional outbox couples an accepted order to a pending event; publication and consumption remain independently retryable. [ADR-SHOP-0001](../09-architecture-decisions/ADR-SHOP-0001.md) is a proposal in this illustrative design.

