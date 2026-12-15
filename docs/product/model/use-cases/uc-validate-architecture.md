---
id: UC-VALIDATE-ARCHITECTURE
type: use-case
title: Validate Architecture Knowledge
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

The maintainer can detect structural errors and citation drift with actionable diagnostics.

## Trigger

A maintainer or CI validates architecture documentation.

## Preconditions

Architecture files and any explicitly configured consumer roots can be read.

## Main Flow

1. Discover applicable documentation and its declared contract version.
2. Check artifact identities, metadata, relation rules and source locations.
3. Resolve configured architecture citations and optional product citations.
4. Report errors, warnings, unavailable checks and their locations in human or machine readable output.

## Alternative Flows

Legacy narrative uses compatible checks. ProductShape absence is normal when no product citations require it; explicit unresolved product citations receive a distinct diagnostic.

## Failure Conditions

Malformed artifacts, invalid references, unsupported required contracts, stale required citations or required unavailable checks prevent a successful strict validation.

## Postconditions

The caller receives a deterministic result describing what was checked, skipped, invalid or unavailable; no authored files are modified.
