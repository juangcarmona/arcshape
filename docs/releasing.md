# Releasing ArcShape

ArcShape uses Changesets to separate feature delivery from the stable package
release decision. The published package is `@arcshape/cli`; its executable
remains `arcshape`.

## Normal stable release

1. A pull request that changes the published package runs
   `npm exec -- changeset` and commits the generated file under `.changeset/`.
   Documentation or process-only changes do not need a changeset.
2. After the pull request merges to `main`, the `version-pr` job in
   `.github/workflows/publish.yml` creates or updates one `Version Packages`
   pull request. That pull request runs `npm run version`, which updates the
   package version, changelog, and lockfile and consumes the pending changesets.
   The generated commit is `chore(release): version packages`; commitlint
   allows this exact Changesets automation message because it is not an issue
   work item. The action also disables Husky only for its push to the reserved
   `changeset-release/main` automation branch, which intentionally does not use
   the developer branch-name convention. The repository-conventions check
   explicitly accepts only this reserved branch as an automation exception. The
   publish job applies the same bypass when pushing its package tag from
   GitHub's detached checkout.
3. A maintainer reviews and merges `Version Packages`. Merging that reviewed
   commit is the release decision; feature pull requests do not publish
   directly.
4. The workflow resolves the release mode first. The `publish-stable` job only
   accepts a stable-mode commit whose subject starts with `Version Packages`
   or `chore(release): version packages`; mentioning those words in an ordinary merge
   body is not sufficient. It runs from the merged commit in the protected
   `npm-publish` environment. It runs the formatting, lint, typecheck, test,
   build, dependency-audit, SBOM, and license-policy checks, then publishes
   `npm run release` (`changeset publish`) through npm Trusted Publishing with
   provenance, like the ProductShape release workflow.
5. The job verifies the registry version, creates or reuses the immutable
   package tag `@arcshape/cli@<version>`, creates or reuses GitHub Release
   `v<version>`, verifies that release against `main`, and attaches the
   version-matched SBOM. GitHub Release creation is an evidence step in this
   workflow; it does not trigger another publisher.

The workflow selects release mode before publication. On a push, an existing
`.changeset/pre.json` selects prerelease mode; this workflow does not define a
prerelease publish job. Without that file, release-mode selection is stable.
The manual `publish-current-stable` recovery dispatch explicitly selects stable
mode. A prerelease-mode selection is therefore not evidence of an operational
prerelease channel.

GitHub Release notes prepend the matching package changelog entry to GitHub's
generated change summary. Put adopter upgrade steps and copyable migration
prompts in the pending changeset so they reach both the package changelog and
the release notes. Internal development hostnames and private-network preview
links do not belong in public release notes or pull request descriptions.

Only the protected CI job publishes the package. Do not manually bump the
package version, create release tags, or publish from a developer workstation
for a normal release.

## First publication and required configuration

The one-time first publication of an unclaimed package name is a maintainer
setup task. Confirm the npm scope, inspect the package with
`npm pack --dry-run ./packages/cli`, and perform the initial publication only
after the package identity and trusted-publishing configuration are approved.

For subsequent releases, configure npm Trusted Publishing for GitHub Actions
with repository `juangcarmona/arcshape`, workflow filename `publish.yml`, and
environment `npm-publish`. The environment must have its required human
reviewer configured and no tag-only deployment policy: this workflow publishes
from `main`, like the ProductShape release workflow. The workflow uses
`GITHUB_TOKEN` for repository evidence and OIDC (`id-token: write`) for npm; it
does not use a long-lived npm token.

## Recovery

Run `Release` from GitHub Actions with the `publish-current-stable` operation
when a prior run stopped before finishing its evidence. Recovery runs the same
`npm run release` (`changeset publish`) operation as the normal stable job.
Changesets handles immutable versions already on npm and valid published
prereleases such as `0.0.0-stage`; the workflow then repairs or verifies the
package tag, GitHub Release, and SBOM.

Recovery is idempotent. Never force-move a package tag or replace an npm
version. If a published version is defective, publish a corrected patch version
and deprecate the affected version with a clear explanation.

## Verified publication history

- `@arcshape/cli@0.1.0` was the one-time manual publication on 2026-10-17.
- GitHub Release [`v0.1.1`](https://github.com/juangcarmona/arcshape/releases/tag/v0.1.1)
  published `@arcshape/cli@0.1.1` through GitHub OIDC with npm provenance.
- The first automated run exposed a registry-verification query for the old
  unscoped package name. The verifier now reads the package name from
  `packages/cli/package.json`; the immutable version was not republished.
