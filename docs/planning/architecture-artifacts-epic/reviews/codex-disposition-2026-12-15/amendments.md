# Proposed issue amendments after external review

Status: reviewable local proposal. These additions do not supersede published R2 until incorporated coherently into the epic, affected children and Product Change. Every acceptance statement below is future work, not a passed test. Product choices in `decisions.md` remain recommendations.

## #129 — Shared authority, fixtures, qualification and readiness

**Ownership and precedence.** External review comments are evidence and recommendations. Their latest correction supersedes the earlier assessment within that review, but comments do not silently amend product authority or the epic. Incorporate accepted changes into the normative issue bodies and product proposal together. Reopen affected DoR checks rather than retaining an unconditional R1–R8 pass from before this review.

**Fixture producer.** #142 owns an early named slice `A14-PERF-SEED`, available after #130's registry contract is admitted. It delivers one deterministic seeded generator for F-PERF-S/L, their expected manifests and negative mutations. F-LARGE aliases the L presentation dataset. Generation does not depend on #142's final qualification or on completed consumer implementations. Record contract revision, seed, artifact/edge/consumer counts and authored byte counts; independent runs yield identical fixture bytes. The fixed seed covers the stated UTF-8, call-cycle and cross-section cases.

**Digest contract slice.** #134 owns `A05-DIGEST-CONTRACT`, specified and admitted after #130's registry without requiring #132 implementation. #132 consumes that contract for proposal guards; #134's full citation verifier later consumes #132's resolver. These are different slices, not cyclic whole-issue prerequisites.

**Admission.** #132/#133/#137/#139/#140 name that generator slice as a fixture input, never all of #142 as an upstream completion dependency. The epic's matrix and each child distinguish schema/API/fixture slices from whole-issue completion. R4 remains open until producers and delivery/admission points are named; R9/R10 remain open until their existing requirements are actually met.

**Qualification.** #142 owns one canonical measurement protocol and records a named conforming reference environment. Feature owners may replay it and attach evidence; the binding candidate run occurs in #142. Reuse an identical candidate/environment/workload result instead of repeating it, but a smoke test is not a passed feature performance criterion. A miss remains a miss. Add small-repository and first-query-after-edit observations without relaxing the S/L targets. Supported browser rows and human-study/release treatment must be accepted and reflected in product artifacts before qualification can be declared complete.

**Product traceability.** Publish a reviewable draft with one owning child per proposed operation, using `product-ownership.md`. Publication is not acceptance. Replace the draft's blanket “Open Questions: None” with the remaining support/release/experience choices until resolved. Historical analysis findings and execution acceptance remain distinct.

## #130 — Artifact and relationship contract

**Unit and metadata.** One typed artifact is one Markdown file identified by its leading frontmatter. The entire authored file is its citation unit; additional headings, examples and YAML-looking body text do not define additional artifacts. Narrative remains allowed without becoming a typed artifact. Do not flag fenced examples or ordinary thematic breaks as illegal nested frontmatter. Required typed metadata remains R2's `id`, `type`, `title`, `summary`, `arc42-section`, `status`. A section field inconsistent with its canonical containing section is a located diagnostic. Section README `description` and artifact `summary` have their separate purposes.

**Explicit interface implementation.** Keep one owner for each interface. An endpoint may use an interface it owns. A descendant block may use an ancestor-owned interface only if it explicitly declares `implements-interfaces: [<interface-id>]`; validate the ancestor/owner and include that declared edge in impact. Mere `part-of` is not delegation. A view of the same block does not create another interface identity. Publish cardinality and endpoint rules with the registry.

**Legacy and applicability.** Document supported legacy status mappings and preserve authored status; unsupported values are diagnosed, never assumed current. Unspecified applicability is unknown. ADRs may explicitly declare `decides-for: ["*"]` for all architecture units within the effective scope, without mixing `*` with IDs or materializing all-to-all edges. Concepts/constraints retain R2's explicit `applies-to` global form. Unscoped ADRs remain unknown until reviewed. Do not accept proposed ADRs automatically.

