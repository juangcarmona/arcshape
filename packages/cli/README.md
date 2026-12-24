# ArcShape

## In-process architecture metadata

`@arcshape/cli/architecture-artifacts/queries` exports
`openArchitectureMetadataSnapshot({ root, statuses, scopeOptions })` for callers
that need repeated metadata lookups from one validated graph. The returned
handle is immutable and explicitly snapshot-as-of: edits after opening do not
refresh it. Open a new handle to observe a newly verified source snapshot.
`lookupArtifactMetadata(id, { maxBytes })` returns bounded metadata without
artifact bodies; its default serialized UTF-8 budget is 16 KiB. This API is a
secondary in-process lookup and does not replace the freshness and timing
contract of the ordinary CLI queries.

ArcShape is an npm-installable deterministic CLI and a separately managed package of agent skills for creating and maintaining Markdown architecture documentation with [arc42](https://arc42.org/). Its generated reader site is designed for technical and non-technical readers.

For an existing repository, start with the [short adoption guide](ADOPTION.md). It keeps package updates, agent capability updates and architecture migration as separate steps.

Browse the [ArcShape architecture site](https://juangcarmona.github.io/arcshape/).

## Get started

Install ArcShape in a project repository with Node.js 24 or newer and run:

```sh
npm install --save-dev @arcshape/cli
npx arcshape init
```

`arcshape init` creates `docs/architecture/` with a navigation README and twelve `NN-slug/README.md` arc42 sections. Additional Markdown files can live inside their owning section directory and are rendered as supporting material. The legacy flat `NN-slug.md` layout remains readable during migration. Init then offers detected agent providers and capabilities. Choose `--no-agents` for CLI-only setup. On non-interactive shells, state the choice and confirmation explicitly:

```sh
npx arcshape init --providers codex,claude --dry-run
npx arcshape init --providers codex,claude --yes
npx arcshape init --no-agents --yes
```

The default install scope is the current repository. Use `--scope user` to install under your home directory. `--providers` accepts `codex`, `claude`, `cursor`, `windsurf`, `gemini`, `opencode`, and `copilot`; `--capabilities` accepts comma-separated names such as `arc-adr,arc-c4`. Without `--capabilities`, all four skills are selected. Detected providers are suggestions and are never selected silently.

Each canonical `SKILL.md` follows the portable Agent Skills format. The provider-neutral skills live in `.agents/skills/` for Codex, Cursor, Windsurf/Cascade, Gemini CLI, OpenCode, and GitHub Copilot. Claude Code uses `.claude/skills/`. `arcshape agents detect` reports strong executable signals from `PATH` and weak provider-specific repository markers; the shared `.agents/skills/` directory is ambiguous and does not identify an agent. Some providers discover both shared and Claude roots, so selecting Claude and a shared-path provider may expose the same skill twice. The Windsurf documentation currently redirects to Devin Desktop documentation; ArcShape uses the documented shared skills path and treats that provider's compatibility as provisional.

Manage capabilities after setup with `arcshape agents detect`, `arcshape agents list`, `arcshape agents install`, `arcshape agents update`, and `arcshape agents uninstall`. `install` adds the selected providers and capabilities to the current managed set; it does not remove earlier selections. `update` refreshes the managed set, and `uninstall` removes all unchanged managed files. For example:

```sh
npx arcshape agents install --providers codex,claude --capabilities arc-adr,arc-c4 --dry-run
npx arcshape agents install --providers codex,claude --capabilities arc-adr,arc-c4 --yes
npx arcshape agents update --yes
npx arcshape agents uninstall --yes
```

ArcShape records owned file hashes in `.arcshape/agent-capabilities.json` (or `~/.arcshape/agent-capabilities.json` for user scope). Updates replace only unchanged files ArcShape manages; uninstall removes only unchanged managed files. Edited and untracked files are preserved and reported, and conflicts produce a non-zero exit status. The exact unchanged assistant files from package version 0.1.1 are offered for removal during a confirmed agent capability operation; edited legacy files remain untouched. Agent capabilities ship with the npm package and install offline. ArcShape does not install marketplace plugins, contact an agent service, or execute capability scripts.

The CLI provides repository setup (`init`), resumable evidence-round bookkeeping (`session`), bounded native architecture queries (`artifacts`, `graph`, `context`, and `impact`), arc42 Markdown structure, local-link and optional ProductShape citation validation (`validate`), Obsidian and Confluence sync (`sync`), and a self-contained reader site (`site build`). Native architecture queries are read-only and do not invoke ProductShape unless an impact request explicitly includes `--include-product`. The separately installed skills cover reverse engineering, arc42 authoring, ADRs, C4 diagrams, and documentation connections.

Discover metadata, read one selected artifact, or request a bounded context. Filters combine with OR among repeated values and AND across filter types. Text output is the default; JSON output is also byte-bounded. `graph --bulk --format json` is the explicit complete metadata export.

```sh
npx arcshape artifacts list --type architecture-decision --status current
npx arcshape artifacts show ADR-0002 --format json
npx arcshape graph --id IF-RESERVE --relation applies-to --direction incoming --depth 2
npx arcshape context --id IF-RESERVE --purpose decision --max-bytes 16384
npx arcshape impact --id IF-RESERVE --direction incoming --depth 2
npx arcshape impact --id IF-RESERVE --against main --proposal docs/architecture/05-building-block-view/artifacts/BLK-storage.md
npx arcshape graph --bulk --format json
```

Discovery returns at most twenty items by default. Larger results use a snapshot-bound `--cursor`; raise `--max-bytes` when whole results do not fit. The accepted request minimum is 1024 bytes; this does not guarantee that a response fits. A bounded `BUDGET_TOO_SMALL` diagnostic reports `requiredMinimum` for a retry. With `--view`, coverage distinguishes raw boundary graph arcs (`outsideViewEdgeCount`, including inverses and view metadata) from distinct located authored relationships (`outsideViewRelationshipCount`, excluding view-authored facts). These are observations at the requested direction/depth, not complete impact coverage. Decision context reports unknown legacy coverage and unresolved evidence without treating caller acknowledgement as completeness.

Use `graph --id <entity> --view <view-id>` to inspect metadata within one authored
view, then `context --id <entity> --view <view-id>` to read selected bodies. For
the online-store example, select `BLK-ORDERS` in `VIEW-SHOP-CHECKOUT`. Both commands
follow only paths between explicit members and retain direction/depth, filters,
byte limits and continuation. Each item cites its membership source; coverage
names the view and encountered outside-view edges. Relation counts still describe
the full snapshot. This boundary cannot establish complete decision or impact
coverage: request decision context separately. Missing/filtered/wrong-kind views
and a focus outside the view fail explicitly. Legacy views need no profile; no
software level or relation is inferred from folders, labels or camera zoom.

`impact` explains bounded structural review candidates through typed graph paths and separates current, historical, and proposal states. It defaults to incoming paths at depth two and returns at most four shortest meaningful paths per candidate. Historical reads use objects already present locally and return unavailable when objects, selected source contracts, or configured roots cannot be read safely. `--proposal` accepts an existing repository-relative Markdown source; `--remove` selects an artifact for removal; `--expect-base ID=digest` guards a proposal against its recorded base; `--against` resolves one commit once. Proposals remain overlays and are never written or promoted. The 500 distinct qualified identity-admission and 1,500 path/state expansion-work limits are shared across compared states. Candidate truncation reports an honest lower bound when remaining neighbors were not enumerated; truncated paths, changes, or report units are also reported in coverage. Output is bounded to 16 KiB by default and uses the same snapshot-bound cursor behavior as other queries. Impact candidates are review guidance, not approval, completeness, semantic validation, or a ProductShape certification.

`--include-product` is an additional explicit request. It resolves only already-qualified ProductShape references on the current state through the public metadata adapter and the repository's separate `.arcshape/config.yaml` permission. Product history and proposal references are labeled unavailable or not evaluated; they are not inferred from today's model. Without that flag, impact does not load the provider.

## Architecture validation

Validate arc42 structure and local links. ProductShape checks are explicit and require an opt-in in `.arcshape/config.yaml`:

```sh
npx arcshape validate --strict --format json
npx arcshape validate --links --citations
npx arcshape validate --proposal docs/proposals --remove arcshape:CTX-OLD \
  --expect-base arcshape:CTX-OLD=sha256-v1:<64-lowercase-hex>
```

Compatibility mode preserves the legacy default layout and selects link and citation checks only when requested. Strict mode always checks local links and native `arcshape:cite` pins; ProductShape starts only with `--citations` and selected PDaC pins or typed `productshape` bindings. Without `--citations`, a selected product reference is reported as not requested (and fails strict mode); a typed binding without a PDaC pin remains visible as unverified. A stale ProductShape citation is a warning in compatibility mode and an error in strict mode. JSON output adds `schemaVersion: "arcshape/validation-v1"`, named checks, coverage and provenance while retaining the legacy fields.

## Architecture upgrade and recovery

Plan a bounded architecture adoption, then apply or roll it back explicitly:

```sh
npx arcshape upgrade --dry-run
npx arcshape upgrade --dry-run --section-profile 01,05,09 --format json > upgrade-plan.json
npx arcshape upgrade --apply upgrade-plan.json
npx arcshape upgrade --rollback upgrade-plan.json
```

Planning is read-only and content-based; it does not treat the installed package version as proof that documents were migrated. The initial operation set can create a recognized project's absent `.arcshape/config.yaml` or append an explicitly requested `section-profile` while preserving the existing byte prefix. It does not extract narrative, move or rename documents, approve ADRs, or change native or ProductShape citations. Review flat or mixed layouts and ADR-like files outside section 09 manually. Apply accepts only a plan bound to the same physical repository and reconstructs its closed operation before writing. Its owned journal records exact preimages under `.arcshape/upgrades/`; `--rollback` restores only targets whose applied bytes still match. A conflicting later edit is retained and reported for manual recovery. Text reports stay within 16 KiB; `--format json` emits the full machine-readable plan.

Package versions, capability manifests and provider configuration remain managed by their owning package and capability workflows. Upgrade planning records their selected state as evidence but does not update or regenerate them.

An apply whose post-validation fails exits `1` with `status: "post-validation-failed"` and keeps its journal at `phase: "applied"`. It does not roll back automatically; inspect the report and use the explicit `--rollback` operation when the recorded target still matches the owned postcondition.

If an apply stops between operations, keep the plan and journal together. Rerunning the same `--apply` plan resumes only when the journal, saved preimages, selected sources and target postconditions match the closed plan. If those checks fail, stop and inspect the reported conflict; do not edit or remove journal files to force recovery. Rollback is explicit and preserves targets whose bytes no longer match ArcShape's recorded postcondition.

Section coverage uses the optional `section-profile` in `.arcshape/config.yaml`. Without it, validation expects all twelve legacy sections; with it, only declared sections are required, while observed unlisted sections and typed artifacts remain visible and validated. Typed artifact membership does not expand the declared section profile, and untyped narrative remains supported.

`--proposal` validates a read-only architecture overlay. Repeat `--remove ID` for each removal; removals can be validated without a proposal directory, and `--expect-base ID=sha256-v1:<digest>` supplies the shared compiler's guarded-base digest. The validator does not apply proposal files or modify the source tree. With `--format json`, diagnostics include the graph, citation and provider status details.

## Optional ProductShape checks and native citations

```yaml
schema: arcshape/v1
product-provider:
  enabled: true
```

ArcShape never installs ProductShape. It supports the public `@prodshape/cli` 0.26.0 operations below on the package-declared Node `>=22.0.0` runtime, invoked through Node with literal arguments from the repository root. ProductShape discovers its configured model root through `.product/config.yaml`; ArcShape does not assume `docs/product/model`.

| Request        | Public operation                                          | ProductShape output contract                      | Returned data                                                               |
| -------------- | --------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------- |
| Metadata       | `inspect <ID> --format json`                              | Public metadata object; required fields validated | Selected identity, lifecycle, source, digest and relation metadata; no body |
| Content        | `context <ID> --depth 1 --format json --root <repo>`      | `product-definition-as-code/context/v1alpha1`     | Selected body plus bounded related metadata                                 |
| Citation check | `citations verify <consumer> --root <repo> --format json` | `product-definition-as-code/citations/v1alpha1`   | Original citation statuses, diagnostics and summary                         |

Each explicit request defaults to a 5-second timeout and 1 MiB combined stdout/stderr limit. Callers may set larger finite positive limits for deliberate work. Provider outcomes use the `arcshape/product-provider-v1` schema and keep availability (`disabled`, `absent`, `available`, `unsupported`, `unavailable`) separate from reference state (`current`, `stale`, `tampered`, `unresolved`, `missing`). Exit zero does not erase stale citations; an empty report means zero checked references. Timeout, output overflow, spawn/process failure, invalid JSON and unsupported schema are distinct causes. ProductShape's public verifier decides raw consumer-scope semantics; ArcShape preserves its report and does not reinterpret which source text it recognizes as a citation. The independent native ArcShape citation parser retains its own syntax. ProductShape graph is not invoked because it writes files.

The provider API is exported from `@arcshape/cli/product-provider-v1`. Calling `resolveProductMetadata`, `expandProductContext` or `verifyProductProviderCitations` is an explicit request; `.arcshape/config.yaml` must separately permit access with `product-provider.enabled: true`. That setting grants permission and never triggers discovery by itself. Native graph, context and citation APIs do not call the provider by default. Synthetic examples and lifecycle/digests do not attest human approval or implementation conformance.

Context consumers use `expandProductContext` only after a selected product identity is requested. Validation and publication consumers can pass their selected consumer path to `verifyProductProviderCitations`; impact consumers can resolve already-qualified reference IDs with `resolveProductMetadata`. Those consumers must preserve availability and reference status in their own result and remain useful when provider access is disabled or unavailable. The adapter exposes no product graph, impact traversal or publication operation.

Native architecture citations use a separate whole-file `arcshape:cite` marker and do not imply ProductShape approval or semantic validity. The `sha256-v1` digest converts CRLF and lone CR bytes to LF before hashing; it preserves all other bytes. Create a stdout-only marker for a reviewed artifact, or verify configured Markdown consumers without changing files:

```sh
npx arcshape citations create --id IF-RESERVE --consumer docs/proposals/example.md
npx arcshape citations verify --format text
npx arcshape citations verify --consumer docs/proposals/example.md --format json
```

Verification reports content-pin state separately from navigation-link state. It reads the configured architecture and consumer scope, includes all authored lifecycle statuses, and fails closed when sources change during a run. The reusable parser and verifier are exported from `@arcshape/cli/architecture-artifacts/citations`.

## Reader, Explorer and exports

Build the interactive reader with `npx arcshape site build --format interactive`. Its Explorer route is `#/explorer`. Reader/Explorer qualification remains tracked separately. The Explorer is a local interactive view over the published architecture graph. It does not publish or export an interactive graph to Obsidian or Confluence; those exports contain Markdown and provenance, with target-specific link and sanitization limits described below.

The reader has two publication formats:

| Format               | Output                                                                                     | Use                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `snapshot` (default) | One self-contained HTML file. It opens from `file://` and can be copied to static hosting. | Use `--site-base /project/architecture/` when hosted below the domain root. The base must begin and end with `/`.                |
| `interactive`        | A complete directory of HTML, data and local assets.                                       | Copy the whole generated directory to static hosting. Use `--site-base` for its hosted path; the Explorer route is `#/explorer`. |

For example, `npx arcshape site build --format interactive --out _site/architecture --site-base /project/architecture/` builds a directory for a non-root static route. Site generation reads the selected architecture tree; it does not change authored files. `.arcshape/config.yaml` owns configured architecture/consumer roots, exclusions, section coverage and optional provider permission. `.arcshape/cache/index-v2.json` is a derived graph cache, not architecture authority. The `validate --proposal` and `impact --proposal` options evaluate guarded overlays without writing or promoting proposal files.

Start a local analysis session and ask for its next bounded evidence round:

```sh
npx arcshape session start
npx arcshape session next
```

Copy the canonical Markdown into an Obsidian vault:

```sh
npx arcshape sync obsidian --vault ~/Documents/ObsidianVault --include docs/architecture/09-architecture-decisions --dry-run
npx arcshape sync obsidian --vault ~/Documents/ObsidianVault --include docs/architecture/09-architecture-decisions
```

The sync stores a local manifest beside the exported notes, updates copies only while they still match the last ArcShape version, and reports local edits as conflicts.

Repeat `--include` to select Markdown files or directories outside the architecture tree. Explicit selections use the same contained source inventory and exclusions as native architecture reads; private proposals and caches remain blocked, and an empty or partially excluded selection is reported before a destination is changed. `--status` can be repeated to select lifecycle states; the default is `current`. Obsidian preserves selected source bytes and adds a managed `_arcshape-provenance.md` note beside them. The version-1 sync manifest remains readable and tracks that generated note with the other managed files.

Obsidian and both Confluence modes show source identity, lifecycle, content pin, native citation and navigation observations, and any explicitly requested ProductShape citation observation. Native ArcShape and ProductShape states remain separate. Use `--include-product` only when an additional ProductShape citation check is wanted and the repository's `.arcshape/config.yaml` permits the provider. A current pin reports matching content identity; it does not report approval or implementation conformance. Confluence renders escaped provenance before its normal sanitizer. Source-to-page links resolve when the selected page is managed in the same multi-page export; a single-page destination cannot promise page-level cross-links. Neither adapter represents an interactive Explorer, interactive diagram behavior, remote target acceptance, or human review as verified.

External export coverage follows the shared Markdown source projection:

| Source family                      | Export behavior                                                                                                                                           | Target limit                                                                                                             |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Reader architecture Markdown       | Architecture-role Markdown is selected; typed artifacts follow the chosen lifecycle states.                                                               | External targets receive Markdown and provenance, not the interactive reader or Explorer routes.                         |
| Diagram and native-preview sources | Selected Markdown pages and their source links retain their source bytes in Obsidian; managed Markdown pages link to each other in multi-page Confluence. | Generated preview JSON, image bundles, and interactive diagram behavior are not separate export units.                   |
| Section 09 ADRs and templates      | ADR Markdown under section 09 follows the architecture tree. ADRs elsewhere and standalone templates require an explicit `--include`.                     | External exports do not provide ADR authoring, review, or lifecycle controls.                                            |
| Obsidian                           | Relative source mapping is based on the architecture root and selected include roots; source files are byte-for-byte copies.                              | Only Markdown source files are selected; caches, proposals, and excluded paths remain blocked.                           |
| Confluence single page             | Selected architecture and supplementary Markdown render into one managed page.                                                                            | Page-level links and remote acceptance are not verified.                                                                 |
| Confluence multi page              | An index, arc42 sections, and explicitly selected supplementary Markdown use stable repository-relative page keys.                                        | Internal links resolve only when their destination is among the managed pages; sanitization can remove unsupported HTML. |

To publish architecture as an index with one child page per arc42 section, choose a Confluence parent page and set credentials in environment variables. Preview the page plan first:

```sh
CONFLUENCE_EMAIL=you@example.com CONFLUENCE_API_TOKEN=... \
  npx arcshape sync confluence \
  --base-url https://example.atlassian.net/wiki \
  --space-id 12345 --parent-id 123456 --title-prefix MyProject \
  --include docs/architecture/09-architecture-decisions --dry-run
```

Remove `--dry-run` to create or update the pages. ArcShape records a local baseline in `.arcshape/confluence-sync/`; later runs stop on remote edits to managed pages. For a single-page destination, use `--page-id <id>` instead of `--space-id` and `--parent-id`.

The session tool inventories files without selecting by programming language and honors root and nested `.gitignore` rules, including negations. It records the human or AI workflow's classifications and notes; it does not read findings into architecture claims by itself.

## Project foundations

- The approved product definition belongs in `docs/product/model` and is managed with [ProductShape](https://github.com/juangcarmona/productshape).
- Architecture documentation will live under `docs/architecture` and follow [arc42](https://arc42.org/).
- [OpenSpec](https://github.com/Fission-AI/OpenSpec) is used for temporary delivery planning, not as a source of product or architecture truth.
- Read the [contribution guide](../../CONTRIBUTING.md) for development and review expectations.

## Development setup

Requirements: [Node.js](https://nodejs.org/) 24 or newer and [npm](https://www.npmjs.com/).

```sh
npm ci
```

The pinned [ProductShape](https://github.com/juangcarmona/productshape) and [OpenSpec](https://github.com/Fission-AI/OpenSpec) CLIs are installed as local development dependencies. Use `npx prodshape <command>` or the package scripts to run them; global installation is not required.

The tracked Codex, Claude, [ProductShape](https://github.com/juangcarmona/productshape), and [OpenSpec](https://github.com/Fission-AI/OpenSpec) integrations are already present in this development repository. Run these only when intentionally regenerating or refreshing the corresponding integration files:

```sh
npm run product:init
npm run openspec:init
```

Run `npm run verify` for the repository quality checks. `npm run build` compiles repository helper scripts; it is not the ArcShape CLI build.

## Contributing

Start with the [contribution guide](CONTRIBUTING.md). For non-trivial work, open or refine a GitHub issue before planning implementation.

Release preparation, the first npm publication, and later trusted publishing are documented in [Releasing ArcShape](docs/releasing.md).

## License

ArcShape is licensed under the [Apache License, Version 2.0](LICENSE), the same license used by [ProductShape](https://github.com/juangcarmona/productshape).
