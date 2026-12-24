# Epic: traceable Markdown architecture artifacts, safe upgrades and Architecture Explorer

**Refinement R2 — 2026-12-15.** [Precedence](#precedence-and-conflict-resolution) and [general DoR](#general-definition-of-ready) below apply to every child. Specification review passes R1–R8; product and wave admission R9–R10 remain pending.

## Outcome

Evolve ArcShape into a coherent, granular and traceable architecture workflow using its existing Markdown/frontmatter foundation. Architecture artifacts have stable identities, useful templates, typed relationships, selective context, citations with content signatures, explainable impact and a visual Architecture Explorer. Existing adopters get a safe upgrade path.

The requested Explorer uses overview tiles, detail boxes and graph nodes, with neon relationship highlights on hover, focus and selection. Its data is derived from the same Markdown as CLI validation and impact; it is not another model to maintain.

**ArcShape works standalone.** It recommends ProductShape but never requires or auto-installs it. When an accepted ProductShape definition exists, architecture references its product artifacts through the existing PDaC citation contract instead of duplicating product definitions. Without it, necessary local context has explicit ownership. Opting into product references requires reviewed correspondence, not name matching.

## Verified starting point

Target repository: `juangcarmona/arcshape`, numeric repository ID `1421716074`. Planning baseline: `00937e2b7a1417c7c0140da48358bc6c1da50aa6` on `main`; CLI package declares `0.4.0`, repository product tool declares ProductShape `0.26.0`. These are planning provenance, not a future release promise.

- [`arcshape validate` already exists](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/validate.mjs): extend it; do not build a competing validator.
- [Current CLI commands](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/arcshape.mjs) cover onboarding, agents, sessions, validation, site and sync; no dedicated adoption-upgrade/artifact-graph/citation-authoring commands exist at this baseline.
- [CLI runtime dependencies](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/package.json) do not require ProductShape. Preserve that independence; the repository's development tooling is a separate concern.
- [The current product citation adapter](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/bin/product-citations.mjs) assumes `docs/product/model`; enrich it through an optional public provider contract.
- [Existing section loading](https://github.com/juangcarmona/arcshape/blob/00937e2b7a1417c7c0140da48358bc6c1da50aa6/packages/cli/src/arc42-site/loadDocs.mjs), Markdown reader, accepted native/Mermaid diagram modes and ADR section 09 remain compatibility inputs.

## Scope and artifact tree

arc42 supplies editorial coverage. Useful CALM distinctions inform identity, endpoints, composition and deployment; no CALM formats, runtime, CLI or extra authoring language are introduced. This is an ArcShape improvement, not a separate ADaC standard.

```text
docs/architecture/
  README.md
  01-introduction-and-goals/     stakeholders; views citing product intent/quality goals
  02-constraints/                constraints and conventions
  03-context-and-scope/          context views; participants and external systems
  04-solution-strategy/          solution approaches referencing decisions/concepts
  05-building-block-view/        blocks; interfaces; connections; decomposition views
  06-runtime-view/               scenarios reusing interfaces/connections
  07-deployment-view/            environments; infrastructure; software assignments
  08-crosscutting-concepts/      mechanisms with explicit applicability
  09-architecture-decisions/     existing ADR collection with typed relationships
  10-quality-requirements/       quality views and measurable scenarios
  11-risks-and-technical-debt/    individually related risks and debt
  12-glossary/                   technical terms or references to product domain terms
```

This is a menu of useful extraction points, not a requirement to populate every folder or create one file per heading. Legacy section README metadata and untyped narrative remain supported during incremental adoption. IDs do not encode folder location, C4 level or whether a block is shown as a black or white box.

Common metadata covers ID, kind, title, concise summary, section, tags and lifecycle. Family-specific templates define responsibilities, boundaries, guarantees, failure conditions, evidence and useful typed references. Current, proposed and superseded knowledge remain distinguishable. Source attribution and licenses for adapted guidance must be preserved.

## One graph, authored once

| Authored relation | Meaning |
| --- | --- |
| block `part-of` block | Logical composition, independent of folders and deployment |
| interface `owner` block | The block exposing the contract; inverse lists are derived |
| connection source/destination and interfaces | Identified interaction endpoints |
| runtime scenario uses interfaces or connection steps | Behavior reusing existing topology |
| deployment software/target/environment | Software assignment to infrastructure in a specific environment |
| concept applies-to | Shared implementation rule and its scope |
| ADR decides-for/motivated-by/supersedes | Rationale, motivation and decision history |
| quality scenario concerns/uses-scenario | Conditions and evaluation of relevant elements |
| risk affects | Exposure and review relevance |
| view includes | Selection of existing identities, never another definition |

The graph is compiled from Markdown/frontmatter; generated JSON is interchange/build output only. Inverse relations and view memberships that can be derived are not maintained twice. Composition cycles are invalid; legitimate runtime cycles are representable. Graph reach identifies review candidates, not proven semantic impact.

## Citation and authority contract

Architecture citations carry a stable target identity and a versioned reproducible content signature. Whole artifacts are the first review unit. The contract specifies parsing, normalization, hash algorithm and compatibility with fixtures. Architecture gets its own explicit namespace; `pdac:cite` is not repurposed.

Content signatures detect drift, not authorship, approval or truth. Current, stale, missing, malformed, unsupported and unavailable checks are distinct. Verification is read only and never refreshes a pin. Explicit product references use their existing ProductShape contract and truthful provider status; ProductShape absence with no product references is normal. Switching from local context to product authority is reviewed and preserves navigation rather than creating duplicate definitions.

## Target command surface

The command family below is the intended public surface. Assigned contract owners finalize option/result details before dependent implementation and publish exact help before release; these new commands are not claimed to exist today.

```bash
arcshape upgrade --dry-run              # new: inspect an adopter and propose a migration
arcshape upgrade --apply <plan-file>    # new: explicit, guarded plan application
arcshape validate                      # existing: extend for artifacts, graph and citations
arcshape index                         # new: explicitly build/refresh disposable derived index
arcshape index --check                 # new: read-only freshness check
arcshape context --id <id> --purpose decision
arcshape validate --proposal <directory> [--remove <id>]
arcshape impact --id <id> --proposal <directory>
arcshape upgrade --rollback <plan-file>
arcshape artifacts list                # new: metadata-first discovery
arcshape artifacts show <id>            # new: selected artifact inspection
arcshape graph --format json            # new: generated graph output
arcshape context --id <id>              # new: bounded, explained context selection
arcshape citations create <id>          # new: explicit review pin generation
arcshape citations verify              # new: read-only drift checks
arcshape impact --id <id>               # new: declared change reach
```

Package updates, `arcshape agents update` and adoption migration are separate operations. Upgrade dry-run does not write repository files; apply checks plan preconditions, preserves authored changes/ADR history/links, supports incremental adoption and recovery/resume, and is idempotent. Semantic extraction and equivalence to product artifacts remain reviewable assistant proposals rather than deterministic invention.

## Precedence and conflict resolution

This section and the General Definition of Ready apply to every child in this epic. Refinement revision: **R2 — 2026-12-15**. A child specializes its deliverable and cannot relax these inherited constraints.

1. **Explicit owner instructions prevail**, including permanent prohibitions and the latest explicit scope decisions. No issue, skill or comment may restore retired agent-toolkit content.
2. **Accepted repository authorities govern their subject:** docs/product/model records accepted product intent; docs/architecture and section 09 ADRs record accepted architecture and decisions. Product Changes and temporary design documents are proposals until accepted through the repository process. A change issue can propose revising them but does not silently supersede them.
3. **This epic governs shared scope, invariants, ownership boundaries, precedence and DoR for its children.** It does not approve the draft product overlay or replace canonical product/architecture documents. Within this plan, its cross-cutting guarantees prevail over contrary child text.
4. **A child governs its narrower deliverable and verifiable detail** where consistent with the above. Its more specific detail may refine the epic, but cannot make ProductShape mandatory, duplicate definitions, add another canonical model or waive validation/migration guarantees. Within its subject, the accepted versioned output from the assigned contract producer is consumed by downstream tasks; a downstream implementation cannot invent a competing contract.
5. **Design notes, comments, prototypes, generated views and implementation are subordinate.** A newer timestamp or a checked box alone does not override accepted authority or this epic.

When a conflict is found, record the conflicting statements and affected issues, stop only the affected implementation slice, and update the relevant accepted authority/epic plus every affected child through explicit review. Continue independent work. Do not resolve a product-scope conflict by hiding an exception in a child, treating a draft as accepted, or weakening a test until green.

### Inherited invariants

- **I1 — Standalone:** all architecture capabilities work without ProductShape in runtime dependencies or auto-installation.
- **I2 — Authority:** when accepted ProductShape artifacts exist, cite their product definitions; keep local implementation detail in architecture. Local-to-product correspondence is reviewed, never inferred from names. Without ProductShape, explicit local context is supported.
- **I3 — One source:** Markdown/frontmatter is canonical for architecture; one identity and one authored owner per relation. Generated graph/Explorer data is derived. Editorial hierarchy, composition, runtime and deployment remain distinct.
- **I4 — Useful granularity:** select metadata before bodies, bounded by explicit query scope. No compulsory file per heading or twelve populated sections; legacy and typed documents coexist.
- **I5 — Honest citations:** architecture has an explicit native citation contract; PDaC remains unchanged. Signatures detect content drift, not approval/correctness. No silent refresh or unavailable-as-verified outcome.
- **I6 — Safe adoption:** package/capability updates are separate from adoption migration. Dry-run is read only; apply is explicit, preconditioned, conflict-safe, resumable/recoverable and idempotent while preserving authored content, ADRs and navigation.
- **I7 — Reader:** the Explorer uses the same graph, offers tiles/details/neon relations with keyboard/touch alternatives, and requires no runtime ArcShape server/CDN. Full graph interaction belongs to the folder site; self-contained output retains a useful readable fallback.
- **I8 — Technology boundary:** arc42/CALM inform the model; no CALM implementation/language, separate ADaC standard, mandatory external toolkit, unrelated diagram-source replacement or hidden product-schema extension.

## Settled analysis decisions — R2

These decisions close the analysis choices previously delegated to unspecified future design. They are the proposed implementation baseline for this epic, still subject to the existing product-admission gate. A task materializes and tests its assigned contract; it does not silently reopen the choices below. Evidence requiring a change follows the precedence/conflict protocol. No performance result or human approval is claimed here.

### Minimal authoring and authority

- Architecture stays Markdown/frontmatter. Required artifact metadata is id, type, title, summary, arc42-section and status. Summary is plain discovery text, at most 240 Unicode code points; tags are optional. No universal file-per-heading rule. Evidence/source links stay local to the useful artifact; an ADR records rationale rather than replacing the running-system description.
- Initial artifact states are draft, proposed, current, superseded and retired. Current means the maintainer's declared current architecture, not proof of runtime conformance. Active product lifecycle alone never proves product approval. Proposal overlays are excluded from default current queries/publication.
- Optional evidence entries use path plus an optional reviewed raw-byte sha256 digest. A path without a reviewed pin is unverified evidence. For selected decision sources, compare local pins on demand and expose current-by-pin/changed/missing/unverified/unavailable; index rebuilding never refreshes reviewed evidence pins. Architecture snapshot freshness and implementation-evidence freshness are separate checks. No full code index or inferred source-code dependency graph is introduced.
- Initial kinds/prefixes: context-definition/CTX, architecture-view/VIEW, stakeholder/SH, constraint/CON, solution-approach/STR, participant/PART, building-block/BLK, interface/IF, connection/LINK, runtime-scenario/RUN, deployment-environment/ENV, infrastructure-node/INF, deployment/DEP, crosscutting-concept/CPT, architecture-decision/ADR, quality-scenario/QA, risk/RISK, technical-debt/DEBT and technical-term/TERM. Prefixes are creation guidance, not a reason to rename a valid existing ADR ID. IDs remain stable; local uniqueness is enforced inside the architecture provider. Full references distinguish arcshape:<id> and productshape:<id>.
- **Local context is citable without ProductShape.** context-definition is one small family, categorized purpose/capability/quality-goal/domain-term/actor, for useful local premises. It is not a second full product taxonomy. With accepted ProductShape meaning available, cite that artifact directly rather than authoring a second definition. Existing local context requires a reviewed binding; unmapped meaning is reported for review, not silently equated, copied or erased. Technical-only terms remain architecture-owned.
- Optional configuration is .arcshape/config.yaml, schema arcshape/v1, with architecture-roots, consumer-roots, exclusions and product-provider opt-in. Defaults are docs/architecture for architecture and docs plus openspec for consumer discovery, absent roots allowed; exclude generated/cache/template examples and unselected architecture proposals. This uses existing YAML, not another language. Legacy section README headers stay compatible; typed supporting arc42-section is membership, never another section declaration. Guidance coverage does not require twelve populated sections.

Initial relation shapes are fixed, rather than alternative competing graphs: block part-of points to a block; infrastructure part-of points to infrastructure. Interface owner is one block/participant/infrastructure node. A connection has source/destination objects with element and optional interface; an endpoint interface must belong to that element. Runtime uses either uses-interfaces or ordered steps whose relationship references an existing connection, with direction source-to-destination (default) or destination-to-source, never two authored topology lists. Deployment has one software block, target infrastructure node and environment. Views have includes; concepts/constraints have applies-to; ADRs have decides-for/motivated-by/supersedes; quality has concerns/uses-scenario; risks/debt have affects. Lists contain qualified IDs or local IDs (default architecture resolver). Explicit applies-to: ["*"] denotes global applicability, cannot mix with IDs, and is evaluated at query time without materializing an all-to-all graph. Missing applicability is unknown, never proof of non-applicability. Supersession/composition self-links and cycles fail; legitimate call cycles remain allowed. Existing legacy ADR status accepted maps to effective current only within the documented legacy adapter, preserving authored text until an explicitly selected migration.

### One derived index; fast and fresh queries

- #132 owns arcshape index and index --check. It builds a versioned disposable .arcshape/cache/index-v1.json, ignored by Git and publication. Cache contains discovery metadata, qualified IDs, typed/reverse relations, citations, source fingerprints and body locations; no second editable architecture model or stored full narrative corpus. No database service, daemon, vector store, MCP prerequisite or embedding service.
- #133 reuses that index for artifacts list/show, graph and context. A snapshot fingerprint binds configured source inventory, normalized scope, source content hashes and contract/compiler versions. Neither mtime/size alone nor a Git commit alone establishes freshness: dirty files, same-size changes and restored timestamps are covered. Check queried/returned source bytes against the fingerprint; detect concurrent changes, retry once, then return SOURCE_CHANGED rather than mixing revisions.
- Queries/validation/upgrade dry-run never write repository state. A missing/stale/corrupt cache triggers a correct in-memory rebuild or an explicit failure, never stale-as-current. Only explicit index refresh writes lookup cache; upgrade apply writes its declared managed/checkpoint outputs, and existing explicit site/export commands retain their stated output behavior. Query reports expose hit/miss/stale, snapshot, scope and omissions. Cache loss must not lose knowledge. Static Explorer data is an explicitly labelled build snapshot, not a live check of a later worktree.
- Interactive discovery defaults to 20 results and a **16 KiB total serialized UTF-8 output budget** (envelope included). Bodies are absent from discovery. Context/show have the same default budget; --max-bytes explicitly requests another bound of at least 1 KiB. Include whole selected units, deterministic ordering, omission descriptors and snapshot-bound continuation; never emit invalid/truncated JSON or silently cut a contract sentence. Bounded omission descriptors expose counts/reasons/continuation rather than requiring thousands of omitted IDs in one response. If essential result data cannot fit, return a compact BUDGET_TOO_SMALL result with the required minimum. Metadata --search is case-insensitive substring matching of title/summary/tags, with qualified-ID ordering and no implied semantic/full-body search. Bulk graph/validation/export output is explicitly requested and outside that interactive default.
- CLI and in-process results share the same graph/query implementation. No LLM-specific tokenizer/provider is required. Any optional token estimate is labelled; byte size is the enforceable bound. No claim that all questions are answerable within one budget or that truncated context is complete.

### Decision-before-change journey

1. Use artifacts list to discover metadata and context --id <id> --purpose decision to request relevant current ADRs, constraints, concepts, quality/risk and evidence references. A named deterministic decision profile follows typed incoming applicability/decision edges and ancestry of the selected unit; it does not traverse unrelated views into the whole graph. Depth and omissions remain explicit. Proposed/superseded decisions are shown separately when requested.
2. Read selected bodies; inspect applicability, evidence and missing relations. Use impact --id <id> for declared affected units/consumers. No undocumented code dependency is invented, and absence of an edge is not evidence that no dependency exists.
3. Use validate --proposal <directory> and impact --proposal <directory> [--remove <id>] against a read-only virtual architecture overlay. The directory supplies complete proposed typed artifacts: a matching current ID intentionally replaces that unit in this explicit overlay; duplicate IDs within one layer remain errors. --remove is repeatable and never deletes files. Proposals stay under docs/architecture/proposals and are excluded from current/default publication; no new architecture-change language or lifecycle engine is introduced.
4. Report applicable sources, unresolved/stale references, structural violations and review candidates with snapshot/source provenance. A source change invalidates prior freshness. Set reviewComplete=false if required applicable constraints/current decisions or their reviewed evidence are omitted, stale, unresolved or unverified; the assistant must retrieve them or state the remaining limitation before claiming compatibility. A structurally clear report is not an approval or proof that a new design satisfies every prose constraint; the engineer/assistant reasons over the selected detail and the maintainer decides. Never auto-accept ADRs, hide contrary evidence or repin citations to make a proposal green. Invalid proposals can still receive useful base-to-proposal impact paths and diagnostics, with an explicit incomplete/invalid result rather than an empty success.

### Native citation decision

The v1 marker is an HTML comment: `<!-- arcshape:cite id="IF-RESERVE" hash="sha256-v1:<64-lowercase-hex>" -->`. Documentation examples are fenced/escaped or inline code; only live comment nodes are consumers. Creation emits a readable label/link plus marker; verification is read only. The architecture namespace does not change pdac:cite.

sha256-v1 hashes the entire authored target after decoding valid UTF-8, removing one leading UTF-8 BOM, and replacing CRLF and lone CR with LF. No trim, Unicode normalization, YAML reserialization or semantic exclusions. Filename, generated outputs and a stored self-digest are not inputs; v1 does not store a digest in its own artifact. Exact normalized input/digest vectors are mandatory. Whole-artifact content includes metadata. Self/cyclic pinned citations are diagnosed; ordinary typed graph cycles use their own rules. A moved unchanged target still resolves by ID; a stale navigational link is a separate link diagnostic repaired only by an explicit reviewed operation. Signatures detect drift, never authorship/approval/semantic truth.

### Architecture Explorer desktop, offline and accessible

- This is a static browser-based **desktop architecture workspace**, not a new native application. At 1440x900 and 1920x1080, a 240px navigation/filter rail, flexible overview/graph canvas and 360px detail panel remain visible together; panels may resize. Tiles lead into the same selected graph node and source detail. Narrow layouts collapse panels without removing the graph/list/detail routes.
- Hover/focus previews adjacency; click/tap selects persistently; closing detail restores focus. Neon highlights nodes and labelled/directed edges using shape/text as well as color. Keyboard traversal and a relation list expose the same neighbors. Keep composition/runtime/deployment visually distinct; preserve filters, breadcrumbs and selected identity through back/forward and shareable hash-based deep links.
- Overview tiles group the used arc42 sections with artifact-kind counts; kind/section/status filters reveal the same underlying units. Regular text targets at least 4.5:1 contrast and interactive/focus cues at least 3:1; decorative glow is never the sole meaning. Narrow-layout checks include 360x800 and 768x1024 alongside both desktop reference sizes. These are engineering acceptance targets, not a claim that visual testing has occurred.
- The folder site provides full exploration; self-contained HTML retains readable artifact/list/detail navigation. Offline file opening must work: generated metadata/body chunks are locally loadable assets without fetch-only file-URL assumptions, runtime CDN or backend. Existing native/Mermaid diagrams remain separate views of the same documented units, not sources of topology.
- An architecture view records the included artifact IDs and its existing diagram/source link. Impact can therefore identify relevant illustrated views without inferring architecture from diagram geometry. Existing native/Mermaid source contracts remain authoritative for their diagram representation; conflicting referenced IDs or documented topology are review discrepancies, not facts silently imported into or used to overwrite the shared architecture graph. No extra diagram DSL or bulk conversion is added.
- Extend the existing arcshape site build --format interactive --out <directory> and --format snapshot --out <html-file> modes; no competing Explorer build command. Expose Explorer from the existing reader navigation and preserve the current default output locations/diagram options unless an explicit compatibility migration is recorded.
- Render a bounded neighborhood (initial cap 120 nodes/300 edges), with explicit hidden counts and expansion/filter controls. Those caps are viewport presentation, not loss of graph data or an impact-completeness claim. Source detail can load on demand. Product availability and citation freshness are labelled as of the build snapshot.

### Performance and context acceptance targets

Targets below are proposed engineering acceptance limits, **not measured results**. #142 records actual measurements and any miss; a miss requires optimization or an explicit reviewed change, not silent threshold relaxation.

| Workload | F-PERF-S | F-PERF-L |
| --- | --- | --- |
| Dataset | 1,000 artifacts, 5,000 edges, 200 consumers; authored inputs 6–8 MiB | 10,000 artifacts, 50,000 edges, 2,000 consumers; authored inputs 48–64 MiB |
| Fresh-index CLI list/show/bounded context, end-to-end p95 including new process, freshness check and serialization | <=250 ms | <=750 ms |
| Bounded impact/decision profile, end-to-end p95, depth <=2 and <=500 visited candidates, bounded output | <=500 ms | <=1,000 ms |
| Direct in-process selected-artifact lookup after snapshot validation, p95 (secondary metric only) | <=10 ms | <=25 ms |
| Full derived-index construction from absent cache | <=3 s | <=15 s |

Reference qualification environment: Linux x86_64, four available logical CPUs, at least 8 GiB RAM and local SSD, Node 22.x with exact version/OS/hardware recorded. For query p95: five warm-ups then 100 separately spawned CLI samples with an unchanged valid index and warm OS filesystem cache; report all samples, bytes, source freshness work, median/p95/max. Index construction: ten independent absent-derived-cache runs, OS cache state recorded. Report cold process, missing/stale cache, and optional ProductShape subprocess times separately, never hide them behind an in-process number. Supported Windows/macOS functionality remains covered independently; no identical timing claim is inferred without measurement.

Both datasets use the real schema, representative artifact kinds, non-empty summaries/Markdown bodies, cross-section paths, UTF-8 content, valid runtime cycles and deliberate negative mutations. Count all authored inputs and selected reviewed-evidence bytes; do not meet timings using empty placeholder records, disabled freshness checks or an unrepresentatively tiny payload. Query samples include multiple predefined IDs/filters with fixed expected results, not one repeated trivial lookup.

Desktop browser targets on the same recorded reference environment: at the bounded viewport cap, warm hover/focus highlight p95 <=100 ms and selected-detail response <=150 ms; initial interactive readiness <=1.5 s for F-PERF-S and <=3 s for F-PERF-L under local static serving, assets bundled. Also test offline file opening and both desktop sizes; record browser/build/fixture versions and 100 repeated warm interactions after five warm-ups.

Agent workflow entry files have <=4 KiB UTF-8 each; the initial routing/catalog overview has <=2 KiB. Detailed per-family/method references are linked with descriptive metadata and loaded only on demand. These budgets apply to actual instruction content handed to an assistant, not a claim about a fixed model token count. A fixture walk-through must show omitted unrelated guidance and selected bodies; no full-architecture or full-template preload.

Proposed human comprehension protocol for #140/#142: three representative technical and three non-technical readers use F-CORE with a fixed answer key reviewed against its canonical source. Without answer coaching, each must complete at least four of five tasks correctly: explain the purpose and two major blocks; follow an interface's runtime/deployment relation without confusing composition and placement; find the current decision and a related quality condition/risk; distinguish current/proposed/superseded state and identify the authority for product intent; interpret a stale citation as requiring review rather than proof of wrongness/approval and locate its source. Critical confusion about state, authority or signature meaning requires correction and retest with the affected audience. Record actual answers/observations/times; six people are not population-wide statistical proof and automated checks do not replace these sessions. The full proposed quality artifact is QR-READER-COMPREHENSION in the draft overlay; this paragraph makes the protocol reviewable directly in the epic.

## Shared fixture and contract ownership

The following are planned test inputs with explicit producers, not fixtures claimed to exist or pass today. Existing test infrastructure is reused. Producer outputs include expected IDs, typed edges, source locations, validity/status and mutation outcomes so tests can falsify the intended behavior.

| Fixture/contract | Producer | Required content and use |
| --- | --- | --- |
| Artifact/relationship/profile registry + minimal conformance cases | #130 | Fields/kinds/lifecycle, relation endpoint/cardinality/cycle rules, namespace/identity, explicit section scope and graph envelope. |
| F-CORE | #131 | Synthetic reservation block/store/interface/connection, retry scenario, idempotency concept, ADR, measurable quality, deployment, risk, views and an unrelated concept. One reusable identity per element. |
| F-LEGACY / F-MIXED | #130 defines; #131/#132 materialize; #138 adds migration mutations | Existing legacy section/root layouts, ordinary narrative, existing ADRs/native/Mermaid links, plus typed supporting metadata and a nested block README. |
| F-STANDALONE | #132 graph case; #142 isolated packed harness | ProductShape absent from package resolution/runtime, with complete native architecture workflow. |
| F-CITATIONS | #134 | Inside/outside architecture consumers, two different review pins, current/stale/missing/malformed/unsupported targets, fenced/escaped examples, line-ending/Unicode digest vectors and cyclic pins. |
| F-PRODUCT | #135 | Public ProductShape provider at the initially pinned 0.26.0 qualification candidate, non-default configured root, accepted baseline versus draft changes, absent/unavailable/unsupported provider, authority transition. Expand version support only with evidence. |
| F-INVALID | #130 defines; #132/#136 execute | Duplicate IDs, wrong kinds/cardinalities, forbidden composition/supersession cycles, valid runtime cycle, unknown versions and path escapes. |
| F-HISTORY | #137 | Known base/current Git revisions, dirty working proposal, unchanged move, deletion with prior consumers, changed relation and unavailable shallow history. |
| Migration plan/checkpoint/recovery fixtures | #138 | Exact source/target preconditions, stale plan, controlled interruption, repeated completed plan and post-migration user edits. |
| F-LARGE and UI state protocol | #140 | F-PERF-L presentation case under the fixed R2 sizes/environment/budgets; focus/touch/selection/filter and reduced-motion assertions. |
| Export mapping cases | #141 | Ordinary Markdown, local Obsidian and mocked Confluence; source IDs/navigation/citation freshness preserved or explicit unsupported mapping. |
| Qualification matrix and candidate evidence | #142 | Actual supported OS/Node/provider/browser matrix at recorded revision; clean packed workflow, required results and explicit unrun/failing rows. |

Task #130 materializes the R2 artifact names/schema and lifecycle; #132 owns the compiled envelope/API and typed-loader compatibility; #133 owns query presentation/budgets; #134 owns citation grammar/hash; #135 owns optional provider and real product-bound examples; #136 owns validation policy/exit/report compatibility; #137 owns comparison semantics; #138 owns plan/apply/recovery contract; #139 owns generated publication/routing; #140 owns UI states/performance measurement; #141 owns export mappings. Materialize the settled R2 analysis decisions in the assigned producer before consumers implement them. Amendments follow the explicit precedence protocol rather than silently reopening scope.

## General Definition of Ready

This is the epic's explicit DoR, derived from the current repository issue form and CONTRIBUTING authority rules, not from retired toolkit workflows. **Refinement completeness and admission to execute are separate assessments.** R1–R8 assess whether a work item is sufficiently specified; R9–R10 assess whether its product authority and required inputs permit starting its declared scope. All ten must hold for an unqualified Ready-to-Start statement.

- [x] **R1 — Outcome/stakeholders:** each child identifies the problem, affected roles and observable value.
- [x] **R2 — Bounded scope:** deliverables/exclusions and adjacent owners cover all epic outcomes without silently absorbing unrelated work.
- [x] **R3 — Authority/precedence:** accepted versus draft intent, inherited invariants and conflict handling are explicit.
- [x] **R4 — Input/output contracts:** producers, consumers, source locations and named fixtures identify what must exist and what is delivered.
- [x] **R5 — Dependency plan:** start, completion and non-gating collaboration links form an acyclic plan. A closed issue without its required accepted artifact/evidence is insufficient.
- [x] **R6 — Falsifiable acceptance:** every child has stable acceptance IDs, inputs/actions, expected outputs and relevant negative/failure/mutation assertions.
- [x] **R7 — Quality/compatibility:** legacy/standalone/optional-product behavior and applicable reliability/security/accessibility/packaging concerns have appropriate evidence plans.
- [x] **R8 — Review completed:** three direct refinement passes cover completeness, cross-issue consistency and adversarial acceptance/readiness checks. No independent reviewer or multi-model endorsement is implied.
- [ ] **R9 — Product authority admitted:** the affected draft Product Change has explicit acceptance/application under the existing repository process, or an explicitly bounded non-product slice is grounded in existing accepted authority. Issue refinement does not approve/apply the Product Change.
- [ ] **R10 — Wave inputs admitted:** before dispatching a wave, the assigned implementer verifies that its start-input contracts exist at accepted revisions, records the actual inputs/versions and resolves any blocking discrepancy. Dependency preparation work may proceed only within its declared design scope; no downstream implementation starts on an invented contract.

The epic is **refinement-complete, not yet admitted for feature execution**. All 15 children currently have R1–R8 specified and reviewed; R9 remains pending because CHG-ARCHITECTURE-ARTIFACTS is still draft, and open upstream issues leave most R10 gates pending. #130 has no upstream child dependency, but that does not waive R9. This records the actual state rather than marking every item ready merely because the prose is improved.

### Admission and completion protocol

The existing repository maintainer accepts product/architecture scope. The assigned task implementer records consumed revisions and runs the task-specific evidence; no person is assigned or dispatched automatically by this refinement. Do not fabricate estimates, sprint commitments or human approvals. A named prerequisite contract/slice may be accepted at a revision while its producer issue remains open for other work; upstream issue closure is neither required in that case nor sufficient by itself. This is how standalone work can progress before a producer's optional integration is finished.

Before a task starts: re-read this epic revision and canonical authorities; verify R9 and that task's start-input contracts; record unresolved discrepancies and only start an admitted bounded slice. Before closing: satisfy every completion/integration input, execute every acceptance assertion, reference actual evidence and preserve stated compatibility. Reopen refinement when scope, contracts or inherited invariants change.

The epic DoR does **not** require all implementation tests to have run before work begins. Those tests are delivery acceptance/DoD. Conversely a passing unit test or finished refinement does not satisfy pending product/dependency admission. Release readiness, package publication, site deployment and real-adopter acceptance remain separate outcomes.

## Refinement readiness matrix

| Work package | Refinement R1–R8 | Required start inputs | Required completion inputs | Current admission |
| --- | --- | --- | --- | --- |
| A01 #130 | PASS | None. | None. | Pending R9; no upstream child dependency |
| A02 #131 | PASS | #130 | #130 | Pending R9 and open start inputs |
| A03 #132 | PASS | #130 | #130 | Pending R9 and open start inputs |
| A04 #133 | PASS | #132 | #132 | Pending R9 and open start inputs |
| A05 #134 | PASS | #132 | #132 | Pending R9 and open start inputs |
| A06 #135 | PASS | #132, #134 | #132, #134 | Pending R9 and open start inputs |
| A07 #136 | PASS | #132, #134 | #132, #134, #135 | Pending R9 and open start inputs |
| A08 #137 | PASS | #133, #134 | #133, #134, #135 | Pending R9 and open start inputs |
| A09 #138 | PASS | #130, #131, #132, #136 | #130, #131, #132, #135, #136 | Pending R9 and open start inputs |
| A10 #76 | PASS | #131, #133, #134, #136, #138 | #131, #133, #134, #135, #136, #138 | Pending R9 and open start inputs |
| A11 #139 | PASS | #132, #134 | #132, #134, #135, #136 | Pending R9 and open start inputs |
| A12 #140 | PASS | #139 | #139 | Pending R9 and open start inputs |
| A13 #141 | PASS | #131, #134, #139 | #131, #134, #135, #138, #139 | Pending R9 and open start inputs |
| A14 #142 | PASS | #130 | #131, #133, #134, #135, #136, #137, #138, #76, #139, #140, #141 | Pending R9 and open start inputs |
| A15 #143 | PASS | #130 | #76, #140, #141, #142 | Pending R9 and open start inputs |

## Refinement review record

1. **Completeness review:** read the epic and all fifteen live children, the current repository issue form, CONTRIBUTING, product draft and relevant CLI/loader behavior. Added stakeholders, bounded exclusions, input/output ownership, risks and task-specific acceptance oracles.
2. **Consistency review:** found the current loader rejects arc42-section in supporting files; assigned typed compatibility to #132. Removed circular/hidden example requirements from #131; assigned executable product variants to #135. Split standalone-start versus optional-provider-completion dependencies for validation/impact/Explorer. Removed impact as a blocker for the base UI. Specified idempotent completed-plan behavior versus stale-plan conflict, and conflict-safe recovery after later edits.
3. **Challenge review:** checked every future acceptance against explicit fixtures/results, dependency producer, operation mutation boundary and unknown/unavailable state. Added a ten-point DoR and visible pending admission gates. No implementation tests, publication or human acceptance are claimed by this refinement.

Refinement is recorded in issue bodies so readers need not reconstruct decisions from a comment thread. Future edits must update the epic's revision/matrix and affected child records together when they change cross-cutting rules.

## Conversation-to-delivery coverage — R2

This matrix includes the original research intent and the latest desktop, upgrade, validation, latency and minimal-context requirements. No row substitutes a new methodology or technology for the requested ArcShape outcome.

| Agreed objective | Owner issues | Concrete coverage |
| --- | --- | --- |
| arc42 subsections as useful, citable, templated Markdown units | #130, #131 | Catalog, optional extraction points, F-CORE and CTX standalone premises |
| Concepts from CALM without CALM implementation or another ADaC standard | #130, #132 | Composition/connection/deployment distinctions, same identities across views; no extra language/runtime |
| Product what / architecture how, bidirectional review relevance without duplicate definitions | #130, #135, #137 | Standalone local context; accepted product references and reviewed authority transition |
| ArcShape fully standalone; recommends ProductShape, never requires it | #135, #142, #143 | Clean packed install with provider absent and no hidden subprocess/install |
| Granular frontmatter; detailed guidance without context overload | #131, #133, #76 | 16 KiB interactive results, on-demand bodies/references, small skill/catalog entry |
| Any assistant can discover current details in milliseconds | #132, #133, #142 | Disposable fresh content-bound index; spawned CLI workload p95 and full sample protocol |
| Check applicable decisions and contrary evidence before choosing a design | #133, #136, #137, #76 | Decision profile, source evidence, virtual proposal validation, impact, explicit review limits |
| Impact across structure/runtime/deployment/concepts/ADRs/quality/risks/consumers | #132, #137 | Typed paths, before/after deletion references, bounded coverage |
| Architecture citations and content signatures | #134, #135, #136 | Fixed native grammar/hash, unchanged PDaC, stale/missing/unsupported/unavailable states |
| Explorer desktop with tiles/boxes/nodes/neon relationship hover | #139, #140 | Three simultaneous panes at 1440x900 and 1920x1080; focus/touch parity and persistence |
| Explorer offline/static/self-contained and existing diagrams/reader | #139, #140, #141 | File/static routing, locally loadable resources, readable fallback and build snapshot provenance |
| Upgrade for existing adopters, not only new scaffolding | #138, #76, #142, #143 | Known layout matrix, dry-run/apply/resume/rollback, guarded edits/links/ADRs/pins |
| One validator with compatibility/strict current/proposal checks | #136, #138, #142 | No duplicate validator; truthful scope/freshness/coverage, read-only proposal and dry-run |
| Excellence with measurable quality and human comprehension | #140, #142, #143 | Desktop input/performance/accessibility plus defined six-reader/five-task proposed protocol |
| Prevalence, individual/general DoR and no retired Toolkit | #129, #76, #143 | Inherited authority remains; R2 analysis decisions are proposed, admission gates remain visible |

## Work breakdown

- [ ] A01: #130 — Define the versioned architecture artifact and relationship contract. Start inputs: None. Completion inputs: None.
- [ ] A02: #131 — Ship granular arc42 templates and a complete related example. Start inputs: #130 Completion inputs: #130
- [ ] A03: #132 — Compile Markdown artifacts into one deterministic architecture graph. Start inputs: #130 Completion inputs: #130
- [ ] A04: #133 — Add artifact inspection, metadata discovery and bounded context commands. Start inputs: #132 Completion inputs: #132
- [ ] A05: #134 — Add architecture citations and versioned content signatures. Start inputs: #132 Completion inputs: #132
- [ ] A06: #135 — Make ProductShape references an optional provider with explicit authority. Start inputs: #132, #134 Completion inputs: #132, #134
- [ ] A07: #136 — Extend arcshape validate for artifact graphs, citations and strict policy. Start inputs: #132, #134 Completion inputs: #132, #134, #135
- [ ] A08: #137 — Add explainable impact and architecture revision comparison. Start inputs: #133, #134 Completion inputs: #133, #134, #135
- [ ] A09: #138 — Add a safe adoption upgrade command and resumable migration plans. Start inputs: #130, #131, #132, #136 Completion inputs: #130, #131, #132, #135, #136
- [ ] A10: #76 — Make ArcShape authoring and upgrade skills standalone and graph-aware. Start inputs: #131, #133, #134, #136, #138 Completion inputs: #131, #133, #134, #135, #136, #138
- [ ] A11: #139 — Build the Architecture Explorer data pipeline and reader navigation. Start inputs: #132, #134 Completion inputs: #132, #134, #135, #136
- [ ] A12: #140 — Design the Architecture Explorer tiles, details and neon relationship interactions. Start inputs: #139 Completion inputs: #139
- [ ] A13: #141 — Preserve Markdown, ADR, diagram and external documentation compatibility. Start inputs: #131, #134, #139 Completion inputs: #131, #134, #135, #138, #139
- [ ] A14: #142 — Qualify clean installs, adopter migrations and the complete architecture workflow. Start inputs: #130 Completion inputs: #131, #133, #134, #135, #136, #137, #138, #76, #139, #140, #141
- [ ] A15: #143 — Publish adoption guidance and prepare a versioned rollout. Start inputs: #130 Completion inputs: #76, #140, #141, #142

## Delivery order

1. Establish the versioned artifact/relationship contract and templates; build the shared graph.
2. Deliver standalone metadata/context queries and architecture citations; begin core validation and optional product resolution from their named input contracts, then complete their integrated acceptance.
3. Deliver impact/diff and a guarded adopter upgrade; update standalone packaged skills.
4. Build Explorer data/navigation and the tiles/neon relationship experience; retain existing output/sync compatibility.
5. Qualify packed installs, migration paths and complete workflows; publish truthful adoption/release guidance.

This ordering is a dependency plan, not an instruction to run agents concurrently or begin implementation automatically. The child issues carry their explicit dependencies and acceptance evidence. Existing #76 is reused for the standalone workflow correction, replacing its obsolete Toolkit direction.

## End-to-end acceptance

- A standalone adopter can define, discover, inspect, relate, cite, validate, assess impact, migrate and explore architecture with ProductShape absent from its runtime dependencies.
- An integrated adopter cites accepted product artifacts from the supported configured model; architecture owns implementation decisions, ProductShape owns product intent, and no editable duplicate definitions are created.
- One block appears across structure/runtime/deployment views with one ID. Changing its reservation interface reveals relevant scenario, idempotency concept, ADR, quality scenario, risk and consumers through explainable paths.
- Before/after comparison retains dependants of deleted artifacts; metadata selection exposes bounds and omitted context rather than silently loading everything or claiming complete semantic impact.
- Citation drift and structural validity are separate outcomes. Required unavailable checks cannot masquerade as success; ordinary optional integration absence is not an adoption failure.
- An existing adopter can inspect a read-only migration plan, apply a reviewed safe subset, recover/resume and repeat without duplicates or overwriting local work.
- The static Explorer provides tiles, detail boxes and neon edge/node highlights, with keyboard, focus, touch, persistent selection, readable text alternatives, reduced motion, filters and stable links. ProductShape and an ArcShape backend are not needed to open it.
- Existing narrative, ADR, accepted diagram-source and publication/sync contracts remain usable. Packed install and representative adopter/browser evidence support the release; human comprehension remains separately assessed.

## Product definition and boundaries

Draft Product Change `CHG-ARCHITECTURE-ARTIFACTS` specifies 18 additions and 12 modifications against the 37-artifact baseline: two terms, six use cases, eight functional requirements, one latency quality requirement and a standalone constraint, plus updates to existing CLI/reader/ADR/workflow/product authority definitions and the reader comprehension protocol. It is a draft overlay, not an applied or approved baseline. Its proposed requirement IDs are recorded in each child so the work remains independently reviewable here. Local draft files are not yet published to a Git branch; this epic contains the scope and acceptance independently.

No mandatory ProductShape, CALM implementation/export, separate canonical graph, new ADaC brand, automatic architecture acceptance, signature-as-approval claim, hosted service or speculative performance/token-savings claim is included. This epic specifies future work; it does not claim feature implementation, release or adoption migration has occurred.

Conceptual sources: [arc42 documentation](https://docs.arc42.org/overview/) and [CALM core concepts](https://calm.finos.org/core-concepts/). The selected artifact contract is ArcShape's adaptation rather than a claim that either source prescribes this frontmatter.

## Individual adversarial review summary — R2

All fifteen child issues have a specific challenge, failure scenario, resolved analysis decision, bounded ownership and new falsifiable acceptance. Reviews were performed directly by the primary agent against live issue bodies, the prior arc42/CALM research and the complete conversation; no independent/multi-model endorsement is claimed.

| Issue | Main attack resolved |
| --- | --- |
| #130 | Local intent had no explicit citable family; vague identity/status choices could diverge between templates, graph and provider. |
| #131 | Template coverage alone does not ensure selective guidance; a large skill or copied example corpus would recreate context overload. |
| #132 | There was no assigned index command/cache lifecycle, and a shortcut based on mtime or Git HEAD could return obsolete decisions. |
| #133 | A body-only byte limit omitted envelope overhead; retrieval lacked a named pre-decision profile, continuation contract and end-to-end latency target. |
| #134 | Hash/marker policy was unresolved and full-content pinning could be conflated with approval or navigation validity. |
| #135 | Optional-product metadata expansion could leak into every native query; local-to-product correspondence and stale subprocess outcomes needed explicit coverage. |
| #136 | Validation had no concrete virtual-proposal entry point; cache freshness and completeness might be mistaken for semantic approval. |
| #137 | Revision comparison existed, but the explicit proposal path and distinction between declared coverage and complete semantic impact were under-specified. |
| #138 | Supported source profiles, dry-run cache behavior and concrete apply/resume/rollback command semantics needed closure. |
| #76 | Provider-neutral guidance had no enforceable context budget or complete query-before-decision playbook. |
| #139 | The data pipeline had no explicit offline chunk/routing requirement and could over-publish consumer bodies or hide snapshot age. |
| #140 | Desktop composition, first-class navigation/detail coexistence and measurable interaction budgets were missing. |
| #141 | Export freshness and navigation mapping had to cover the fixed marker and desktop routes rather than unspecified future syntax. |
| #142 | The previous matrix had no fixed timing/context/desktop failure oracles and no comprehensive conversation-to-issue coverage check. |
| #143 | Documentation readiness could retain vague promises or examples that assume a running local development checkout. |

**Epic-level challenge:** could this become a large compulsory ontology or another platform whose instructions consume the context it is meant to save? Resolution: a menu of useful artifacts, one small standalone context family, one generated index/graph, current CLI/site modes, and bounded on-demand guidance. Runtime performance and usability must satisfy the fixed representative workloads, not a feature count. No new issue, service, authoring language or native desktop application is needed for these refinements.

No unresolved product-scope choice is deferred in this R2 analysis. Product acceptance, implementation correctness and measured timing/usability remain real future admission/evidence gates, not facts created by this review. A discovered implementation contradiction must be raised under the precedence rules rather than hidden behind an overbroad claim of certainty.