**Acceptance additions.** Two interfaces in two files produce two identities; body examples do not. A metadata/folder mismatch is diagnosed. Explicit descendant implementation validates and appears in impact; an undeclared or unrelated implementation fails. Legacy/current/proposed/unsupported states stay distinguishable. Product-qualified identity does not depend on a matching name.

## #131 — Templates and related example

Replace A02-AC5's unnamed fixture assistant with a deterministic routing manifest: the IF-RESERVE task selects interface and declared relevant scenario/concept guidance, reports selected paths and bytes, and does not load deployment guidance or all template bodies. Optional LLM trials are reported separately with model/environment and do not replace this reproducible contract.

Templates explain one-file artifact identity, required metadata and architecture-owned implementation detail versus product-owned meaning. The local-to-product transition applies to any reviewed equivalent product meaning, not only CTX. F-CORE includes the explicit interface implementation case from #130 and an integrated counterpart supplied with #135.

**Acceptance additions.** The routing manifest has exact expected selections/omissions. Standalone and reviewed product-bound examples preserve one editable product definition without inferring equivalence from similar names.

## #132 — Compiler, index, shared source inventory and proposals

**Inventory.** One configured discovery/exclusion result feeds graph compilation and reader/export selection. Outputs explicitly report an allowed typed unit they cannot render, instead of silently omitting it. CLI root overrides are named in the effective scope. Cache writes are confined to declared generated paths; `index` may create a self-ignoring `.arcshape/cache/.gitignore`, without changing the root ignore file or recommending that all `.arcshape/` be ignored.

**Freshness.** Stat data can accelerate change detection only under a documented and qualified filesystem contract. It is not universally equal to content identity. Preserve R2's same-size/restored-timestamp/config/inventory cases and portable fallback. Snapshot hashes describe the actual bytes read; changed inventory or observed concurrent edits trigger bounded retry and `SOURCE_CHANGED`. Do not claim an atomic repository transaction that the filesystem workflow cannot establish.

**Proposal base.** Retain read-only complete-file overlays. Each replacement records the expected current qualified ID and digest. A removal also records its expected current digest; an ID alone is insufficient to guard a newer version. New additions require target absence. A changed/missing base or unexpected existing target produces a located non-successful diagnostic, including `PROPOSAL_BASE_STALE` for changed content. Missing guards are invalid, not silently populated from current files. No query or verifier updates those guards. Use the #134 digest contract once admitted; resolve this dependency by a named contract slice, not a whole-issue cycle.

**Proposed guard representation.** A replacement's proposal-only frontmatter carries `replaces: {id: <qualified-current-id>, hash: <versioned-digest>}`. Repeated removals use `--remove <id>` with a matching repeatable `--expect-base <id>=<versioned-digest>` argument, recorded in the proposal's review instructions. Missing, duplicate conflicting or unused expected-base arguments are diagnosed; they are not fresh pins generated from today's sources. These are additions to the proposed CLI contract, not implemented options. Proposal-only guard metadata is removed deliberately when incorporating the reviewed future-state artifact, whose lifecycle/membership is also reviewed; no automated promotion is implied.

**Acceptance additions.** Same-size and restored-timestamp edits, changed roots, new/deleted paths and races retain truthful results. Repeat fixture generation is byte-identical. An ignored-file byte snapshot proves queries do not persist a rebuild. A proposal replacement and removal become invalid after their current targets change; a proposed addition conflicts if its ID subsequently appears. Base pins move with identity and do not pin a filename.

## #133 — Metadata discovery and decision context

**Legacy coverage.** Decision context reports bounded counts/stubs plus continuation for `unknownApplicability` and `unclassifiedSources` within the effective scope. Include unclassified narrative in constraints, strategy, concepts, ADRs, quality and risk sections conservatively; pure navigation indexes, generated examples and excluded sources are not automatically requirements. Section policy must cover quality/risk as well as Claude's suggested 02/04/08/09 subset. An empty authored relation set cannot prove that nothing applies. Report scope and unresolved classification. A reader acknowledgement is separate metadata and cannot change unknown/stale/unverified evidence into `reviewComplete=true`. Avoid a new mandatory provider or full-code scan.

