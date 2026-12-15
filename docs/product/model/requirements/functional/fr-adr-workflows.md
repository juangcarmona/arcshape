---
id: FR-ADR-WORKFLOWS
type: functional-requirement
title: Create and Maintain Architecture Decision Records
status: active
derived-from:
- UC-CREATE-ADRS
verification:
- scenario: A maintainer can prepare a reviewable ADR proposal using decision context and repository evidence.
- scenario: A maintainer can update ADR documentation as decisions or system evidence change.
- scenario: A reader can find decisions relevant to an interface and distinguish superseded rationale from the current architecture.
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must help maintainers create and maintain ADRs that record architecture decisions and their rationale with the repository. A maintainer can review proposed changes before accepting them.

ADRs remain in the section 09 collection. They gain stable artifact identities and explicit links to affected elements, motivating constraints or scenarios and superseded decisions. Existing ADR history and recognizable file links survive incremental adoption. The current architecture explanation and the historical decision record remain distinct; not every architecture artifact is an ADR.

## Rationale

Architecture decisions explain why a system has its current shape and need to remain discoverable as the system evolves.
