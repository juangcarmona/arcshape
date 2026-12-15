---
id: FR-ARCHITECTURE-CONTEXT
type: functional-requirement
title: Select Architecture Context Before Loading Narrative
status: active
derived-from:
- UC-TRACE-ARCHITECTURE-CHANGES
verification:
- scenario: A deployment question selects the environment, assignments and referenced blocks without loading unrelated concepts.
- scenario: A bounded interface query retrieves relevant scenarios, decisions and risks with reasons.
- scenario: A constrained result reports omitted or truncated content explicitly.
- scenario: An unchanged fresh-index query meets the declared end-to-end latency workload, including process startup and source freshness.
- scenario: A same-size source edit or a concurrent change cannot return a stale or mixed-snapshot decision context.
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
- TERM-ARCHITECTURE-DOCUMENTATION
---

## Requirement

ArcShape must let humans and assistants discover artifacts from descriptive metadata, then explicitly retrieve selected bodies and bounded related context. Selection supports identity, kind, section, tags and typed relationships with explicit direction and depth. Results identify included and omitted artifacts, selection reasons, source provenance and any incomplete or truncated scope. A deterministic size bound must be enforceable without invoking an LLM; any token estimate declares its estimator. Metadata-first discovery must not require loading all narrative into the assistant context.


Interactive discovery and selected detail use a default total serialized UTF-8 budget of 16 KiB, explicit omissions and whole units; discovery returns at most 20 items by default and no bodies. Callers can request a different positive byte bound. A decision-purpose profile returns relevant current decisions, constraints, concepts, quality/risk and evidence with typed paths, without preloading the architecture or treating a bounded result as complete. Continuation is bound to the source snapshot.


Architecture-document freshness is distinct from implementation-evidence freshness. Optional reviewed source pins are checked only for selected evidence and never refreshed by rebuilding the index. Missing, changed or unverified required decision sources keep reviewComplete false; the assistant must retrieve the detail or state the remaining limitation before claiming design compatibility. No full source-code dependency graph or semantic approval oracle is implied.

Decision context exposes bounded unknown-applicability and unclassified-source coverage, including relevant legacy constraint, strategy, concept, decision, quality and risk narrative while distinguishing pure indexes. An empty relation set is not proof of non-applicability. Unknown applicability, relevant unclassified content and omitted/stale/unverified required evidence keep reviewComplete false; acknowledging the limitation is recorded separately and cannot clear that fact.

The item count is a ceiling subordinate to the serialized byte budget. Metadata discovery may expose relationship counts instead of unbounded neighbor lists. Large diagnostics paginate against the same snapshot. Lightweight query startup must avoid loading publication/browser dependencies unnecessarily; explicit compilation retains the parsing it needs.

## Rationale

Granularity and frontmatter already support selective reading in the owner's practice; the architecture workflow must make this useful without losing traceability or silently dropping relevant context.
