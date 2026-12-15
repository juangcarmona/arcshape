---
id: FR-ARCHITECTURE-IMPACT
type: functional-requirement
title: Explain Architecture Change Reach and Consumer Drift
status: active
derived-from:
- UC-TRACE-ARCHITECTURE-CHANGES
- UC-CITE-ARCHITECTURE
verification:
- scenario: Changing an interface reveals linked runtime scenarios, concepts, decisions, quality scenarios, risks and cited consumers with relation paths.
- scenario: Removing a cited artifact still reports its prior dependants.
- scenario: A changed deployment assignment does not imply a logical composition change.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must identify and explain candidates for review through declared architecture relationships and citations. Queries expose roots, direction, relation filters, depth and graph scope. Revision comparison must include added, modified, moved and removed artifacts and relationships; removed targets retain incoming references from the prior state. When an approved product definition is available, the report can include linked product artifacts using the optional provider contract. Reports distinguish structural reach, digest drift and human assessment of semantic impact. Missing history, unresolved providers or uncovered consumer roots are visible limitations.


An explicit uncommitted proposal overlay and removal selection can be compared with the current graph before a decision is taken. Before-state dependants survive deletion analysis; results expose coverage, traversal limits and current versus proposed source provenance.

Reports distinguish typed-versus-untyped architecture coverage from consumer coverage and bounded traversal omissions. Untyped content is an explicit limitation, not an empty dependency set. Historical comparison uses that revision's configuration with a documented supported contract adapter; missing objects or unsupported versions are unavailable without changing the worktree or executing arbitrary historical tooling.

Proposal replacement/removal must match expected base content; new identities must remain absent. A stale base produces an explicit non-successful comparison. Before manually incorporating a reviewed proposal, the maintainer revalidates the guarded base and deliberately reviews proposal-only metadata and lifecycle, preserving newer current changes. No automatic promotion workflow is required.

## Rationale

An engineer can assess changes across product intent, architecture and dependent work only if review candidates and their evidential limits are explicit.
