---
name: arc-adr
description: Prepare or maintain a reviewable architecture decision in ArcShape's canonical section 09 collection while preserving decision authority and history.
---

# ArcShape ADR workflow

1. Confirm who can decide. Evidence establishes behavior and constraints, not intent or acceptance. Leave new records Proposed unless the authorized maintainer confirms otherwise.
2. Read `docs/architecture/09-architecture-decisions/README.md` and query ADR metadata first (`arcshape artifacts list --format json --type architecture-decision --section 09`). Use `arcshape context --id <id> --purpose decision` for relevant decisions and ancestry. Open only relevant bodies: current constraints, affected choices, and records to supersede. Do not require every ADR body.
3. Determine the next unused numeric ID from both ADR filenames and the section 09 index, including legacy or untyped records and grouped directories. Typed artifact results do not reveal every filename collision. Inspect names and index entries without loading every body. Use the existing section conventions and default path `docs/architecture/09-architecture-decisions/ADR-NNNN-title.md`. Copy [`references/template.md`](references/template.md). Keep the section README as the arc42 section document and alphabetical index. Do not create `docs/adr/`.
4. Separate observations, supplied intent, assumptions and unresolved questions. Record alternatives, consequences and evidence. Preserve IDs, statuses and history; supersede a prior decision only after the replacement is accepted and the relationship is confirmed.
5. Add the record to the section 09 index with status/date. Keep supporting ADRs below section 09; they are not extra arc42 sections. Validate links and artifact metadata.
6. Present the diff, evidence, assumptions and open questions to the maintainer. Do not accept, reject or supersede by inference.

Load the [proposal and review guide](../arc-architecture/references/tasks/proposal-and-review.md) for graph context, impact and guarded virtual validation. Use the repository's existing status vocabulary; where none exists, `Proposed`, `Accepted`, `Rejected`, `Deprecated` and `Superseded by ADR-NNNN` are the defaults.
