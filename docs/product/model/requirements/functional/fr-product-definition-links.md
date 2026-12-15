---
id: FR-PRODUCT-DEFINITION-LINKS
type: functional-requirement
title: Link Architecture Documentation to Approved Product Artifacts
status: active
derived-from:
- UC-LINK-PRODUCT-DEFINITION
- BR-PRODUCT-DEFINITION-AUTHORITY
verification:
- scenario: When an approved ProductShape definition is present, a maintainer can identify relevant approved artifacts from the architecture documentation through resolvable links or citations.
- scenario: When no approved product definition is present, architecture-documentation workflows remain available without product citations.
- scenario: Without ProductShape installed, architecture artifacts, citations, validation, impact and Explorer remain usable.
- scenario: A maintainer replaces corresponding local product definitions with reviewed product citations when opting into an accepted ProductShape model.
- scenario: An explicitly referenced unavailable product provider is diagnosed rather than silently verified.
uses-terms:
- TERM-APPROVED-PRODUCT-DEFINITION
---

## Requirement

When an approved ProductShape definition is present, ArcShape must resolve relevant product artifacts through a versioned optional integration and use their existing PDaC citation contract. Architecture remains the authority for how the system is structured and implemented; ProductShape remains the authority for product intent. Architecture summaries and views reference that intent instead of creating another editable definition. Product artifact resolution follows supported repository configuration rather than requiring a hardcoded model path.

Without ProductShape, all architecture capabilities remain available with explicitly owned local context. ArcShape recommends the integration but has no mandatory ProductShape runtime dependency or automatic installation. Converting local product context to product citations requires review of actual correspondence and preserves navigation where needed; matching names do not establish equivalence. Missing, stale, unsupported or unavailable product references remain distinguishable in validation, impact reports and Explorer.

Reviewed local-to-product correspondence applies to equivalent product meaning in any relevant local kind, not only local context-definition artifacts. Architecture-owned allocation or implementation detail remains separate; no automatic equivalence is inferred from names. The optional provider uses supported public versioned operations proved read-only, preserves original diagnostics and exposes missing capability honestly. Provider-backed read tests include ignored/generated paths; a clean Git status alone does not prove no writes. Missing product expansion cannot prevent native standalone operations.

## Rationale

Optional references give standalone adopters a full architecture workflow and integrated adopters one authoritative definition of product intent. This change enriches ArcShape without requiring a ProductShape schema extension or introducing a separate architecture methodology.
