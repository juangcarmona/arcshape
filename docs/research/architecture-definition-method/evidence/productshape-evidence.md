# ProductShape / PDaC evidence for an ArcShape methodology

Research date: 2026-12-14. Read-only research. No memory, retired toolkit, skills, commands, templates or workflows loaded/followed. No source checkout edits or remote writes. Paths below are relative to the verified clean tree unless stated otherwise.

## Provenance and reproducibility

- Initial path `/srv/repos/juangcarmona/productshape`: branch `chore/309-security-dependency-updates`, HEAD `2e5f465472875f2c81e3cb91e3a9070089808a29` (2026-10-24), origin `https://github.com/juangcarmona/productshape.git`. Dirty checkout contains extensive skill removals, AGENTS changes and historical evidence removals; left untouched.
- Existing clean worktree `/home/juan/.codex/worktrees/ael-research/productshape`: HEAD `73206cd3f530ead361e73221e17f50f5126f1cce`, branch `research/ael-explorer`. `git status --short` empty. Existing research worktree, not created or modified by this investigation.
- `git ls-remote origin refs/heads/main` returned `73206cd3f530ead361e73221e17f50f5126f1cce`; this binds observations to actual remote main at research time without fetch.
- Package metadata at this SHA: `@prodshape/core@0.28.0` (`src/packages/core/package.json:1-20`); `@prodshape/cli@0.26.1` (`src/packages/cli/package.json:1-13`). These are repository/package metadata, not an npm registry freshness check.
- `.product/config.yaml:1-21`: self-model currently selects `v1alpha1`, warnings-as-errors false, generated area `.product/generated`, consumers `openspec`. Supporting v1alpha2 in the engine does not mean this repository's current model opts in.
- Remote normative spec main observed via `git ls-remote https://github.com/product-definition-as-code/spec.git refs/heads/main`: `b01aca1b511fdc70468bd1badf449cc81f32543b`.
- Qualification workflow `.github/workflows/pdac-v030.yml:12-15` pins **spec `197353d4ab82e107ec277458bf81354617d62e7b` + `pdac-conformance@1.1.0`**. Lines 35-51 build/pack CLI, install package outside workspace, run external conformance with isolated CLI + trusted adapter. README:209-217 reports published CLI 0.26.1 passed 147/147 v0.3.0/v1alpha2 cases including optional Verification Evidence, no skips. This investigation did not reproduce that qualification and makes no independent-validation claim.

Useful immutable sources:

- ProductShape tree: https://github.com/juangcarmona/productshape/tree/73206cd3f530ead361e73221e17f50f5126f1cce
- Core citation implementation: https://github.com/juangcarmona/productshape/blob/73206cd3f530ead361e73221e17f50f5126f1cce/src/packages/core/src/citations.ts
- PDaC citation contract verified in browser: https://github.com/product-definition-as-code/spec/blob/main/spec/citation-contract.md
- PDaC relationship contract verified in browser: https://github.com/product-definition-as-code/spec/blob/main/spec/relationships.md
- Immutable current spec contract: https://github.com/product-definition-as-code/spec/blob/b01aca1b511fdc70468bd1badf449cc81f32543b/spec/citation-contract.md
- Qualification-bound spec contract: https://github.com/product-definition-as-code/spec/blob/197353d4ab82e107ec277458bf81354617d62e7b/spec/citation-contract.md
- Qualification release evidence entry point: https://github.com/product-definition-as-code/spec/blob/main/docs/releases/v0.3.0.md

## 1. What actually makes PDaC work

It is a typed graph of **independently addressable knowledge artifacts**, not a document heading hierarchy. ProductShape's reusable achievement is the combination of explicit authority, immutable identity, constrained relationship vocabulary, deterministic validation, planned changes, and pinned external reliance. The citation syntax is only the outer boundary.

### Artifact identity and shape

