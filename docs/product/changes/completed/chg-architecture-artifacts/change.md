---
id: CHG-ARCHITECTURE-ARTIFACTS
type: product-change
title: Granular, traceable architecture artifacts and Architecture Explorer
status: applied
base-revision: 00937e2b7a1417c7c0140da48358bc6c1da50aa6
operations:
  add:
  - TERM-ARCHITECTURE-ARTIFACT
  - TERM-ARCHITECTURE-CITATION
  - UC-DEFINE-ARCHITECTURE-ARTIFACTS
  - UC-VALIDATE-ARCHITECTURE
  - UC-TRACE-ARCHITECTURE-CHANGES
  - UC-CITE-ARCHITECTURE
  - UC-UPGRADE-ARCHITECTURE
  - UC-EXPLORE-ARCHITECTURE
  - FR-ARCHITECTURE-ARTIFACTS
  - FR-ARCHITECTURE-GRAPH
  - FR-ARCHITECTURE-CONTEXT
  - FR-ARCHITECTURE-CITATIONS
  - FR-ARCHITECTURE-VALIDATION
  - FR-ARCHITECTURE-IMPACT
  - FR-ARCHITECTURE-UPGRADE
  - FR-ARCHITECTURE-EXPLORER
  - CON-STANDALONE-ARCHITECTURE
  - QR-ARCHITECTURE-QUERY-LATENCY
  modify:
  - BC-ARCHITECTURE-KNOWLEDGE
  - TERM-ARCHITECTURE-DOCUMENTATION
  - TERM-APPROVED-PRODUCT-DEFINITION
  - UC-LINK-PRODUCT-DEFINITION
  - UC-MAINTAIN-ARCHITECTURE-DOCS
  - FR-ARC42-DOCUMENTATION
  - FR-READER-VIEW
  - FR-CLI-COMMANDS
  - FR-PRODUCT-DEFINITION-LINKS
  - FR-ASSISTED-WORKFLOWS
  - FR-ADR-WORKFLOWS
  - QR-READER-COMPREHENSION
  remove: []
---

## Problem

ArcShape offers arc42 Markdown, assisted documentation, diagrams and a reader, but reusable architecture units do not yet have a complete shared contract for identity, templates, typed relationships, selective context, signed-content citations and review of change reach. Existing adopters need a controlled path into that model, and readers need a visual way to explore it. Optional product integration still leaves scope and authority transitions unclear.

## Intended Product Outcome

ArcShape supports independently useful Markdown architecture artifacts across arc42, related once and reused across views. Maintainers can discover metadata before loading narrative, cite reviewed content, validate consistency, assess declared change reach and upgrade existing adoptions safely. A static Architecture Explorer presents tiles, detail boxes and connected nodes with neon relationship highlights on hover, focus and selection. ArcShape works fully standalone; when an accepted ProductShape definition exists, product intent is cited there instead of duplicated locally.

## Rationale

The owner has already demonstrated the value of granular Markdown and frontmatter for selective AI context. The next step is to make the architecture units coherent and traceable. arc42 supplies the documentation coverage; useful CALM concepts distinguish elements, interfaces, connections, composition, runtime and deployment. Their expression belongs in ArcShape's existing Markdown workflow, without another authoring format or a separate ADaC standard. Content signatures expose drift but do not replace evidence review. Owner scope acceptance in this session explicitly excluded Safari/WebKit from the required support matrix and accepted the remaining proposal, including the human-comprehension publication policy. The corrected external review and source-grounded adjudication motivated explicit legacy completeness, stale-proposal protection and deterministic qualification inputs. The proposal reuses public PDaC digest bytes without making ProductShape a runtime dependency; visual exploration remains part of the existing static publication.

## Affected Product Areas

Architecture authoring and maintenance; arc42 templates; identity and typed relationships; selective context; citations and validation; change reach; adoption upgrades; optional product links; assisted workflows; static reader exploration; ADR navigation.

## Open Questions

None. The owner accepted the proposed scope and recommendations, excluding Safari. Required browser engines are Chromium and Firefox; Safari/WebKit qualification is outside this epic. The proposed human-comprehension gate for stable publication is accepted, with implementation closure assessed separately from actual reader results. The owner also requested end-to-end implementation through native OpenSpec cycles, Luna implementation agents and Sol PR review.

## Product Acceptance

- A standalone adopter can define, relate, cite, validate, explore and upgrade architecture without ProductShape.
- An integrated adopter cites accepted product artifacts and maintains a single authority for product intent.
- The same identified architecture units support structure, runtime, deployment and reader views.
- Context retrieval is selective and explains omissions; impact reports explain relation paths and scope.
- Content drift, invalid structure and unavailable checks are distinguishable; verification never silently refreshes citations.
- An existing adopter can inspect and recover from a proposed migration without losing authored content or ADR history.
- The Explorer provides tiles, details, relationship highlighting and accessible alternatives from the canonical Markdown.
- Existing narrative, supported diagrams and publication workflows remain usable during incremental adoption.

- Native warm queries and desktop interactions are evaluated against explicit workload/latency targets without stale-cache shortcuts; compact workflow entry guidance loads detailed references only on demand.

## Out of Scope

A separate ADaC standard, mandatory ProductShape adoption, CALM formats or runtime tooling, another canonical graph authoring source, hosted ArcShape services, automatic architectural decisions, content signatures as proof of approval, and changes to the accepted diagram-source contract. Implementation, release, approval and applying the proposed model are outside this Product Change.
