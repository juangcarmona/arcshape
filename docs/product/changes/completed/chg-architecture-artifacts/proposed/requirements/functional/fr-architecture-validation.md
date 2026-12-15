---
id: FR-ARCHITECTURE-VALIDATION
type: functional-requirement
title: Extend Architecture Validation Across Artifacts and Citations
status: active
derived-from:
- UC-VALIDATE-ARCHITECTURE
verification:
- scenario: An unknown reference reports its source relation and target.
- scenario: Legacy section documentation remains valid under the documented compatibility mode.
- scenario: Strict validation fails when a required citation is stale or a required resolver is unavailable.
- scenario: A standalone repository without product citations validates without ProductShape.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must extend the existing validation entry point to check artifact contracts, duplicate identities, typed references, applicable relation constraints, source links and requested architecture or product citations. Diagnostics identify file, location, code, severity, evidence and a corrective action. Human and machine readable results must distinguish invalid knowledge, incomplete checking, unsupported versions, optional integration absence and strict policy failures. Compatibility validation remains usable for legacy narrative while strict artifact adoption is explicit. Validation is read only and must not interpret a valid graph or current digest as proof that the implementation matches the documentation.


The existing validator must also accept an explicit read-only proposed-architecture overlay and distinguish structural/citation consistency, source freshness and coverage from semantic design approval. Repeated removal selection never deletes files. Proposal validation must expose conflicts, unresolved references and stale required pins before a decision is accepted.

Validation must publish one exact check-by-mode-by-flag policy for structure, typed graph, links, architecture citations, product citations and coverage, including exit outcomes and unavailable checks. Any compatibility migration is explicit. A warning-compatible exit does not justify an unqualified verified-state label when citations are stale. Machine-readable stale-result migration is defined rather than inferred from subprocess exit zero.

Proposal validation checks expected bases for replacements/removals and absent targets for additions. A useful partial impact report does not turn an invalid or obsolete proposal into a successful verification. Filesystem-level read-only evidence includes hidden, ignored and untracked paths.

## Rationale

Adopters and automation need actionable consistency checks without false success or unnecessary adoption barriers.
