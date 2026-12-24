# A07 validation policy analysis

Preparatory producer analysis, 2026-12-15. Implements existing R3 intent; not an admitted runtime contract. #132, #134 and integrated #135 source admission remain necessary. The current `validate.mjs` and public-provider observations were inspected; no production source changed.

## Proposed exact policy

Keep `arcshape validate`; retain existing `--docs`, `--links`, `--citations`, `--format text|json`. Add `--strict`, proposal/removal/base-guard arguments and explicit root selection consistently with the admitted graph APIs. Do not invent a second validator.

| Check | Compatibility | Strict |
| --- | --- | --- |
| Selected narrative structure | Always; preserve legacy invocation behavior | Always; declared partial profiles remain valid |
| Typed schema/identity/relations/lifecycle | Always when typed units exist; errors fail | Always; errors fail |
| Local Markdown links | Only `--links`; errors fail | Always; errors fail |
| Native architecture pins | Only `--citations`; stale warns, other required non-current outcomes fail | Always; every required non-current outcome fails |
| Product pins/bindings | Only explicit `--citations`; preserve current stale warning/exit policy and other failures | Required when product references exist; explicit provider request remains necessary; unknown/unavailable required verification fails |
| Actual coverage/freshness | Always report selected, excluded, empty, skipped and unavailable scope | Always report; genuinely empty required source scope fails |

Flags compose independently. Strict without `--citations` must never launch a product subprocess automatically: if product verification is required by selected references, report that it was not requested and fail explicitly. `--citations` is an explicit provider request; a declared provider disable remains visible and cannot become verified. Final invocation mapping must reuse #135's single broker rather than duplicate its policy.

No product model and no product references is ordinary standalone checking. Zero typed artifacts in meaningful untyped narrative is not itself an error in either mode: report `no-typed-artifacts`, not verified typed coverage. No discovered architecture Markdown is different from an existing usable narrative; preserve existing missing-input failures and report empty scope. A present-empty product model cannot erase actual referenced targets.

## JSON and exit migration

Use the additive schema `arcshape/validation-v1` while preserving existing top-level `valid`, `docs`, `sections`, `title`, `diagnostics` and optional `productCitations` fields. Add `mode`, named `checks`, coverage, diagnostic counts, graph/proposal provenance and native citation results. Keep legacy diagnostic representations where callers already rely on them; richer located diagnostics belong in the explicit check records.

Correct the existing false label: stale-only public product verification can exit zero, but its wrapper status/text must say stale rather than verified. Compatibility can still return valid/exit zero with the warning; strict cannot. Record this exact label migration in public guidance.

Exit 0 means the selected policy passed, 1 means policy findings or existing documented source/loader failures, and 2 means invalid invocation or an operation that could not be requested validly. Pin unreadable/unsupported/bad-flag cases before changing classification. Preserve complete read-only inventories, including ignored/untracked paths and cache state.

## Producer fixtures

Exercise both modes against all four flag combinations (none, links, citations, both), including stale native/product pins, explicit missing/disabled provider, no model/no references, present-empty referenced model, meaningful untyped partial narrative, empty configured source, bad typed units and stale proposal preimages. Reuse shared citation statuses and graph/proposal diagnostics. Resolve partial-layout compatibility through explicit profile handling; do not silently make every legacy validation invocation require a different layout or force all Markdown into typed artifacts.
