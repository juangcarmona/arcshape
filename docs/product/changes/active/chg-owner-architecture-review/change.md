---
id: CHG-OWNER-ARCHITECTURE-REVIEW
type: product-change
title: Replace the six-reader comprehension gate with owner-led ArcShape dogfooding
status: draft
base-revision: fd4559d7294d53b65344f5381364f23ac9e580b8
operations:
  add: []
  modify:
    - QR-READER-COMPREHENSION
  remove: []
---

## Problem

`QR-READER-COMPREHENSION` currently makes a five-task protocol with three technical and three non-technical readers a proposed stable-release gate. The product owner has asked to perform the review personally, using both technical and non-technical perspectives, by dogfooding ArcShape on its own architecture documentation. One person's two perspectives are not six independent readers and cannot support a population-wide comprehension claim. The current definition does not provide that owner-led alternative or state the limits of the evidence it produces.

## Intended Product Outcome

The comprehension quality requirement retains its goal of making architecture views understandable to technical and non-technical readers, while the stable-release review uses two distinct owner-led walkthroughs of ArcShape's real architecture documentation and reader-facing view. The requirement states that these walkthroughs are product dogfooding by one owner, not independent-user research or evidence about a reader population.

Automated browser interaction and accessibility checks remain separate requirements. Completing the owner review does not replace or waive those checks.

## Rationale

Reviewing ArcShape's own architecture provides a concrete, realistic way for its owner to find confusing explanations and navigation gaps. Separate non-technical and technical walkthroughs make the two review perspectives explicit. Naming the single reviewer and the scope of the evidence prevents this practical product review from being presented as six-reader validation.

## Affected Product Areas

This change modifies only the comprehension quality requirement applied to the architecture-understanding journey and architecture-reading use case. It does not add actors, use cases, journeys, or a new comprehension feature.

## Open Questions

None.

## Product Acceptance

- The updated quality requirement replaces the six-reader, synthetic-fixture stable-release gate with two owner-led walkthroughs using ArcShape's own architecture documentation and reader-facing view.
- The non-technical walkthrough checks whether the owner can explain ArcShape's purpose and boundaries, navigate its overview and context, and find where deployment, ownership, decisions, quality, and risks are explained.
- The technical walkthrough follows one implemented ArcShape workflow from its documented entry point through the relevant architecture explanation and available source or decision evidence. Missing or contradictory documentation is recorded as a gap rather than filled in from memory or inferred from implementation.
- When a review is actually performed, its human-authored outcome is recorded in `docs/delivery/epic-129/owner-review.md`, with separate technical and non-technical results, outstanding gaps, and exact candidate/build binding. The record contains no personal information and is not prefilled with a review result.
- The owner reviews any required documentation correction before considering the comprehension gate complete.
- The requirement expressly limits the evidence to one owner's product review; it does not claim independent-reader comprehension, statistical representativeness, or broad audience validation.
- Existing automated browser interaction and accessibility checks remain in force and are not counted as human comprehension evidence.

## Out of Scope

This change does not document ArcShape's architecture, modify architecture documents, perform either walkthrough, report a comprehension result, change automated browser or accessibility criteria, or claim that any reader has accepted the current documentation. It does not alter implementation, release status, or any other product artifact.
