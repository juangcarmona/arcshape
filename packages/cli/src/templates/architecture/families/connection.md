---
id: TEMPLATE-connection
type: connection
title: Connection template example
summary: Use for one declared interaction between architecture elements.
arc42-section: '05'
status: draft
schema: arcshape/v1
source:
  element: TEMPLATE-client
destination:
  element: TEMPLATE-building-block
interaction: Replace with protocol and interaction purpose.
---
# Connection

Use for one declared interaction between architecture elements.

## Responsibility

Give source and destination endpoints and explain why they interact. Endpoints may name an interface only when the element owns or explicitly implements it.

## Required metadata

- `id`
- `type`
- `title`
- `summary`
- `arc42-section`
- `status`
- `source`
- `destination`
- `interaction`

## Authoring notes

Keep this artifact focused on architecture-owned detail. Replace the sample values with evidence-backed content; see [shared metadata](../metadata.md) and [the optional arc42 editorial tree](../arc42-sections.md). The sample is a template, not a complete architecture example.