**Budget.** Twenty is an item ceiling, not a guaranteed page size. The complete UTF-8 serialized envelope must remain within the byte limit. Metadata discovery can use relation counts instead of unbounded neighbor lists; explicit show/context operations retrieve neighbor detail. Omissions include bounded counts/reasons and a snapshot-bound cursor. Unknown-applicability diagnostics must obey the same budget.

**Startup.** Separate lightweight command dispatch from site/sync/browser publication dependencies. Query startup must not pay for jsdom, DOMPurify, Mermaid rendering or Puppeteer. Parsing needed by explicit compilation/citation operations remains allowed; no blanket ban on a legitimate Markdown parser. End-to-end measurement still includes the actual startup.

**Acceptance additions.** F-LEGACY plus one typed interface returns incomplete context with visible unknown/unclassified coverage; an acknowledgement does not clear it. A typed/scoped complete fixture can be complete only with required evidence current and selected. UTF-8-heavy summaries paginate safely. Record representative module loading and actual spawned timings; a mocked cheap CLI is insufficient. Exercise concurrent changes to selected and non-returned inventory members.

## #134 — Native citations and content signatures

Keep the citation unit aligned with #130. Freeze exact vectors before implementation; if adopting C12's public PDaC byte rule, explicitly revise R2's BOM policy and vectors before dependent implementation. ArcShape markers remain separately named and PDaC markers are unchanged. Invalid target encoding has an explicit diagnostic independently of how bytes can be hashed.

Typed relationships record topology; citations record a reviewed content version. Neither is automatically authored for every instance of the other. Whole-file pins conservatively detect metadata and prose edits. Self/cyclic pinned citations remain diagnosed; ordinary call cycles remain legal. A “marker-only change” explanation is informative and does not change `stale`, refresh a pin or assert semantic approval.

**Acceptance additions.** Vectors include BOM and invalid UTF-8 as well as existing newline/Unicode/whitespace cases. Two different consumer pins retain independent results. A cyclic typed graph without pins validates; a pinned citation cycle is explicit. No generated own digest enters the source.

## #135 — Optional ProductShape provider and reviewed bindings

The provider publishes its bounded public operation/schema/version/status mapping before integration. Reject write-producing commands such as the inspected `prodshape graph --format json`; verify the chosen public context/citation operations against each supported package version. Do not import private ProductShape implementation modules or execute repository-supplied code as a compatibility adapter. Test the declared 0.26.0 baseline; inspected 0.26.1 source alone does not qualify 0.26.0 or later releases.

Preserve original product diagnostics, including tampered/unresolved causes, when deriving the ArcShape outcome. Provider absence is normal without explicit product expansion; explicit references/expansion report unavailable honestly. Native operations never install or invoke a provider implicitly. Reviewed correspondence may involve CON/SH/PART/QA material as well as CTX; keep distinct architectural allocation/context and a resolvable local reference where needed, without a second product definition.

**Acceptance additions.** Snapshot the filesystem before/after each provider-backed read, including ignored/generated/untracked files. A clean `git status` alone is insufficient. Exercise stale/tampered/unresolved and process failures, non-default roots and a missing provider. No semantic binding is inferred from names.

## #136 — Existing validation command and policy

Before implementation publish the check × mode × flag table for structure, typed graph, Markdown links, native citations, product citations and coverage. State exactly whether each check runs and how warning/error/unavailable affect exit status. Preserve existing compatibility `--citations` semantics unless an explicit migration changes them. Strict policy never treats required unavailability or drift as verified.

Correct the stale-product label: compatibility may retain its warning/exit policy, but machine and text output must distinguish stale from wholly current results. Select and document one exact JSON migration rather than leaving an “or” in acceptance. Consume #135's shared mapping, not a second mapping. Validate proposal base guards, removals and additions from #132; useful diagnostics do not imply proposal success.

**Acceptance additions.** Execute every defined flag/mode cell with current, stale and unavailable fixtures. A stale warning never yields an unqualified “verified” text claim. Proposal guard failures are non-successful. Missing ProductShape without references remains a valid standalone state.

## #137 — Explainable impact, history and proposals

