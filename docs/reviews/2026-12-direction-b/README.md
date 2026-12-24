---
title: ArcShape independent architecture, design and usability review
status: analysis
reviewed-revision: 0ddd0a6 (feat/179-formal-architecture-browser), compared with 92ca26a (main)
date: 2026-12-19
---

# ArcShape independent architecture, design and usability review

An independent and adversarial review of Epic #129 and PR #180, prepared at the maintainer's request.

> **For agents and reviewers.** This is analysis, not accepted authority. Product intent stays in `docs/product/` and accepted architecture in `docs/architecture/` (see `AGENTS.md` and the precedence rules in Epic #129). Use this review as input to a Product Change or an OpenSpec change; do not implement from it directly.
>
> Mockups are in [`mockups/`](mockups/) as PNG captures and standalone HTML. Figures and diagrams are in [`figures/`](figures/).

> **Status on 2026-12-24.** The review was written at `0ddd0a6`, while PR #180 was still open. #180 merged afterwards (`9b2f0cf`), so findings about the reader and navigation may already be superseded; they were not re-checked against `main`. The owner adopted a bounded part of Direction B in refinement R6 of Epic #129: one section-led reading journey (arc42 section 05, the Component view, select Orders, return to the same point), described in `docs/delivery/epic-129/bounded-direction-b.md`. Excluded from that delivery: schema v2, type mergers, new Home, Entities and Changes modes, an MCP server or federation, and a release. The recommendation in section 7 is therefore a proposal, not a decision.

## Scope and method

This review covers ArcShape at `feat/179-formal-architecture-browser` (head `0ddd0a6`, PR #180, open) and compares it with `main` at `92ca26a` (PR #178). It draws on Epic #129 through refinement R5, the child issues #139, #140, #174, #175, #176, #179 and #180, the product model in `docs/product/model`, the architecture in `docs/architecture`, the OpenSpec changes, the CLI and reader source, and the delivery evidence under `docs/delivery`. ProductShape at its current `main` was used for comparison.

ArcShape was not run for this review. The session could not reach the npm registry, GitHub Pages or arcshape.dev, and Claude in Chrome was not connected. UX findings rely on the real captures committed with the delivery evidence, and each one names the capture and the revision it records. Performance figures come from the recorded qualification runs, not new measurements.

Severity grades are defined as follows. **Critical** findings block the product vision or make a core scenario fail. **High** findings mean a core scenario works badly or a structural choice will be expensive to reverse. **Medium** and **Low** findings are local. The scenario walkthroughs are an expert reading of the captures and code, not usability testing.

## 1. Executive assessment

ArcShape has the right core and the wrong surface. The typed Markdown model, the single compiled graph, content-signed citations, read-only proposal overlays and byte-bounded agent context are sound, well tested and rare among architecture tools. What a reader sees does not yet explain an architecture. Views that should show how a system fits together open without relationships, and the Explorer presents the schema rather than the system. No human has validated comprehension: 0 of the 6 planned readers have taken part, and the owner walkthrough has not been run.

Three structural problems sit underneath:

- **The model is arc42 in disguise.** Every artifact must declare an arc42 section and live in the matching folder. An organisation that documents with C4 alone, ArchiMate or its own template cannot reuse the knowledge without rewriting it.
- **Concepts are missing.** Three of the nine reference scenarios need concepts the ontology lacks: relationship roll-up for the walk from context to components, messages for runtime sequences, and data entities for ERDs. The vision’s observed and target architecture has no representation either.
- **The presentation layer is fragmented.** It has grown five diagram and layout stacks, and the reader’s client code, about 2,600 lines, sits inside a template string that lint and type checks cannot see.

Delivery is fast and rigorous but collects the wrong kind of evidence. In four days, Epic #129 merged 27 pull requests and moved through refinements R3, R4 and R5, each of which changed the presentation priorities. On `feat/179`, delivery records add 22,537 lines against 2,733 lines of product code, and `docs/delivery` now holds 1,028 files (69 MB, of which 61 MB was already on main). The evidence shows that each increment behaves as specified. It does not test whether the specification helps anyone understand a system. Recorded CLI latency misses all ten required targets: about 0.73 s per query at 1,000 artifacts and about 5.5 s at 10,000.

**Recommendation:** keep the knowledge core and rebuild the surface around it (Direction B, section 7).

1. Make arc42 one documentation profile instead of part of every artifact’s identity.
2. Add the few missing concepts and derive relationships across levels.
3. Generate views from reusable viewpoints through one layout-and-render pipeline.
4. Organise the reader around the questions people ask.
5. Put a human comprehension test before any new diagram family, and move delivery evidence out of the repository.

## 2. Findings by severity

Nineteen findings: three Critical, eight High, five Medium, three Low. Paths are relative to the repository root at `0ddd0a6` unless a capture revision is named.

| ID | Severity | Finding | Evidence | Why it matters |
| --- | --- | --- | --- | --- |
| F1 | Critical | Views do not show how the parts relate. | C4 context, container, component and deployment captures in `docs/delivery/epic-129/evidence/c4-usability-db16e1c` show boxes without lines. The authored-view relationship perspective defaults to `none` (`shell.mjs` line 1381). Stakeholders cannot be connection endpoints (`registry.mjs` lines 240–251), so `VIEW-ARCSHAPE-CONTEXT` cannot link the maintainer to ArcShape. `graph-core.mjs` has no roll-up of component connections to ancestors. ArcShape’s own architecture has only two connection artifacts and no participants. | The walk from context to components shows structure but never interaction, which is the main thing those views are for. |
| F2 | Critical | The model cannot serve another documentation framework. | `arc42-section` is required for all 19 types (`artifact.schema.json`). A section that disagrees with the folder is a located error (Epic #129, R3 decisions), enforced as ARTIFACT\_SECTION\_MISMATCH (index.mjs lines 389–400). | Teams that document with C4 alone, ArchiMate or their own template must restate the knowledge. This contradicts the product vision directly. |
| F3 | Critical | Comprehension is unvalidated while the surface keeps changing. | The six-reader study stands at 0/6 and the owner walkthrough is unrun (`qualification-accounting.md`, `owner-review.md`). `JRN-UNDERSTAND-ARCHITECTURE` has one step, and its evaluation threshold “remains to be decided”. R4 and R5 changed presentation priorities without user data. The only recorded owner feedback found the actions, section counts and map movement confusing (owner-review.md). | The 55 passing browser journeys test behaviour, not understanding. The next diagram families would rest on the same untested assumptions. |
| F4 | High | Data, messages, technology, ownership and architectural state are not modelled. | Databases are building blocks (`BLK-ORDER-DATA`). Tables and the `OrderPlaced` event appear only as free text, never as typed artifacts (`VIEW-SHOP-PERSISTENCE`, `RUN-PLACE-ORDER`). The schema has no first-class technology, team, target or observed field; only untyped extension fields or tags could carry them. Lifecycle is not the same as designed, observed or target state (`architecture-description-and-navigation-review.md`). | ERDs, sequence diagrams, environment comparisons and drift views cannot be generated from the model. |
| F5 | High | Runtime behaviour is recorded twice and never drawn. | `RUN-PLACE-ORDER` lists nine steps in frontmatter, then repeats them as a prose table that carries the guarantees. The reader cannot turn scenario steps into a sequence. Authored sequence diagrams render today only through Archify or Mermaid conversion, and #179 requires a replacement before Archify is removed. | The structured copy lacks the meaning, and the copy that has the meaning cannot be checked. |
| F6 | High | The Explorer shows the schema, not the system. | `usability-store/06-map-overview.png`: 30 equal-width tiles, with connections and ADRs next to components, no edges and about 10 px text. `05-knowledge-readable.png`: most neighbours stacked in one column, edges merged into one trunk, labels such as `source`, `destination` and `includes`. The inspector shows “incoming destination.interface”, file paths and line numbers. | Readers have to know the metamodel before they can read the map. |
| F7 | High | The formal Component view is harder to read than the diagrams it replaces. | ELK `layered` with direction `RIGHT` (`elk-layout.mjs`) puts every interface in a second column. Lollipops end up detached from their providers, and usages run as parallel dashed buses (`usability-store` 01, 02). Three of the six components are isolated in ArcShape’s own view (`formal-component/captures`). The Archify Death Star view due for retirement has labelled edges, descriptions and a legend (`issue-80/evidence`). | The view gains formality and loses communication. |
| F8 | High | Query latency rules out interactive agent use at scale. | `evidence/cli-8a508d2`: discovery p95 is 737 ms against a 250 ms target at 1,000 artifacts, and 5,480 ms against 750 ms at 10,000. Impact takes 953 ms and 6,651 ms. Every query re-checks source freshness, and the epic excludes daemons and MCP prerequisites. | At 10,000 artifacts, an agent making 30 calls waits nearly three minutes; at 1,000, about 22 seconds. |
| F9 | High | The reader client sits outside static checks. | `shell.mjs` line 682 opens `const script = String.raw` and holds about 2,600 lines of ES5 (to line 3283) in a template string, which ESLint and `tsc` see only as text. tsconfig.json does not include packages/cli/src at all. | End-to-end browser tests are the only safety net, so every UI change costs a browser run. |
| F10 | High | Five diagram and layout stacks coexist. | Vendored Archify (66 files, 42,587 lines, including a 14,628-line `template.html`); Mermaid through `mermaid-cli` and Puppeteer; dagre layout for Mermaid converted to Archify; custom Explorer neighbourhood and grid layouts; ELK for UML. Runtime dependencies include `puppeteer`, `jsdom` and `mermaid`. | Each visual fix has to be made several times, and installing the CLI pulls in a headless browser, which the new ELK path also uses to measure text. |
| F11 | High | The delivery process outweighs the product work. | `docs/delivery` holds 69 MB in 1,028 files; 61 MB and 903 files predate this branch. `feat/179` adds 22,537 delivery lines against 2,733 product lines. The Epic #129 body is 65 KB and #140’s is 53 KB. LAN-only links (`192.168.0.3`) appear in 12 files. 27 PRs and three refinements landed in four days. | Repository weight, review fatigue, and attention spent on receipts instead of readers. |
| F12 | Medium | Authoring cost grows with the number of relationships. | Every connection is its own file (9 of the 33 shop artifacts). Notation roles are redeclared in each view (`notation.elements`), and diagram bindings are mapped by hand (`diagrams.nodes`). All 33 shop artifacts have a summary identical to the title. | Large systems mean hundreds of files and filler metadata. |
| F13 | Medium | ArcShape’s own decisions are outside its graph. | `ADR-0001` to `ADR-0004` have no `type`, and all are `Proposed`. None of the 24 typed artifacts in `docs/architecture` is an ADR. | Decision tracing fails on the dogfood case. |
| F14 | Medium | One model has three navigation modes and six verbs. | Documentation, Views and Explorer, with actions “Open diagram”, “Read definition”, “Explore”, “Open in scoped Explorer”, “Focus diagram” and “Read document” (`usability-store` 01, 04). The shop’s section 05 sidebar lists all 27 of its artifacts, of mixed kinds. | Users must learn the tool’s structure before the system’s. |
| F15 | Medium | Large systems have no aggregation. | Thirty members already reduce overview text to about 10 px (`usability-store/README.md`). The viewport cap is 120 nodes and 300 edges, and nothing collapses by container, section or team. | Enterprise-scale exploration has no legible overview. |
| F16 | Medium | “Drift” means document drift, not architecture drift. | Citations detect content changes between documents, and evidence pins are a path plus a SHA-256. The epic rules out “a full code index or inferred source-code dependency graph” (R3). | The vision’s drift between architecture and running system is not addressed. |
| F17 | Low | ArcShape is inconsistent with ProductShape and with itself. | ProductShape has Overview, Focus, Columns and Artifacts, a prominent `/` search, a Business lens, and neighbours grouped by kind. ArcShape has an icon-only search and ungrouped neighbours. The theme control is a segmented Auto/Light/Dark on `main` but a dropdown on `feat/179`. | The PDaC tools feel like two products, and the theme control regressed. |
| F18 | Low | Types and statuses overlap. | `risk` and `technical-debt` require the same fields. `stakeholder` and `participant` split one idea. The status enum mixes lifecycle values with legacy ADR values in two spellings (`Accepted`, `accepted`). | Authors face choices that carry no meaning. |
| F19 | Low | Type and lifecycle labels dominate the nodes. | The C4 captures show “building block / current” in bold, almost the size of the name. | Metadata competes with the name the reader is scanning for. |

The strengths are just as concrete: deterministic compilation, honest citation states, read-only proposal overlays, byte-bounded context with `reviewComplete`, offline single-file output, and tested keyboard, touch, forced-colour and reduced-motion behaviour. Section 11 keeps them.

## 3. Logical architecture review

The model’s mechanics are strong. Its vocabulary has been shaped by one documentation template, and it has gaps exactly where diagrams need facts.

### What is right and should stay

- One identity per artifact and one authored owner per relation, with inverses derived rather than written twice.
- Lifecycle plus read-only proposal overlays (`validate --proposal`, `impact --proposal`) that never accept a decision automatically.
- Citations whose states say what they mean: a content signature detects drift, not approval or truth.
- Context bounded by bytes, with explicit omissions and a `reviewComplete` flag that stays false when applicability is unknown.
- ProductShape treated as an optional authority, with reviewed correspondence instead of name matching.
- R5’s six responsibilities: semantics, projection, notation, layout, rendering, interaction. The split is correct, but so far only the Component pilot follows it.

### The 19 types, regrouped

| Group | Current types | Assessment | Recommendation |
| --- | --- | --- | --- |
| Structure | building-block, interface, connection, participant, infrastructure-node | A solid, CALM-like core. Making every connection a file adds a file per link. | Keep. Allow an inline `uses` shorthand on a block that compiles to a connection, and promote it to its own file when it needs prose or evidence. |
| Deployment | deployment-environment, deployment | Software, target and environment are cleanly separated, but environments carry no properties such as region, replicas or configuration. | Keep, and add an optional property map to each deployment. |
| Behaviour | runtime-scenario | Steps point at connections but carry no message, condition or guarantee, so the prose table repeats them (F5). | Give steps `message`, `condition` and `note` fields, and add a `message` type. |
| Rationale | architecture-decision, constraint, solution-approach, crosscutting-concept | The last three are each a statement with a scope and a rationale. | Keep ADRs. Consider one `principle` type with `kind: constraint, strategy, concept`; the arc42 profile can still place each kind in its section. |
| Quality and risk | quality-scenario, risk, technical-debt | Risk and debt require the same fields. | Merge debt into risk with a `kind`. |
| People and terms | stakeholder, participant, context-definition, technical-term | Stakeholders hold concerns but cannot take part in connections; participants can. A C4 context view therefore cannot draw its user (F1). | Merge stakeholder and participant into `actor` (person, team or external system) with optional concerns. Keep `context-definition` as the local stand-in for ProductShape, without its actor and domain-term categories. |
| Presentation | architecture-view | Purpose and scope are right, but the view also carries per-element notation roles and hand-mapped geometry bindings. | Split it into `viewpoint` (reusable conventions) and `view` (scope, viewpoint, filters, layout hints). |

The count stays about the same, roughly 18 types, but the boundaries get sharper: four merges, three additions (`message`, `data-entity`, `viewpoint`).

### Missing concepts

- **Data entity**, with attributes, keys, an owning block and a store. This is needed for ERDs and data ownership (scenario 4).
- **Message or event**, with a name, a payload contract, and producers and consumers through connections. This is needed for sequences and asynchronous flows (scenario 3).
- **Derived relationships.** A connection between two components implies one between their containers and systems. Lifting connections along `part-of`, labelled with the count of underlying links, gives C4 context and container views their lines without anyone writing them twice (scenario 2).
- **Architectural state as an overlay.** *Baseline* is accepted current intent, *target* belongs to a named plan with an effective date, and *observed* is a claim backed by evidence from a revision and environment. The identity stays the same across all three, and lifecycle stays an authoring status. The existing review (`architecture-description-and-navigation-review.md`) reaches the same distinction but leaves it unscheduled.
- **Technology and owning team** as plain properties. These matter for deployment, operations and enterprise portfolios.
- **Viewpoint** as an artifact naming its stakeholders, concerns, element and relation kinds, level and notation. This is the ISO/IEC/IEEE 42010 concept that the `perspective` enum approximates.
- **Cross-repository identity.** Qualified IDs such as `payments:BLK-LEDGER` would resolve through a small federation manifest. Today IDs are unique only inside one repository’s provider.

### Knowledge, documentation, views and diagrams

The epic says these are separate, but four places in the implementation couple them: the arc42 section inside every artifact’s identity, notation roles inside each view, legacy geometry bindings inside views, and a documentation sidebar that lists artifacts. Keeping them apart means four layers. Facts live in the model. Conventions live in viewpoints. A view applies a viewpoint to a scope. A document, arc42 by default, arranges narrative and embeds views by ID. Section 9 draws this.

### Traceability, drift and suitability for agents

Traceability between documents is strong: typed relations, citations and impact paths. Traceability to code is a list of evidence paths with optional hashes, and that is the right limit for a declared model. Architecture drift needs observed state. Optional importers can read OpenAPI files, infrastructure-as-code or dependency manifests and write observation records that the reader compares with the baseline. They never edit the declared model.

For deterministic tools and agents, the contract is better than most: deterministic output, byte budgets, explicit omissions and no provider-specific tokeniser. Three things weaken it. Latency is too high (F8). There is only one named context profile, `decision`. And there is no long-running interface such as MCP, which is where coding agents look first.

## 4. Physical architecture review

The CLI core is carefully built. The publication side carries too many technologies, and its client code cannot be statically checked.

### Sources, schemas and repository

- **Markdown with YAML frontmatter** is the right source format: diffable, reviewable and easy for agents. Keep it.
- **One artifact per file** suits blocks and decisions but not links. In the shop example, 9 of 33 files are connections (F12). The inline `uses` shorthand from section 3 removes most of them.
- **Folder equals arc42 section** is enforced (F2). Folders should be free, and documents should decide where an artifact appears.
- **JSON Schemas** generated from `registry.mjs` with a `--check` freshness gate are good practice. Normalise the mixed status values with the existing `upgrade` command.
- **`graph --format json`** already exists. Publish it as a versioned interchange format with its own schema. Every interoperability adapter in section 6 builds on it.
- **Delivery evidence** (logs, receipts, captures, 69 MB) belongs in CI artifacts or a separate evidence repository. The main repository should keep a short decision log and the latest accepted captures.

### Compilation and queries

The derived index (`.arcshape/cache/index-v1.json`) is deterministic and disposable, and full construction meets its targets: 1.7 s for 1,000 artifacts and 11.3 s for 10,000. Queries do not. Each call starts a Node process, proves freshness against source content and serialises the result. At 10,000 artifacts that costs about 5.5 s, half a full build (`evidence/cli-8a508d2`).

Two changes address this without weakening the freshness guarantee:

1. **Check freshness from file metadata first.** Use size and modification time first, and hash only the files whose metadata changed, with a full-hash fallback. The epic already allows this as a qualified optimisation.
2. **Add an optional long-running process** (`arcshape serve`, exposed over MCP) that watches the roots and answers from memory. The epic’s own in-process targets of 10–25 ms show what this would buy. Being optional keeps the standalone CLI intact.

`graph-core.mjs`, `queries.mjs` and `index.mjs` total about 8,400 lines. I did not review them line by line; their size matches the contracts they implement.

### Rendering stacks

| Stack | Used for | Verdict |
| --- | --- | --- |
| Archify, vendored (66 files, 42,587 lines) | Hand-authored legacy diagrams (15 bundles) | Retire, as #179 plans, but first carry over what it does well: edge labels, descriptions inside nodes, legends and categories. |
| Mermaid through `mermaid-cli` and Puppeteer | Mermaid authoring and PNG previews | Keep Mermaid as an import and export format. Take Puppeteer out of the runtime dependencies: render PNGs from the generated SVG, and measure text from font metrics, which the ELK path currently gets from Puppeteer. |
| dagre-based native Mermaid | Laying out Mermaid sources converted to Archify | Replace once Mermaid sources parse into the same abstract diagram as every other view. |
| Explorer neighbourhood and grid layouts | The semantic map | Replace the free graph with grouped neighbourhoods and real view canvases (section 9). |
| ELK (UML Component) | Formal views | Keep, as the only layout engine for structure, deployment and data views. |

### SVG, ELK.js and alternatives

SVG is the right surface: accessible, themeable, printable and easy to compare in tests. Canvas or WebGL would only pay off with thousands of nodes on screen, and bounded views should never need that.

ELK.js is the right engine for structural views. It is under-used, though, and that causes F7.

- **Interfaces as ports.** Use `FIXED_SIDE` port constraints so a provided interface sits on its provider’s edge instead of in a separate layer.
- **C4 boundaries as compound nodes.** Use `hierarchyHandling: INCLUDE_CHILDREN`.
- **Stable order.** Use `considerModelOrder` so small edits do not reshuffle the drawing.
- **Edge labels** placed by ELK, not after it.

Sequence diagrams and timelines need their own deterministic layout, which is a few hundred lines and not a reason to keep Archify.

The alternatives were weighed as follows:

- Graphviz compiled to WebAssembly is robust but gives less control over ports and styling.
- dagre has weaker support for compound graphs and ports.
- Mermaid offers neither stable geometry nor stable identities.
- D2’s best layout engine, TALA, is proprietary.
- Editor frameworks such as Sprotty are heavier than a reader needs.

The current choice stands: layout with ELK at build time, SVG output, and a light camera in the client.

### The reader client

The client is about 2,600 lines of ES5 inside a template string (`shell.mjs` line 682). Newer modules show a better pattern: `native-viewer.mjs` and `knowledge-inspector.mjs` ship real functions that lint can read (F9). Move the rest of the client to TypeScript modules and bundle them with esbuild into the same single file, so the offline, no-server, no-CDN guarantee is unchanged. State, routing and projection logic then get unit tests, and browser runs can concentrate on journeys.

### Performance and scale

- **CLI:** all ten required query rows miss, and construction passes (above).
- **Browser:** interaction p95 also misses in recorded runs. For example, the `7049210` S/folder subset measured hover at 436 ms in Chromium over files, against a 100 ms target (`qualification-accounting.md`).
- **Legibility** fails first. Thirty members bring overview text down to about 10 px.

The remedy for scale is not a bigger viewport cap. Views need to be bounded by their viewpoint, aggregated by containment, and laid out at build time. The current lazy loading of bodies is right and should stay.

## 5. UX and visual design review

The reader takes accessibility and stable navigation seriously. Even so, it asks people to think in ArcShape’s terms before they can think about their system.

### Information architecture

- **Orientation.** There are three top-level modes over one model: Documentation (the arc42 sections plus an artifact list), Views (a flat catalogue) and Explorer (a graph). None of them orients a newcomer. There is no system summary, no “start here” view and no path organised around a question.
- **Documentation sidebar.** It has become an artifact index. In the shop, section 05 lists all 27 of its artifacts, mixing components, databases, connections, interfaces and views.
- **Views catalogue.** It is flat. It does not show the C4 hierarchy or group views by viewpoint, and its primary actions vary between “Open diagram” and “Read view”.
- **Explorer controls.** Before any content, the Explorer offers map scope, presentation, relationship perspective, layout, labels, relationship source, search and advanced filters.
- **Context preservation.** This is strong: hash deep links, working back and forward, return to the source position, and breadcrumbs. Keep it.
- **Progressive disclosure.** It exists, but it often hides meaning and shows metadata. A block’s responsibility sits behind a disclosure, while “building block · current” is always visible.

### Scenario walkthroughs

These are expert walkthroughs based on committed captures and source code, not observed user sessions.

| # | Scenario | Path today | Result | Main blocker |
| --- | --- | --- | --- | --- |
| 1 | Understand an unfamiliar system | arc42 section 01, then the section 03 context view | Partly | The context view shows no interactions (F1), and there is no orienting summary. |
| 2 | Move from context to containers and components | Declared C4 views with ancestor links (#176) | Partly | Navigation works, but the upper levels have no lines and no external systems. |
| 3 | Understand a complex runtime sequence | The runtime scenario page in section 06 | Fails | No sequence is generated from the scenario’s steps, and the meaning lives in a prose table (F5). |
| 4 | Explore data ownership and an ERD | The shop’s persistence view | Fails | There are no data entities, and databases are drawn as components (F4). |
| 5 | Understand deployment across environments | Deployment view in the Explorer | Partly | The types exist, but boxes appear without lines, and there are no environment properties or comparisons. |
| 6 | Trace a decision to affected components | Inspector “Related knowledge” and `context --purpose decision` | Partly | It works in the shop. It fails on ArcShape’s own docs, where the ADRs are untyped (F13). Affected elements are never highlighted on a diagram. |
| 7 | Evaluate a proposed change | `impact --proposal` in the CLI | Partly | The CLI semantics are sound, but the reader cannot show a proposal against the baseline, and each call takes 1–7 s. |
| 8 | Explore a large enterprise architecture | Explorer with a 120-node cap | Fails | It covers one repository with no aggregation. Text shrinks to 10 px at 30 members, and queries take 5.5 s at 10,000 artifacts (F8, F15). |
| 9 | Give context to an AI coding agent | JSON from `artifacts`, `context` and `impact`, plus the packaged skills | Works | This is the best-served scenario. Latency and the lack of MCP are the limits (F8). |

Comprehension gives way before the technical limits do. The six-component view is legible. At 30 members the overview drops to 10 px text, and the 120-node cap only arrives later. The scale problem is presentation, not data.

### Visual design

- **Hierarchy.** Type and lifecycle labels compete with names (F19). In the Explorer every artifact is the same rectangle, so components, decisions and risks differ only by tint.
- **Typography and density.** Raw qualified IDs (`arcshape:VIEW-SHOP-MAP`) and secondary text at 11–12 px crowd the inspectors. The inspector reads well when it shows real content, as with the order contract in capture 02.
- **Semantic colour.** Colour families with checks for deuteranopia, achromatopsia and forced colours are a genuine strength (`evidence/semantic-colours`). Colour encodes the arc42 section, though, not element kind or state, which are what readers compare.
- **Shapes and notation.** UML glyphs appear only in the Component view. C4 views use none of C4’s conventions: no person shape, no grey external systems, no boundary boxes.
- **Composition and routing.** Single-column stacks waste the width of a 16:10 screen. Neighbourhood edges merge into one trunk (F6), and UML usages run as parallel buses (F7). The fix on `feat/179` separates collinear segments, which is real progress on a layout that should change anyway.
- **Canvas.** Fit, zoom, reset, keyboard pan, touch pinch, and a camera that does not re-lay out on selection are all solid. Too many camera buttons sit beside the layout selects, though.
- **Previews and inspectors.** “Focus diagram” opens a modal over the document; expanding in place would keep the reader’s position. Inspectors describe relationships in schema terms: “Connection starts here”, “incoming destination.interface”, “Outgoing concerned-by → … · derived”.
- **Themes and consistency.** Dark and forced-colour modes are tested. ProductShape groups neighbours by kind, offers a Business lens for non-specialists and makes search prominent. ArcShape should adopt those patterns and share tokens with it through one PDaC design system (F17).

The figures below are real captures from the delivery evidence, with their revisions.

![C4 context, container, component and deployment views at revision db16e1c, each showing boxes with no relationship lines](figures/fig1-c4-views.jpg)

**Figure 1 (F1).** C4 context, containers, components and deployment for ArcShape itself, revision `db16e1c` on `main`. Each level opens with relationship perspective None, and no level shows how its parts interact.

![Shop architecture map at revision b1a30c6: thirty equal-width tiles with no edges](figures/fig2-map-overview.jpg)

**Figure 2 (F6, F15).** The shop’s architecture map at `b1a30c6`: thirty tiles mixing components, connections, interfaces, a decision and a risk, with no edges and text at about 10 px.

![Neighbourhood of Order service at revision b1a30c6, with most neighbours stacked in one column and edges merged into a trunk](figures/fig3-neighbourhood.jpg)

**Figure 3 (F6).** The Order service neighbourhood at `b1a30c6`. Most neighbours sit in one column, the edges merge into one trunk, and the labels are schema fields such as source, destination and includes.

![Left: Archify Death Star diagram with labelled edges and a legend. Right: formal UML component view of ArcShape with three isolated components](figures/fig4-archify-vs-formal.jpg)

**Figure 4 (F7).** Left: the Archify diagram due for retirement, with labelled edges, descriptions and a legend. Right: the formal Component view of ArcShape at `34baa48`, where three of six components have no connection.

## 6. Standards and interoperability

Today an organisation cannot switch documentation frameworks without rewriting its architecture knowledge, because every artifact carries an arc42 section (F2). The standards below play different roles, and ArcShape should give each one a matching role rather than one shared model:

- **Documentation template:** arc42.
- **Abstraction model:** C4.
- **Modelling languages and notations:** UML, ERD, ArchiMate, BPMN.
- **Description standard:** ISO/IEC/IEEE 42010.
- **Method and content framework:** TOGAF.
- **Exchange formats:** CALM, Structurizr DSL, LikeC4, Mermaid, PlantUML.

| Standard | Kind | Support today | What exists and what is missing | Recommended role |
| --- | --- | --- | --- | --- |
| arc42 | Documentation template | Strong | Twelve sections, templates and guidance. Wired into every artifact’s identity. | The default documentation profile, one of several. |
| C4 model | Abstraction levels and diagram types | Partial | `c4-level` on views and declared navigation from context down to code. No person or external-system notation, no implied relationships, no landscape or dynamic diagrams. | Viewpoints over the block hierarchy with roll-up, plus a C4 notation pack. |
| UML | Modelling language and notation | Partial | The Component diagram subset only. | Notation packs per viewpoint: component, deployment and sequence first. |
| ERD | Data notation | None | Nothing in the model. Archify’s ERD renderer is unbound to the model and scheduled for removal. | A data viewpoint over `data-entity`, drawn in crow’s foot notation. |
| ISO/IEC/IEEE 42010 | Description standard | Partial | Stakeholders with concerns, views with purpose and scope, and ADR rationale. No viewpoint artifact and no correspondence rules. | The conceptual backbone of the view layer: viewpoint, view, correspondence, rationale. |
| TOGAF | Enterprise method and content framework | None | “Building block” comes from arc42, not from TOGAF’s architecture and solution building blocks. | Out of scope as a method. Reach TOGAF users through ArchiMate exchange. |
| ArchiMate | Enterprise modelling language | None | No layers or element mapping. | Export a mapped subset (application and technology layers) through The Open Group exchange format. |
| BPMN | Process notation | None | None. | Out of scope. Reference external process models by link. |
| FINOS CALM | Architecture-as-code JSON | Concepts only | Informs identity, endpoints, composition and deployment. No format support (Epic #129, I8). | An import and export adapter; nodes, relationships, interfaces and flows map closely. |
| Structurizr DSL, LikeC4 | C4 models as code | None | None. | Import for adoption and export for teams that already use those tools. |
| Mermaid, PlantUML | Text diagram formats | Partial | Mermaid for authoring and output, with bindings to canonical IDs. No PlantUML. | Export targets. Keep Mermaid import for binding existing diagrams. |
| ADR (Nygard, MADR) | Decision records | Strong | Typed ADRs with `decides-for`, `motivated-by` and `supersedes`. | Keep, and type the legacy records. |

With documentation profiles (Direction B), the same artifacts appear in an arc42 document, a C4-first walkthrough or a company template. Views are defined once and embedded by ID. Enterprise frameworks are reached through export, not by growing the core model to match them.

## 7. Alternative design directions

The three directions below differ in what they treat as the source of truth: the document, the model or a live service. All three keep Markdown in Git and the existing citation contract.

### Direction A: annotated arc42 (documents first)

- **Conceptual model.** The arc42 document is the source. Pages carry light typed annotations (IDs and a few relations) for linking, citation and validation. Diagrams come from established diagram-as-code tools, Structurizr DSL or Mermaid, and are checked against the annotated IDs.
- **Logical architecture.** One documentation profile. About five types: block, decision, quality scenario, risk and term. Relations are optional. Views are external diagram files, and drift means citation drift plus diagram ID checks.
- **Physical implications.** Remove the Explorer, Archify, ELK and the custom renderer. Keep the compiler, citations, `validate` and `context`. The reader becomes a static Markdown site with embedded diagrams.
- **Navigation.** Table of contents, then a page, then an embedded diagram, then linked pages. Plus search.
- **Benefits.** The lowest cost and complexity, a good fit for small projects, familiar to arc42 users, and the fastest route to a release.
- **Limitations.** No single model, so text and diagrams drift apart. No generated views, no roll-up and weak impact analysis. Scenarios 3, 4 and 8 stay out of reach. ArcShape becomes a linter around other people’s tools.
- **Migration cost.** Low, because it is mostly removal.
- **Long-term risk.** ArcShape loses what sets it apart, and the vision of a description that stays coherent as systems evolve is abandoned.

### Direction B: knowledge model with viewpoint projections (recommended)

- **Conceptual model.** The model holds the facts. Viewpoints are reusable conventions. A view applies a viewpoint to a scope and an architectural state. Documents, arc42 by default, arrange narrative and embed views by ID. One identity runs through everything.
- **Logical architecture.** Schema v2 with about 18 types: `actor`, `message`, `data-entity` and `viewpoint` are added, four types are merged, and `arc42-section` becomes optional. Relationships are derived across levels, state is an overlay (baseline, target, observed), relationships can be declared inline, and identities can be qualified across repositories.
- **Physical implications.** One pipeline: compile, derive, project, lay out at build time (ELK, plus a sequence layout), and render with one SVG renderer that has C4, UML, ERD and deployment notation packs. The reader is TypeScript bundled into the same single file. One query library sits behind the CLI and an optional MCP server, with exporters for Structurizr, LikeC4, CALM, ArchiMate, Mermaid and PlantUML. Archify, dagre, the free-graph Explorer and Puppeteer are retired.
- **Navigation.** Home (a system summary, the context diagram and question paths), Documents, Views (by viewpoint and level), Entities (one page per element) and Changes (proposals and targets), with global search. A typical flow: Home, the context diagram, a container, a component, its entity page, a decision, then back to the same diagram position.
- **Benefits.** It meets the vision: frameworks without duplication, coherent evolution, and all nine scenarios. It keeps the proven core. Small projects use the arc42 profile with a handful of types, and large organisations get federation and aggregation.
- **Limitations.** It needs more modelling discipline, notation packs are real work, and prose-first teams may find frontmatter heavy. Inline relationships and generated summaries reduce that cost.
- **Migration cost.** Medium. Schema v2 with an automatic `upgrade`, renderer consolidation, and a reader rewrite that keeps the existing routes and tokens.
- **Long-term risk.** The ontology and the notation packs could keep growing. The guard is that no type or pack is added without a scenario that uses it and a reader test that passes.

### Direction C: architecture knowledge service (queries first)

- **Conceptual model.** ArcShape becomes a service holding declared and observed architecture for many repositories. Agents and portals query it, and documents and diagrams are generated clients.
- **Logical architecture.** The same model as B, plus observation ingestion (code dependency graphs, infrastructure-as-code, OpenAPI, runtime traces), conformance rules, federated identity and a history store.
- **Physical implications.** A long-running server with a graph store, an MCP and HTTP API, importers per ecosystem and a web application. The CLI becomes a client, and the offline single file becomes an export.
- **Navigation.** A dashboard of systems, then drift and conformance, then a system page, then views, plus an agent console.
- **Benefits.** The strongest drift detection, agent integration and enterprise reach. The architecture becomes live.
- **Limitations.** It breaks the standalone and offline invariants (Epic #129, I1 and I7). Extractors per language and platform are a large scope, hosting brings authentication and privacy work, and small projects are poorly served.
- **Migration cost.** High.
- **Long-term risk.** ArcShape turns into a platform competing with developer portals and enterprise architecture suites. Noisy observed data could drown declared intent.

### Comparison

| Criterion | A: annotated arc42 | B: model and viewpoints | C: knowledge service |
| --- | --- | --- | --- |
| Reference scenarios fully served | 3 of 9 | 9 of 9 | 9 of 9 |
| Frameworks without rewriting | No | Yes, through profiles | Yes |
| Small projects | Best | Good | Poor |
| Large enterprises | Poor | Good, through federation | Best |
| AI agents | Fair | Good, with optional MCP | Best |
| Architecture drift | None | Through optional importers | Native |
| Standalone and offline | Yes | Yes | No |
| Migration cost | Low | Medium | High |
| Long-term risk | Irrelevance | Ontology creep | Platform scope |

The scenario counts are design targets, not measurements. Direction A serves scenarios 1, 6 and 9.

**Why B.** It is the only direction that serves small and enterprise users with one faithful, versioned description without giving up standalone use. It also reuses the parts that are already proven, and it removes the root causes of F1 to F7 (model gaps, coupling to arc42, fragmented rendering) instead of patching their symptoms. B borrows from both alternatives: from A, the arc42 default profile, inline relationships and Mermaid or Structurizr interoperability; from C, the optional `serve`/MCP process and an observed-state contract filled by plug-in importers rather than a required server.

## 8. Visual mockups and representative diagrams

The mockups are in [`mockups/`](mockups/): a PNG capture of each screen and a standalone HTML page under [`mockups/html/`](mockups/html/) that opens in any browser. The editable originals live on a private Claude design canvas. Every screen uses the fictional online store from `examples/online-store`, so its names, contracts, steps and decision come from the repository. The Payments proposal, the entity attributes and the drift rows are hypothetical, and the canvas labels them that way.

| Artboard | Scenario | What it shows | Depends on |
| --- | --- | --- | --- |
| [B1 Home](mockups/b1-home.png) | 1 | A system summary; a context diagram whose lines are derived from the connections inside; a baseline, target and observed switch; five question paths | Roll-up, state overlay, documentation profiles |
| [B2 Containers](mockups/b2-containers.png) | 2 | People and external systems drawn as such, labelled lines, and an inspector in plain language | `actor`, roll-up, viewpoints |
| [B3 Entity page](mockups/b3-entity-order-service.png) | 6 | Contracts first, relations grouped by meaning, and honest empty states for missing risks and deployments | The existing graph, grouped |
| [B4 Runtime](mockups/b4-runtime-place-order.png) | 3 | A sequence generated from the nine steps, with each step’s guarantee beside it | `message`, richer steps |
| [B5 Data](mockups/b5-data-ownership.png) | 4 | Entities inside ownership bands, with references across owners kept to IDs | `data-entity` |
| [B6 Change](mockups/b6-proposed-change.png) | 7 | A proposal drawn over the view it affects, under a review-incomplete banner | The existing `impact --proposal` |
| [A Annotated arc42](mockups/a-annotated-arc42.png) | Direction A | A document page with a hand-written Mermaid figure and the checks A can run | Nothing new |
| [C Knowledge service](mockups/c-knowledge-service.png) | Direction C | Declared against observed for one system, plus an agent console | Importers and a server |

![Every path ends on an entity page and returns to where the reader was (Direction B navigation · 8 screens, one entity page)](figures/d1-navigation.png)

Every route ends on the same entity page. That is why Direction B needs one page per element and not three parallel modes over the same model.

## 9. Recommended target architecture

ArcShape should become one framework-neutral model with one projection pipeline and three ways out: the CLI, an optional MCP server and the reader. Only the Markdown sources are authored; everything beneath them in the diagram is derived and disposable.

![One model, one pipeline, three ways out: CLI, MCP and the reader (Target architecture · sources, derivation, three interfaces)](figures/d2-target-architecture.png)

The compiler and query library exist today and stay. The new parts are viewpoints, derived relationships, state overlays, one layout and render path, and the optional server.

### Schema v2

| Change | Today | Target | Addresses |
| --- | --- | --- | --- |
| Documentation placement | `arc42-section` required and matched to the folder | Optional; documents decide where an artifact appears | F2 |
| People and external systems | `stakeholder` and `participant`; stakeholders cannot be endpoints | One `actor` type (person, team, external system) that can be a connection endpoint | F1 |
| Data | None | `data-entity` with attributes, keys, owner and store | F4 |
| Behaviour | Steps reference connections only | A `message` type; steps gain `message`, `condition` and `note` | F5 |
| Viewpoints | A `perspective` enum and per-view notation roles | A `viewpoint` type; notation roles derived from element type and viewpoint | F12, 42010 |
| Relationships | One file per connection | An inline `uses` shorthand that compiles to connections, promoted to a file when needed | F12 |
| Architectural state | Lifecycle only | Baseline, target (named plan) and observed (evidence) as overlays on one identity | F4, F16 |
| Overlapping types | `risk` and `technical-debt`; three rule-like types | `risk` with a kind; optionally one `principle` with a kind | F18 |
| Identity across repositories | Local to one provider | Qualified IDs resolved through a federation manifest | Scenario 8 |
| Status values | Lifecycle mixed with legacy ADR values | One lifecycle enum, migrated by `upgrade` | F18 |
| Summary | Required, often a copy of the title | Optional, defaulting to the body’s first sentence | F12 |

### Derived relationships

A connection between A and B implies a relationship between every ancestor of A and every ancestor of B, up to but not including their lowest common ancestor. The derived relationship carries a count and the interfaces involved, and the reader labels it as derived. It is computed in the index, never authored, so the context and container views get their lines from the facts already written (B1, B2).

### Invariants

Epic #129’s invariants I1 to I7 stay: standalone use, product authority, one source, useful granularity, honest citations, safe adoption, and an offline reader. Two positions change:

- **I8, technology boundary.** CALM, Structurizr and LikeC4 become allowed import and export adapters, still never authoring languages.
- **Servers.** No server becomes a prerequisite, but an optional local server for agents is allowed.

### Reader

The reader has five sections, Home, Documents, Views, Entities and Changes, with search everywhere. The free-graph Explorer is retired. Its neighbourhood moves onto entity pages, grouped by relation kind the way ProductShape’s Focus view groups neighbours, and both tools share one PDaC design system.

## 10. Implementation and migration roadmap

Measure first, fix the model second, then rebuild the surface on top of it. Each phase ends at a gate that a reader or a benchmark can check. The order matters more than the dates, so the drawing estimates no durations.

![Six phases, each closed by a gate a reader or a benchmark can check (Roadmap · 6 phases, 6 gates, order only)](figures/d3-roadmap.png)

### First actions, in order

1. Treat PR #180 as the last presentation change before the model work. #179 already holds new diagram families until the owner review; keep it that way.
2. Run the five owner steps already written in `owner-review.md`, and walk two or three readers through this review’s nine scenarios. Record their answers and where they got stuck, not receipts.
3. Move `docs/delivery/**/evidence` to CI artifacts or a separate evidence repository, keep a one-page decision log per epic, and remove the LAN links.
4. Type ArcShape’s own four ADRs and declare the connections its own views lack, so dogfooding exercises the graph.
5. Write schema v2 as one Product Change and one OpenSpec change, with `upgrade` migrations for both the shop and ArcShape’s own documentation.
6. Prototype derived roll-up on the shop and on ArcShape’s C4 views. It is a small change with a large visible effect (F1).

### Migration for adopters

- **Schema v2 starts additive.** `arc42-section` stays accepted and the new types are optional. `upgrade --dry-run` proposes the merges (stakeholder to actor, debt to risk) and status normalisation, and existing IDs never change.
- **Reader links.** Today’s hash routes redirect to the matching entity page or view, so links in issues and documents keep working.
- **Archify bundles.** They render as static legacy figures until each capability has a generated replacement, which is #179’s existing rule.

### Process changes

- An issue states its decision and acceptance in two pages at most. Revisions become a short changelog, not rewritten prose.
- Evidence lives in CI artifacts referenced by run ID, not in SHA-bound receipts inside documentation.
- A UX change merges only with one human observation attached, from the owner or a reader, in addition to automated journeys.
- A change of product direction is recorded as an ADR, not as a new refinement section inside the epic.

## 11. Preserve, refactor, replace, remove

The knowledge core stays almost untouched. Most change lands in the schema, the presentation layer and the process. Thirty items: ten to preserve, nine to refactor, five to replace, six to remove.

| Item | Decision | Why | Where |
| --- | --- | --- | --- |
| Markdown with YAML frontmatter as the only authored source | Preserve | Diffable, reviewable, agent-friendly | `docs/architecture/**` |
| Stable IDs, one owner per relation, derived inverses | Preserve | The core that makes every other feature possible | `graph-core.mjs`, `registry.mjs` |
| Deterministic, disposable index and `index --check` | Preserve | Correct freshness model; construction meets its targets | `index.mjs` |
| Content-signed citations with honest states | Preserve | Drift detection without claiming approval | `citations/` |
| Proposal overlays and `reviewComplete` | Preserve | Impact without silently accepting changes | `queries.mjs` |
| Byte-bounded context with omission descriptors | Preserve | The best agent contract in the product | `queries.mjs` |
| `upgrade` dry-run, apply and rollback | Preserve | The migration path for schema v2 | `bin/upgrade.mjs` |
| Optional ProductShape provider with reviewed correspondence | Preserve | Clean authority split with PDaC | `product-provider-v1.mjs` |
| Offline single file, deep links, keyboard, touch, forced colours | Preserve | Tested accessibility and portability | `arc42-site/` |
| R5’s six responsibilities and ELK at build time | Preserve | The right pipeline shape | `uml-*.mjs`, `elk-layout.mjs` |
| Artifact schema | Refactor | Make `arc42-section` optional; add actor, data-entity, message, viewpoint and state | `artifact.schema.json` |
| `architecture-view` | Refactor | Split it into viewpoint and view; derive notation roles | Section 9 |
| Runtime scenario steps | Refactor | Add message, condition and note so the prose table is not needed | `RUN-*` artifacts |
| Query freshness | Refactor | Check metadata first; add optional `serve` and MCP | `queries.mjs` |
| Reader client | Refactor | Move the template string into TypeScript modules, still bundled into one file | `shell.mjs` |
| Inspector wording | Refactor | Plain relation names instead of schema fields | `knowledge-inspector.mjs`, `shell.mjs` |
| Documentation sidebar | Refactor | List sections and documents, not every artifact | `shell.mjs` |
| ELK configuration | Refactor | Ports for interfaces, compound nodes for boundaries, model order | `elk-layout.mjs` |
| Delivery process | Refactor | Short issues, evidence in CI, a human observation per UX change | Section 10 |
| Explorer free graph and tile map | Replace | Entity pages with neighbours grouped by relation | `shell.mjs` Explorer |
| Documentation, Views and Explorer modes | Replace | Home, Documents, Views, Entities, Changes | Reader navigation |
| Vendored Archify viewer | Replace | Generated views through one pipeline, after its features are matched | `assets/archify/` |
| dagre layout for Mermaid | Replace | Mermaid parsed into the same abstract diagram, laid out by ELK | `mermaid-native.mjs` |
| Puppeteer at runtime | Replace | PNG from the generated SVG; text measured from font metrics | `package.json` |
| Per-view `notation.elements` lists | Remove | Derived from element type and viewpoint | View artifacts |
| Hand-mapped `diagrams.nodes` bindings | Remove | Generated views need no geometry mapping | View artifacts |
| Relationship perspective control, default `none` | Remove | Views show their relationships by default | `shell.mjs` line 1381 |
| LAN links and SHA receipts in documentation | Remove | Dead for everyone else; noise for reviewers | `docs/delivery/` |
| Legacy status values | Remove | Normalised by `upgrade` | `artifact.schema.json` |
| Required summary that repeats the title | Remove | Optional, defaulting to the first sentence | All 33 shop artifacts |

## 12. Limitations

This review could not run ArcShape, and that is its largest limitation. The npm registry, GitHub Pages and arcshape.dev were blocked by the session’s network settings, and Claude in Chrome was not connected.

- **UX evidence** comes from real captures committed at named revisions (`db16e1c`, `f133876`, `34baa48`, `b1a30c6`). Behaviour between captures, such as hover, keyboard flow and timing, was not observed.
- **Performance figures** come from recorded qualification runs (`cli-8a508d2`, the `7049210` subset), not new measurements.
- **Scenario walkthroughs** are an expert reading. No reader was observed.
- **Code review depth.** `graph-core.mjs`, `queries.mjs` and `index.mjs` were read for structure, not line by line. Issues #139 and #140 were read only in part, and issue comments and PR review threads were not read.
- **Standards** are assessed from published concepts, not conformance testing. The ISO/IEC/IEEE 42010 text itself was not consulted.
- **ProductShape** was compared through its committed Explorer captures, not a running build.
- **Independent check.** A separate agent re-checked findings F1 to F11 against the repository without seeing this review’s reasoning. It confirmed all eleven and corrected three numbers, now reflected above: three isolated components in F7, not four; about 2,600 lines in F9; and the share of delivery evidence that predates the branch in F11.
- **Mockups** use the repository’s online-store example. Everything hypothetical on them is labelled.

## Sources

- [Epic #129](https://github.com/juangcarmona/arcshape/issues/129), [issue #179](https://github.com/juangcarmona/arcshape/issues/179) and [PR #180](https://github.com/juangcarmona/arcshape/pull/180)
- [Branch `feat/179-formal-architecture-browser`](https://github.com/juangcarmona/arcshape/tree/feat/179-formal-architecture-browser), reviewed at `0ddd0a6`
- [Artifact schema](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/packages/cli/src/architecture-artifacts/schemas/v1/artifact.schema.json) and [relation registry](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/packages/cli/src/architecture-artifacts/registry.mjs)
- [CLI performance protocol](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/docs/delivery/epic-129/evidence/cli-8a508d2/README.md) and [qualification accounting](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/docs/delivery/epic-129/qualification-accounting.md)
- [Shop usability captures](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/docs/delivery/epic-129/evidence/usability-store/README.md), [C4 navigation captures](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/docs/delivery/epic-129/evidence/c4-usability-db16e1c/README.md) and [owner review](https://github.com/juangcarmona/arcshape/blob/feat/179-formal-architecture-browser/docs/delivery/epic-129/owner-review.md)
- [Online-store example](https://github.com/juangcarmona/arcshape/tree/feat/179-formal-architecture-browser/examples/online-store)
- [ProductShape Explorer captures](https://github.com/juangcarmona/productshape/tree/main/docs/assets/explorer)
- [Mockups](mockups/) and [figures](figures/) in this folder
