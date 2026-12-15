# Proposal

<!-- pdac-scope: cited -->

## Why

The baseline already enforces race-safe generated-output handling, high/critical dependency auditing, and package-scoped runtime license policy, but its source implementation and locked consumer graph currently fail those controls. Repairing the underlying findings restores the accepted behavior and merge gates without changing product semantics.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:8ef95cb49549967275a46362840b5e8b272696b14cabb7c80a321e5b7719ffff" -->

## What Changes

- Make regular-file capture and publication recovery directory syncing validate the opened descriptor against the named filesystem object before trusting it.
- Update only the vulnerable dependency versions in the repository lock and CLI manifest where required, retaining the existing high/critical audit threshold.
- Refresh the two exact font package-version license exceptions to match the package versions in the actual consumer SBOM and their verified OFL-1.1 tarball licenses.
- Remove the expired, now-stale `js/file-system-race` exception after validating the hosted SARIF for the repaired source contains no findings.
- Add regression coverage for descriptor/path substitutions and verify the packed-consumer SBOM and policy gates.

## Capabilities

### New Capabilities

None. This change repairs the implementation and evidence behind existing contracts; it introduces no product behavior.

### Modified Capabilities

None. `.openspec.yaml` sets `skip_specs: true` because these are implementation and assurance repairs, not a new or changed product requirement.

## Impact

- `packages/cli/assets/archify/renderers/shared/atomic-output.mjs` and its observable race/failure tests.
- Root and CLI package dependency manifests/lockfile, plus `security/license-exceptions.json`.
- The existing npm audit, consumer SBOM, and license policy checks.

Product impact review: the existing `FR-CLI-COMMANDS` contract requires generated output to protect authored and modified files from silent overwrite. This repair preserves that contract. Its direct and transitive structural neighbors were checked through `prodshape impact FR-CLI-COMMANDS`; no product artifact is altered and no Product Change is needed.