Report typed artifact and untyped Markdown coverage under the effective roots, separately from consumer coverage and bounded traversal omissions. Unknown content is a limitation, not an empty dependency set. Do not turn ordinary Markdown links into semantic edges in this scope.

Compile historical inputs from Git objects without modifying HEAD/index/worktree. Use the historical configuration with an explicitly supported contract adapter. Unsupported contract versions and missing Git objects are unavailable, never interpreted using today's roots as if equivalent. Explicitly declared interface implementation/delegation produces an explainable path.

Proposal analysis enforces #132's base guards and can still return useful base/proposal paths with a non-successful/incomplete result. Incorporated proposals remain an explicit maintainer operation; the guide requires immediate revalidation of the guarded base before incorporation, preserving newer current content. Do not add a promotion engine or suggest that Git merges two separately named files automatically.

**Acceptance additions.** Legacy plus typed content produces an untyped-coverage limitation. Historical-root changes are reported with both scopes. Stale replacement/removal and new-ID collision cannot produce clean comparison. Current/history/proposed paths and citation states remain distinct.

## #138 — Upgrade safety and adopter coverage

Extend the profile fixtures with observed out-of-section-09 ADR collections and localized layouts. Recognize only declared safe mappings; otherwise report reviewable conflicts. Preserve filenames/history and semantic content; do not normalize every layout by guesswork. Keep source-content preconditions, exact idempotence, interruption/recovery and later-edit guards from R2.

Recovery must preserve dirty, untracked and non-Git input. Git may assist recovery but is not the sole preimage store. Implement the smallest bounded local operation/preimage record that satisfies the declared contract. Dry-run produces no cache/checkpoint/ignore changes; apply writes only declared paths. Do not accept ADRs or refresh citation/evidence pins during migration.

**Acceptance additions.** Include a dirty and untracked source not committed in Git, an interrupted apply and a later edited target. Recovery preserves original bytes or reports a precise conflict without overwriting later edits. Run the same pre/post inventory checks on localized/unknown layouts. Missing coverage remains explicit.

## #76 — Standalone packaged guidance

Canonical authoring guidance comes from the installed ArcShape package and its declared projections. Repository development copies are not a second authority; the retired toolkit remains prohibited. Keep a small metadata routing entry with detailed references loaded on demand, respecting the existing byte budgets. Explain each step's purpose and avoid full-model preloading.

The workflow stops a compatibility claim on unknown applicability, unclassified relevant sources, stale required evidence or omitted required bodies. Acknowledgement does not clear those facts. Teach guarded proposals and explicit incorporation revalidation, read-only provider behavior, index cache status, and safe upgrade/recovery. Binding instructions cover reviewed product meaning in any relevant local kind.

**Acceptance additions.** A packed standalone install follows the bounded routing manifest without ProductShape or retired skills. A legacy decision journey surfaces the stop conditions. Record entry/reference byte counts and selected guidance paths; a simulated assistant assertion is not deterministic evidence.

## #139 — Explorer data, routing and offline modes

Keep the shared configured inventory and source fingerprint. Integrate with the existing site modes and expose the full desktop Explorer clearly. The proposed workspace has its own rail rather than retaining the reader's navigation beside it. Reuse source identities, provenance and assets; preserve links back to narrative and supported diagrams.

Define the exact HTML/CSP/local-resource strategy per output mode, using only packaged assets and safely encoded data. Existing CSP does not automatically permit new script resources. Verify all required browser/mode combinations instead of inferring `file://` behavior. Eliminate redundant full-body representations from the hosting path; bounded overview does not parse/render every body. Preserve snapshot fallback capability and label it explicitly.

Build provenance uses deterministic content identity and records dirty-source distinctions without volatile timestamps in canonical output. Do not publish excluded proposal or consumer bodies. An explicit proposal preview, if later added, must be labelled and separately invoked.

**Acceptance additions.** Byte-identical source/config/tool inputs yield byte-identical output. Dirty content changes the source fingerprint. Count body representations/resource sizes on S/L and demonstrate on-demand folder detail. Required local-file and non-root hosted deep links work offline with truthful snapshot labels.

## #140 — Desktop interaction and comprehension

