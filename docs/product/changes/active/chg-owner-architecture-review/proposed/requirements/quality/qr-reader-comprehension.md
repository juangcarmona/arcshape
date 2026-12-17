---
id: QR-READER-COMPREHENSION
type: quality-requirement
title: Make Architecture Views Understandable to Technical and Non-Technical Readers
status: active
quality-attribute: comprehensibility
applies-to:
  - JRN-UNDERSTAND-ARCHITECTURE
  - UC-READ-ARCHITECTURE
verification:
  - scenario: A reader without architecture-specialist knowledge can use the architecture view to explain the system's purpose and identify its major components and relationships.
  - scenario: The owner completes and records separate non-technical and technical walkthroughs of ArcShape's own architecture documentation and reader-facing view before considering the comprehension gate complete.
uses-terms:
  - TERM-ARCHITECTURE-VIEW
---

## Requirement

The architecture view must help technical and non-technical readers understand the system purpose, major components, relationships, decisions and source authority. Desktop exploration must preserve context while moving between overview, graph and detail, with current/proposed/superseded status and content-signature meaning clearly distinguished.

For stable-release comprehension review, the product owner dogfoods the generated architecture view using ArcShape's own architecture documentation. The owner performs two separate walkthroughs: a non-technical orientation pass and a technical architecture-tracing pass. These are two perspectives taken by one reviewer; they are not independent-reader sessions and do not establish population-wide comprehension.

## Measurement

The owner reviews the actual ArcShape architecture documentation and its reader-facing view, not the synthetic F-CORE fixture. The review uses two separate traversals:

1. **Non-technical orientation:** start from the architecture overview, explain ArcShape's purpose and boundaries in plain language, then locate the explanations of its context, deployment, ownership, decisions, quality and risks. A useful route through the current documentation is sections 01 and 03, then 07 through 11. The owner records unclear language, missing navigation, or facts the view does not support.
2. **Technical architecture trace:** follow one implemented ArcShape workflow from its documented entry point through the relevant building-block and runtime explanations to the applicable artifact contract, decision, source or test evidence. A useful route through the current documentation is sections 05 and 06, followed by the artifact contract and relevant decisions and implementation evidence. The owner records where the documentation does not make the path traceable, and distinguishes accepted decisions from proposals.

When a review is actually performed, the owner records separate technical and non-technical outcomes in the human-authored `docs/delivery/epic-129/owner-review.md`, along with outstanding documentation gaps and the exact candidate/build reviewed. The record contains no personal information and is not prefilled with a review result. A traversal is not complete when a material comprehension gap remains unresolved; the owner identifies the affected explanation or navigation and repeats the affected traversal after any correction. If the architecture documents do not provide the evidence needed to follow a route, that absence is recorded as a documentation gap rather than inferred from source code.

This is an owner-led product review, not a usability study. Its outcome is evidence about the reviewed ArcShape documentation and the owner's ability to use it; it does not generalize to independent readers or a user population. No reader recordings or participant data are collected or sent to an AI service. Automated browser interaction and accessibility qualification remain separate and do not count as comprehension results.
