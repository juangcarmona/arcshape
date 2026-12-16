---
kind: task-guide
title: Citations and architecture validation
tags: [architecture, citations, validation]
---

# Citations and architecture validation

## Native ArcShape citations

Use a native citation when one architecture document relies on another ArcShape architecture artifact. From the repository root, create a read-only citation candidate:

```sh
arcshape citations create --id <local-id> --consumer <consumer.md>
```

The command emits a Markdown navigation link and an `arcshape:cite` marker containing the target ID and whole-file `sha256-v1` digest. It does not edit the consumer. Review the target, then place the emitted link and marker below the claim they support. Verify all configured consumers, or select a consumer with one or more `--consumer` options:

```sh
arcshape citations verify --format json
arcshape citations verify --consumer <consumer.md> --format json
```

Review every status: `current` means the target digest matches; `stale` means its content changed; `missing` means the target ID is not in the valid graph; `malformed` means the marker is invalid or cyclic; `unsupported` means its digest version is not supported; `unavailable` means verification could not read or establish the required source state. The navigation status is reported separately. A current pin verifies content identity, not intent, approval, or implementation. Never refresh a stale marker without maintainer review.

## Optional ProductShape citations

Architecture remains useful without ProductShape. When product meaning is explicitly requested and the public provider is available, use its public CLI to inspect the relevant product item and create/verify citations. For example, `prodshape inspect FR-ASSISTED-WORKFLOWS` and `prodshape cite --id FR-ASSISTED-WORKFLOWS --digest <current-digest>`. Do not import private grammars or copy product definitions into ArcShape. A current ProductShape citation proves a product content pin, not approval or implementation.

In ArcShape, `arcshape context --include-product` and `arcshape impact --include-product` request optional observations; `arcshape validate --citations` validates configured pins/bindings. Use only a qualified, explicitly selected public provider. If absent or unavailable, report the product observation as unchecked/unavailable and continue with local architecture evidence; do not install a provider or invent fallback intent. Historical product state is not inferred from a current provider result.

Run `arcshape validate --strict --links` for local docs. Add `--citations` when product pins are in scope. Review every error and warning. Stale citations require maintainer review; never automatically repin. Product intent remains in `docs/product/`, architecture allocation in `docs/architecture/`, and ADR rationale in section 09.
