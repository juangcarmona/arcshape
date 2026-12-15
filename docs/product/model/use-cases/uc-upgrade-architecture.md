---
id: UC-UPGRADE-ARCHITECTURE
type: use-case
title: Upgrade an Existing ArcShape Adoption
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

An existing adopter can move to a supported artifact contract and toolset through a reviewable, recoverable migration.

## Trigger

The maintainer requests an ArcShape adoption upgrade.

## Preconditions

An existing adoption is accessible and its current state can be inspected.

## Main Flow

1. Inspect installed capabilities, documentation layout, contract versions and local modifications.
2. Produce a dry-run plan describing safe transformations, conflicts and work requiring architectural judgement.
3. Apply only an explicitly selected plan after detecting any intervening changes.
4. Preserve identities, authored content, ADR history and inbound links, or report a mapping and unresolved conflicts.
5. Validate the result and provide a change report and a supported recovery or resume path.

## Alternative Flows

The maintainer can migrate a selected scope incrementally. An assistant can propose semantic extraction for review; deterministic tooling does not infer a new architecture. Updating the package alone does not migrate authored documentation.

## Failure Conditions

Unknown contracts, stale plans, collisions, unsafe paths or content conflicts stop the affected work without overwriting user changes.

## Postconditions

The adopter has either a reviewable plan, an explicitly applied and validated migration with recovery information, or actionable unresolved conflicts.
