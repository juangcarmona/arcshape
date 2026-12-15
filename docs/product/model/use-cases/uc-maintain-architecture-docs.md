---
id: UC-MAINTAIN-ARCHITECTURE-DOCS
type: use-case
title: Maintain Architecture Documentation
status: active
primary-actor: ACT-REPOSITORY-MAINTAINER
supporting-actors:
- ACT-AI-ASSISTANT
bounded-context: BC-ARCHITECTURE-KNOWLEDGE
governed-by:
- BR-PRODUCT-DEFINITION-AUTHORITY
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
- TERM-APPROVED-PRODUCT-DEFINITION
---

## Goal

The maintainer keeps architecture narrative and related artifacts useful as the repository and product evolve.

## Trigger

The maintainer identifies a repository or product change that may affect architecture documentation.

## Preconditions

Architecture documentation exists and the maintainer can review relevant repository evidence.

## Main Flow

1. Select relevant artifacts from metadata and bounded relationship queries.
2. Review their bodies, current evidence and declared consumers.
3. Prepare complete, reviewable updates while preserving identities and reusing definitions across views.
4. Identify gaps, citation drift and conflicts; record uncertainty instead of unsupported facts.
5. Validate proposed metadata, relationships and citations.
6. The maintainer decides what to accept.

## Alternative Flows

Legacy narrative can remain alongside granular artifacts. When an approved ProductShape definition is present, use its product citations instead of copying intent. Without it, maintain explicit local context. Proposed architecture remains distinguishable from the current system.

## Failure Conditions

Evidence is insufficient or inconsistent, references cannot be resolved, or a change would silently replace another source of authority.

## Postconditions

The maintainer has reviewed a bounded, traceable documentation proposal or identified unresolved evidence and validation gaps.