- `src/packages/core/src/artifact.ts:1-37`: v1alpha1 has actor, journey, use-case, business-rule, domain-term, bounded-context, functional-requirement, quality-requirement, constraint, structured-behaviour. v1alpha2 adds domain-lifecycle. Product Change is a distinct document kind, not a product graph node family.
- Same file:48-89 defines required body sections per kind; 109-122 maps conventional folders; 124-130 defines expected filename. Identity is stable ID, not path or number.
- `model.ts:37-45`: discover every `.md` under the configured model except root `index.md`; 48-97 parse frontmatter, validate schema/body, hash original bytes and retain artifact; 100-115 load baseline.
- `schema-registry.ts:15-38,40-79`: schemas are bundled and version-selected; schema docs are also used to derive frontmatter references. The implementation is closed over product kinds even though loading schemas from a directory is supported.
- `schemas/common.schema.json:7-14`: artifact lifecycle `draft|active|deprecated|retired`; change lifecycle `draft|proposed|approved|applied|rejected|superseded`.

### Typed semantic graph

- `relationships.ts:20-27,31-115,117-171`: each relation specification defines source type, canonical authored field, allowed target types and impact polarity. v1alpha2 changes semantics as well as schema.
- Dependency examples: UC.primary-actor → actor, UC.bounded-context → BC, UC.governed-by → BR, FR.derived-from → UC/BR/CON/(LC in v2), domain-term.defined-in → BC.
- Governance examples: QR.applies-to → journey/UC/BC/LC; CON.applies-to → same; BR.applies-to → journey/BC in v2. Absent constraint scope is product-wide; empty list is different from absence in v2.
- `graph.ts:28-64`: graph is derived from artifacts, nodes/edges sorted, incoming/outgoing indexes derived, no authored reverse links. `ownedTerms`:66-71 derives reverse term ownership.
- `relationships.ts:183-227`: extraction handles scalar/list fields, one array-member segment (`steps[].use-case`, `verification[].scenario-ref`) and nested property paths. This is a useful implementation seam, not a universal model language.
- `docs/methodology/product-graph.md:23-41`: single authored direction, reverse views and generated graph are disposable derivatives. It explicitly puts relationship contracts in the independent PDaC spec.
- `validate.ts:20-95`: unique IDs, all references resolve, target kinds permitted, active cannot depend on retired; deprecated target warning. 130-157 requirement-to-actor connectivity check; 159-235 orphan knowledge rules; v2 lifecycle checks at 238.
- This graph is **not a tree**. Domains, behavior, obligations and vocabulary crosscut one another. Architecture likewise should not force all relationships into C4 nesting.

### Three independent meanings of impact

1. **Structural traversal**: `impact.ts:46-113` BFS with direction/depth; outputs direct/transitive nodes and first reaching edge. It makes no semantic claim.
2. **Questioned candidates**: `impact.ts:115-158` one authored hop, using polarity: target changes question dependency source; governance changes question either end. Every coupling remains visible rather than only de-duplicating artifacts.
3. **Change accounting** (v2): `impact-accounting.ts:22-77` derives effective digest changes and direct causes from union of before/after edges, preserving added/removed/existing dispositions. An unchanged candidate must be changed in the proposal or acknowledged `unaffected`; global constraints produce product-scope causes. It does not recursively seed candidates. `:79-139` validates acknowledgment against candidate digest, cause digest and actual derived cause; `:143-157` unresolved is warning during validation and error at apply.

This is more valuable to port than a large graph visualization: a graph can compute questions; a human records answers grounded in exact content. Acknowledgment loses validity when either the questioned artifact or cause changes.

## 2. Citation contract and limits

### What a citation promises

`citations.ts:35-59`: target stable ID, whole-artifact digest, optional scenario anchor; source file + point of use; carrier kind; optional embedded text. This proves **which exact canonical bytes were relied on**, not that the consumer correctly interpreted or implemented them.

