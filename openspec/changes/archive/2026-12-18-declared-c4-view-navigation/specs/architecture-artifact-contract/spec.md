<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Optional profiles declare purpose perspective and scope

Views MAY declare a strict compact profile with purpose, perspective and scope. C4 levels SHALL apply only to static views scoped to a building block. Profileless views SHALL remain valid.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->

#### Scenario: Explicit view intent

- **WHEN** a view declares a nonblank purpose of at most240 characters, static/runtime/deployment perspective and resolvable non-view scope
- **THEN** conformance accepts the bounded profile, qualifies its scope and retains its source field

#### Scenario: Invalid profile

- **WHEN** scope is missing/unresolved/a view, a C4 scope has the wrong kind, purpose is blank/oversized, or C4 level appears on a nonstatic perspective
- **THEN** validation reports a located diagnostic rather than inventing scope or level

### Requirement: Refinements and associations retain typed ownership

A view MAY declare one C4 parent and related-view references. The shared graph SHALL retain authored ownership and derived inverses and reject invalid refinements or duplicate/self associations.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->

#### Scenario: Adjacent refinement with explicit composition

- **WHEN** a context/container pair shares its software-system scope, or component/code scope is a parent member with an explicit composition path to the parent scope
- **THEN** an adjacent static C4 refinement is accepted with scope/refines edges and derived inverses

#### Scenario: Invalid parent

- **WHEN** the parent is missing/wrong-kind/self, levels are skipped, scope is inconsistent, composition is absent or refinement forms a cycle
- **THEN** validation fails with source/field diagnostics and no guessed hierarchy

#### Scenario: Related perspectives

- **WHEN** a view associates runtime/deployment views using local or qualified IDs
- **THEN** associations remain distinct from refinements; canonical duplicate aliases and self references are rejected

#### Scenario: Cache semantics

- **WHEN** the tool introduces the new semantic scope/refinement/association edges
- **THEN** incompatible derived graph caches are invalidated through the compiler identity without changing canonical artifact IDs
