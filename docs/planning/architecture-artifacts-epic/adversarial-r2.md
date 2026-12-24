# Individual adversarial review — R2

This is direct primary-agent analysis, not a claimed independent/multi-model or human evaluation. Each issue records its attack, failure, resolution and new future acceptance.

## #130 — Define the versioned architecture artifact and relationship contract

Challenge: Could a standalone user cite necessary product context, or does the artifact taxonomy quietly require ProductShape? Could implementers keep reopening names/status/schema decisions?

Failure: Local intent had no explicit citable family; vague identity/status choices could diverge between templates, graph and provider.

Resolution: Add the small local context-definition family; fix required metadata, lifecycle, prefixes, namespaces/config and profile rules in the R2 contract. Keep integrated intent as a direct ProductShape citation. #130 materializes these decisions; no second product model.

Scope: Owns the R2 authoring/authority registry, local-context template contract and minimal conformance manifest; no new methodology or graph authoring format.

## #131 — Ship granular arc42 templates and a complete related example

Challenge: Do detailed templates help an AI or force it to read nineteen families and the whole manual? Are examples drifting into another canonical model?

Failure: Template coverage alone does not ensure selective guidance; a large skill or copied example corpus would recreate context overload.

Resolution: Ship a small routing/catalog index with descriptive summaries, link per-family details and one reusable worked example. Expose one local-context example and let #135 own the integrated binding. No all-template preload; guidance budgets are checked by #76/#142.

Scope: Owns on-demand template/reference organization and complete F-CORE narrative, including evidence links, uncertainty and extraction/merge criteria.

## #132 — Compile Markdown artifacts into one deterministic architecture graph

Challenge: How can querying be fast if every command reparses the entire architecture? Can a stale cache look valid after same-size edits or a proposal replace current truth?

Failure: There was no assigned index command/cache lifecycle, and a shortcut based on mtime or Git HEAD could return obsolete decisions.

Resolution: Own index/index --check, the disposable metadata/relation/citation index, content-bound snapshots and stale/corrupt-cache fallback. Add explicit virtual-overlay semantics and preserve current/proposed separation. Query latency never excuses stale results.

Scope: Owns index construction/freshness/envelope and virtual graph overlays; query rendering stays #133 and complete semantic judgement remains outside the compiler.

## #133 — Add artifact inspection, metadata discovery and bounded context commands

Challenge: Can any assistant obtain the right detail quickly without a hidden full-context preload? Does a byte budget accidentally cut a guarantee or hide a missing ADR?

Failure: A body-only byte limit omitted envelope overhead; retrieval lacked a named pre-decision profile, continuation contract and end-to-end latency target.

Resolution: Use the R2 total serialized 16 KiB default, 20-item discovery, whole-unit omissions, explicit --max-bytes and snapshot-bound continuation. Add --purpose decision over typed applicability/decision/ancestry edges. Measure complete CLI latency with content freshness.

Scope: Owns provider-neutral bounded CLI retrieval and decision-context presentation; no embeddings, daemon or automatic approval command.

## #134 — Add architecture citations and versioned content signatures

Challenge: Are signatures reproducible and usable now, or still a future decision? Could documentation markers, cyclic pins or a moved link create false verification?

Failure: Hash/marker policy was unresolved and full-content pinning could be conflated with approval or navigation validity.

Resolution: Fix arcshape:cite and sha256-v1 normalization in R2; emit readable navigation plus explicit marker, parse actual comment nodes, retain all six outcomes and distinguish stale links from stable-ID target resolution.

Scope: Owns exact citation grammar/vector implementation and static readable representation; no subsection pins, silent re-signing or PDaC grammar changes.

## #135 — Make ProductShape references an optional provider with explicit authority

Challenge: Does optional integration become a runtime/latency dependency? Can losing the provider silently recreate product definitions or certify draft artifacts?

Failure: Optional-product metadata expansion could leak into every native query; local-to-product correspondence and stale subprocess outcomes needed explicit coverage.

Resolution: Keep native queries independent and expansion opt-in; expose snapshot/coverage/provider availability, public accepted baseline only, bounded timeout/output and reviewed local-context binding. Real integrated examples live here.

Scope: Owns optional provider adapters and integration extensions; no product schema extension, auto-install, full-model preload or fixed product-path assumption.

## #136 — Extend arcshape validate for artifact graphs, citations and strict policy

Challenge: What exactly is validated before a decision, and can a green result come from an empty/stale/partial graph? Does strict mean every document must be rewritten?

Failure: Validation had no concrete virtual-proposal entry point; cache freshness and completeness might be mistaken for semantic approval.

Resolution: Add validate --proposal <directory> [--remove <id>], inspect the shared fresh snapshot and return separate structural, citation and coverage statuses. Keep read-only/compatibility/strict exit rules; unknown/unavailable required checks never produce false success.

Scope: Owns current/virtual-proposal validation using the same compiler and resolvers, without introducing a second validator or a generic architecture change engine.

## #137 — Add explainable impact and architecture revision comparison

Challenge: Will the engine miss deletion dependants or unrecorded dependencies and still claim complete impact? Can an AI compare a proposal before committing it?

Failure: Revision comparison existed, but the explicit proposal path and distinction between declared coverage and complete semantic impact were under-specified.

Resolution: Support the R2 virtual proposal and repeatable --remove; preserve base and proposed graphs/citation consumers and explain source paths. Bound traversal/output and report uncovered relationships or consumers honestly.

