---
id: UC-DEFINE-ARCHITECTURE-ARTIFACTS
type: use-case
title: Define Related Architecture Artifacts
status: active
primary-actor: ACT-REPOSITORY-MAINTAINER
supporting-actors:
- ACT-AI-ASSISTANT
bounded-context: BC-ARCHITECTURE-KNOWLEDGE
governed-by:
- BR-PRODUCT-DEFINITION-AUTHORITY
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
- TERM-ARCHITECTURE-ARTIFACT
---

## Goal

The maintainer can describe architecture in reusable units that can be selectively read and related across arc42 sections.

## Trigger

The maintainer creates architecture documentation or extracts a useful unit from existing narrative.

## Preconditions

Repository evidence or maintainer knowledge is available for review.

## Main Flow

1. Select an applicable template and define the unit, its responsibility and stable identity.
2. Record descriptive metadata and explicit relationships to existing identities.
3. Reuse the same units across structural, runtime and deployment views.
4. Validate the proposal and review evidence, uncertainty and relevant product references.

## Alternative Flows

Keep cohesive narrative together when separate identity adds no value. In a repository with ProductShape, cite approved product intent instead of creating another definition.

## Failure Conditions

Duplicate identities, unsupported relationships or insufficient evidence prevent an unqualified proposal.

## Postconditions

A reviewable Markdown proposal expresses useful architecture units and their relationships without requiring ProductShape.
