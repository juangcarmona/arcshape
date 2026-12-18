---
id: TEMPLATE-architecture-view
type: architecture-view
title: Architecture view template example
summary: Use to name a structural, runtime, or deployment view over stable artifact IDs.
arc42-section: "05"
status: draft
schema: arcshape/v1
includes:
  - TEMPLATE-building-block
---

# Architecture view

Use to name a structural, runtime, or deployment view over stable artifact IDs.

## Responsibility

Views point to existing identities; they do not clone an artifact to create a second representation.

## View intent and notation

In the body, explain the view's purpose and audience, its scope and exclusions, and the level of detail it presents. State what each diagram's shapes, lines, arrows, colors or other notation means; distinguish flows from dependencies or other relations where the source model does. Use the repository's existing Mermaid and C4 conventions when they fit, and name a C4 level only when the view actually follows that level. Keep identities stable across views and link to their canonical artifacts instead of copying their facts.

`includes` identifies artifacts shown in this view. It records view membership; it does not assert that one artifact contains or owns another. A spatial map may help readers navigate relationships, but its positions alone do not define architecture topology.

## Required metadata

- `id`
- `type`
- `title`
- `summary`
- `arc42-section`
- `status`
- `includes`

## Optional declared profile

Add this frontmatter only when its scope and purpose are established:

```yaml
view-profile:
  purpose: Explain the software-system boundary before opening its containers.
  perspective: static
  scope: TEMPLATE-building-block
  c4-level: context
```

Perspectives are `static`, `runtime` or `deployment`. C4 levels apply only to static views. A finer C4 view may declare one `refines: VIEW-parent`; its scope and adjacent level must agree with the parent and explicit composition. Optional `related-views: [VIEW-runtime, VIEW-deployment]` links complementary perspectives. Keep those associations distinct from software decomposition and from diagram zoom. A profile is optional; the ordinary view remains useful without it. Update ArcShape before authoring fields unsupported by an older installed version.

## Authoring notes

Keep this artifact focused on architecture-owned detail. Replace the sample values with evidence-backed content; see [shared metadata](../metadata.md) and [the optional arc42 editorial tree](../arc42-sections.md). These body notes are optional authoring guidance, not new frontmatter or schema requirements. The sample is a template, not a complete architecture example.
