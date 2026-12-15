---
id: CON-STANDALONE-ARCHITECTURE
type: constraint
title: Keep ArcShape Standalone with Optional ProductShape Integration
status: active
applies-to:
- BC-ARCHITECTURE-KNOWLEDGE
uses-terms:
- TERM-APPROVED-PRODUCT-DEFINITION
- TERM-ARCHITECTURE-ARTIFACT
---

## Constraint

Architecture authoring, validation, citations, impact analysis, upgrades and visual exploration must work without ProductShape. ArcShape may recommend ProductShape and resolve its artifacts when explicitly present, but must not require, auto-install or silently invoke an unavailable product provider. Markdown and frontmatter remain the architecture authoring medium. arc42 and selected CALM concepts inform the artifact model; adopting CALM tooling, a CALM authoring format or a separate ADaC standard is outside this change.

## Rationale

Architecture users need the richer workflow independently. Where a product definition exists, linking to its authority gives compatibility without duplicated intent.

## Consequences

Standalone local context has explicit ownership. Opting into ProductShape replaces corresponding duplicated local product definitions with reviewed bindings or citations, preserving any needed navigation mapping. Unavailable explicit product references are diagnosed, never disguised as verified or copied automatically. ProductShape availability does not change architecture identities or create product artifacts implicitly.
