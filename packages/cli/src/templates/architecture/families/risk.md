---
id: TEMPLATE-risk
type: risk
title: Risk template example
summary: Use for an uncertain exposure and the artifacts it can affect.
arc42-section: '11'
status: draft
schema: arcshape/v1
exposure: Replace with cause and potential consequence.
affects:
  - TEMPLATE-building-block
---
# Risk

Use for an uncertain exposure and the artifacts it can affect.

## Responsibility

Separate observed evidence, inference, and uncertainty. Name affected artifacts and a review trigger.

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