- `digest.ts:3-34`: SHA-256 over original bytes after CRLF and lone CR normalization to LF, `sha256:<lowercase hex>`. No frontmatter removal, whitespace normalization, key sorting, Unicode normalization, BOM removal or semantic hashing. Invalid UTF-8 bytes retained via latin1 round trip.
- `citations.ts:74-81`: exact token `pdac:cite`; closed attributes in order `id`, `digest`, optional `anchor`; unknown/repeated/out-of-order attributes fail.
- `:192-314`: adjacent `<stem>.citations.yml/.yaml` sidecar, closed mapping records, strict single YAML document, no YAML aliases/anchors/tags/merge keys; canonical form top-level `citations` list. Legacy brace payload and bare YAML sequence accepted by reader as nonconforming extensions, not new writer formats.
- `:318-326,432-453`: recursive discovery only `.md/.yaml/.yml`, dot false, skips node_modules; sidecar allows citations for other source formats because sidecar is scanned directly. It does not generally scan arbitrary source code formats automatically.
- `:341-416`: one carrier per consumer, embedded payload plus sidecar conflicts are errors; orphaned sidecar fails.
- `:462-479`: anchor resolver only `frontmatter.verification[].id`. Anchors are **not arbitrary Markdown headings, architecture component IDs or fragments**.
- `:503-607`: precedence invalid digest → unresolved ID → unresolved anchor → tampered embedding → stale digest → current. Stale is warning by default; malformed/unresolved/tampered are errors.
- `:575-590`: tampered means embedded bytes hash differently from recorded digest, even if canonical current text has also changed. This protects representation fidelity; it is not a signature/authenticity/security guarantee.
- `:594-606`: any normalized-byte edit to cited artifact makes citation stale, including prose, unrelated section, frontmatter formatting. Anchor does not narrow digest scope. Pure move preserves digest/identity.
- `:637-674`: affected citation set uses effective artifact diff, not operations declared in proposal. A no-op modification causes no actual citation change; removal predicts unresolved; changed target usually predicts stale.
- `:697-724`: emitter rejects nonproduct ID prefixes; payload emits only native comment payload, caller adds comment wrapper. `marker-block` writing explicitly refused without entire projection.

### Coverage / vacuous success

- `consumers.ts:1-21,66-85,166-253`: provider enumerates **expected** documents. Each declares `pdac-scope: cited` (bound with ≥1 citation) or `none` (exempt with human reason and no citations); absence is unclassified failure. A citation alone does not classify the document.
- CLI `commands/citations.ts:169-177` distinguishes recursive scanning from population-aware verification: ordinary scanning validates citations found but cannot claim all expected consumers are bound. `--provider openspec|speckit` implements population-aware mode. Current/history treated separately.
- `live-citations.ts:8-48`: v2 default live scan covers repository but excludes product completed/rejected/superseded archives and applying container; explicitly selected current evidence adapters added separately.
- Architecture should reuse this distinction. CI must report which documents/population were checked. Zero found citations is not evidence that an architectural constraint has no consumers.

### Existing CLI, from source (not all executed here)

`src/packages/cli/src/program.ts` (latest SHA line numbers can shift ~8-25 from older checkout):

```text
prodshape validate --format json [--consumers <path>] [--write-generated]
prodshape inspect <id> --format json
prodshape impact <id> --direction incoming|outgoing|both --depth <n> --format json
prodshape context <ids...> --depth <n> --format markdown|json
prodshape cite --id <id> --file <artifact-path> [--anchor <scenario-id>] --form payload|sidecar-ledger
prodshape citations verify [target] [--provider openspec|speckit] --format json
prodshape change validate [id] --format json
prodshape change apply <id> --dry-run --format json
prodshape schema [kind] --format json
prodshape template [kind]
```

Commands listed for API/UX evidence; no template command executed and no templates loaded. `commands/context.ts:37-48,73-110,123-145` renders cited canonical artifact text plus cited related-artifact listing, deterministic, derived and noncanonical. This pattern is directly useful for architecture context intake for SDD agents.

IMPORTANT: `commands/graph.ts:28-38` writes generated outputs unconditionally even with `--format json` or mermaid; html additionally writes Explorer and deletes old snapshot filename. Therefore graph command was not run during read-only research.

## 3. Authority and changes

- `repository.ts:89-103`: accepted baseline model only; proposals and inert archives do not enter graph/reference resolution.
- `changes.ts:82-129`: proposal contains change intent + complete future-state artifacts under proposed/. No body patch application is needed to reconstruct candidate state.
- `overlay.ts:10-22`: pure virtual replace/remove/add. `:24-99` declared ops match future artifacts both directions; `:101-129` detects concurrent overlapping modify/remove; `:220-260` rebuilds and validates complete overlay, removal-specific dangling references and v2 accounting.
- `apply.ts:120-134`: `approved` is explicit prerequisite. Human product approval is not inferred by tool success.
- `apply.ts:137-184`: checks touched baseline artifact bytes against base Git revision; Git failure refuses, does not silently pass. No-baseline sentinel only CHG-INITIAL/0000000.
- `apply.ts:186-193`: v2 refuses any unresolved impact accounting.
- `apply.ts:195-242`: materializes full proposed artifacts, preserves existing modified artifact location, sets applied and moves change to completed archive. Comment explicitly distinguishes applied from accepted: merge is acceptance. Tool never commits/merges itself.
- `apply.ts:35-46,75-98`: diff computed from effective result digests; operations no-op is absent from diff.
- `overlay.ts:180-205`: approved proposal with syntactic open-question list is a warning, not evidence question was answered. Tools cannot verify the legitimacy of human approval or semantic quality of exemption reasons.

