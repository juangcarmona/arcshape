<!-- pdac-scope: cited -->

# Design

## Context

See proposal.md and specs/architecture-publication/spec.md. The generator and shell currently place rendered bodies in the reader JSON and its no-script compatibility representation. The new shared graph inventories architecture and consumer sources separately; those roles are publication policy inputs, not permission to publish every inventoried body. The packaged reader has its own styling, routing, appearance controls and diagram publication safeguards.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

## Goals / Non-Goals

Own the generated source/data/route boundary used by the narrative reader and #140. Desktop graph controls, final human outcomes and external export adapters remain outside this producer. Preserve native/Mermaid diagram contracts and the guarded publication mechanism. Do not introduce a new authoring format, build command, service, UI framework or mandatory product process.

## Decisions

### 1. Version the generated projection and retain shared graph authority

Use `schema: arcshape/publication-v1` for the published manifest. Include selected node/edge metadata, source-unit mappings, graph/config/compiler/contract identity, coverage, supported capability mode and citation/provider observations. Only architecture-role allowed units are eligible bodies. Consumer paths needed for citation metadata are never body resources. Extend the existing `site build` interface with repeatable `--status <state>` for exact admitted lifecycle states. Omission selects only current; invalid values are invocation errors. The generated manifest lists included states, and a view cannot expose non-current bodies omitted from that build. Review/study fixtures explicitly select current, proposed and superseded; this does not change ordinary default publication. Derive lifecycle projection with the admitted graph selector; diagram inclusion references existing view IDs and source links. Do not create a second graph parser or infer diagram topology. Unknown legacy applicability stays visible in coverage.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

### 2. Establish one unit map and metadata-first body loading

Generate stable source-unit keys from deterministic source mapping; artifact identity remains independent of that path-derived unit key. A unit carries safely rendered HTML, title/summary, source link and content digest. Narrative and artifact routes consult the same unit map. Folder output stores each selected body in an allowlisted, locally loadable classic-script data resource, registered by a fixed generated callback. Only metadata and resource names are present in the overview. Source bodies must not appear in a second complete Explorer payload. Encode every JSON/script value against `<` and script termination; arbitrary metadata never becomes executable source or a resource URL.

The existing narrative shell must consume this same unit map rather than retaining its all-body JSON beside the new resources. Self-contained output embeds the unit map once as inert data and reuses it for narrative and artifact/list/detail routes. Preserve readable compatibility/no-script behavior: any additional generated compatibility body representation must be explicitly identified and counted in the complete publication accounting, not hidden from the budget. A representation is derived output, never a separately maintained definition. No body-count or byte claim is accepted without inspecting actual complete generated files and requests.

**Shared snapshot body storage.** The current-package partial measurement and targeted Chromium profile identify the 176.9 MB L snapshot's HTML parsing as its largest startup cost. Its JSON units and readable no-script fallback duplicate the same rendered body corpus. Replace that duplication with one identified no-script fallback containing each allowed source unit exactly once. The small inert unit registry records key, source digest and UTF-16 body ranges into that fallback. Compute ranges after HTML-parser newline/NUL normalization; retain existing static headings, summaries, links and anchors. Slice only body HTML through the existing allowlisted Promise-based unit loader, cache the immutable fallback text on first use and retain selected-unit caching. Invalid metadata rejects locally without falling through to folder resource loading. Folder output, graph meaning, authored documents and the no-publication compatibility path retain their contracts.

Count the unit-range registry and the complete fallback independently in publication byte accounting; neither representation is omitted from totals. Test unique coverage of every published unit, exact rendered-body recovery including non-BMP text, malformed-range failures, no-script reading and real snapshot file/HTTP navigation in Chromium and Firefox. Explicit search may still materialize the complete corpus on demand. Removing duplication does not establish a latency result: preserve the failed partial baseline and measure the changed output before making a performance claim.

Alternative fetch-only JSON resources fail local-file portability. A runtime server or CDN adds an unnecessary dependency. The minimal local-script experiment supports this transport choice in Chromium/Firefox but does not qualify final sanitization, CSP, routes or performance. Final mode tests remain required.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### 3. Bind routes to qualified identity

