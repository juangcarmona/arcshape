<!-- pdac-scope: cited -->

# Spec Delta

## ADDED Requirements

### Requirement: Optional UML projections declare explicit canonical roles

A UML component projection SHALL declare explicit component/interface roles and usage notation over canonical view-member IDs.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->

#### Scenario: Explicit view notation
- **WHEN** a view declares supported UML component notation
- **THEN** component/interface and usage roles resolve to compatible canonical members without copied labels, responsibilities or endpoints
- **AND** C4 abstraction and scope remain independent from the notation roles

#### Scenario: Invalid or unsupported semantics
- **WHEN** a role has an unknown ID, incompatible type, missing membership, invalid endpoint/interface owner or unsupported notation
- **THEN** validation reports an actionable failure rather than inferring a replacement
- **AND** legacy views without notation remain valid

#### Scenario: Authored usage
- **WHEN** CONN-CLI-QUERY and CONN-QUERY-GRAPH are declared as usages
- **THEN** their canonical source/destination and interface identities determine their connector endpoints
- **AND** membership, containment and file placement never create additional UML arrows or diamonds
