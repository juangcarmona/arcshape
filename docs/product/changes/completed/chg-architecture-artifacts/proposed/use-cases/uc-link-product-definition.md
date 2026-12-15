---
id: UC-LINK-PRODUCT-DEFINITION
type: use-case
title: Connect Architecture Documentation to Product Intent
status: active
primary-actor: ACT-REPOSITORY-MAINTAINER
supporting-actors: []
bounded-context: BC-ARCHITECTURE-KNOWLEDGE
governed-by:
- BR-PRODUCT-DEFINITION-AUTHORITY
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
- TERM-APPROVED-PRODUCT-DEFINITION
---

## Goal

The maintainer can relate architecture artifacts to approved product intent without duplicating product definitions or making ProductShape mandatory.

## Trigger

The maintainer chooses to connect architecture documentation to an available approved product definition.

## Preconditions

Architecture documentation is available. The optional product provider and its accepted artifacts can be identified for the requested binding.

## Main Flow

1. ArcShape detects or is explicitly directed to the optional product definition through its supported configuration.
2. The maintainer selects the relevant approved product artifacts.
3. ArcShape records product citations using the existing PDaC contract and keeps product intent authoritative there.
4. If local product definitions already exist, the maintainer reviews replacement by references and any navigation mappings.
5. The maintainer verifies the resulting references and reviews any drift.

## Alternative Flows

Without ProductShape, architecture workflows remain available and needed local context is explicitly owned. Opting into or out of the integration does not silently copy definitions, install ProductShape or reinterpret matching names as equivalent identities.

## Failure Conditions

A configured product provider is unavailable, an artifact is missing or unapproved, or a citation is stale or unsupported. The result states the actual condition rather than claiming verification.

## Postconditions

Relevant product intent can be traced through citations, or the maintainer has actionable diagnostics while retaining independent architecture workflows.
