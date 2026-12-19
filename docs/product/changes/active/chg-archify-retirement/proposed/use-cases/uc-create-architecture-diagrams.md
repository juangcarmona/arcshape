---
id: UC-CREATE-ARCHITECTURE-DIAGRAMS
type: use-case
title: Create and Maintain Architecture Diagrams
status: active
primary-actor: ACT-REPOSITORY-MAINTAINER
supporting-actors:
  - ACT-AI-ASSISTANT
bounded-context: BC-ARCHITECTURE-KNOWLEDGE
governed-by:
  - BR-PRODUCT-DEFINITION-AUTHORITY
uses-terms:
  - TERM-ARCHITECTURE-DOCUMENTATION
  - TERM-ARCHITECTURE-VIEW
---

## Goal

The maintainer explains architecture structure and behavior with reviewable diagrams that remain consistent with repository evidence.

## Trigger

The maintainer requests a new diagram, an update, or conversion of selected existing diagrams to a supported traceable architecture representation.

## Preconditions

Repository evidence and any existing diagram sources are available. The maintainer can review the proposed source and its rendered presentation.

## Main Flow

1. The maintainer identifies the architectural question and any preferred diagram family or engine.
2. The assistant examines repository evidence and relevant approved product intent, identifies elements and relationships, and records unresolved assumptions.
3. The assistant selects a supported representation that preserves the required meaning, respecting explicit maintainer choices.
4. The assistant proposes canonical Markdown records and an explicit supported diagram projection, or respects an existing supported source such as Mermaid. The view selects stable identities and declares notation roles and relationship semantics without duplicating entity definitions. UML notation is identified by its supported family/subset; unsupported semantics are reported, not invented.
5. The assistant validates and inspects the actual documentation/diagram/entity reading journey and supported static or interactive outputs, including labels, scope, relationships, layout and navigation. Derived SVG/PNG and other supported exports retain provenance. The replacement path does not execute Archify. The proposal states source changes, limitations and visual evidence.
6. The maintainer reviews the proposal and decides what to accept.

## Alternative Flows

- C4 requests retain the context, container, component or code perspective described by UC-CREATE-C4-DIAGRAMS; they need not reproduce C4's exact visual notation.
- Explicit Mermaid and supported UML choices are respected. Where a requested representation cannot preserve meaning, report the incompatibility and retain the original sources and readable output instead of inventing an alternative or claiming success.
- Archify retirement and other conversions are explicit and reviewed against elements, relationships, ordering, conditions and boundaries. Legacy static SVG/PNG may remain readable compatibility output. An unsupported legacy source that lacks a safe representation produces a precise conversion requirement and preserves the last valid publication. No automatic source migration follows from installing or building ArcShape.
- Without enough evidence, the assistant records gaps and requests context rather than inventing architecture.

- A maintainer can explicitly regenerate and check bundle representations before publishing; updating ArcShape or building a site never rewrites authored sources or migrates existing documents.

## Failure Conditions

The necessary evidence is unavailable or contradictory; no supported representation preserves the required meaning; validation or rendering fails; or rendered inspection cannot establish that the proposal is readable. A failed conversion must not overwrite the original source.

## Postconditions

The maintainer has a reviewable diagram proposal, validation and visual evidence, or an actionable explanation of the unresolved evidence or representation problem.
