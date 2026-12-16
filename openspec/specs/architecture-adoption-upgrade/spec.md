<!-- pdac-scope: cited -->

# architecture-adoption-upgrade Specification

## Purpose

Let existing adopters plan and explicitly apply a bounded, recoverable transition to the supported architecture contract without losing authored knowledge or local customizations.

## Requirements

### Requirement: Read-only adoption discovery

The CLI SHALL expose `upgrade --dry-run` in text and JSON, detecting source profiles, versions and selected adoption state without writing repository files.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Documented source profiles

- **WHEN** flat, directory, mixed-v1 or v1 adoption is inspected
- **THEN** the report identifies content-based profile evidence, selected roots, contract/configuration and managed-capability state, ADRs, citations, diagram references and provider mode
- **AND** installed package version alone cannot establish migrated state

#### Scenario: Readonly includes unmanaged state

- **WHEN** planning inspects a dirty, ignored/untracked or non-Git adoption with a missing/stale cache
- **THEN** before/after inventories including hidden files are identical; no cache, checkpoint, lock or ignore file appears

### Requirement: Content-bound explicit plans

A plan SHALL bind its version, identity, repository/root, source versions and exact source/target preconditions to selected operations, conflicts, manual decisions and expected validation.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

#### Scenario: Reviewable declared footprint

- **WHEN** JSON planning succeeds
- **THEN** it lists every selected target and owned operational path, operation version, expected source and target digests or absence, conflicts, manual actions and validation expectations
- **AND** the plan identifier covers its deterministic payload without treating a checksum as authorization

#### Scenario: Unsupported or tampered plan

- **WHEN** application receives an unknown operation/version, unsafe path, contradictory target, changed payload or different physical root
- **THEN** it refuses before authored mutation; a caller cannot introduce arbitrary file writes by editing the plan

### Requirement: Minimal deterministic adoption transformations

The initial migration table SHALL only create recognized absent configuration or append an explicitly requested section profile while preserving existing bytes and intended configuration semantics.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

#### Scenario: Create recognized configuration

- **WHEN** a recognized selected architecture root lacks project configuration
- **THEN** the plan can create the supported configuration without moving or extracting authored documentation
- **AND** absent explicit profile selection retains the legacy default profile

#### Scenario: Append explicit profile safely

- **WHEN** a requested profile is absent from an existing supported configuration
- **THEN** an append operation preserves the original byte prefix and parses to exactly the previous object plus that profile
- **AND** a conflicting existing profile, ambiguous serialization or unsupported configuration becomes a conflict

#### Scenario: Semantic extraction stays reviewable

- **WHEN** narrative extraction, product equivalence or a layout decision requires judgement
- **THEN** the report retains a manual action with installed guidance/templates, without inventing identities, relations, ADR acceptance or product definitions

### Requirement: Preserve authored knowledge and navigation

Upgrade SHALL preserve authored bytes, identities, ADR filenames/history, links, diagrams, sync mappings, provider customizations and content review pins unless a declared safe operation explicitly owns that configuration.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

#### Scenario: Known configuration operation has bounded effects

- **WHEN** an upgrade is applied to an adoption containing current and stale architecture/product pins, diagrams and custom instructions
- **THEN** authored files, pin payloads, ADR filenames, links and unrelated customization remain byte-identical; each configuration change is declared

#### Scenario: Localized or displaced ADR collection

- **WHEN** a localized root or out-of-section-09 ADR collection is observed
- **THEN** a declared safe mapping is preserved or a precise reviewable conflict is reported; naming similarity never authorizes relocation or semantic equivalence

### Requirement: Preflight before application

Explicit `--apply <plan-file>` SHALL preflight all selected operations and exact source/target content, versions and safe path bindings before any target mutation.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

#### Scenario: Stale source or target

- **WHEN** a planned source changes or a target becomes an external symlink, collision or unexpected content
- **THEN** selected work stops before target mutation with source/target conflict diagnostics

#### Scenario: Independent safe scope

- **WHEN** a maintainer replans an independent safe scope while other work remains unresolved
- **THEN** only that scope can apply and the report retains unresolved work; partial success is never labeled complete

#### Scenario: Plan bytes are not a write program