Scope: Owns structural impact of current/history/proposal inputs and bounded decision-relevant paths; no semantic impact oracle or extra UI overlay.

## #138 — Add a safe adoption upgrade command and resumable migration plans

Challenge: Can an adopter actually discover and upgrade both legacy layouts without losing IDs, pins, diagrams or edits? Does a repeated plan look stale, and can rollback erase later work?

Failure: Supported source profiles, dry-run cache behavior and concrete apply/resume/rollback command semantics needed closure.

Resolution: Support documented legacy-flat, legacy-directory, mixed-v1 and v1 profiles by content/manifest evidence, not installed CLI version alone. --dry-run is no-write, --apply resumes a recognized plan, --rollback <plan-file> uses owned checkpoints and refuses later user edits. Unknown or ambiguous state is a conflict, not a guess.

Scope: Owns safe deterministic adoption transformations plus documented manual extraction/binding work; package/capability updates and semantic acceptance remain separate.

## #76 — Make ArcShape authoring and upgrade skills standalone and graph-aware

Challenge: Will excellent detailed guidance overwhelm the assistant before it can ask a useful question? Can a small entry point still enforce evidence, decisions and unknowns across every provider?

Failure: Provider-neutral guidance had no enforceable context budget or complete query-before-decision playbook.

Resolution: Use <=4 KiB workflow entry files and <=2 KiB routing overview; link granular detailed references with metadata. Teach discover→bounded decision context→selected evidence→impact→virtual proposal validation→maintainer review. Never preload every template or architecture body.

Scope: Owns compact entry guidance, on-demand reference routing and provider projection checks; no bespoke LLM API, retired Toolkit, token-claim benchmark or automatic decision authority.

## #139 — Build the Architecture Explorer data pipeline and reader navigation

Challenge: Does desktop exploration work offline from a file URL, or depend on fetch/CDN/backend behavior that only worked in development? Is a static build mislabelled as live truth?

Failure: The data pipeline had no explicit offline chunk/routing requirement and could over-publish consumer bodies or hide snapshot age.

Resolution: Generate a metadata-first dataset with locally loadable optional body resources and hash-based ID routes; no fetch-only file-URL assumption. Label build/source fingerprint and as-of citation/provider status. Publish only allowed architecture detail, not arbitrary consumer bodies.

Scope: Owns static desktop data/navigation/offline resources and full-versus-self-contained capability split; #140 owns desktop composition/interactions.

## #140 — Design the Architecture Explorer tiles, details and neon relationship interactions

Challenge: Is this an excellent desktop architecture workspace or only a small responsive graph with hover effects? Can a user keep context while inspecting details, and can large graphs remain usable?

Failure: Desktop composition, first-class navigation/detail coexistence and measurable interaction budgets were missing.

Resolution: Adopt the R2 desktop three-pane workspace at both stated sizes, bounded graph with hidden counts, persistent selected artifact, neon input parity, on-demand detail and stable history. Use explicit browser latency limits and a defined comprehension protocol.

Scope: Owns desktop overview/graph/detail experience and accessible narrow adaptation. This is a static web workspace, not a native desktop app or replacement for authored diagrams.

## #141 — Preserve Markdown, ADR, diagram and external documentation compatibility

Challenge: Will citation markers disappear in ordinary Markdown or external exports and become false product definitions? Will the new Explorer break existing ADR/diagram/source links?

Failure: Export freshness and navigation mapping had to cover the fixed marker and desktop routes rather than unspecified future syntax.

Resolution: Use readable links plus source-identity/freshness mapping for R2 native/PDaC citations, preserve ADR/native/Mermaid paths, and explicitly label unsupported interactive/live behavior. External fixture conversions remain opt-in and source-preserving.

Scope: Owns Markdown/Obsidian/Confluence fixture compatibility and canonical provenance, not real workspace publication or a new content store.

## #142 — Qualify clean installs, adopter migrations and the complete architecture workflow

Challenge: Can local happy-path tests hide a slow, stale, oversized or non-desktop product? Could excellence be declared on synthetic in-process numbers while the actual CLI takes seconds?

Failure: The previous matrix had no fixed timing/context/desktop failure oracles and no comprehensive conversation-to-issue coverage check.

Resolution: Own the exact F-PERF-S/L protocol, spawned CLI/byte/freshness/UI measures, required negative paths and complete original-intent matrix. Never claim a target met before measuring or use a cached stale answer as a speed win.

Scope: Owns qualification evidence across clean packed runtime, native queries, optional provider, desktop/offline views, upgrade and proposal checks; feature owners still run their tests.

## #143 — Publish adoption guidance and prepare a versioned rollout

Challenge: Will release documentation sell milliseconds, desktop excellence or universal AI compatibility before those things were actually qualified? Is the upgrade path discoverable to current adopters?

Failure: Documentation readiness could retain vague promises or examples that assume a running local development checkout.

Resolution: Document the fixed index/query/decision/proposal/citation/upgrade surfaces, desktop and file/static modes, measured limits and exact qualification environments. Start with a brief adopter route; provide on-demand detail instead of a giant onboarding prompt.

Scope: Owns concise adoption/release guides and truthful qualified support, not publication or a declaration that all AI decisions are automatically correct.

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


Checks: {"individual_reviews": 15, "coverage_objectives": 15, "future_acceptance_cases": 100, "issue_size_limit": "pass", "unique_acceptance_ids": "pass", "product_change_counts": {"add": 18, "modify": 12, "remove": 0}}

Product overlay remains draft. Timing targets and comprehension protocol are proposed acceptance, not measured success.
