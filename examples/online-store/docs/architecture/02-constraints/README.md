---
title: Architecture constraints
arc42-section: '02'
description: 'Illustrative online-store architecture: architecture constraints.'
---

# 2. Architecture constraints

A service owns its persistence. Cross-service communication uses declared contracts; a database is never shared as an undocumented shortcut. Event delivery is at least once; retries can duplicate delivery.

