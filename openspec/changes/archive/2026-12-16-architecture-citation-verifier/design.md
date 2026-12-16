# Architecture citation design

<!-- pdac-scope: cited -->

## Context

See proposal.md for motivation and product impact. A01 supplies whole-artifact identity; the admitted A05 digest subpath is a pure byte function. Current `arcshape` dispatch imports renderer modules eagerly; new citation paths must move heavyweight command imports behind dispatch as needed without changing those commands. The existing `marked` dependency already distinguishes Markdown tokens and is sufficient for comment discovery. #132 supplies configured inventory, identity and actual-content freshness after its source admission.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Admitted graph source boundary

The graph, source-scope, inventory and `readScopedSource` APIs were admitted from #132 integration revision `388ec11881e5e252488d4fa2dabb0ffe214ccb24`. The shared #133 snapshot/evidence helper boundary was independently reviewed and admitted at `0b7b286cb7fc5d9a287858fc31cc1c07e8942767` (producer base `da4a5a6` plus provenance-binding correction): `verifyArchitectureGraphSnapshot` binds the returned graph to its source scope and rechecks inventory identity; `readRepositoryEvidence` uses the graph owner's contained descriptor reader. #134 uses these public authorities and does not implement a parallel graph, digest or freshness compiler. This records the narrow API admission, not completion of #133 query commands.

## Goals / Non-Goals

**Goals:** One owned parser/result API, deterministic CLI behavior, independently expected F-CITATIONS outcomes, source-location fidelity and explicit uncertainty.

**Non-Goals:** Subsection pins, writes/repinning, semantic approval, PKI, global citation requirements for every relation, product-provider implementation and impact/validation command ownership.

## Decisions

### Native marker and Markdown parsing

Canonical output is a readable Markdown link followed by its own-line comment using `arcshape:cite`, `id="IF-RESERVE"`, and `hash="sha256-v1:<64 lowercase hex>"`. Attribute values are double quoted. Accept whitespace and attribute order differences; require exactly one id and hash, reject duplicates/unknown attributes, invalid identity or missing fields as malformed. Accept local ArcShape IDs and explicit `arcshape:<ID>` IDs; native create emits the local ID. ProductShape retains its own PDaC comments; this parser does not claim them. A syntactically complete unknown hash algorithm/version is unsupported, while a broken hash value is malformed.

The marker grammar is `<!-- ws? arcshape:cite (ws attribute){2} ws? -->`, where `ws` is one or more whitespace characters and each attribute is `id ws? = ws? "value"` or `hash ws? = ws? "value"`. The two attributes may appear in either order. A local ID starts with an ASCII letter or digit and continues with ASCII letters, digits, `.`, `_` or `-`; the only accepted qualified form is `arcshape:` followed by that local ID. A versioned hash has the form `<lowercase-algorithm>-v<decimal-version>:<64 lowercase hex digits>`. `sha256-v1` is the only supported value in this slice. Other syntactically complete versioned hashes are `unsupported`; malformed quoting, identity, attributes or digest payloads are `malformed`.

The parser returns one record per live native comment with `sourcePath`, original-source `startOffset` and `endOffset`, one-based `line` and `column`, original `raw`, normalized `targetId` when valid, `hash` when syntactically valid, `status` (`valid`, `malformed` or `unsupported`) and diagnostic records. Offsets are zero-based JavaScript UTF-16 indices; line and column are one-based in the original source, and a leading BOM counts as one source unit. This is a text-location contract, not a byte offset. PDaC comments remain outside the native parser.

Walk actual HTML comment nodes, not textual substring matches: instrument only native-prefix comment candidates in memory, apply Marked's Markdown rendering, then accept only anchored sentinels in parse5 comment nodes. Fenced/indented code, inline code and escaped comments stay inert. Marker-looking text inside HTML tag attribute values and raw-text/RCDATA element content (including `script`, `style` and `textarea`) is not an HTML comment node and stays inert, including when those contexts cross Markdown token boundaries. Keep original-source offsets attached to each candidate through token mapping, including whitespace tokens and LF/CRLF/lone-CR boundaries. Enumerate each native comment with exact source offsets and line/column, including multiple comments in one HTML token and BOM cases. Reject an unterminated live native comment visibly. Do not execute consumer HTML. For navigation, instrument only each candidate created-link destination, render the full consumer through Marked, then accept the candidate only when parse5 finds an anchor carrying its exact sentinel. This preserves the surrounding Markdown context and prevents a duplicate destination elsewhere from validating the wrong link. Keep the candidate scan linear for the supported created-link form.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->

### CLI surface and reusable results

`arcshape citations create --id <id> [--consumer <repository-relative-path>] [--root <dir>] [--format text|json]` emits stdout only. With --consumer, calculate an escaped POSIX relative navigation path from that consumer; without it, emit a repository-relative path documented as such. Do not require the consumer to exist merely to create its future link, but validate its lexical/real-parent scope. Link titles and paths must be Markdown safe. Unknown/duplicate flags, invalid format and invalid identity are invocation errors.

