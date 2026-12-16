<!-- pdac-scope: cited -->

# Proposal

## Why

Existing adopters need a reviewable path into the supported contract that preserves authored knowledge and local customizations. Package updates alone cannot decide how narrative should be extracted or how a local term corresponds to approved product intent.

<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->
<!-- pdac:cite id="UC-UPGRADE-ARCHITECTURE" digest="sha256:d288d97fe9203d151f43d50eff94f6fb236c38992c0a51461ac8151a15c08288" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## What Changes

- Add the existing CLI's `upgrade --dry-run`, explicit `--apply <plan-file>` and `--rollback <plan-file>` operations with text/JSON reports and versioned content-bound plans.
- Detect documented flat, directory, mixed-v1 and v1 layouts from actual content/configuration, inventory ADRs/citations/diagrams and managed capability state, and report unknown/localized/out-of-09 ambiguities rather than guessing.
- Support a deliberately small deterministic migration table: create an absent project configuration for a recognized root; append an explicitly requested section profile only where the existing configuration can be preserved and the resulting parsed object is exactly the intended one. Keep semantic extraction/binding as explicit manual work linked to installed templates/guidance.
- Preflight every selected operation; use owned checkpoints/preimages for interruption, idempotent resume and conflict-safe rollback, including dirty/untracked and non-Git inputs. Preserve content review pins and all architecture/ADR filenames and links.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

## Capabilities

### New Capabilities

- `architecture-adoption-upgrade`: Read-only adoption planning and explicit guarded, resumable and recoverable deterministic migration of supported adoption configuration.

### Modified Capabilities

None. Shared artifact/config/profile validation and architecture validation remain the admitted producers. Package installation and agent-capability lifecycle stay separate commands; authored architecture extraction is reviewed work, not an implicit migration engine.

## Impact

Owns #138 (A09) under epic #129 R3. Expected implementation areas are the CLI dispatcher/help, focused upgrade planning/execution/recovery modules and adopter fixtures/documentation. No new architecture language, CALM format, product schema, AI provider or destructive Git reset is introduced.

## Product authority and analysis

Implements accepted `CHG-ARCHITECTURE-ARTIFACTS`, merged in #144 at c987797b1973194f4fce3f5abd6668d7e636e7a8. The whole 55-artifact model was read during epic analysis; current public inspect/impact and full texts were checked for every artifact cited above. ACT-REPOSITORY-MAINTAINER, ACT-AI-ASSISTANT, BC-ARCHITECTURE-KNOWLEDGE and architecture-term neighbors were reviewed for ownership and left unchanged. #76 owns semantic extraction guidance, #135 optional public product binding and #136 validator behavior. No product-definition drift or model edits are proposed.

## Named inputs and readiness

#130 registry and explicit profile producer51855db4dac65d46d5ed6eef10b09364f146ab5d are admitted; #131 templates3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050 and #132 graph855fc7313745b2342f496fb2cb5dd782fb27708c are admitted. Actual #136 core validator is still pending; its reviewed plan2923bf38c9de1335e943f5f4abd9de4f898f329f is not runtime admission. Record the exact source API before core upgrade implementation. #135 integration is required for complete product-bound acceptance without becoming a standalone dependency. Source review permits isolated candidate integration, not stable eligibility or release-line merge.
