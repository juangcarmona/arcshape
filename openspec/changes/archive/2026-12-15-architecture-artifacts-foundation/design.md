<!-- pdac-scope: cited -->
# Design

## Contract ownership

`docs/architecture/08-crosscutting-concepts/artifact-contract.md` is the human-readable source of truth for v1. A colocated JSON Schema is the machine-readable envelope/schema entry point; the exported ESM registry is the typed runtime source derived from the same registry data. Tests assert parity between the registry and schema so each downstream consumer can import one maintained contract rather than inventing a list.

<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## Envelope and identity

An optional `.arcshape/config.yaml` declares `schema: arcshape/v1`, architecture roots, consumer roots, exclusions and opt-in product provider integration. Defaults apply when roots are absent; there is no required profile or all-twelve-section coverage. A section README or directory does not create topology. Keep identity as `(resolver, id)`; path, C4 level and depiction are never identity. Local architecture context and optional ProductShape references use different resolver namespaces.

Each artifact is one Markdown file, with one leading YAML frontmatter object and a preserved Markdown body. Required common fields are `id`, `type`, `title`, `summary`, `arc42-section`, and `status`; `tags` and explicitly registered extension keys are optional. `arc42-section` means membership, not another section declaration. A nested building-block README may be the block itself when it has typed frontmatter; section README metadata remains section metadata.

## Registry and relationships

Register 19 kinds: `context-definition`, `architecture-view`, `stakeholder`, `constraint`, `solution-approach`, `participant`, `building-block`, `interface`, `connection`, `runtime-scenario`, `deployment-environment`, `infrastructure-node`, `deployment`, `crosscutting-concept`, `architecture-decision`, `quality-scenario`, `risk`, `technical-debt`, and `technical-term`. Family fields extend, rather than replace, common metadata. Keep external product references explicit and resolver-qualified.

The relationship table records source and target kinds, requiredness/cardinality, authored owner and inverse. `part-of` expresses logical composition; interface ownership and explicit descendant `implements-interfaces` express contracts; connection endpoints are `{element, interface?}` objects; runtime scenarios use either `uses-interfaces` or ordered `{relationship, direction}` steps; deployment assignments relate a software block to infrastructure and environment; concepts use explicit `applies-to`; ADRs use `decides-for`, `motivated-by`, `supersedes`; quality scenarios use `concerns`/`uses-scenario`; risks use `affects`; views use `includes`. Reverse indexes are derived. Composition and ADR supersession are acyclic; runtime calls may cycle. `decides-for: ["*"]` is an explicit scoped wildcard and cannot coexist with explicit IDs.

## Lifecycle, compatibility and diagnostics

Current lifecycle labels are `draft`, `proposed`, `current`, `superseded`, and `retired`; they record architecture state, not approval. Legacy mappings are explicit and preserve authored values. Unknown lifecycle, contract version, kind, relationship or applicability produces a stable diagnostic with file and field location. Unknown applicability stays unknown. Invalid UTF-8/invalid frontmatter are reported as parse failures by conformance helpers; body examples are never reparsed as artifact metadata.

Adaptation notes cite arc42 guidance and selected CALM concepts (identity, typed endpoints, composition and deployment). The section guidance adapts Gernot Starke and Peter Hruschka's arc42 template under CC BY-SA 4.0; CALM source code is Apache-2.0. ArcShape publishes original registry wording and conceptual attribution, does not copy source schemas or prose, and retains the existing bundled arc42 NOTICE. The contract does not import CALM schemas, runtime or authoring notation.

## Conformance surface

The package exports registry constants, schema path, `parseArtifactMarkdown`, `validateArtifact`, `validateRelationship`, and `validateProjectConfig`. Minimal fixture manifests name expected artifact identities, authored/derived edges and diagnostic codes/fields. Valid and invalid fixtures cover duplicate IDs, wrong endpoint kinds, composition/supersession cycles, valid call cycles, mixed legacy/typed files, root and section README treatment, omitted configuration roots, local/product resolver collisions, standalone context, interface ownership/implementation, wildcard ADR scope and unknown applicability.

The implementation stays inside the installed CLI package and architecture documentation. It does not add compiler/index/query commands, citation signatures, provider discovery, templates, Explorer features or migration behavior; those are downstream capabilities.
