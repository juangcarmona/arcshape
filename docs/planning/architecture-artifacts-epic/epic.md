# Epic: traceable Markdown architecture artifacts, safe upgrades and Architecture Explorer

**Refinement R3 — 2026-12-15.** [Precedence](#precedence-and-conflict-resolution) and [general DoR](#general-definition-of-ready) below apply to every child. Specification review passes R1–R8; product and wave admission R9–R10 remain pending.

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

This section and the General Definition of Ready apply to every child in this epic. Refinement revision: **R3 — 2026-12-15**. A child specializes its deliverable and cannot relax these inherited constraints.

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

## Settled analysis decisions — R3

These decisions close the analysis choices previously delegated to unspecified future design. They are the proposed implementation baseline for this epic, subject to the recorded product authority and scope-specific input-admission gates. A task materializes and tests its assigned contract; it does not silently reopen the choices below. Evidence requiring a change follows the precedence/conflict protocol. No performance result or human approval is claimed here.

### Minimal authoring and authority

- Architecture stays Markdown/frontmatter. One typed artifact is one Markdown file identified by leading frontmatter; headings/examples do not create more artifacts. Required artifact metadata is id, type, title, summary, arc42-section and status. A typed arc42-section inconsistent with its canonical section folder is a located error. Summary is plain discovery text, at most 240 Unicode code points; tags are optional. No universal file-per-heading rule. Evidence/source links stay local to the useful artifact; an ADR records rationale rather than replacing the running-system description.
- Initial artifact states are draft, proposed, current, superseded and retired. Current means the maintainer's declared current architecture, not proof of runtime conformance. Active product lifecycle alone never proves product approval. Proposal overlays are excluded from default current queries/publication.
- Optional evidence entries use path plus an optional reviewed raw-byte sha256 digest. A path without a reviewed pin is unverified evidence. For selected decision sources, compare local pins on demand and expose current-by-pin/changed/missing/unverified/unavailable; index rebuilding never refreshes reviewed evidence pins. Architecture snapshot freshness and implementation-evidence freshness are separate checks. No full code index or inferred source-code dependency graph is introduced.
- Initial kinds/prefixes: context-definition/CTX, architecture-view/VIEW, stakeholder/SH, constraint/CON, solution-approach/STR, participant/PART, building-block/BLK, interface/IF, connection/LINK, runtime-scenario/RUN, deployment-environment/ENV, infrastructure-node/INF, deployment/DEP, crosscutting-concept/CPT, architecture-decision/ADR, quality-scenario/QA, risk/RISK, technical-debt/DEBT and technical-term/TERM. Prefixes are creation guidance, not a reason to rename a valid existing ADR ID. IDs remain stable; local uniqueness is enforced inside the architecture provider. Full references distinguish arcshape:<id> and productshape:<id>.
- **Local context is citable without ProductShape.** context-definition is one small family, categorized purpose/capability/quality-goal/domain-term/actor, for useful local premises. It is not a second full product taxonomy. With accepted ProductShape meaning available, cite that artifact directly rather than authoring a second definition. Existing local context requires a reviewed binding; unmapped meaning is reported for review, not silently equated, copied or erased. Technical-only terms remain architecture-owned.
- Optional configuration is .arcshape/config.yaml, schema arcshape/v1, with architecture-roots, consumer-roots, exclusions and product-provider opt-in. Defaults are docs/architecture for architecture and docs plus openspec for consumer discovery, absent roots allowed; exclude generated/cache/template examples and unselected architecture proposals. This uses existing YAML, not another language. Legacy section README headers stay compatible; typed supporting arc42-section is membership, never another section declaration. Guidance coverage does not require twelve populated sections.

Initial relation shapes are fixed, rather than alternative competing graphs: block part-of points to a block; infrastructure part-of points to infrastructure. Interface owner is one block/participant/infrastructure node. A connection has source/destination objects with element and optional interface; an endpoint interface must belong to that element, or be explicitly implemented by a descendant block through implements-interfaces while the interface owner is an ancestor. Mere part-of does not inherit interfaces; the declared implementation edge is available to impact. Runtime uses either uses-interfaces or ordered steps whose relationship references an existing connection, with direction source-to-destination (default) or destination-to-source, never two authored topology lists. Deployment has one software block, target infrastructure node and environment. Views have includes; concepts/constraints have applies-to; ADRs have decides-for/motivated-by/supersedes; quality has concerns/uses-scenario; risks/debt have affects. Lists contain qualified IDs or local IDs (default architecture resolver). Explicit applies-to: ["*"] denotes global applicability, cannot mix with IDs, and is evaluated at query time without materializing an all-to-all graph. ADRs may declare decides-for: ["*"] within the effective scope under the same no-mixing/no-materialized-all-to-all rule. Missing applicability is unknown, never proof of non-applicability. Supersession/composition self-links and cycles fail; legitimate call cycles remain allowed. Existing legacy ADR status accepted maps to effective current only within the documented legacy adapter, preserving authored text until an explicitly selected migration.

### One derived index; fast and fresh queries

- #132 owns arcshape index and index --check. Its configured discovery/exclusion result is the shared source inventory for reader/export selection; unsupported output units are diagnosed. Explicit index output may include a self-ignoring cache-local .gitignore, never an instruction to ignore all .arcshape/. It builds a versioned disposable .arcshape/cache/index-v1.json, ignored by Git and publication. Cache contains discovery metadata, qualified IDs, typed/reverse relations, citations, source fingerprints and body locations; no second editable architecture model or stored full narrative corpus. No database service, daemon, vector store, MCP prerequisite or embedding service.
- #133 reuses that index for artifacts list/show, graph and context. A snapshot fingerprint binds configured source inventory, normalized scope, source content hashes and contract/compiler versions. Stat/ctime may be a qualified platform optimization with documented limits and fallback; they do not prove content equality universally. Lightweight discovery dispatch avoids browser/publishing dependencies; legitimate Markdown parsing remains available for compilation. Neither mtime/size alone nor a Git commit alone establishes freshness: dirty files, same-size changes and restored timestamps are covered. Check queried/returned source bytes against the fingerprint; detect concurrent changes, retry once, then return SOURCE_CHANGED rather than mixing revisions.
- Queries/validation/upgrade dry-run never write repository state. A missing/stale/corrupt cache triggers a correct in-memory rebuild or an explicit failure, never stale-as-current. Only explicit index refresh writes lookup cache; upgrade apply writes its declared managed/checkpoint outputs, and existing explicit site/export commands retain their stated output behavior. Query reports expose hit/miss/stale, snapshot, scope and omissions. Cache loss must not lose knowledge. Static Explorer data is an explicitly labelled build snapshot, not a live check of a later worktree.
- Interactive discovery defaults to at most 20 results (a ceiling, not a guaranteed page size) and a **16 KiB total serialized UTF-8 output budget** (envelope included). Bodies are absent from discovery. Context/show have the same default budget; --max-bytes explicitly requests another bound of at least 1 KiB. Include whole selected units, deterministic ordering, omission descriptors and snapshot-bound continuation; never emit invalid/truncated JSON or silently cut a contract sentence. Bounded omission descriptors expose counts/reasons/continuation rather than requiring thousands of omitted IDs in one response. If essential result data cannot fit, return a compact BUDGET_TOO_SMALL result with the required minimum. Metadata --search is case-insensitive substring matching of title/summary/tags, with qualified-ID ordering and no implied semantic/full-body search. Bulk graph/validation/export output is explicitly requested and outside that interactive default.
- CLI and in-process results share the same graph/query implementation. No LLM-specific tokenizer/provider is required. Any optional token estimate is labelled; byte size is the enforceable bound. No claim that all questions are answerable within one budget or that truncated context is complete.

### Decision-before-change journey

1. Use artifacts list to discover metadata and context --id <id> --purpose decision to request relevant current ADRs, constraints, concepts, quality/risk and evidence references. A named deterministic decision profile follows typed incoming applicability/decision edges and ancestry of the selected unit; it does not traverse unrelated views into the whole graph. Depth and omissions remain explicit. Proposed/superseded decisions are shown separately when requested.
2. Read selected bodies; inspect applicability, evidence and missing relations. Use impact --id <id> for declared affected units/consumers. No undocumented code dependency is invented, and absence of an edge is not evidence that no dependency exists.
3. Use validate --proposal <directory> and impact --proposal <directory> [--remove <id>] against a read-only virtual architecture overlay. The directory supplies complete proposed typed artifacts: a matching current ID intentionally replaces that unit in this explicit overlay; duplicate IDs within one layer remain errors. --remove is repeatable and never deletes files. Replacements carry proposal-only replaces: {id, hash} guards; removals require matching repeatable --expect-base <id>=<versioned-digest>; additions require target absence. Missing/stale expected bases and unexpected ID collisions fail, and no query generates fresh guards. Explicit incorporation requires immediate base revalidation, deliberate removal of proposal-only metadata and lifecycle review; no promotion engine is added. Proposals stay under docs/architecture/proposals and are excluded from current/default publication; no new architecture-change language or lifecycle engine is introduced.
4. Report applicable sources, unresolved/stale references, structural violations and review candidates with snapshot/source provenance. A source change invalidates prior freshness. Expose bounded unknownApplicability and unclassifiedSources counts/stubs/cursors, including relevant legacy constraint/strategy/concept/ADR/quality/risk narrative while distinguishing pure navigation indexes. Set reviewComplete=false while relevant applicability/classification is unknown or required applicable constraints/current decisions or their reviewed evidence are omitted, stale, unresolved or unverified; acknowledgements are separate metadata and cannot clear that result; the assistant must retrieve them or state the remaining limitation before claiming compatibility. A structurally clear report is not an approval or proof that a new design satisfies every prose constraint; the engineer/assistant reasons over the selected detail and the maintainer decides. Never auto-accept ADRs, hide contrary evidence or repin citations to make a proposal green. Invalid proposals can still receive useful base-to-proposal impact paths and diagnostics, with an explicit incomplete/invalid result rather than an empty success.

### Native citation decision

The v1 marker is an HTML comment: `<!-- arcshape:cite id="IF-RESERVE" hash="sha256-v1:<64-lowercase-hex>" -->`. Documentation examples are fenced/escaped or inline code; only live comment nodes are consumers. Creation emits a readable label/link plus marker; verification is read only. The architecture namespace does not change pdac:cite.

sha256-v1 hashes the entire authored target using the public PDaC byte rule: replace CRLF and lone CR bytes with LF, preserve all other bytes including a leading UTF-8 BOM, then compute SHA-256. The hex payload conforms to identical PDaC byte vectors; ArcShape keeps its own versioned marker namespace. Invalid UTF-8 is a separate target validation error and cannot be reported current. Frontmatter parsing may skip a valid leading BOM without deleting it from the hashed bytes. This explicitly revises the unimplemented R2 draft rule, not PDaC. No trim, Unicode normalization, YAML reserialization or semantic exclusions. Filename, generated outputs and a stored self-digest are not inputs; v1 does not store a digest in its own artifact. Exact normalized input/digest vectors are mandatory. Whole-artifact content includes metadata. Self/cyclic pinned citations are diagnosed; ordinary typed graph cycles use their own rules. A moved unchanged target still resolves by ID; a stale navigational link is a separate link diagnostic repaired only by an explicit reviewed operation. Signatures detect drift, never authorship/approval/semantic truth.

### Architecture Explorer desktop, offline and accessible

- This is a static browser-based **desktop architecture workspace**, linked from the existing narrative reader and back to its sources. Its own rail replaces the reader rail; two navigation sidebars are not stacked. This is not a new native application. At 1440x900 and 1920x1080, a 240px navigation/filter rail, flexible overview/graph canvas and 360px detail panel remain visible together; panels may resize. Tiles lead into the same selected graph node and source detail. Narrow layouts collapse panels without removing the graph/list/detail routes.
- Hover/focus previews adjacency; click/tap selects persistently; closing detail restores focus. Neon highlights nodes and labelled/directed edges using shape/text as well as color. Keyboard traversal and a relation list expose the same neighbors. Keep composition/runtime/deployment visually distinct; preserve filters, breadcrumbs and selected identity through back/forward and shareable hash-based deep links.
- Overview tiles group the used arc42 sections with artifact-kind counts; kind/section/status filters reveal the same underlying units. Regular text targets at least 4.5:1 contrast and interactive/focus cues at least 3:1; decorative glow is never the sole meaning. Narrow-layout checks include 360x800 and 768x1024 alongside both desktop reference sizes. These are engineering acceptance targets, not a claim that visual testing has occurred.
- The folder site provides full exploration; self-contained HTML retains readable artifact/list/detail navigation. Offline file opening must work: generated metadata/body chunks are locally loadable assets without fetch-only file-URL assumptions, runtime CDN or backend. Existing native/Mermaid diagrams remain separate views of the same documented units, not sources of topology.
- An architecture view records the included artifact IDs and its existing diagram/source link. Impact can therefore identify relevant illustrated views without inferring architecture from diagram geometry. Existing native/Mermaid source contracts remain authoritative for their diagram representation; conflicting referenced IDs or documented topology are review discrepancies, not facts silently imported into or used to overwrite the shared architecture graph. No extra diagram DSL or bulk conversion is added.
- Extend the existing arcshape site build --format interactive --out <directory> and --format snapshot --out <html-file> modes; no competing Explorer build command. Expose Explorer from the existing reader navigation and preserve the current default output locations/diagram options unless an explicit compatibility migration is recorded.
- Render a bounded neighborhood (initial cap 120 nodes/300 edges), with explicit hidden counts and expansion/filter controls. Those caps are viewport presentation, not loss of graph data or an impact-completeness claim. Start with a useful small neighborhood; maximum density is not a readability claim. Source detail can load on demand. Existing reader body representations count toward the data budget, and identical source/config/tool inputs yield identical generated output without volatile wall-clock metadata. Product availability and citation freshness are labelled as of the build snapshot.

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

Proposed human comprehension protocol for #140/#142: three representative technical and three non-technical readers use F-CORE with a fixed answer key reviewed against its canonical source. Without answer coaching, each must complete at least four of five tasks correctly: explain the purpose and two major blocks; follow an interface's runtime/deployment relation without confusing composition and placement; find the current decision and a related quality condition/risk; distinguish current/proposed/superseded state and identify the authority for product intent; interpret a stale citation as requiring review rather than proof of wrongness/approval and locate its source. Critical confusion about state, authority or signature meaning requires correction and retest with the affected audience. Record actual answers/observations/times; six people are not population-wide statistical proof and automated checks do not replace these sessions. The full proposed quality artifact is QR-READER-COMPREHENSION in the draft overlay. #140 closes implementation/protocol readiness independently of recruiting readers; #142 records actual human results separately from automation. Under proposed product review Q2, #143 cannot declare stable release eligibility until that protocol passes or an explicit accepted product-policy revision changes the gate. Missing/failed evidence stays visible.

### R3 shared contract precisions

- Product correspondence applies to reviewed product meaning in any relevant local kind, with one editable product authority. The optional provider uses demonstrated read-only public operations and preserves original diagnostics. The inspected ProductShape graph JSON command writes outputs and is unsuitable for a read-only adapter. Qualify the declared package baseline instead of assuming main-source compatibility.
- #136 publishes an exact check/mode/flag table and stale-product JSON/text migration. Compatibility exits do not justify an unqualified verified label.
- #137 reports typed/untyped scope separately from consumers; historical comparison uses historical configuration and supported adapters without running arbitrary historical tools. Missing objects/adapters are unavailable.
- #138 includes dirty/untracked and non-Git preimages, observed localized/out-of-09 ADR layouts and later-edit-safe recovery. Git alone is insufficient; no migration accepts ADRs or refreshes review pins.
- #139/#141 apply the same allowed source inventory and proposal/cache/private exclusions across site and export. Stripped citation comments in external formats require truthful provenance limitations. #140 scopes shortcuts/history/theme and tests dimmed neighbors/forced colors.

### Proposed support and release review items

Q1 proposes Chromium and Firefox as the required automated engine matrix, recording exact engine/browser versions. Test the interactive folder both as offline local files and under non-root static hosting; test single-file list/detail readability by file and static hosting. Safari/WebKit support is excluded from the required matrix by the owner; do not spend this epic on qualifying it. Existing native/Mermaid fallbacks remain explicit. #142 owns the matrix and a named reference environment that demonstrably meets the stated resources; a runner label alone is insufficient.

Q2 proposes the human comprehension gate described above for stable release, separate from #140 implementation closure and automatic checks. The owner accepted Q1/Q2 in this session, excluding Safari/WebKit. R9 still requires the approved Product Change to be applied and the resulting baseline accepted through its PR. Performance targets are unchanged; add small-repository and first-query-after-edit observations without replacing S/L qualification. Feature smoke runs do not satisfy a binding performance result. Provider-backed read-only tests compare inventory and bytes including ignored/untracked paths, not just git status.

Before exposing incomplete public surfaces, #143 records exact release eligibility and isolation. Existing publication approvals remain in force; .changeset/pre.json selects a freeze under the current workflow and does not provide a working prerelease publisher. This epic does not create a new publishing channel.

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
| F-PERF-S/L generator and manifests | #142 early A14-PERF-SEED after #130 registry; no final-qualification dependency | Deterministic fixed seed, declared sizes/bytes/kinds/edges/consumers, UTF-8/call-cycle cases and negative mutations. Required by #132/#133/#137/#139/#140 measurement slices. |
| A05-DIGEST-CONTRACT | #134 early slice after #130 registry | Standalone public PDaC byte-rule conformance vectors consumed by #132 proposal guards; full #134 verification later consumes #132 resolver without a cycle. |
| F-LARGE and UI state protocol | #140 | F-PERF-L presentation case under the fixed R3 sizes/environment/budgets; focus/touch/selection/filter and reduced-motion assertions. |
| Export mapping cases | #141 | Ordinary Markdown, local Obsidian and mocked Confluence; source IDs/navigation/citation freshness preserved or explicit unsupported mapping. |
| Qualification matrix and candidate evidence | #142 | Actual supported OS/Node/provider/browser matrix at recorded revision; clean packed workflow, required results and explicit unrun/failing rows. |

Task #130 materializes the R3 artifact names/schema and lifecycle; #132 owns the compiled envelope/API and typed-loader compatibility; #133 owns query presentation/budgets; #134 owns citation grammar/hash; #135 owns optional provider and real product-bound examples; #136 owns validation policy/exit/report compatibility; #137 owns comparison semantics; #138 owns plan/apply/recovery contract; #139 owns generated publication/routing; #140 owns UI states/performance measurement; #141 owns export mappings. Materialize the settled R3 analysis decisions in the assigned producer before consumers implement them. Amendments follow the explicit precedence protocol rather than silently reopening scope.

## General Definition of Ready

This is the epic's explicit DoR, derived from the current repository issue form and CONTRIBUTING authority rules, not from retired toolkit workflows. **Refinement completeness and admission to execute are separate assessments.** R1–R8 assess whether a work item is sufficiently specified; R9–R10 assess whether its product authority and required inputs permit starting its declared scope. All ten must hold for an unqualified Ready-to-Start statement.

- [x] **R1 — Outcome/stakeholders:** each child identifies the problem, affected roles and observable value.
- [x] **R3 — Bounded scope:** deliverables/exclusions and adjacent owners cover all epic outcomes without silently absorbing unrelated work.
- [x] **R3 — Authority/precedence:** accepted versus draft intent, inherited invariants and conflict handling are explicit.
- [x] **R4 — Input/output contracts:** producers, consumers, source locations and named fixtures identify what must exist and what is delivered.
- [x] **R5 — Dependency plan:** start, completion and non-gating collaboration links form an acyclic plan. A closed issue without its required accepted artifact/evidence is insufficient.
- [x] **R6 — Falsifiable acceptance:** every child has stable acceptance IDs, inputs/actions, expected outputs and relevant negative/failure/mutation assertions.
- [x] **R7 — Quality/compatibility:** legacy/standalone/optional-product behavior and applicable reliability/security/accessibility/packaging concerns have appropriate evidence plans.
- [x] **R8 — Review completed:** three direct refinement passes cover completeness, cross-issue consistency and adversarial acceptance/readiness checks. No independent reviewer or multi-model endorsement is implied.
- [x] **R9 — Product authority admitted:** the affected draft Product Change has explicit acceptance/application under the existing repository process, or an explicitly bounded non-product slice is grounded in existing accepted authority. Issue refinement does not approve/apply the Product Change.
- [ ] **R10 — Wave inputs admitted:** before dispatching a wave, the assigned implementer verifies that its start-input contracts exist at accepted revisions, records the actual inputs/versions and resolves any blocking discrepancy. Dependency preparation work may proceed only within its declared design scope; no downstream implementation starts on an invented contract.

The epic is **R3-refined against a proposed contract, not admitted for feature execution**. The owner accepted Q1/Q2 explicitly, excluding Safari/WebKit; application and merge of the Product Change remain distinct. All 15 children have updated R1–R8 specification evidence for the proposed R3 baseline; R9 is recorded against the owner-approved/applied product commit in PR #144; most R10 gates remain pending actual accepted upstream slices. #130 has no upstream child dependency, but that does not waive R9. This records the actual state rather than marking every item ready merely because the prose is improved.

### Admission and completion protocol

The existing repository maintainer accepts product/architecture scope. The assigned task implementer records consumed revisions and runs the task-specific evidence; no person is assigned or dispatched automatically by this refinement. Do not fabricate estimates, sprint commitments or human approvals. A named prerequisite contract/slice may be accepted at a revision while its producer issue remains open for other work; upstream issue closure is neither required in that case nor sufficient by itself. This is how standalone work can progress before a producer's optional integration is finished.

Before a task starts: re-read this epic revision and canonical authorities; verify R9 and that task's start-input contracts; record unresolved discrepancies and only start an admitted bounded slice. Before closing: satisfy every completion/integration input, execute every acceptance assertion, reference actual evidence and preserve stated compatibility. Reopen refinement when scope, contracts or inherited invariants change.

The epic DoR does **not** require all implementation tests to have run before work begins. Those tests are delivery acceptance/DoD. Conversely a passing unit test or finished refinement does not satisfy pending product/dependency admission. Release readiness, package publication, site deployment and real-adopter acceptance remain separate outcomes.

## Refinement readiness matrix

| Work package | Refinement R1–R8 | Required start inputs | Required completion inputs | Current admission |
| --- | --- | --- | --- | --- |
| A01 #130 | PASS | None. | None. | R9 met on applied branch; #130 contract scope admitted |
| A02 #131 | PASS | #130 registry. | #130 | R9 met on applied branch; R10 pending actual start slices |
| A03 #132 | PASS | #130 registry; #134 A05-DIGEST-CONTRACT for proposal guards; #142 A14-PERF-SEED for measurements. | #130 | R9 met on applied branch; R10 pending actual start slices |
| A04 #133 | PASS | #132 graph/query contract; #142 A14-PERF-SEED for measurements. | #132 | R9 met on applied branch; R10 pending actual start slices |
| A05 #134 | PASS | Early A05-DIGEST-CONTRACT: #130 registry only. Full verifier: #132 ID-resolution contract. | #132 | R9 met on applied branch; R10 pending actual start slices |
| A06 #135 | PASS | #132 qualified graph; #134 citation-state contract. | #132, #134 | R9 met on applied branch; R10 pending actual start slices |
| A07 #136 | PASS | #132 graph; #134 citation policy. Optional-product completion additionally consumes #135. | #132, #134, #135 | R9 met on applied branch; R10 pending actual start slices |
| A08 #137 | PASS | #133 query/decision contract; #134 citation outcomes; #142 A14-PERF-SEED for measurements. | #133, #134, #135 | R9 met on applied branch; R10 pending actual start slices |
| A09 #138 | PASS | #130 registry; #131 templates; #132 graph; #136 core validation. | #130, #131, #132, #135, #136 | R9 met on applied branch; R10 pending actual start slices |
| A10 #76 | PASS | #131 guidance/F-CORE; #133 query; #134 citations; #136 validation; #138 upgrade. | #131, #133, #134, #135, #136, #138 | R9 met on applied branch; R10 pending actual start slices |
| A11 #139 | PASS | #132 graph envelope; #134 citation-state contract; #142 A14-PERF-SEED for measurements. | #132, #134, #135, #136 | R9 met on applied branch; R10 pending actual start slices |
| A12 #140 | PASS | #139 dataset/route contract; #131 F-CORE; #142 A14-PERF-SEED for measurements. | #139 | R9 met on applied branch; R10 pending actual start slices |
| A13 #141 | PASS | #131 examples; #134 citation contract; #139 publication modes/routes. | #131, #134, #135, #138, #139 | R9 met on applied branch; R10 pending actual start slices |
| A14 #142 | PASS | Early A14-PERF-SEED and matrix: #130 registry. Final qualification: completion inputs below. | #131, #133, #134, #135, #136, #137, #138, #76, #139, #140, #141 | R9 met on applied branch; R10 pending actual start slices |
| A15 #143 | PASS | Early guide/rollout draft: #130 registry and proposed product policy. Final readiness: completion inputs below. | #76, #140, #141, #142 | R9 met on applied branch; R10 pending actual start slices |

## Refinement review record

R3 — 2026-12-15 incorporates the corrected external review and a Codex adjudication of all RV01–RV58. The six important observations were resolved as proposed contract amendments: legacy completeness, proposal-base guards, seeded fixture ownership, browser matrix, human-gate consistency and deterministic guidance routing. Other amendments cover exact status/flag compatibility, shared inventory/exports, startup and accessible desktop states. Source checks included the existing CLI dispatcher, provider, loader, CSP, publish workflow and pinned ProductShape public operations. A disposable Git reproduction confirmed that copying an old separately named proposal over current content causes no merge conflict.

The reviewer’s corrected comments remain on all sixteen issues, preserving history. R3 normative issue text supersedes earlier issue-body interpretations, subject to accepted repository authorities. The owner accepted Q1/Q2 in this session, excluding Safari/WebKit. Applying the approved Product Change and merging its PR remain distinct from runtime evidence or implementation completion. All delivery acceptance is unrun. R1–R8 assess this proposed scope; R9 is admitted against the applied working-branch product; R10 remains scope-specific and pending where inputs are absent.

## Conversation-to-delivery coverage — R3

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
| Prevalence, individual/general DoR and no retired Toolkit | #129, #76, #143 | Inherited authority remains; R3 analysis decisions are proposed, admission gates remain visible |

## Work breakdown

- [ ] A01: #130 — Define the versioned architecture artifact and relationship contract. Start inputs: None. Completion inputs: None.
- [ ] A02: #131 — Ship granular arc42 templates and a complete related example. Start inputs: #130 registry. Completion inputs: #130
- [ ] A03: #132 — Compile Markdown artifacts into one deterministic architecture graph. Start inputs: #130 registry; #134 A05-DIGEST-CONTRACT for proposal guards; #142 A14-PERF-SEED for measurements. Completion inputs: #130
- [ ] A04: #133 — Add artifact inspection, metadata discovery and bounded context commands. Start inputs: #132 graph/query contract; #142 A14-PERF-SEED for measurements. Completion inputs: #132
- [ ] A05: #134 — Add architecture citations and versioned content signatures. Start inputs: Early A05-DIGEST-CONTRACT: #130 registry only. Full verifier: #132 ID-resolution contract. Completion inputs: #132
- [ ] A06: #135 — Make ProductShape references an optional provider with explicit authority. Start inputs: #132 qualified graph; #134 citation-state contract. Completion inputs: #132, #134
- [ ] A07: #136 — Extend arcshape validate for artifact graphs, citations and strict policy. Start inputs: #132 graph; #134 citation policy. Optional-product completion additionally consumes #135. Completion inputs: #132, #134, #135
- [ ] A08: #137 — Add explainable impact and architecture revision comparison. Start inputs: #133 query/decision contract; #134 citation outcomes; #142 A14-PERF-SEED for measurements. Completion inputs: #133, #134, #135
- [ ] A09: #138 — Add a safe adoption upgrade command and resumable migration plans. Start inputs: #130 registry; #131 templates; #132 graph; #136 core validation. Completion inputs: #130, #131, #132, #135, #136
- [ ] A10: #76 — Make ArcShape authoring and upgrade skills standalone and graph-aware. Start inputs: #131 guidance/F-CORE; #133 query; #134 citations; #136 validation; #138 upgrade. Completion inputs: #131, #133, #134, #135, #136, #138
- [ ] A11: #139 — Build the Architecture Explorer data pipeline and reader navigation. Start inputs: #132 graph envelope; #134 citation-state contract; #142 A14-PERF-SEED for measurements. Completion inputs: #132, #134, #135, #136
- [ ] A12: #140 — Design the Architecture Explorer tiles, details and neon relationship interactions. Start inputs: #139 dataset/route contract; #131 F-CORE; #142 A14-PERF-SEED for measurements. Completion inputs: #139
- [ ] A13: #141 — Preserve Markdown, ADR, diagram and external documentation compatibility. Start inputs: #131 examples; #134 citation contract; #139 publication modes/routes. Completion inputs: #131, #134, #135, #138, #139
- [ ] A14: #142 — Qualify clean installs, adopter migrations and the complete architecture workflow. Start inputs: Early A14-PERF-SEED and matrix: #130 registry. Final qualification: completion inputs below. Completion inputs: #131, #133, #134, #135, #136, #137, #138, #76, #139, #140, #141
- [ ] A15: #143 — Publish adoption guidance and prepare a versioned rollout. Start inputs: Early guide/rollout draft: #130 registry and proposed product policy. Final readiness: completion inputs below. Completion inputs: #76, #140, #141, #142

## Delivery order

1. Admit #130 registry/product scope and materialize the contract.
2. In parallel by named scope: #131 templates/F-CORE, #134 early A05-DIGEST-CONTRACT, #142 early A14-PERF-SEED/matrix, and #143 guide/rollout drafting. “Parallel” describes possible task order, not agent dispatch authorization.
3. #132 builds the compiler/index; proposal guards consume the admitted digest slice and measurements consume the fixture slice. Neither slice waits for final verifier/qualification completion.
4. #133 queries/context, #134 full verifier and #139 pipeline use reviewed graph/resolver/citation-state slices; #135 completes optional product integration without blocking native construction.
5. #136 validation, #137 impact and #140 desktop behavior proceed with their named inputs. #138 then completes safe adopter upgrade, #76 packaged guidance and #141 output compatibility.
6. #142 qualifies the exact packed candidate, versions/modes and separately recorded human results; #143 completes guide replay and stable-release eligibility under the accepted product policy.

R9/R10 admission records actual accepted slice revisions. A named input may be available while its producer issue remains open; whole-issue closure is neither required for that slice nor sufficient without its evidence. Existing #76 is reused. No code implementation or task dispatch is authorized merely by this ordering.

## End-to-end acceptance

- A standalone adopter can define, discover, inspect, relate, cite, validate, assess impact, migrate and explore architecture with ProductShape absent from its runtime dependencies.
- An integrated adopter cites accepted product artifacts from the supported configured model; architecture owns implementation decisions, ProductShape owns product intent, and no editable duplicate definitions are created.
- One block appears across structure/runtime/deployment views with one ID. Changing its reservation interface reveals relevant scenario, idempotency concept, ADR, quality scenario, risk and consumers through explainable paths.
- Before/after comparison retains dependants of deleted artifacts; metadata selection exposes bounds and omitted context rather than silently loading everything or claiming complete semantic impact.
- Citation drift and structural validity are separate outcomes. Required unavailable checks cannot masquerade as success; ordinary optional integration absence is not an adoption failure.
- An existing adopter can inspect a read-only migration plan, apply a reviewed safe subset, recover/resume and repeat without duplicates or overwriting local work.
- The static Explorer provides tiles, detail boxes and neon edge/node highlights, with keyboard, focus, touch, persistent selection, readable text alternatives, reduced motion, filters and stable links. ProductShape and an ArcShape backend are not needed to open it.
- Existing narrative, ADR, accepted diagram-source and publication/sync contracts remain usable. Packed install and representative adopter/browser evidence support the release; human comprehension remains separately assessed.

## Product operation ownership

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

Human comprehension protocol remains owned by #140, while #142 records actual study evidence and #143 records the accepted release gate. The standalone constraint is cross-cutting under #130, with independent packed qualification under #142.

## Product definition and boundaries

The owner approved CHG-ARCHITECTURE-ARTIFACTS in this session, excluding Safari/WebKit. Required browser engines are Chromium and Firefox, and the separate human-comprehension stable-release gate is accepted. ProductShape 0.26.0 validated the overlay and applied its 18 additions and 12 modifications against the prior 37-artifact baseline: the implementation branch has 55 product artifacts. [PR #144](https://github.com/juangcarmona/arcshape/pull/144) carries the applied baseline and history; product apply and merge acceptance remain distinct. [Applied Product Change](https://github.com/juangcarmona/arcshape/blob/31f116d57cb101efadb49d2ce8a734a9c5e3c352/docs/product/changes/completed/chg-architecture-artifacts/change.md).

R9 is satisfied for owner-authorized working-branch delivery against that applied product revision. R10 admits only named scopes whose actual inputs exist; #130's initial registry contract and the product-citation reconciliation can proceed. Dependent implementation does not start on invented contracts. Owner authorization covers native OpenSpec propose/apply/review/sync/archive cycles, Luna implementation agents and Sol PR review; Terra may handle intermediate work. No new methodology, service, mandatory ProductShape, CALM language, separate canonical graph or automatic design approval is introduced.

This records accepted product intent, not implemented features, release, migration or human-study success. Conceptual sources remain [arc42](https://docs.arc42.org/overview/) and [CALM core concepts](https://calm.finos.org/core-concepts/); ArcShape owns the Markdown adaptation.

## Individual adversarial review summary — R3

The corrected external review and the second-model adjudication were reconciled rather than accepted by vote. Explicit interface implementation replaces unsafe automatic inheritance; required section metadata stays required; unknown acknowledgements cannot make a review complete; parser use is allowed where compilation needs it; stat/ctime is an optimization, not universal proof; Git status is insufficient for read-only evidence.

Each child contains its owned R3 reconciliation and at least one new unchecked regression assertion. The epic owns shared precedence; children own their particular contracts. Full source findings and corrected comments remain linked from their issues. The owner-approved Product Change is applied on the implementation branch; its thirty operations have one owning child each. Further evidence can trigger another bounded refinement under the precedence rules.

