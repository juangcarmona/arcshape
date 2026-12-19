---
title: Risks and technical debt
arc42-section: '11'
description: 'Illustrative online-store architecture: risks and technical debt.'
---

# 11. Risks and technical debt

The declared risk is duplicate email after redelivery. The example leaves that failure visible rather than claiming exactly-once effects. No notification deduplication store is silently assumed.

[Email can repeat after uncertain delivery](./RISK-DUPLICATE-EMAIL.md) explains the ambiguous outcome, consequences and remaining verification questions.