For ArcShape, distinguish design intent, approved architecture baseline, observed implementation, decision rationale, evidence and rendered views. A rendered diagram must not silently become architecture authority merely because it was generated from code.

## 4. What is portable / what must change

**Portable normative patterns** (derive a separately versioned architecture contract, do not claim architecture docs conform to PDaC):

- Canonical Markdown+metadata, stable IDs, version-selected closed schemas; diagrams/graphs/indexes projections.
- One authored direction per semantic relation; declared valid endpoints; reverse views derived.
- Reference integrity and lifecycle validation, deterministic diagnostics/reporting.
- Byte-based normalized digest and citation status/precedence; exact carriers or explicit new domain-specific version rather than permissive ambiguity.
- Candidate overlays, complete future-state artifacts, effective diff, concurrent conflicts, baseline pinning.
- Explicit consumer population vs opportunistic scanning; human exemption records.
- Direct-impact candidate accounting with content-pinned rationale, structural/semantic distinction.
- Bounded context projections with ready-made citations for downstream agents.

**ProductShape implementation details to avoid copying into architecture semantics**:

- Hardcoded product families and ID prefixes (`artifact.ts`, `schema-registry.ts`, `emitCitation`), actor reachability/orphan knowledge rules, `verification[].id` anchors, `.product/config.yaml`, product model/changes folder assumptions, `PRODUCTxxx` codes, `pdac-scope` and `pdac:cite` names, global-constraint product scope.
- Bounded Context is product language boundary (`docs/limitations.md:34`), not necessarily service, code module or deployment unit. Do not equate BC with C4 container/component automatically.
- Feature/requirement verification is not architecture fitness evidence. Observation of code/deployment should have different epistemic status from an accepted design decision.
- A file is currently the citation unit. Large arc42 section files would make irrelevant changes invalidate many consumers; architecture needs smaller deliberately citable artifacts and/or stable typed units **before** introducing fragment digests.
- Do not add a `model` or `namespace` attribute to existing pdac payloads: closed grammar deliberately rejects it. A generic carrier requires a new version/spec or independent token; preserve old reader/writer conformance.
- No shared remote registry, cross-repository resolution or graph DB currently exists (`docs/limitations.md:20-44`). Cross-repository citations require locator + model authority + immutable revision/digest + offline resolution/lock/provenance semantics; stable ID alone is insufficient.

## 5. Packaging options and recommended sequencing

1. **Depend directly on @prodshape/core**: low initial effort for normalized digest, graph structures and diagnostic ordering, but package imports/IDs/anchors/paths/validators/diagnostic contracts are product-coupled. Turning ArcShape into a consumer of ProductShape's whole core creates product→architecture ownership coupling. Prefer not as permanent architecture.
2. **Independent ArcShape contract + minimal dedicated implementation first**: keeps domain semantics and lifecycle explicit; conformance vectors can be reused conceptually. Cost duplicate low-level implementation; risk divergence if manually copied wholesale. Good for research prototype if narrow and tested, with no promise of genericity.
3. **Extract a small shared infrastructure package behind two domain adapters**: likely best long-term, only after architecture pilot proves the second domain. Candidate scope: normalized-byte digests, generic target identity/resolver interface, carrier parsing configured by domain namespace, status evaluator, deterministic graph/traversal primitives and stable diagnostics envelopes. Product/architecture schemas, graph relation semantics, anchor resolver, lifecycle, scope population and approval policy remain adapters. Share tests of byte normalization/closed grammar/status precedence; retain independent PDaC conformance to prove no compatibility regression.
4. **Create universal modeling platform/metamodel/plugin system immediately**: not justified by evidence. Scope explosion, schema extension governance and migration burden before architectural artifact granularity is settled. ProductShape intentionally excludes universal plugin architecture.

