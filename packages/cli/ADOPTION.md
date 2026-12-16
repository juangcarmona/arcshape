---
title: ArcShape adoption guide
summary: Update the CLI, optional agent capabilities, architecture documents and reader.
tags: [arcshape, adoption, architecture]
---

# Adopt ArcShape in an existing repository

Package, agent capabilities and architecture migration are separate operations; updating one does not update the others.

## 1. Update the package

For this replay, install the exact reviewed candidate tarball. For normal use, install your project-approved version after qualification.

```sh
npm install --save-dev ./path/to/reviewed/arcshape-cli-0.4.0.tgz
npx arcshape --version
```

ArcShape requires Node.js 22 or newer.

## 2. Update agent capabilities only if you use them

Capabilities are installed separately. Review the dry run, then apply the update:

```sh
npx arcshape agents update --providers codex,claude --dry-run
npx arcshape agents update --providers codex,claude --yes
```

ArcShape updates only unchanged managed files. It reports edits and conflicts instead of replacing them. See the [package reference](README.md#get-started) for provider selection and ownership.

## 3. Plan architecture migration

Start with a read-only plan and inspect its operations, conflicts and manual actions:

```sh
npx arcshape upgrade --dry-run
npx arcshape upgrade --dry-run --format json > upgrade-plan.json
```

The current operation set can create an absent `.arcshape/config.yaml` for a recognized project or append a section profile that you explicitly select. Review the plan before applying it:

```sh
npx arcshape upgrade --apply upgrade-plan.json
npx arcshape upgrade --apply upgrade-plan.json
```

Repeated apply is idempotent. To restore a recorded preimage, use:

```sh
npx arcshape upgrade --rollback upgrade-plan.json
```

Apply and rollback are bound to the repository and plan. A conflicting edit is preserved and reported. If post-validation fails, the applied journal remains; review the report and request rollback only if its target still matches ArcShape's recorded postcondition.

Upgrade does not extract narrative, move or rename files, approve ADRs, create product bindings, or change citation pins. Review flat or mixed layouts, ADR-like files outside section 09, and every reported manual action. Package and capability updates remain separate operations. See [upgrade validation and recovery details](README.md#architecture-upgrade-and-recovery).

## 4. Validate the intended scope

Run the strict native checks after reviewing the plan and any manual migration:

```sh
npx arcshape validate --strict --format json
npx arcshape citations verify --format text
```

Strict validation checks structure, local links and native `arcshape:cite` content pins. A pin reports matching content identity, not correctness or approval. ProductShape is optional. If the repository has enabled the provider, request it explicitly:

```sh
npx arcshape validate --strict --citations --format json
```

ProductShape reads require `product-provider.enabled: true` in `.arcshape/config.yaml`. ArcShape never installs the provider. A stale pin remains stale even when the provider process exits successfully; disabled, absent, unsupported and unavailable are separate outcomes. See [provider and citation details](README.md#optional-productshape-checks-and-native-citations).

## 5. Inspect the local reader

Build the interactive reader and open its generated `index.html`. The Explorer route is `#/explorer`:

```sh
npx arcshape site build --format interactive
```

The Explorer is a graph view of published architecture material; it does not replace authored Markdown or represent product approval. See [reader, Explorer and export limits](README.md#reader-explorer-and-exports).

## Qualification status

Final browser/platform/performance qualification, external compatibility review and the six-reader study remain open. The candidate is not eligible for stable release until required rows pass or the owner explicitly revises the policy. A source build or local package replay does not change that status.
