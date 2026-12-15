---
id: TEMPLATE-runtime-scenario
type: runtime-scenario
title: Runtime scenario template example
summary: Use for an observable flow through declared interfaces or connections.
arc42-section: '06'
status: draft
schema: arcshape/v1
uses-interfaces:
  - TEMPLATE-interface
---
# Runtime scenario

Use for an observable flow through declared interfaces or connections.

## Responsibility

Choose exactly one form: `uses-interfaces` or ordered steps that reference declared connections. Describe the normal path, meaningful failure outcomes, retry or recovery behavior, and relevant alternatives; do not imply unmodeled steps are guaranteed.

## Required metadata

- `id`
- `type`
- `title`
- `summary`
- `arc42-section`
- `status`

## Authoring notes

Keep this artifact focused on architecture-owned detail. Replace the sample values with evidence-backed content; see [shared metadata](../metadata.md) and [the optional arc42 editorial tree](../arc42-sections.md). The sample is a template, not a complete architecture example.
