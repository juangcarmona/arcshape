# Authored-byte preservation and packed CLI evidence

This evidence is bound to the `@arcshape/cli` 0.4.0 tarball built from source
`52e946a5fb2e72147f12aff59fb02faa3f79c549` (tree
`76120fab0d97a76af1452d730435bab9a3a4d7c8`). Its SHA-256 is
`3a2c34540d0e78ad13003a7f68b58d9e6bad7c7e9a2827cdd1b20ce5726d2fc4`. The
package guard measured 411 files and 4,831,773 unpacked bytes. It was installed
offline at `/tmp/arcshape-install-52e946a`; the tested executable was
`/tmp/arcshape-install-52e946a/node_modules/@arcshape/cli/src/bin/arcshape.mjs`.
The subsequent source checkpoint `c4057d8ec4f9d4c2c8aea02cd9f9d6735efeda74`
adds only upgrade test fixtures; no `packages/cli` path differs from the packed
source.

The installed public CLI passed eight ordinary adopter fixtures: directory,
flat, mixed, typed-v1, localized root with an outside-09 ADR, profile append,
dirty Git and unknown layout. Every dry run preserved the complete fixture
inventory. Successful apply/reapply/rollback cases preserved authored and Git
bytes and restored the exact configuration preimage. Mixed and unknown layouts
remained blocked without writes; typed-v1 required no operation. The localized
ADR retained its `ADR_LOCATION_REVIEW` action. This matrix does not claim the
full A09-AC1..9 acceptance matrix or packed child-interruption recovery.

A separate installed-CLI export fixture compared 15 Markdown files: the 13
shipped baseline files (root README and 12 arc42 sections) plus an authored ADR
and diagram source. Preview wrote nothing; sync copied authored bytes exactly
into a self-owned temporary vault. Upgrade apply, repeat and rollback preserved
the source bytes and exported copies, including an `ADR-0042-preserved.md`
filename and Proposed status, a Mermaid diagram, and relative navigation links.
No external vault service was used.

Source-level lifecycle tests verify exact authored inventories across ordinary
apply/reapply/rollback and actual child interruption after both `prepared` and
`published` checkpoints, followed by resume, reapply and rollback. The compact
fixture creates a typed native target and a current pin using the public
citation creator, plus a separate well-formed stale native pin. It copies the
real ProductShape model/configuration and generates current and stale PDaC pins
from the actual model using the public CLI. The public native verifier and
ProductShape adapter report both expected states before the lifecycle, after
each interruption, after resume/repeat and after rollback. Exact architecture,
model and provider-configuration inventories are compared at each transition.
The same fixture also preserves an authored diagram, outside-09 ADR, external
provider mapping and agent-capabilities manifest. A separate public
ProductShape invocation resolves one actual citation as current before the
provider is removed at publication; post-validation then fails with a retained
applied journal, and explicit rollback restores the configuration while the
consumer, model and provider configuration inventories remain byte-identical.

Focused Linux verification at source checkpoint `c4057d8` passed: the
provider-loss regression; real child interruption at both checkpoints;
profile-append resume; and concurrent stale-owner recovery. Prettier, ESLint
for `tests/upgrade.test.mjs`, and `git diff --check` passed there. This
timeout-only follow-up passes Prettier and `git diff --check`; ESLint could not
run here because this worktree has no installed `typescript-eslint` dependency.
The two real-child citation lifecycle cases have a
Windows-only 60-second functional test budget and a 30-second budget elsewhere
because each repeats native and ProductShape citation verification around
process interruption. The separate profile-append and stale-owner process
tests use a Windows-only 20-second budget and a 5-second budget elsewhere.
These are test-harness budgets; product SLOs and assertions are unchanged.
Windows was not rerun in this worktree.

The installed package matrix above does not exercise real interruption through
the packed executable or all A09 acceptance criteria. Task 3.3 remains open.
Sol independently reviewed source `ce0a55e45020dea8b5a45cf405b307bd23ad5882`
and passed both real-child cases from its exact archived tree (2 passed,
38 skipped; 33.84 seconds overall). That bounded source review resolved the
earlier current-pin evidence finding. Full repository and platform qualification
remain pending; task 3.4 remains open.
