---
id: UC-EXPLORE-ARCHITECTURE
type: use-case
title: Explore Architecture Artifacts and Relationships
status: active
primary-actor: ACT-ARCHITECTURE-READER
supporting-actors: []
bounded-context: BC-ARCHITECTURE-KNOWLEDGE
governed-by:
- BR-PRODUCT-DEFINITION-AUTHORITY
uses-terms:
- TERM-ARCHITECTURE-DOCUMENTATION
- TERM-ARCHITECTURE-ARTIFACT
---

## Goal

A reader can move from an architecture overview to relevant units, relationships, decisions and evidence.

## Trigger

A reader opens the generated Architecture Explorer.

## Preconditions

Architecture Markdown is available for a static build.

## Main Flow

1. Browse overview tiles grouped by meaningful architecture scope or kind.
2. Select a tile or graph node and inspect its metadata, narrative and relationships.
3. Highlight related nodes and edges by hover, keyboard focus or persistent selection.
4. Follow an explicit relationship or citation to its source, rationale or consumer.
5. Filter the visible scope and preserve a shareable location for the selected artifact.

## Alternative Flows

The reader can use an accessible list or text relation view instead of the graph. The existing narrative reader and diagram views remain available.

## Failure Conditions

Invalid source data prevents a misleading successful graph build; unavailable external targets and empty states are explained.

## Postconditions

The reader can identify the source and navigate meaningful relationships without editing another model; the static site remains usable without an ArcShape backend or runtime CDN.
