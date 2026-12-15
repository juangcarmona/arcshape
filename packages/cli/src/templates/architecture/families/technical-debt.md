---
id: TEMPLATE-technical-debt
type: technical-debt
title: Technical debt template example
summary: Use for a known compromise, its cost, and affected artifacts.
arc42-section: '11'
status: draft
schema: arcshape/v1
exposure: Replace with the compromise and expected cost.
affects:
  - TEMPLATE-building-block
---
# Technical debt

Use for a known compromise, its cost, and affected artifacts.

## Responsibility

Record the compromise, cost, affected artifacts, and a condition for paying it down.

## Required metadata

- `id`
- `type`
- `title`
- `summary`
- `arc42-section`
- `status`
- `exposure`
- `affects`

## Authoring notes

Keep this artifact focused on architecture-owned detail. Replace the sample values with evidence-backed content; see [shared metadata](../metadata.md) and [the optional arc42 editorial tree](../arc42-sections.md). The sample is a template, not a complete architecture example.