`arcshape citations verify [--consumer <repository-relative-path>]... [--root <dir>] [--format text|json]` scans configured consumer Markdown by default, or the explicitly selected in-scope consumers. It does not interpret verification as a request to create files. Text is readable, JSON is schema `arcshape/citations-v1`, with deterministic citations, diagnostics, coverage and status counts. Exit 0 means successful requested work and no non-current required citations; exit 1 is verification/source failure; exit 2 is invalid invocation. An explicitly empty discovered consumer/citation set is reported as empty coverage, never proof that citations exist. Explicitly missing consumer files fail.

Each citation includes consumer path/line/column, normalized qualified target ID, expected pin, actual digest when available, target path when resolved, status and diagnostics. Navigation state is independent (`current`, `stale`, `missing` or `unavailable`), with stale-navigation warnings; a move can leave content current and navigation stale. Malformed/unsupported records preserve the raw marker and any safely parsed identity. JSON bulk verification is outside the interactive A04 envelope limit; it still excludes whole consumer/target bodies.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

### Resolution, encoding, cycles and concurrent changes

Resolve from one admitted fresh #132 graph/scope snapshot and read selected target bytes directly. Validate UTF-8 fatally before using the admitted whole-byte digest; retain original bytes including BOM for hashing. A valid marker with unknown target is missing; a scoped unreadable target, invalid encoding or unavailable graph/provider is unavailable with its explicit cause. Schema-invalid identified targets must never become current. Compare each consumer's own pin independently. Conservative whole-file drift stays stale even if only marker text changed.

Build a pinned-citation adjacency graph from live native pins of selected targets and their reachable target artifacts; visit each source once, detect strongly connected components/self edges, and preserve source locations. Cyclic pin edges receive malformed/PIN_CYCLE diagnostics; ordinary relationship cycles remain unrelated. Missing/unsupported edges retain their own status and cannot fabricate a cycle. Every discovered raw source participates in the final freshness check. Reuse shared raw content/inventory guards, retry the complete operation once on detected races, then fail SOURCE_CHANGED. Stat equality alone is insufficient; report known race limitations honestly.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

### Read-only integration and packaging

Use the admitted #132 graph/scope/source API and #133 provenance-bound snapshot/evidence helpers for configured roots, exclusions, safe path/inventory and actual-content freshness. Verification is permitted in dirty, ignored/untracked and non-Git fixtures. A stale/absent cache is rebuilt in memory or rejected explicitly; no cache, checkpoint, local ignore, temporary source file or automatic pin is authored. No private ProductShape imports, provider discovery, subprocesses or network calls are needed. Reusable parsing/verification exports are lazy and renderer-free; keep all existing package export aliases in one exports object. New public APIs receive real packed-consumer execution, not export-key inspection alone.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

### Fixture ownership and admission

Own F-CITATIONS here: consumers inside/outside architecture, malformed/unsupported/literal markers, independent pins, moved IDs, changed metadata/prose, BOM/line endings/Unicode, invalid UTF-8, unsafe paths, self/two-node pin cycles and a legal runtime cycle. Expected hashes are literal reviewed vectors or independently calculated file-byte expectations, never assertions against the same helper only. Reuse #131 F-CORE instead of cloning it. Resolver tasks begin only after actual #132 source admission; record the exact revision in evidence. No latency or OS qualification is inferred from unit tests.

The seven A05 acceptance cases are exercised by the owned tests: AC1 and AC5 use the frozen digest byte vectors plus `architecture-citation-verify.test.mjs` for independent whole-file pins over BOM, LF/CRLF/lone-CR, NFC/NFD and preserved trailing bytes; AC2 checks two independent pins after stable-ID movement and stale navigation; AC3 combines live/malformed/unsupported/literal parser fixtures with the six-state verifier fixture and source locations; AC4 snapshots recursive files around read-only verification and diagnoses self/mutual pin cycles while checking legal relationship edges; AC5 also includes a matching digest for invalid UTF-8, which remains unavailable; AC6 combines inert fenced/escaped parser examples with stale navigation after movement; AC7 combines the published digest vectors, invalid-UTF-8 rejection and a marker-only edit that leaves the consumer pin stale.

## Risks / Trade-offs

- Markdown token offsets can be lost in nested structures → location tests against authored CRLF/BOM/list/blockquote sources and multiple comments per token.
- Full consumer verification and reachable cycle analysis read more than a selected interactive query → report coverage and preserve read-only bulk semantics; do not weaken actual freshness for speed.
- A content pin can be mistaken for approval → command/docs name its drift purpose and never infer approval from status.

## Migration Plan

Additive CLI/API changes with a changeset. Existing PDaC markers and digest helpers remain unchanged. Upgrade/automatic source editing belongs to #138. Roll back by reverting the implementation; verification creates no persistent adopter state.