Keep the 240px rail, flexible graph and 360px detail within the required desktop widths, using a workspace that replaces the legacy reader rail. Start with a useful small neighborhood; 120 nodes/300 edges is a cap, not a readability requirement to display the maximum on entry. Retain all source graph data and expose hidden counts/expansion.

Scope graph/list keyboard events so reader shortcuts cannot consume graph navigation. Theme changes, filters, selected IDs, breadcrumbs and back/forward remain coherent. Test dimmed neighbors, forced-colors, reduced motion and focus/text cues; neon is decorative reinforcement. No claim of 120-node legibility follows from render speed alone.

Replace the contradictory A12-AC7 closure gate only after C4 is accepted: #140 implements and prepares the five-task protocol; #142 records the actual six-reader evidence distinctly; #143 records the explicit publication decision. Preserve local-only, non-identifying study notes under the existing protocol. A failed or unrun human study is never reported as passed.

**Acceptance additions.** At both desktop sizes exercise tile → graph → detail and return to source. Keyboard/touch/hover paths agree; forced colors and theme/history changes preserve state. Record human evidence separately from automation and apply the accepted release gate without making implementation closure depend accidentally on recruitment.

## #141 — Existing reader, diagrams and exports

Use the configured inventory and exclusion policy for Obsidian and Confluence as well as site generation. Default exports exclude unselected proposals, caches and private consumers. Preserve ordinary narrative and canonical native/Mermaid sources; no conversion into another diagram language.

Where an external format strips HTML citation comments, display a supported provenance/drift label or report the limitation. An export is a projection of repository truth, not a verifiable round-trip source or new canonical authority. Current/proposed/historical distinctions remain visible where the format supports them and explicit otherwise.

**Acceptance additions.** Export a fixture containing a valid current artifact, proposal, cache and live citation. Only allowed current content is exported; stripped verification markers do not become a verified-state claim. A typed file outside the old loader layout is rendered or explicitly diagnosed as unsupported by that output.

## #142 — Early fixtures and final qualification

Deliver `A14-PERF-SEED` after the registry contract, before dependent measurements. Later complete the packed-candidate matrix with exact OS/Node/provider versions, fixture identity, browser engine/version/output-mode rows, workload bytes and full raw timing samples. Pin the reference runner/image identity rather than relying on a mutable label or assumed CPU count.

Read-only assertions compare effective-root and managed-output inventories and content, including hidden/ignored/untracked files; process exit status and clean Git status do not prove this. Network assertions state scope: an isolated packed standalone workflow makes no automatic installation or external runtime/provider request; explicitly invoked publication/provider operations keep their separately declared behavior.

Add the legacy incomplete-decision journey, guarded replacement/removal/addition proposal cases, explicit interface implementation, dirty/non-Git recovery, source-race paths and stale-product status migration to the shared matrix. Required feature owners remain responsible for their outcomes; reuse evidence without weakening criteria. Keep human study, automated qualification, approval, package publication and real-adopter acceptance as separate states.

**Acceptance additions.** Each required row has actual evidence or an explicit unmet condition. No missing runner/browser/reader row is counted as a pass. S/L generator reproducibility and sizes are checked before measurements; a stress result does not replace the ordinary-repository observations.

## #143 — Guidance and rollout

Document actual candidate behavior and the accepted decisions for browser support, Explorer modes, human evidence and release eligibility. Distinguish package update, guidance update and architecture migration. One canonical guide is linked from release notes; replay that guide against the exact packed candidate even when it references #142's common journey.

Name which incomplete surfaces can be present in a public release and how they are isolated before merging them into the release line. The existing workflow's `pre.json` mode is a freeze, not a working prerelease publisher. Retain existing publication approvals; do not claim a new channel exists. Include exact JSON/exit/flag migrations, provider support and constraints, deterministic-build provenance, committed versus ignored `.arcshape/` files, guarded proposal incorporation and recovery instructions.

**Acceptance additions.** The guide's invocations, failure paths and optional dependencies replay on the same candidate as qualification. Release metadata links measured/browser/human evidence and explicitly records unmet rows. No implementation result is substituted for approval or publication, and no content signature is advertised as semantic truth.