Reserve `#/explorer` for workspace entry and `#/artifact/<percent-encoded-qualified-ID>` for shared artifact detail. The source-unit registry maps this ID to its allowed current source; moves change that mapping, not the route. Preserve existing reader section/supporting-document routes and diagram links. Resource paths resolve relative to the generated entry under file and non-root hosting. Resolve only manifest-listed resources; malformed or unknown route data produces a visible missing route without filesystem access. #140 owns selection/filter/history interaction on these routes; the producer provides deterministic mapping and fallback detail.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

### 4. Keep publication observations and live authority distinct

Use the admitted whole-source snapshot identity plus effective build configuration and tool/renderer versions. Exclude wall-clock timestamps from canonical output. Git metadata may be advisory only, never the dirty-source identity; optional source-link ref is an explicit build input. Consume #134 native citation report states as observations of the build snapshot; navigation-link status stays distinct from pin freshness and authored lifecycle. Product observations use only the explicit #135 adapter when requested by `site build --include-product`; builds without that flag and opening the static site never invoke it. The selected observation records body-free metadata and verifies pins in each exact architecture consumer source. Provider availability, content-pin state and authored lifecycle remain separate from approval. Unknown or absent status remains visible and does not become current by default.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

### 5. Preserve source, resource and output safety

Reuse scoped descriptor-safe reads and the graph-owned final snapshot verifier. Render only allowlisted units through existing sanitization. Recheck selected bytes and inventory before publishing; retry observed changes once, then SOURCE_CHANGED. Cache/proposal/private exclusions apply to all generated paths, embedded JSON, no-script output and detail resources. Resource callbacks can register only expected generated keys. Use existing staging/atomic publication and recovery ownership; never remove adopter files through a new output writer.

Folder CSP may add `script-src 'self'` alongside the hashed generated bootstrap for generated local data scripts; snapshot keeps hashed bootstrap and inert embedded units. Do not add explicit `file:` scheme, unsafe-inline script or eval unless a concrete required mode cannot work and the reviewed design is revised first. Existing image/frame restrictions and diagram pages must be tested unchanged. Record console/CSP failures and external requests, not only successful DOM text.

For folder replacement, retain the previous owned publication while a staged candidate is validated and published; if the candidate rename fails, restore the previous directory and remove only the owned staging paths. For single-file snapshot replacement, write to a unique same-directory path with exclusive creation, then rename it into place only after the complete write succeeds. A write-time `EEXIST` means that path already belongs to someone else and must not be removed; after successful creation, write or rename failure may clean up that owned temporary while preserving the previous snapshot. These checks cover bounded injected failures, not arbitrary concurrent writers or filesystem/power-loss durability.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->

### 6. Gate implementation and evidence by exact inputs

The proposal records graph/profile/seed admissions. Full #134 report/state producer is pending and must be named before dependent implementation. #135 and #136 are integrated completion inputs; absence of ProductShape does not block the standalone mode. Keep pending work explicit rather than manufacturing placeholder verification. Exercise the exact final generated CSP in Chromium and Firefox across folder file/static and snapshot file/static, with `/preview/docs/` hosting. Use F-CORE for semantic/route tests, hostile/excluded fixtures for safety, F-MIXED/F-LEGACY for compatibility and admitted S/L fixtures for body/request accounting. #142 retains final qualified latency/platform/provider and real-human outcomes; local resource experiments are not substitutes.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

## Risks / Trade-offs

- Local script data resources carry trusted generated code around untrusted strings → fixed callback, safe encoding, generated allowlist, CSP and injection tests.
- Refactoring reader body storage could break no-script content, search or old routes → exercise existing tests and rendered fallback, preserve explicit compatibility representations and count all bytes.
- Source metadata can expose excluded consumers even without bodies → project only required allowed metadata and inspect every emitted file.
- Two-pass source verification is not a globally atomic filesystem snapshot → test observed mutations and document retry/failure without claiming transactional isolation.
- Broader source scope may be unsupported by legacy renderer assumptions → use shared inventory or return explicit located unsupported coverage, never silently omit units.

## Migration Plan

Existing authored Markdown and build flags remain unchanged. The generated schema/manifest is disposable and rebuilt with the site. Keep the existing guarded publication path and recovery behavior. Do not require adopter package/capability updates or architecture upgrade as side effects of a build. Source/API review and isolated candidate integration remain separate from release eligibility.
