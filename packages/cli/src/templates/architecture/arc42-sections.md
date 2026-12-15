# Optional arc42 editorial tree

These section headings organize a narrative; they do not require one file or artifact per heading. Extract a separately identified artifact when it has its own identity, review, reuse, or selective-context need. Existing section `README.md` navigation remains compatible. Typed artifact metadata in supporting documents is a separate format and is not qualified by the current reader through this guidance.

1. Introduction and Goals
2. Constraints
3. Context and Scope
4. Solution Strategy
5. Building Block View
6. Runtime View
7. Deployment View
8. Crosscutting Concepts
9. Architecture Decisions
10. Quality Requirements
11. Risks and Technical Debt
12. Glossary

## Optional extraction points

- Extract a stable boundary or responsibility from sections 3–5 as a participant, building block, interface, or connection.
- Extract an observable flow from section 6 as a runtime scenario.
- Extract an environment, node, or placement from section 7 when it can be reviewed or reused independently.
- Keep ADRs in section 09; create technical terms only when a definition needs its own identity.
- Extract measurable quality scenarios and risks when they need separate traceability. Keep narrative prose in place when no independent identity is useful.

## Attribution

This editorial summary adapts the arc42 section organization. arc42 is authored by Gernot Starke and Peter Hruschka; see [arc42 licensing](https://arc42.org/license). Adapted portions are distributed under CC BY-SA 4.0. This notice applies to this summary, not to all ArcShape templates or adopter content.
