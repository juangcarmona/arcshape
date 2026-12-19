---
title: One architecture description, three ways to navigate it
status: analysis
scope: Existing canonical model, desktop navigation and proposed view dimensions
---

# One architecture description, three ways to navigate it

The owner prioritizes desktop and separates Documentation, Views and Explorer.
All three consume the existing Markdown identities, relationships and evidence.
The current Component pilot remains the only newly admitted formal renderer;
this navigation refinement does not authorize another diagram family or release.

## Standards have different responsibilities

[ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html) distinguishes an
architecture from its description and addresses views, viewpoints and model
kinds without prescribing our file format or renderer. ArcShape maintains an
architecture description; its graph does not automatically establish what a
running system actually is. This review uses the public abstract and does not
claim complete standards conformance.

[The C4 model](https://c4model.com/) supplies software-system, container, component
and code abstractions, with complementary landscape, dynamic and deployment
diagrams. Its [notation independence](https://c4model.com/diagrams/notation)
permits UML notation without treating UML and C4 as competing models.

| Concern | ArcShape responsibility |
| --- | --- |
| Documentation | arc42 organizes documents and subdocuments; a document may contain prose, tables, references and multiple views. |
| Abstraction | Declared C4 depth and refinement express software decomposition; visual zoom changes only the camera. |
| Notation | Explicit supported UML or other profiles determine symbols and connector meaning. |
| Description | ISO 42010 guides the distinction between architecture, description, view and the conventions governing a view. |
| Domain-specific representations | ERD, DDD context maps and later BPMN/ArchiMate profiles should reuse canonical identities and typed relationships. Each needs its own scoped semantic coverage. |
| Interoperability | Useful CALM concepts, Mermaid and possible PlantUML adapters must preserve identity and meaning without becoming separate authorities or mandatory languages. |
| Rationale | ADRs, constraints, quality, risks and contracts remain canonical linked knowledge. |

A common identity layer does not make every graph edge a UML dependency or every
entity a component. View membership, document ownership, software decomposition,
notation and layout remain independent concerns. Existing legacy representations
remain explicitly identified during Archify retirement.

## Desktop navigation now

- **Documentation** retains the twelve arc42 sections and their hierarchy. It is
  the entry and stays current when reading a supporting source.
- **Views** is a catalog of published canonical architecture-view records,
  independent of their document locations. It uses metadata already in the
  publication; opening the catalog does not load every source body.
- **Explorer** retains the semantic relationship workspace, traceability and
  source navigation. Its graph is not silently presented as a formal diagram.

The catalog exposes declared purpose, perspective, scope and optional C4 depth.
It opens the admitted Component diagram at a published origin, or reads another
view's existing source. Documentation and Explorer remain explicit destinations.
A runtime or deployment record in the catalog is not proof of a new formal
Sequence or Deployment renderer.

## Current model and remaining gaps

Inspected source baseline: `94af70e`. Publication is derived from
`architecture-artifacts/registry.mjs`, `arc42-site/publication.mjs` and canonical
view Markdown, not from a new catalog database.

| Dimension or capability | Present evidence | Required refinement |
| --- | --- | --- |
| Identity and membership | Canonical architecture-view IDs, includes and shared graph. | Reuse unchanged in every navigation mode. |
| Reusable placement | UML markers are resolved per document; published origins are associated with the same view ID. | Qualify reuse in multiple documents and source return; do not copy view definitions. A view's owning arc42 section does not imply only one permitted embedding. |
| Purpose and scope | Required fields in view-profile. | Keep these visible independently of notation. |
| C4 abstraction and perspective | Optional c4-level plus static/runtime/deployment perspective. | The schema currently forces static when c4-level is present. #174 must review and qualify making these orthogonal, including backward compatibility and supported refinement rules. |
| Notation | Explicit supported UML Component roles; retained native and Mermaid representations. | Render only admitted notation. A C4 level does not declare notation. |
| Environment | Deployment environments and assignment relationships exist. | A view-specific environment is not currently a view-profile field. Define its reference/validation semantics before extending the contract. |
| Architectural state | Current/proposed/superseded lifecycle and evidence records exist. | Lifecycle is not the same axis as as-designed/as-observed/to-be. Define revision- and environment-bound claims before implementing comparisons. |
| Viewpoint | Purpose and perspective give useful partial information. | A perspective enum is not a complete ISO viewpoint. Decide which stakeholder concerns and conventions the bounded ontology needs; do not import a general standards metamodel. |

## Declared, observed and proposed knowledge

The owner's three-state direction is valuable product policy, not an assertion
that ISO mandates those exact three labels. Record it for a separately reviewed
contract/product increment:

- **As-designed** is maintained architectural intent with an accepted revision.
- **As-observed** is a scoped claim supported by evidence from a particular code,
  infrastructure or runtime revision/environment and observation time.
- **To-be** is a proposed target/change with its base revision and explicit review.

The same entity can participate in all three; do not fork its identity or create
three independently maintained architectures. A current document, successful
build or fresh citation does not demonstrate runtime conformance. Unknown,
unsupported or stale evidence must stay distinguishable from a confirmed match
or discrepancy. Agents may report impact and propose changes, while accepted
architecture changes retain the existing explicit authority rules.

A reservation example would link the rule/constraint, concurrency ADR, service,
contract, data representation, runtime scenario and quality evidence. An ERD's
uniqueness claim must be checked against its actual schema/migrations and
cancellation/capacity semantics. The example is illustrative; it does not become
fictional acceptance evidence for ArcShape's own pilot.

## Delivery order

1. Finish the desktop composition and the three navigation entries over the
   existing model, then qualify the real section05 journey and owner screenshots.
2. Refine #174's orthogonal view-dimension contract and #175's multi-document
   bindings, preserving #176's authored C4 transitions and source return.
3. Obtain the first-vertical owner review before further notation families.
   Prioritize the useful structural/behavioural subset and ERD/contracts through
   explicit semantic acceptance, not a simultaneous standards engine.
4. Review the product/contract design for revision comparisons and observed
   evidence separately before implementing three-state drift analysis.

BPMN and ArchiMate remain optional. DDD context maps and broader interoperability
follow demonstrated need. Desktop quality and a single canonical knowledge
source take priority over adding diagram names or mobile-specific features.
