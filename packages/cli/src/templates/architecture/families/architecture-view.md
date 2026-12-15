---
id: TEMPLATE-architecture-view
type: architecture-view
title: Architecture view template example
summary: Use to name a structural, runtime, or deployment view over stable artifact IDs.
arc42-section: '05'
status: draft
schema: arcshape/v1
includes:
  - TEMPLATE-building-block
---
# Architecture view

Use to name a structural, runtime, or deployment view over stable artifact IDs.

## Responsibility

Views point to existing identities; they do not clone an artifact to create a second representation.

## Required metadata

- `id`
- `type`
- `title`
- `summary`
- `arc42-section`
- `status`
- `includes`

## Authoring notes

Keep this artifact focused on architecture-owned detail. Replace the sample values with evidence-backed content; see [shared metadata](../metadata.md) and [the optional arc42 editorial tree](../arc42-sections.md). The sample is a template, not a complete architecture example.
