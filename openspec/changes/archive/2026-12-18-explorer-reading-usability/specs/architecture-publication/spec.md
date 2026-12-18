<!-- pdac-scope: cited -->

## ADDED Requirements

### Requirement: Section filters explain their scope and counts

The Explorer SHALL name section filters, label artifact counts and provide a distinct route to arc42 documentation.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Reader narrows a map by section

- **WHEN** a reader opens the global Explorer and selects a section tile
- **THEN** the tile names the section, identifies its artifact count and indicates filter state; clearing it restores the prior scope without claiming narrative navigation

### Requirement: Inspecting a visible entity preserves the current map

Visible-node inspection SHALL preserve map membership, positions, camera and scroll. Re-anchoring SHALL be explicit.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: Reader compares two visible nodes

- **WHEN** a reader selects one rendered entity and then another rendered entity without changing scope, filters or layout
- **THEN** the visible IDs and world positions remain stable, details and highlighting update, and the camera and scroll remain stable for an already visible target

#### Scenario: Reader deliberately explores another neighborhood

- **WHEN** the reader activates the explicit neighborhood action for the selected entity
- **THEN** the map may change its anchor, reports bounded hidden counts and retains the selected canonical identity and history

### Requirement: Workspace reveals actionable detail as needed

The Explorer SHALL fit initial nodes, reveal useful details on selection and keep secondary controls accessible on demand.

<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->

#### Scenario: First visit and inspection

- **WHEN** an architect opens the metadata Explorer at 1440x900 or 1920x1080
- **THEN** named actions explain inspection and filtering, displayed nodes are pointer-reachable, and no empty details rail reserves space

#### Scenario: Deeper evidence and accessible navigation

- **WHEN** the architect selects an entity and opens secondary controls with keyboard or pointer
- **THEN** source/evidence states remain truthful and accessible, explicit C4 navigation and return to the originating diagram remain available, and local-file/non-root hosting and appearance/history continue to work
