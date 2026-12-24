# Evidence checked and limits of this adjudication

## Provenance

- Repository read back through the GitHub connector: `juangcarmona/arcshape`, numeric ID `1421716074`.
- Epic #129 and children #130–#138, #76, #139–#143: REST bodies and comments read independently. Each has one comment, with the second-pass section; every comment equals the local `comments2/c<number>.md` UTF-8 text. Bodies equal local R2 mirrors after removing their first Markdown title and blank line. Fifteen native children match the expected set.
- R2 source checkout inspected: `/srv/workspaces/juangcarmona/arcshape/architecture-artifacts-epic`, commit `00937e2b7a1417c7c0140da48358bc6c1da50aa6`. The original dirty checkout was not modified.
- ProductShape sources read through `git show` at `73206cd3f530ead361e73221e17f50f5126f1cce`; its main source is not proof of package 0.26.0 compatibility.
- Claude report was copied before this adjudication. Its SHA-256 is `ac50b4225b21cb9dfe668f46734108ac9f8a996f2f354cda614814cd9d4ce59c`. Comments and independent readback are preserved alongside it.

## Direct source checks

Paths below are relative to the stated source revisions, not changing local-worktree assumptions.

| Observation | Evidence | Consequence for planning |
| --- | --- | --- |
| Dispatcher eagerly imports site/sync/validation modules. | ArcShape `packages/cli/src/bin/arcshape.mjs:6`; `packages/cli/src/bin/confluence.mjs:4` imports jsdom and DOMPurify and constructs a DOM at module load. | Lightweight query dispatch is useful. Absolute timing was not reproduced here. |
| Product citation outcome currently follows subprocess exit status. | ArcShape `packages/cli/src/bin/product-citations.mjs:88`; `validate.mjs:90` prints verified. | Keep diagnostic distinctions and specify a migration for stale labels. Existing warning policy is not proof of a structural defect. |
| Existing loader has a fixed section shape and rejects membership on supporting files. | ArcShape `packages/cli/src/arc42-site/loadDocs.mjs:12`, `:13`, `:30`, `:329`. | Shared inventory/typed supporting compatibility is assigned work, with precise mismatch cases; it is not an implemented new feature. |
| Existing CSP allows the inline script hash, not arbitrary future script chunks. | ArcShape `packages/cli/src/arc42-site/shell.mjs:1063`. | Require a qualified mode-specific resource/CSP strategy; no Firefox/Safari conclusion follows from source alone. |
| Reader serializes section/supporting body data. | ArcShape `packages/cli/src/arc42-site/shell.mjs:1040` onward; render/reader integration inspection. | Treat redundant body representations as an integration concern. The 127.6 MB figure is Claude's measurement, not reproduced evidence here. |
| Native reader registers global hash/keyboard handlers. | ArcShape `packages/cli/src/arc42-site/shell.mjs:916`; `:917`. | Scope Explorer state/keyboard integration and test it. |
| Prerelease mode selection does not have a publishing job. | ArcShape `.github/workflows/publish.yml:42` sets `prerelease`; `:73` begins the stable publishing job whose condition requires stable mode. | Correct the original prerelease advice; define release eligibility before exposing incomplete features. Environment reviewer settings were not independently checked. |
| ADR-0002/0003 remain Proposed; ADR-0001/0004 Accepted. | Frontmatter in ArcShape `docs/architecture/09-architecture-decisions/ADR-000*.md:4`. | Preserve declared lifecycle. Do not auto-ratify a decision from code. |
| Product graph JSON writes generated outputs before selecting format. | ProductShape `src/packages/cli/src/commands/graph.ts:38`. | Do not use this command as a read-only provider operation at that revision. |
| PDaC-compatible implementation hashes bytes with newline normalization. | ProductShape `src/packages/core/src/digest.ts:7`, `:23`. | BOM stripping/strict decoding in the R2 architecture rule is a deliberate difference, not a shared implementation. Reuse requires exact vectors. |
| Public context has a versioned JSON schema. | ProductShape `src/packages/cli/src/commands/context.ts:105`. | Pin supported command/schema versions and test supported packages. This inspection does not qualify all context behavior. |
| Existing human study is itself a proposed protocol. | ArcShape `docs/reader-study.md:3`; privacy/notes rule at `:12`. | The new comprehension gate is a product choice, not an already completed or automatically accepted study. |

## Focused reproduction performed

In a disposable Git repository, committed a current interface v1 and a separately named proposal copy. Committed a newer current interface v2, then copied the old proposal over current. Git reported an ordinary unstaged modification (`M interface.md`) and no unmerged paths. The old proposal content replaced v2 without a merge-conflict marker.

This verifies the narrow RV27 failure mode: Git does not automatically protect a manual copy between different paths. It does not prove that ArcShape currently performs promotion; no promotion command exists in this plan. The proposed fix binds analysis to expected base content and requires immediate revalidation before explicit incorporation.

## Not performed

No feature implementation, new architecture CLI behavior, performance qualification, cache algorithm qualification, browser interaction test, Safari/Firefox runtime test, human study, provider compatibility qualification, product approval, issue-body publication, commit, push or release was performed. No subagents were launched in this adjudication. This is a second-model reasoned review with selected source corroboration, not an exhaustive independent reproduction of Claude's experiments or a human architectural approval.

The 58-row disposition preserves a distinction between agreement with a planning correction and proof of an observed implementation defect. New amendments remain future acceptance criteria. The source report remains available for full per-RV reasoning rather than copied wholesale into another large prompt.
