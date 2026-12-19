# Arc42 reading and diagram guide

Owner-approved section mapping, 2026-12-18. Arc42 is the reading spine; documentation, diagrams and mixed reading use canonical entities without duplicated definitions. Diagrams are optional unless the particular design requires one.

| arc42 section | Suitable diagrams / C4 levels |
| --- | --- |
| 01 Introduction and goals | Optional stakeholder/goal maps; reference section 03 for system context. No dedicated C4 level. |
| 02 Constraints | Primarily prose/tables; explanatory constraint sketches when useful. No dedicated C4 level. |
| 03 Context and scope | Business/technical context and external interfaces; C4 system context (level 1), optional system landscape. |
| 04 Solution strategy | Pattern/layer/approach sketches supporting decisions and reasons; structural detail belongs in 05. No mandatory C4 level. |
| 05 Building blocks | Recursive static decomposition; C4 containers (2), components (3), code (4) where applicable; UML packages, components, classes and interfaces. Arc42 depth does not imply a C4 level. |
| 06 Runtime | Representative scenarios as prose, sequence, activity, state or C4 dynamic diagrams; declare participant abstraction. |
| 07 Deployment | Environments, infrastructure nodes/channels and software instances/assignments; UML/C4 deployment. Not an additional C4 zoom level. |
| 08 Crosscutting concepts | Domain/data models, ERD, authentication/security flows and other shared concepts; no fixed C4 level. |
| 09 Decisions | Optional alternative/before-after diagrams in ADRs; reference affected views at the appropriate level. |
| 10 Quality | Quality trees and scenario illustrations referencing the relevant designs; no dedicated C4 level. |
| 11 Risks and debt | Optional risk/dependency/current-target illustrations; reference affected designs. |
| 12 Glossary | Definitions/links, optional conceptual map; no dedicated C4 level. |

Building block is a recursive arc42 concept, not a synonym for C4 container. C4 decomposition, UML notation, editorial sections and geometric zoom remain distinct. UML means Unified Modeling Language. A renderer must preserve the meaning of each supported notation; Mermaid support is not synonymous with complete UML support.

First replacement delivery: section 05 documentation and a UML component projection from its six canonical components, query interface and two recorded usages. Qualify integrated reading, focused viewing, entity narrative/source and return/history with real browser captures before expanding sections. The inspector must consume the shared canonical publication loader rather than renderer-owned knowledge.

Archify removal is a required owner outcome, tracked in issue 179. Deliver the first Archify-free section before wider migration; preserve notation fidelity, identity/bindings, pan/zoom, accessibility, static/offline output and adopter sources. The pilot uses explicit notation roles in existing Markdown, not a mandatory new language or a copied diagram model. The seven proposed product artifacts in CHG-ARCHIFY-RETIREMENT describe the intended new contract; their overlay is not acceptance or evidence that full vendor retirement has happened.

Sources: [arc42](https://docs.arc42.org/overview/), [C4 diagrams](https://c4model.com/diagrams), [OMG UML](https://www.omg.org/spec/UML/2.5.1/About-UML).

Latest design direction: ArcShape is an architecture knowledge browser. Semantics, derived view projection, formal notation, layout, rendering and interaction/navigation have distinct responsibilities. SVG + ELK.js is the evaluated visual/layout candidate; the canonical graph, contracts and existing navigation remain. Mermaid/PlantUML serve interoperability. Read [the current design review](./architecture-browser-design-review.md) before extending implementation. The first section-05 Component vertical requires explicit owner review before another family. No general UML engine or second authored model.

No package version, tag or release.
