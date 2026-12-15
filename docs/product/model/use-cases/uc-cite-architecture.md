---
id: UC-CITE-ARCHITECTURE
type: use-case
title: Cite Reviewed Architecture Content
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

A maintainer can reference architecture knowledge from another document and detect when its reviewed content changes.

## Trigger

A specification, implementation plan, ADR or other document depends on an architecture definition.

## Preconditions

The target architecture artifact can be resolved.

## Main Flow

1. Select the target by stable identity.
2. Create an explicit citation with its supported content signature.
3. Place the citation in a configured consumer document.
4. Verify the citation and inspect the target and any drift before accepting a new signature.

## Alternative Flows

Ordinary links remain possible without a review pin. A target move preserves identity resolution. Product artifacts use their existing ProductShape citation mechanism when available.

## Failure Conditions

Missing targets, changed content, unsupported formats and unavailable resolvers are reported distinctly.

## Postconditions

The consumer can navigate to the cited architecture and determine whether the content it reviewed is still current; verification never silently refreshes a signature.
