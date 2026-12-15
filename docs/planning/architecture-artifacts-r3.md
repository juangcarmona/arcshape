# Architecture artifacts: R3 refinement and product review

ArcShape's proposed artifact workflow makes architecture selectively discoverable, related and reviewable from canonical Markdown. It remains fully standalone. ProductShape adds optional references to accepted product intent; CALM contributes selected concepts, with no new authoring language, runtime requirement or ADaC methodology.

This document records the refinement of [epic #129](https://github.com/juangcarmona/arcshape/issues/129) and its fifteen children after the [corrected external review](https://github.com/juangcarmona/arcshape/issues/129#issuecomment-7732988898). Product intent is recorded in [CHG-ARCHITECTURE-ARTIFACTS](../product/changes/completed/chg-architecture-artifacts/change.md): eighteen additions, twelve modifications, no removals. The owner accepted the scope except Safari/WebKit. The approved change was applied through ProductShape on this working branch: the model has 55 artifacts, with merge acceptance still distinct from apply.

## Surviving findings and concrete resolutions

| Review concern | R3 proposed resolution | Responsible issues |
| --- | --- | --- |
| Legacy architecture can yield an apparently complete empty decision query. | Bounded unknown-applicability and unclassified-source coverage, including quality/risk; acknowledgement cannot turn incomplete review into complete review. | #130, #133, #76, #142 |
| An old proposal can replace newer current content without a Git conflict. | Expected-base digest for replacement and removal; absent-target guard for additions; explicit incorporation revalidation. | #132, #134, #136, #137 |
| Performance fixtures have consumers without a producer. | Seeded generator and expected manifests in #142's early `A14-PERF-SEED` slice. | #130, #142 and measurement consumers |
| Required browser support is undefined. | Proposed recorded Chromium/Firefox engine and output-mode matrix, accepted by the owner with Safari excluded. Safari/WebKit are outside required support. | #139, #140, #142, #143 |
| Human evidence accidentally blocks an implementation task despite a separate-assessment claim. | #140 prepares the protocol and implements behavior; #142 records actual study results; proposed stable-release gate is reviewed as Q2. | #140, #142, #143 |
| Template acceptance depends on an unnamed assistant. | Deterministic metadata-routing manifest with selected/omitted paths and bytes; actual LLM trials are separate evidence. | #131, #76 |

Other reconciled details include one typed file per artifact, required section membership, explicit descendant interface implementation, shared output inventory/exclusions, public provider operations proved read-only, exact validation flag/status migration, scoped desktop shortcuts/history, deterministic publication and dirty/untracked/non-Git recovery. Recovery cannot rely solely on committed Git content.

The proposed `sha256-v1` architecture digest reuses the public PDaC byte rule: normalize CRLF/lone CR to LF, preserve other bytes including BOM, then SHA-256. Architecture keeps its own marker namespace; PDaC behavior is unchanged. Invalid target UTF-8 is separately diagnosed. This amends the previously unimplemented R2 proposal before fixing conformance vectors. Ordinary typed cycles and reviewed citation cycles have separate validation rules.

## Owner scope acceptance

- **Q1 — Required support matrix, accepted excluding Safari.** Required automatic engines: Chromium, Firefox, WebKit, with exact versions recorded. Exercise interactive folder output from offline local files and non-root static hosting; exercise single-file reader/list/detail readability from files and static hosting. Safari/WebKit are outside required support. No support row is claimed tested by this proposal.
- **Q2 — Stable-release comprehension gate, accepted.** Policy: implementation/protocol readiness can close independently of recruitment. Stable release eligibility requires the accepted three-technical/three-non-technical, five-task protocol to pass, or an explicit accepted product-policy revision changing the gate. Human results and automatic qualification remain distinct. Unrun/failed evidence is visible.

The owner accepted the proposal in this session, excluding Safari; the approved required engines are Chromium and Firefox. The six-reader protocol provides a practical quality check, not population-wide statistical proof. Keep study notes local and non-identifying; do not record sessions or send participant data to AI services.

The Explorer scope remains full interaction in folder output and readable artifact/list/detail navigation in self-contained HTML. The desktop workspace replaces the reader rail while active, with a 240px rail, flexible graph and 360px detail at 1440×900 and 1920×1080. Tiles, neon hover/focus, persistent touch/keyboard selection, source links and explicit hidden graph counts remain required. No extra desktop application or mandatory shared ProductShape UI package is introduced.

## Precedence and readiness

Accepted product and architecture authorities retain precedence in their respective subjects. The proposed Product Change and issue bodies cannot approve themselves. Corrected review comments supersede their earlier assessment within that review, while incorporated R3 issue bodies define the proposed delivery contract. No signature, graph validity, lifecycle label or passing command establishes human approval.

R1–R8 assess the proposed specification. The fixture producer and reproducible criteria repair R4/R6; consumers name actual contract/fixture slices. R4 does not require every fixture already implemented. The approved/applied Product Change supplies product authority on this branch under R9; merge acceptance remains distinct. R10 records available accepted input revisions before each slice starts and remains pending for undispatched dependent slices. All feature acceptance assertions remain unrun.

1. Admit #130's registry contract against valid product authority.
2. Prepare #131 templates/F-CORE, #134 `A05-DIGEST-CONTRACT`, #142 `A14-PERF-SEED`, and #143 guide/rollout draft by their named scopes.
3. #132 compiles the graph/index; its proposal guards consume the early digest contract, not the completed citation verifier. Measurements consume the early seed, not final qualification.
4. #133 queries, #134 verifier and #139 pipeline consume reviewed graph/resolver/state slices; #135 supplies optional product integration.
5. #136 validation, #137 impact and #140 desktop behavior proceed with their required inputs, followed by #138 upgrade, #76 guidance and #141 compatibility.
6. #142 qualifies the exact packed candidate and records human evidence; #143 verifies guide replay and release eligibility. Publication and real-adopter acceptance are separate actions.

One canonical performance harness and a named environment must meet the specified resources. A mutable runner label, a smoke run, indicative reviewer measurements or an in-process lookup cannot substitute for binding end-to-end results. Keep S/L targets and add ordinary-size/first-query-after-edit observations without weakening them.

The current publishing workflow's `pre.json` mode freezes publication; it is not a working prerelease publisher. Before exposing incomplete public surfaces, #143 defines eligibility and isolation under the existing publication approvals. This proposal does not add a publishing channel or deploy a site.

## Verification actually performed

- Independently read all sixteen issue/comment pairs: one corrected comment each, matching local reviewer output, unchanged R2 bodies at the start of refinement, fifteen native child links.
- Adjudicated RV01–RV58 with selected source checks of dispatcher, loader, provider, reader CSP, publish workflow and pinned ProductShape public operations.
- Reproduced the narrow stale-proposal copy failure in a disposable Git repository: an old separately named proposal overwrote newer content as a normal unstaged modification, with no merge-conflict paths.
- Structurally validated the approved overlay and the applied 55-artifact working model with ProductShape 0.26.0: zero errors and zero warnings. This validates structure, not product approval or semantic completeness.

No feature implementation, new CLI behavior, browser qualification, latency target, human comprehension result, migration execution or publication is asserted by these checks. The original dirty checkout remains untouched. Canonical product files on this working branch changed only through the approved ProductShape apply; architecture implementation has not started in this commit.

## Product operation ownership

Each operation below has one child responsible for keeping its proposed intent and acceptance coherent. Other children may implement or qualify related behavior. #142 owns integrated qualification; #143 owns guide replay and rollout readiness.

| Operation |Product artifact | Owning child |
| --- | --- | --- |
| add | `TERM-ARCHITECTURE-ARTIFACT` | [#130](https://github.com/juangcarmona/arcshape/issues/130) |
| add | `TERM-ARCHITECTURE-CITATION` | [#134](https://github.com/juangcarmona/arcshape/issues/134) |
| add | `UC-DEFINE-ARCHITECTURE-ARTIFACTS` | [#131](https://github.com/juangcarmona/arcshape/issues/131) |
| add | `UC-VALIDATE-ARCHITECTURE` | [#136](https://github.com/juangcarmona/arcshape/issues/136) |
| add | `UC-TRACE-ARCHITECTURE-CHANGES` | [#137](https://github.com/juangcarmona/arcshape/issues/137) |
| add | `UC-CITE-ARCHITECTURE` | [#134](https://github.com/juangcarmona/arcshape/issues/134) |
| add | `UC-UPGRADE-ARCHITECTURE` | [#138](https://github.com/juangcarmona/arcshape/issues/138) |
| add | `UC-EXPLORE-ARCHITECTURE` | [#140](https://github.com/juangcarmona/arcshape/issues/140) |
| add | `FR-ARCHITECTURE-ARTIFACTS` | [#130](https://github.com/juangcarmona/arcshape/issues/130) |
| add | `FR-ARCHITECTURE-GRAPH` | [#132](https://github.com/juangcarmona/arcshape/issues/132) |
| add | `FR-ARCHITECTURE-CONTEXT` | [#133](https://github.com/juangcarmona/arcshape/issues/133) |
| add | `FR-ARCHITECTURE-CITATIONS` | [#134](https://github.com/juangcarmona/arcshape/issues/134) |
| add | `FR-ARCHITECTURE-VALIDATION` | [#136](https://github.com/juangcarmona/arcshape/issues/136) |
| add | `FR-ARCHITECTURE-IMPACT` | [#137](https://github.com/juangcarmona/arcshape/issues/137) |
| add | `FR-ARCHITECTURE-UPGRADE` | [#138](https://github.com/juangcarmona/arcshape/issues/138) |
| add | `FR-ARCHITECTURE-EXPLORER` | [#140](https://github.com/juangcarmona/arcshape/issues/140) |
| add | `CON-STANDALONE-ARCHITECTURE` | [#130](https://github.com/juangcarmona/arcshape/issues/130) |
| add | `QR-ARCHITECTURE-QUERY-LATENCY` | [#142](https://github.com/juangcarmona/arcshape/issues/142) |
| modify | `BC-ARCHITECTURE-KNOWLEDGE` | [#130](https://github.com/juangcarmona/arcshape/issues/130) |
| modify | `TERM-ARCHITECTURE-DOCUMENTATION` | [#130](https://github.com/juangcarmona/arcshape/issues/130) |
| modify | `TERM-APPROVED-PRODUCT-DEFINITION` | [#135](https://github.com/juangcarmona/arcshape/issues/135) |
| modify | `UC-LINK-PRODUCT-DEFINITION` | [#135](https://github.com/juangcarmona/arcshape/issues/135) |
| modify | `UC-MAINTAIN-ARCHITECTURE-DOCS` | [#76](https://github.com/juangcarmona/arcshape/issues/76) |
| modify | `FR-ARC42-DOCUMENTATION` | [#131](https://github.com/juangcarmona/arcshape/issues/131) |
| modify | `FR-READER-VIEW` | [#139](https://github.com/juangcarmona/arcshape/issues/139) |
| modify | `FR-CLI-COMMANDS` | [#133](https://github.com/juangcarmona/arcshape/issues/133) |
| modify | `FR-PRODUCT-DEFINITION-LINKS` | [#135](https://github.com/juangcarmona/arcshape/issues/135) |
| modify | `FR-ASSISTED-WORKFLOWS` | [#76](https://github.com/juangcarmona/arcshape/issues/76) |
| modify | `FR-ADR-WORKFLOWS` | [#76](https://github.com/juangcarmona/arcshape/issues/76) |
| modify | `QR-READER-COMPREHENSION` | [#140](https://github.com/juangcarmona/arcshape/issues/140) |

Existing-code verification: `GITHUB_ACTIONS=true npm run verify` passed (204 tests), using the repository's existing CI browser launch options because the local host cannot launch sandboxed Chromium. This verifies the pre-implementation code baseline, not the new feature acceptance. The initial local-sandbox attempt failed for that host restriction. Applying the product change reports 97 stale existing OpenSpec citations; their review and refresh is an explicit delivery task, not hidden by this record.
