# Tasks

<!-- pdac-scope: cited -->
<!-- pdac:cite id="UC-VALIDATE-ARCHITECTURE" digest="sha256:222be6b568529cfe9288598e20d04ecd3a82acd0811cb5bc721c456fa021604d" -->
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## 1. Admit shared inputs

- [x] 1.1 Before runtime edits, record root-admitted #132 graph compiler and #134 native citation report revisions, exact exported entry points and report fields; verify their source and consumer contracts with focused calls.

- [x] 1.2 Before profile-related runtime edits, record root-admitted #130 explicit partial-section/profile producer revision, carrier and public helper semantics; verify legacy-default, declared-partial and typed-membership-versus-section-declaration fixtures. Producer `51855db4dac65d46d5ed6eef10b09364f146ab5d` is admitted and present, with native archive provenance `e3d608aad32417b7f11e9297dac414c8bc0bbef0`; producer and runtime profile fixtures pass.

## 2. Integrate structure and typed graph checks

- [x] 2.1 Extend the existing `validate` orchestration to consume the admitted graph compiler and retain legacy loader diagnostics; verify duplicate identity, relation, cardinality, cycle, and unsupported-contract fixtures report source locations and fail both modes. Focused `runValidate` regressions cover all five located graph-error classes in compatibility and strict modes.
- [x] 2.2 Apply #130 declared profile and coverage semantics while preserving the legacy default layout contract; verify full legacy, declared partial, untyped narrative, empty scope, and typed-plus-narrative fixtures, and document the profile behavior in CLI guidance.

## 3. Implement policy and report contracts

- [x] 3.1 Implement the published eight-cell compatibility/strict by `--links`/`--citations` matrix and exact selected-outcome table; verify native current/stale/missing/malformed/unsupported/unavailable plus ProductShape stale/tampered/unresolved/operational outcomes in each applicable cell and ensure strict without `--citations` never starts ProductShape.
- [x] 3.2 Add the additive `arcshape/validation-v1` JSON fields and stable located diagnostics while preserving existing fields; verify status labels and 0/1/2 boundaries with stale, unavailable, malformed, unreadable, unsupported-version, and bad-flag fixtures.
- [x] 3.3 Add `--proposal <directory>` and repeatable `--remove <id>` through the admitted overlay API; verify addition/removal/replacement guards and compare hashes for source, hidden/ignored/untracked files, index, caches, and saved state before and after runs.

## 4. Integrate optional ProductShape checks

- [x] 4.1 Consume the shared #135 mapping at reviewed revision `b337c05f96b653531e836f003a17d400526bfa6a` only on explicit `--citations`; verify its public-operation bounds, original diagnostics/statuses, stale-but-exit-zero mapping, missing provider, present-empty model, and no-model/no-reference cases.
- [x] 4.2 Update CLI help and user documentation for strict policy, exact flag matrix, stale migration, versioned JSON, standalone operation, and proposal read-only guarantees; verify every documented invocation against the CLI.

## 5. Integrated qualification

- [x] 5.1 Run the focused validator suite, applicable repository checks, strict OpenSpec validation, schema checks, and ProductShape citation verification; record actual results and confirm the validator never edits authored files or provider configuration.
- [x] 5.2 Refresh only citations made stale by source changes, then re-run `prodshape citations verify --provider openspec` and verify all current change documents remain explicitly scoped and current.

## Verification evidence

- The five-file focused validator suite passed 204 tests. It includes both-mode located graph-error
  cases for duplicate identity, relation, cardinality, cycle, and unsupported contract.
  Additional checks passed the three exit-code-2 invocation cases, strict no-provider-spawn
  regression, and proposal read-only inventory regression.
- Lint, formatting, typecheck, generated schema checks, strict OpenSpec validation, and CLI help passed.
- ProductShape OpenSpec verification reported 48 documents (45 bound, 3 exempt, 0 unclassified) and 399 current citations (0 stale, tampered, or unresolved).
- The validator's proposal and provider tests compare filesystem inventories before and after read-only operations, including hidden and ignored files. The final independent five-case dirty-Git inventory probe qualifies source, consumer, index, cache and saved-state preservation at `fa111e870610467434a7f19b56cd80b5214cf42d`; Sol independently reran and accepted its bounded evidence.

- Final task 3.3 evidence: `docs/delivery/epic-129/evidence/validation-dirty-invariance-probe-current.json`.
  Five cases returned 0/0/0/0/1 as expected and retained all 143 file/directory/symlink
  inventory records, including staged/unstaged tracked edits, ignored/untracked bytes,
  real `.git/index`, graph cache and saved session. The reproducer asserts the candidate
  Git revision remains fixed before and after the operation. This is Linux native
  validation evidence, not provider/platform/performance or whole-issue qualification.
