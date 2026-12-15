---
pdac-scope: cited
---

# Design

## Context

See `proposal.md` for the qualification gap. F-CORE is one packaged, synthetic example graph. It already has 23 expected artifacts spanning 19 kinds, including `ADR-0001` in proposed state. The admitted artifact registry and schema allow `architecture-decision` artifacts to link through `supersedes`, with cycle detection. Typed supporting-file compatibility in the existing reader remains future work; this change validates fixture metadata and links through the admitted schema/graph APIs and does not claim reader or CLI compatibility for every type.
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

## Goals / Non-Goals

**Goals:**

- Let a future reader qualification fixture ask a concrete current-versus-proposed-versus-superseded decision question.
- Keep fixture identities and authored edges independently listed, so expected graph relationships do not come from the implementation under test.
- Provide ordinary Markdown navigation from the decision examples to the relevant interface, block, quality condition, and risk.

**Non-Goals:**

- Changing production architecture-reader, resolver, schema, or CLI behavior.
- Recording actual decision approval, production system state, implementation conformance, or human study results.
- Replacing or expanding the separate #135 F-PRODUCT integration acceptance. That executable product integration remains #135-owned and pending.

## Decisions

1. **Add two synthetic decisions and preserve the existing proposed one.** `ADR-0000` will be explicitly synthetic and superseded; `ADR-0002` will be explicitly synthetic and current, with `supersedes: [ADR-0000]`. `ADR-0001` remains proposed and does not participate in this chain. These statuses create distinct fixture cases while avoiding an invented claim that the proposed example was accepted.

2. **Use existing typed metadata and ordinary links.** The supersession relation uses the admitted `architecture-decision` schema. Body links connect the current decision to the reservation interface and block, and connect the quality/risk examples back to that decision. No new frontmatter fields or competing evidence carrier are introduced. Alternatives such as inferring a decision edge from prose or adding a local reader-only relation were rejected because they would not exercise the canonical relation schema.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

3. **Maintain a hand-authored expected manifest.** Add each new identity, artifact path, and authored edge directly to the F-CORE expected manifest; keep any edge examples explicitly representative rather than exhaustive. Tests will check the explicit statuses, link targets, the valid supersession edge, and rejection of an injected cycle. This gives independent expectations instead of deriving the oracle from parsed implementation output.

## Risks / Trade-offs

- **Synthetic statuses could be mistaken for real approval** → Label both new decision bodies as synthetic qualification fixtures and state they make no production or human-approval claim; leave `ADR-0001` proposed.
- **Fixture metadata could be read as proof of consumer support** → Validate against the admitted registry/schema and clarify that typed supporting-file reader/CLI compatibility remains future work.
- **An incomplete manifest update could hide a dropped original artifact** → Assert the original 23 identities are retained, the full manifest covers all 25 fixture files and all 19 kinds, and expected authored links resolve.

## Migration Plan

No migration or rollback is needed. The fixture and manifest are versioned together; reverting the change removes the two synthetic examples and their checks.
