# Architecture citation implementation tasks

<!-- pdac-scope: cited -->

## 1. Parser and public grammar

- [x] 1.1 Publish the native whole-artifact marker grammar and implement actual-comment parsing with exact source locations; verify independently authored live, malformed, fenced/indented/inline-code, escaped, nested and multi-comment fixtures with LF/CRLF/BOM cases.
- [x] 1.2 Implement strict attributes, qualified/local IDs and malformed versus unsupported classification; verify duplicate/unknown fields, unknown versions and hostile property names without throwing or changing PDaC parsing.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->

## 2. Admitted graph resolution and read-only verification

- [x] 2.1 Integrate #132 graph/source APIs from `388ec11881e5e252488d4fa2dabb0ffe214ccb24` and provenance-bound #133 snapshot/evidence helpers admitted at `0b7b286cb7fc5d9a287858fc31cc1c07e8942767`, without a private parallel resolver; verify configured non-architecture consumers, ignored/untracked and non-Git fixtures plus absent/stale in-memory cache behavior.
- [x] 2.2 Resolve each target and validate exact UTF-8 bytes before admitted sha256-v1 hashing; verify all six outcomes with independent pins, metadata/prose drift, move-preserved identity and literal BOM/line-ending/trailing-byte vectors, including invalid UTF-8 with a matching pure digest that cannot be current.
- [x] 2.3 Detect self and reachable cyclic content pins with source-located diagnostics while preserving legal relationship cycles; verify independent self/two-node/acyclic fixtures and ensure no source/consumer repinning or selective hash exclusions.
- [x] 2.4 Recheck actual selected bytes/inventory before success and retry the entire operation once on detected races; verify same-size/restored-timestamp edits, source movement and repeated changes return consistent results or SOURCE_CHANGED, with complete recursive before/after inventories unchanged.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## 3. Creation and CLI integration

- [x] 3.1 Implement stdout-only creation, readable escaped links and optional consumer-relative navigation with scoped path validation; verify invalid/missing targets emit no success pin and paths/titles with Markdown special characters cannot change marker/link structure.
- [x] 3.2 Add lazy citations create/verify CLI dispatch, strict flags, deterministic schema arcshape/citations-v1 text/JSON results, explicit empty coverage and exit 0/1/2 semantics; verify real spawned commands with standalone fixtures and no renderer/ProductShape imports.
- [x] 3.3 Add reusable public parser/verifier exports, preserve every existing package alias in one exports object and add a CLI changeset; execute actual packed APIs and commands without a ProductShape installation and document their reviewed-content-only meaning.

<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## 4. Integrated acceptance

- [x] 4.1 Complete the single owned F-CITATIONS source/consumer fixture and reuse the admitted #131 F-CORE root; map actual independent evidence to all seven A05 acceptance criteria, including stable-ID moves, stale navigation, read-only cycles and public digest conformance.
- [x] 4.2 Run appropriate complete package verification, strict native validation and authoritative OpenSpec citation verification; refresh affected product citation pins using public inspect/cite only and record actual source revisions, outputs and remaining platform/qualification limits.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

## Workflow follow-up

- Obtain Sol code review and address concrete findings with Luna before source admission.
- Sync only implemented specification deltas, preserving existing digest requirements; archive only after every tracked task is genuinely complete and current citations verify.
- Open a draft PR, complete required hosted checks and merge through the repository rules; do not infer publication or stable qualification from merge.
- Keep #134 and its AC checkboxes open until their actual integrated evidence is accepted. Final platform/browser/performance and real human-study qualification remain explicitly owned by #142/#143.