Recommendation: **normative architecture semantics first, narrow pilot second, shared kernel extraction third**. Do not start by genericizing ProductShape. Define generic interfaces from two real domains rather than imagining all future kinds. An independent shared citation spec could be useful later; changing PDaC itself requires its own methodology/spec authority.

## 6. Architecture-specific methodology consequences

- Use at least two relation systems: **containment/decomposition** (acyclic, typed C4-compatible nesting) and **semantic dependencies/correspondences** (cycles can be legitimate). Add mappings from artifact graph to arc42 views; section number is not ontology identity.
- Give independently valuable architectural claims stable IDs: responsibilities/boundaries, interfaces/contracts, architectural decisions, constraints/principles, quality scenarios, deployment choices, crosscutting concepts. Not every class, paragraph or rendered box needs a node.
- An interface can be consumed without a consumer depending on an entire ADR history. A decision can explain the choice; a stable contract can state the current obligation. Superseding a decision and evolving a contract have different lifecycles.
- Distinguish product→architecture trace (`realizes`, `satisfies`, `constrained-by` with product citation) from architecture→implementation evidence (`implemented-by`, observed deployment, fitness check). Current product obligations should be cited from their authority, not copied and reauthored under new architecture IDs.
- Each relation must state impact policy. `depends-on` suggests inverse change questioning; `governs/applies-to` bilateral review; containment may have asymmetric aggregate/child review; evidence verifies a claim but changing a report must not automatically invalidate architectural intent. Do not assume one graph traversal represents all impacts.
- Architecture should explicitly support baseline vs desired and observed realization. PDaC's proposal overlay gives desired future state, but does not model actual runtime qualification.
- **Digest freshness != validity**: current citation proves the bytes still match; a design can be wrong, implementation can violate it, a quality scenario can be untested. Report separate judgments.
- Pilot with product changes that force genuinely architectural review: cross-component interface evolution; security boundary/auth propagation; shared datastore split; deployment topology/failure mode; ADR supersession with current contract preserved. Record false-positive review cost and missed candidates, not graph density as success.

## 7. Runtime observations and limits

Attempts were made without installing dependencies or writing repository output:

1. Full source import `node --import tsx --input-type=module -e 'import { openRepository,... } from "./src/packages/core/src/index.ts"; ...'` in old checkout failed `ERR_MODULE_NOT_FOUND: Cannot find package ajv imported from .../config.ts`.
2. Existing built CLI `node src/packages/cli/dist/bin.js --version` failed `ERR_MODULE_NOT_FOUND: Cannot find package commander imported from .../dist/bin.js`.
3. Latest clean worktree has no node_modules or built dist. Therefore no CLI validation/citation counts or full tests are claimed. No installs, symlinks, builds or workspace repairs were performed.
4. Pure source digest/graph/impact modules run successfully through existing tsx. These files are byte-identical between initial HEAD and verified main (git diff confirms), so the small checks apply to observed current engine modules:
   - LF vs CRLF digest identical: true.
   - LF vs lone CR digest identical: true.
   - Adding UTF-8 BOM changes digest: true.
   - A concrete graph ACT-A ←primary-actor— UC-A →bounded-context BC-A and FR-A →derived-from UC-A: `analyzeImpact(ACT-A,{direction:'both'})` returns UC-A, FR-A but **not BC-A**, although BC-A is in the undirected connected neighborhood. Source `impact.ts:63-95` seeds incoming/outgoing walks once and retains direction along each walk; `both` is not arbitrary undirected traversal and never switches direction at an intermediate node. This is not automatically a bug (API can define this), but architecture context/impact must specify semantics precisely rather than equate it with all connected elements.
5. Source graph sort uses localeCompare while diagnostic/citation affected-report sort uses explicit code-point ordering (`graph.ts:24-25,52-53`; `diagnostics.ts:76-91`; `citations.ts:666-674`). With constrained ASCII IDs this is usually stable; a generic shared kernel should use one explicitly specified comparator and test locale-sensitive Unicode when permitted.

No claims here depend on inferred customer counts. The user's evidence of utility in >30 projects remains user testimony; local source and qualification evidence establish mechanism and bounded executable claims, not that usage statistic.