- **WHEN** a caller supplies edited serialized paths or target bytes
- **THEN** application reconstructs only supported operations and checks their allowed footprint and results rather than executing arbitrary plan instructions

### Requirement: Idempotence and interruption recovery

Application SHALL use bounded owned preimages and checkpoints to resume recognized partial work and treat exact completed operations as no-ops before stale-plan rejection.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

#### Scenario: Completed reapplication

- **WHEN** the same plan is applied after recorded completion and exact target matches
- **THEN** no duplicate files, identities or writes result; unrelated source changes remain subject to relevant preconditions

#### Scenario: Recognized interrupted operation

- **WHEN** execution stops after durable preparation or target publication
- **THEN** reapplication either resumes the recognized state from owned records or reports a precise conflict without losing original bytes

#### Scenario: Concurrent mutation claims

- **WHEN** two applications or recovery operations contend for the same selected targets
- **THEN** only one recognized owner can mutate them; unknown ownership is a conflict, not permission to remove another operation record

### Requirement: Conflict-safe explicit rollback

Explicit `--rollback <plan-file>` SHALL restore only owned postconditions that still match, using exact preimages including dirty/untracked and non-Git inputs.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

#### Scenario: Later edit survives rollback

- **WHEN** a migrated target is edited before rollback
- **THEN** that edit survives and the report identifies the conflicting postcondition; no destructive repository reset is used

#### Scenario: Owned rollback and repeat

- **WHEN** all owned postconditions match
- **THEN** rollback restores original bytes or original absence from the bounded preimage record, records recovery and is safely repeatable

#### Scenario: Untrusted recovery record

- **WHEN** a checkpoint or preimage is missing, malformed, redirected or fails its bound content checks
- **THEN** recovery refuses unsafe restoration and explains the affected operation

### Requirement: Validation and honest coverage

Upgrade SHALL use the existing read-only validator before and after application and report structural, citation, provider and manual-work coverage separately from architectural approval.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

#### Scenario: Successful selected migration

- **WHEN** the selected configuration transition and post-validation succeed
- **THEN** the report includes actual validation and unresolved manual actions, without asserting implementation correctness, ADR approval or refreshed pins

#### Scenario: Failed post-validation

- **WHEN** post-validation fails
- **THEN** the operation returns failure with recoverable checkpoint information; it does not silently erase the failure or perform an unrequested rollback

#### Scenario: Legacy and typed coexistence

- **WHEN** a supported legacy/typed mixed adoption remains after a configuration upgrade
- **THEN** compatibility validation reports its actual coverage without requiring semantic extraction to be automatic

### Requirement: Standalone and lifecycle separation

Upgrade SHALL work without ProductShape and keep optional product checks, package installation and agent-capability updates distinct from authored adoption migration.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

#### Scenario: Standalone planning and execution

- **WHEN** no product provider is installed and no product checks are selected
- **THEN** planning and supported configuration application work without provider subprocess, installation, network access or copied product intent

#### Scenario: Product-bound adoption

- **WHEN** product checks are explicitly selected for an existing product-bound adoption
- **THEN** the shared public provider supplies accurate availability and citation state; migration never rewrites those pins or duplicates product definitions

#### Scenario: Separate lifecycle commands

- **WHEN** a package or installed capability is outdated
- **THEN** the plan reports that fact and its separate update command without performing that update

### Requirement: Actionable command outcomes

Upgrade SHALL distinguish successful requested scope from conflicts, operational failures and invalid invocation, with deterministic machine-readable diagnostics and concise text reports.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

#### Scenario: Exit outcomes

- **WHEN** upgrade terminates
- **THEN** exit 0 means a valid dry-run or successful declared apply/rollback/no-op; exit 1 means conflict, unsupported migration or failed execution/validation; exit 2 means invalid invocation or invalid input encoding/JSON
- **AND** dry-run conflicts produce exit 1 even though no writes were attempted

#### Scenario: Bounded text and explicit JSON

- **WHEN** text planning is requested
- **THEN** the report uses whole metadata lines within 16 KiB UTF-8 including omissions and directs automation to explicit full JSON; original architecture bodies and preimage bytes are not printed
