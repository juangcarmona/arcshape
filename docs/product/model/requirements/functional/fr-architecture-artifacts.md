---
id: FR-ARCHITECTURE-ARTIFACTS
type: functional-requirement
title: Provide Granular Architecture Artifact Templates
status: active
derived-from:
- UC-DEFINE-ARCHITECTURE-ARTIFACTS
- CON-ARC42-FRAMEWORK
verification:
- scenario: A maintainer can define one block and reuse it across structure, runtime and deployment.
- scenario: A legacy narrative repository can adopt selected templates without converting all files.
- scenario: A reader can distinguish current architecture, a proposal and a superseded decision.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must provide selectively usable Markdown/frontmatter templates for stakeholders, constraints and conventions, solution approaches, participants and external systems, building blocks, interfaces, connections, runtime scenarios, deployment environments, infrastructure nodes, deployment assignments, crosscutting concepts, architecture decisions, quality scenarios, risks and technical debt, technical terms, and views selecting existing identities. These families support all twelve arc42 sections without requiring empty files or a file per heading. Common metadata supports identification, concise discovery, status and section placement. Relation fields express the family-specific semantics. Existing ADRs stay in section 09. Product requirements and domain terms are cited from ProductShape when present; standalone adopters can retain local context with explicit authority.


A citable local context-definition family supports necessary product premises when ProductShape is absent. It stays deliberately small; when accepted corresponding product meaning exists, cite that artifact instead of authoring an editable duplicate. Detailed templates and guidance are discoverable by concise metadata and loaded on demand, with no compulsory file per heading.

One leading-frontmatter Markdown file is one typed artifact and the whole-file citation unit. Additional headings and examples do not define more artifact identities. Required section membership must agree with the canonical containing section; narrative and navigation indexes remain usable without being mistaken for independently typed units. Existing declared ADR lifecycle is preserved by documented adapters; observation of implementation never accepts a proposed decision.

## Rationale

Useful units allow selective context loading and reusable definitions without fragmenting every paragraph or copying the same block into each view.
