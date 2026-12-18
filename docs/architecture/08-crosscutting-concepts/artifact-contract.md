# ArcShape architecture artifact contract

**Contract version:** `1.0`  
**Status:** accepted implementation contract for artifact-authoring consumers  
**Canonical location:** `docs/architecture/08-crosscutting-concepts/artifact-contract.md`

This document defines the first ArcShape-owned typed artifact and relationship contract. Markdown remains the authored source; the machine-readable envelope and metadata schema are shipped with the CLI. This contract does not define graph compilation, citations, Explorer behavior or migration commands.

The section guidance and structure adapt the arc42 template by Gernot Starke and Peter Hruschka, licensed CC BY-SA 4.0 ([license](https://arc42.org/license/)); this is an adaptation, not a relicensing of ArcShape's original content. The typed relation concepts are informed by FINOS CALM, whose source is Apache-2.0 ([license](https://github.com/finos/architecture-as-code/blob/main/LICENSE)); ArcShape does not copy CALM schemas or explanatory text. The existing packaged arc42 materials retain their own [`NOTICE.md`](../../../packages/cli/src/arc42-site/NOTICE.md).

## Project envelope

Configuration is optional and, when present, lives at `.arcshape/config.yaml` with schema `arcshape/v1`:

```yaml
schema: arcshape/v1
architecture-roots:
  - docs/architecture
consumer-roots:
  - docs
  - openspec
exclusions:
  - "**/generated/**"
  - "**/.cache/**"
product-provider:
  enabled: false
# Optional: state which arc42 sections this project expects to cover.
section-profile:
  - "01"
  - "05"
  - "09"
```

`architecture-roots`, `consumer-roots`, and `exclusions` are repository-relative discovery settings. Defaults are `docs/architecture` for architecture and `docs` plus `openspec` for consumers; absent roots are allowed. Product provider integration is opt-in. Exclusions omit generated/cache/template examples and unselected architecture proposals. `section-profile` is an optional, non-empty list of unique section codes from `01` through `12`. When absent, the legacy expected coverage is all twelve sections; when present, expected coverage is exactly the declared set in canonical numeric order. The expectation does not change discovery, create directories, or require a folder or typed artifact for each listed section. Thus the guidance may cover twelve sections while a repository declares and populates only a partial profile.

The public `sectionCoverageFor(config, observedSections)` helper explains the coverage sets without changing its inputs. It returns `profileSource` (`legacy-default` or `declared`), `expectedSections`, unique canonical-order `observedSections`, `missingSections`, and `unlistedSections`. The caller supplies observed section membership; duplicate observations are collapsed, while invalid profile or observation codes raise `TypeError`. Missing and unlisted sets are data for downstream policy, not a severity decision in this producer contract.

A typed artifact's `arc42-section` declares its membership only; it does not add a section to the expected profile. Content observed outside a declared profile remains discoverable and is reported as unlisted, never silently dropped or added to expected coverage. The profile does not invent a containing folder or relax the existing canonical containing-section check when a typed file is inside a section directory. A directory, README, link, heading or filename never creates an artifact or graph edge by itself.

An absent configuration retains legacy documentation behavior and does not claim an empty successful graph. An unsupported `schema` value produces a diagnostic naming the found and supported versions plus this contract path. Consumers must not guess a version.

## Typed Markdown unit

One typed artifact is one Markdown file whose first non-BOM bytes begin with a YAML frontmatter delimiter `---`. The frontmatter must be one YAML mapping and its closing delimiter ends the metadata block. Only that leading block defines metadata. The complete file, including body headings, examples, code fences, YAML fragments and thematic breaks, is one authored citation unit; body text cannot add another identity. Narrative Markdown without typed common fields remains narrative.

Required metadata:

| Field           | Type and cardinality                      | Meaning                                                                                      |
| --------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| `id`            | string, one                               | Stable local identity; immutable after publication except by an explicit reviewed migration. |
| `type`          | enum, one                                 | One of the 19 registered kinds below.                                                        |
| `title`         | non-empty string, one                     | Human-readable artifact title.                                                               |
| `summary`       | string up to 240 Unicode code points, one | Concise discovery summary, distinct from a section README's `description`.                   |
| `arc42-section` | two-character string, one                 | Membership in a section (`01`–`12`); never declares a new section.                           |
| `status`        | enum string, one                          | Authored architecture lifecycle value; it is not product approval.                           |

Optional common metadata includes `schema: arcshape/v1`, which declares the artifact contract version; `tags`, a list of non-empty strings; and `evidence`, a non-empty list of strict `{path, digest?}` entries. Evidence paths are canonical repository-relative paths: they are non-empty, use `/` separators, and contain no absolute prefix or `.`/`..` path segment. A digest, when supplied, is exactly `sha256:` followed by 64 lowercase hexadecimal characters. It pins the exact raw file bytes; CRLF, LF, BOM and binary bytes are not normalized. A missing digest remains unverified. Validation preserves authored entries and does not read evidence files, manufacture pins or use the normalized architecture-citation digest.

Family fields are defined by the kind registry. Unknown keys are rejected unless they are under `x-<provider>-<name>` and the project has enabled that extension namespace. An extension cannot replace required fields, kinds, or relation semantics. A consumer that cannot interpret an enabled extension preserves it and reports it as uninterpreted.

Artifact IDs are stable, non-empty tokens matching `[A-Za-z0-9][A-Za-z0-9._-]*`, unique within the architecture provider. A relationship may use a local ID (the architecture resolver by default) or a qualified `arcshape:<id>` / `productshape:<id>` reference. New IDs use these family prefixes as creation guidance; existing IDs, especially published ADR IDs, are not renamed to match a prefix.

| Kind                     | Suggested prefix |
| ------------------------ | ---------------- |
| `context-definition`     | `CTX-`           |
| `architecture-view`      | `VIEW-`          |
| `stakeholder`            | `SH-`            |
| `constraint`             | `CON-`           |
| `solution-approach`      | `STR-`           |
| `participant`            | `PART-`          |
| `building-block`         | `BLK-`           |
| `interface`              | `IF-`            |
| `connection`             | `LINK-`          |
| `runtime-scenario`       | `RUN-`           |
| `deployment-environment` | `ENV-`           |
| `infrastructure-node`    | `INF-`           |
| `deployment`             | `DEP-`           |
| `crosscutting-concept`   | `CPT-`           |
| `architecture-decision`  | `ADR-`           |
| `quality-scenario`       | `QA-`            |
| `risk`                   | `RISK-`          |
| `technical-debt`         | `DEBT-`          |
| `technical-term`         | `TERM-`          |

IDs do not encode path, section, C4 level or depiction. A local architecture identity is qualified as `arcshape:<id>`; an external product identity is qualified by its declared provider, such as `productshape:<id>`. Equal-looking IDs under different resolvers are distinct. A ProductShape binding is an explicit reviewed external reference; name matching never creates one.

A typed artifact's `arc42-section` must match the canonical containing section directory. A mismatch is an error with the file, `arc42-section` field, expected section and found value. Section README frontmatter remains section metadata (`title`, `arc42-section`, `description`); it is not a typed artifact unless it declares all required typed fields. A nested building-block `README.md` can be a typed building block when it declares those fields. This preserves current ADR identifiers, paths and published links.

## Artifact kind registry

These are the complete v1 kinds. Common fields above apply to every kind. A kind's listed fields are required unless marked optional. Relationship fields use the names and semantics in the relationship registry.

| Kind                     | Additional fields                                                                                                                       | Purpose                                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `context-definition`     | `category: purpose, capability, quality-goal, domain-term or actor`; exactly one of `definition: text` or `product-ref: {provider, id}` | Small local context citable without ProductShape; a reviewed product-bound context points to one product artifact without copying its definition. |
| `architecture-view`      | `includes: [artifact-id]`; optional `diagrams`, `view-profile`, `refines`, `related-views`                                                | Selects existing artifacts, binds figures and declares a view's purpose, scope and explicit navigation; never defines included artifacts.            |
| `stakeholder`            | `concerns: [artifact-id]`                                                                                                               | Person or group with architecture concerns.                                                                                                       |
| `constraint`             | `statement: text`; optional `applies-to`                                                                                                | Architecture constraint with explicit applicability.                                                                                              |
| `solution-approach`      | `rationale: text`; optional `motivated-by: [artifact-id]`                                                                               | Chosen architectural strategy.                                                                                                                    |
| `participant`            | `category: actor or external-system`; `boundary: text`                                                                                  | Actor or external system participating in context or interactions.                                                                                |
| `building-block`         | `responsibility: text`; optional `part-of`, `implements-interfaces: [artifact-id]`                                                      | Logical software unit, independent of folder, view level or deployment.                                                                           |
| `interface`              | `owner: artifact-id`; `interface-contract: text`                                                                                        | Externally usable contract owned by a building block, participant or infrastructure node.                                                         |
| `connection`             | `source: {element, interface?}`; `destination: {element, interface?}`; `interaction: text`                                              | Directed relationship between existing participant, building-block or infrastructure-node endpoints.                                              |
| `runtime-scenario`       | exactly one of `uses-interfaces: [qualified-id]` or `steps: [{order, relationship, direction?}]`                                        | Behavior using existing interfaces or connection relationships.                                                                                   |
| `deployment-environment` | `purpose: text`                                                                                                                         | Environment in which infrastructure and software are deployed.                                                                                    |
| `infrastructure-node`    | `responsibility: text`; optional `part-of`                                                                                              | Infrastructure resource; not a software building block.                                                                                           |
| `deployment`             | `software: artifact-id`; `target: artifact-id`; `environment: artifact-id`                                                              | Places a software block on infrastructure in one environment.                                                                                     |
| `crosscutting-concept`   | `statement: text`; optional `applies-to`                                                                                                | Shared implementation or architecture mechanism with declared scope.                                                                              |
| `architecture-decision`  | `decision: text`; optional `decides-for`, `motivated-by`, `supersedes`                                                                  | Rationale and decision history. Existing ADR-#### IDs remain valid through an explicit legacy profile mapping.                                    |
| `quality-scenario`       | `stimulus: text`; `response: text`; `concerns: [artifact-id]`; optional `uses-scenario`                                                 | Observable quality condition and response.                                                                                                        |
| `risk`                   | `exposure: text`; `affects: [artifact-id]`                                                                                              | Architecture risk or technical debt and its affected scope.                                                                                       |
| `technical-debt`         | `exposure: text`; `affects: [artifact-id]`                                                                                              | Individually identified technical debt and its affected scope.                                                                                    |
| `technical-term`         | `definition: text`; optional `external-ref`                                                                                             | Local architecture vocabulary or explicit reference to product-owned terminology.                                                                 |

Connection endpoints are objects with an `element` reference and optional `interface` reference. An endpoint interface must belong to the endpoint element, or be explicitly implemented by a descendant block whose owner is an ancestor. Each runtime step has a unique positive `order`; its `relationship` references an existing connection and `direction` is `source-to-destination` by default or `destination-to-source`. A runtime scenario declares either `uses-interfaces` or ordered `steps`, never both. `applies-to` and `decides-for` accept local or qualified artifact IDs, or the sole item `"*"` to mean global applicability in the effective scope. A wildcard cannot be mixed with IDs, and is never expanded into an all-to-all relation. An omitted applicability field is unknown, not global.

## Optional diagram bindings

An architecture view may declare native architecture-diagram node bindings alongside its existing `includes` selection:

```yaml
diagrams:
  - source: ./diagrams/containers.archify.json
    nodes:
      cli: BLK-CLI-APPLICATION
      maintainer: STK-MAINTAINER
```

The source is relative to the owning view's Markdown file. The registry validates this optional declaration's shape; interactive publication resolves it only against native sources already admitted by the reader's safe documentation loader. Publication validates local node IDs and canonical view membership and rejects an unknown source, unknown entity, nonmember, or ambiguous owning view. Equal diagram bytes at another source location do not transfer a binding. Native source semantics are publication checks in this first slice; ordinary artifact validation does not claim to inspect every native source.

Each target identifies an existing artifact. The diagram figure remains a depiction of that identity; neither its label nor its coordinates defines an entity, software composition or C4 level. Unmapped figures remain readable and are explicitly unbound. The first supported binding family is native architecture nodes; groups, connections, Mermaid families and cross-view refinement are not implicitly supported by this declaration.

Publication lifecycle selection still controls available knowledge. A valid target omitted from the selected states is unavailable in that publication; a binding cannot expose its excluded body or silently promote its status. The native selection bridge supplies only local selection; the reader owns canonical resolution, inspection and navigation. Entity and view source attribution remain visible. Canonical bodies keep their existing on-demand loader.

Existing documents need no migration. Update the package before opting into this field: older closed-schema tool versions may reject it. Package updates and guarded adoption upgrades do not invent mappings or rewrite diagrams. The same source retains its ordinary PNG/SVG and static reader representations.

## Optional view profiles and navigation

A view can declare a small profile without changing the existing `includes` membership:

```yaml
view-profile:
  purpose: Open the tooling boundary to identify its executable application.
  perspective: static
  scope: BLK-ARCSHAPE
  c4-level: container
refines: VIEW-ARCSHAPE-CONTEXT
related-views:
  - VIEW-QUERY-RUNTIME
  - VIEW-CLI-DEPLOYMENT
```

The strict `view-profile` object requires a nonblank purpose of at most 240 characters, a `static`, `runtime` or `deployment` perspective and a resolvable local scope. An optional C4 level is `context`, `container`, `component` or `code`, applies only to a static perspective and requires a building-block scope. Other perspectives may scope any non-view architecture unit. Legacy views without profiles remain valid.

`refines` is one authored parent view, with derived inverse `refined-by`. Both views must declare static C4 profiles and adjacent levels. Context and container views share the software-system scope. A component or code refinement scopes a declared member of its parent view and requires an explicit `part-of` chain to the parent's scope. The declared levels establish C4 intent; composition only checks their consistency and does not infer a view or level. Missing, wrong-kind, self, cyclic or incompatible references receive located diagnostics.

`related-views` records optional directional associations with derived inverse `related-view-from`; runtime and deployment associations do not become C4 refinements. Aliases of the same qualified target are duplicates. A nested profile scope emits the authored `view-scope` edge and inverse `scoped-views`, retaining the field `view-profile.scope` and its source location. These are shared graph relationships, available to existing bounded queries and impact traversal.

The reader derives higher-level breadcrumbs and further-view links from these declarations. It keeps a selected enclosing scope available in details without injecting that scope into a child view's member map. Missing levels and unpublished parents or related views remain explicit. Navigation preserves the source diagram, appearance and browser history; geometric pan/zoom stays independent of the declared level. Profiles do not fetch all narrative bodies or call an optional provider.

The graph compiler advances its semantic version for the new edges, invalidating incompatible derived caches. Updating the package precedes authoring these optional fields; no package update or adoption upgrade invents semantic profiles or changes diagram source assets.

The level/scope terminology follows the [C4 system-context](https://c4model.com/diagrams/system-context), [container](https://c4model.com/diagrams/container) and [component](https://c4model.com/diagrams/component) guidance, published under CC BY 4.0. These Markdown fields are ArcShape's adaptation; no external C4 authoring language is required.

## Relationship registry

One field on one source is the authored owner of each relationship. Reverse navigation is derived and is not separately authored. Cardinalities below refer to the source field; all targets must exist in the declared resolver unless the field explicitly names an external reference.

| Authored field              | Source → target                                                            | Cardinality        | Ownership and inverse                                                                                                                                                                                                         |
| --------------------------- | -------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `part-of`                   | building-block → building-block; infrastructure-node → infrastructure-node | 0..1               | Same-kind child owns parent reference; inverse `contains` is derived. Self-reference and cycles are invalid.                                                                                                                  |
| `owner`                     | interface → building-block, participant or infrastructure-node             | 1                  | Interface declares the sole owner; owner's `interfaces` is derived.                                                                                                                                                           |
| `implements-interfaces`     | building-block → interface                                                 | 0..*               | Implementing block declares explicit use; interface's `implemented-by` is derived. Interface owner must be an ancestor via `part-of`, or the declaring block's direct owner. Composition alone does not imply implementation. |
| `source`, `destination`     | connection → endpoint object `{element, interface?}`                       | 1 each             | Connection owns both endpoints; endpoint element and optional interface each derive `connections`, preserving which authored endpoint part supplied the edge.                                                                 |
| `uses-interfaces`           | runtime-scenario → interface                                               | 1..*               | Scenario owns direct interface use; exclusive with ordered steps; inverse `used-by-scenario` is derived.                                                                                                                      |
| runtime step `relationship` | runtime-scenario → connection                                              | 1 per ordered step | Scenario owns ordered use and direction; inverse `used-by-scenario` is derived. Call cycles are legal.                                                                                                                        |
| `software`                  | deployment → building-block                                                | 1                  | Deployment owns software reference; block derives `deployment-assignments`.                                                                                                                                                   |
| `target`                    | deployment → infrastructure-node                                           | 1                  | Deployment owns target reference; node derives `deployed-software`.                                                                                                                                                           |
| `environment`               | deployment → deployment-environment                                        | 1                  | Deployment owns environment reference; environment derives `assignments`.                                                                                                                                                     |
| `applies-to`                | constraint, crosscutting-concept → local architecture unit or `*`          | 0..* or sole `*`   | Declaring artifact owns explicit scope; inverse `applicable-rules` is derived. Missing field means unknown.                                                                                                                   |
| `decides-for`               | architecture-decision → local architecture unit or `*`                     | 0..* or sole `*`   | Decision owns scope; inverse `decisions` is derived. Proposed decisions are not automatically accepted/current.                                                                                                               |
| `motivated-by`              | solution-approach, architecture-decision → architecture unit               | 0..*               | Approach/decision owns rationale reference; inverse `motivates` is derived.                                                                                                                                                   |
| `supersedes`                | architecture-decision → architecture-decision                              | 0..*               | New decision owns history reference; inverse `superseded-by` is derived. Self-reference and cycles are invalid.                                                                                                               |
| `concerns`                  | stakeholder, quality-scenario → architecture unit                          | 0..*               | Source owns concern relation; inverse `concerned-by` is derived.                                                                                                                                                              |
| `uses-scenario`             | quality-scenario → runtime-scenario                                        | 0..*               | Quality scenario owns behavior reference; inverse `used-by-quality-scenario` is derived.                                                                                                                                      |
| `affects`                   | risk, technical-debt → architecture unit                                   | 1..*               | Risk/debt owns affected scope; inverse `affected-by-risk` is derived.                                                                                                                                                         |
| `includes`                  | architecture-view → architecture unit                                      | 0..*               | View owns selection; inverse `included-in-view` is derived.                                                                                                                                                                   |
| `view-scope`                | architecture-view → non-view architecture unit                            | 1 when profiled    | Authored in `view-profile.scope`; inverse `scoped-views` is derived. C4 scopes are building blocks. |
| `refines`                   | architecture-view → architecture-view                                     | 0..1               | Child owns its adjacent C4 parent; inverse `refined-by` is derived; self references and cycles are invalid. |
| `related-views`             | architecture-view → architecture-view                                     | 0..*               | Source owns directional association; inverse `related-view-from` is derived; this is not decomposition. |
| `external-ref`              | technical-term → provider-qualified product term                           | 0..1               | Local term owns explicit binding; product authority remains with the provider.                                                                                                                                                |
| `product-ref`               | context-definition → provider-qualified product artifact                   | 0..1               | Context owns the explicit binding; the external edge preserves provider and ID, has no external-owned inverse, and does not check or import the product artifact.                                                             |

Editorial nesting in Markdown, directory placement, diagram grouping, view inclusion and logical composition are different facts. A block keeps the same ID when shown at black-box or white-box detail. Deployment assignment creates a placement relation; it does not create another block identity. `part-of` is composition and never implies interface delegation.

## Lifecycle and legacy compatibility

Initial statuses are `draft`, `proposed`, `current`, `superseded` and `retired`. They describe the architecture record's lifecycle. `current` means the maintainer's declared current architecture, not proof of runtime conformance. Product lifecycle alone never proves product approval. Proposal overlays are excluded from default current queries/publication. Only the explicit legacy adapter maps `Accepted` or `accepted` to effective `current`, `Proposed` to `proposed`, and `Deprecated` to `superseded`; validation preserves the authored value and reports unknown values rather than guessing.

Allowed lifecycle transitions are `draft → proposed`, `draft → retired`, `proposed → current`, `proposed → retired`, `current → superseded`, `current → retired`, and `superseded → retired`. `retired` is terminal. A correction or reconsideration creates a new reviewed record and history relation; it does not rewrite lifecycle history. Legacy spellings remain unchanged in authored Markdown and are interpreted only through the table below.

| Authored legacy value | V1 interpretation | Handling                                                                                  |
| --------------------- | ----------------- | ----------------------------------------------------------------------------------------- |
| `Accepted`            | `current`         | Preserve `Accepted`; report mapped effective meaning through the legacy adapter.          |
| `Proposed`            | `proposed`        | Preserve `Proposed`; report mapped meaning.                                               |
| `Deprecated`          | `superseded`      | Preserve `Deprecated`; require an explicit successor relation to claim one.               |
| Any other value       | unknown           | Preserve source text and report an unsupported-status diagnostic. Never assume `current`. |

Files with no typed common fields remain legacy narrative. Existing section README `title`, `arc42-section` and `description` continue to feed the section reader. Existing ADR-#### identifiers, links and contents are preserved; a legacy resolver may map those stable IDs to the v1 identity contract without changing published filenames or links. Mixed legacy and typed sections are valid. No populated directory is required for every arc42 section; configured roots and defaults determine discovery scope.

## Diagnostics and schema evolution

The registry/schema package uses stable codes for invalid metadata, duplicate qualified identity, unsupported version/kind/status/extension, required relation absence, illegal endpoint kind, missing target, invalid cardinality, cycle and section mismatch. Every source diagnostic includes file and field, plus line and column where the parser can locate them. Unknown applicability is represented as unknown and reported in coverage; it is not silently converted to an empty or complete set. Calls between runtime elements may cycle; composition and ADR supersession may not.

Schema additions require a minor contract version only when old consumers can safely preserve/ignore the addition; changed required fields, identity rules, kinds, relation meaning or lifecycle mapping require a major version. Consumers accept only declared supported versions and issue the unsupported-version diagnostic for others. A schema-valid artifact is structurally conformant only; it is not semantically approved.
