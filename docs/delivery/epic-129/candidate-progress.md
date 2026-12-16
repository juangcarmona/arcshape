---
title: Architecture artifacts candidate progress
epic: 129
status: partial
---

# Architecture artifacts candidate

The candidate implements granular architecture artifacts, typed relationships,
citations, bounded queries, validation, upgrade and the Architecture Explorer.
ProductShape remains optional. The PR stays draft and outside the release line
while final qualification and six actual readers remain pending.

The latest Sol-reviewed acceptance work closes graph determinism, unchanged
interface moves/deletion, stale-cache discovery and proposal guards. The legacy
diagram-bearing reader journey also passes in Chromium and Firefox. Earlier
changes fix Explorer keyboard ownership, preserve enlarged mobile controls and
avoid HTML rendering when no native citation candidates exist.
Forty integrated contract/init/factory checks pass. A further 105 parser,
verifier and query tests pass at `62cce45`; Sol independently passes both new
parser regressions.
F-CORE keyboard, enlarged-mobile, light/dark contrast, forced-color and
reduced-motion checks pass in Chromium and Firefox. Export
coverage includes public native citation creation, optional product absence and
all named generated-document consumers.

Both reduced installed S/L diagnostics complete at clean source `85d4d68` with
the same package digest. All five independent fixed-oracle rows verify; broad
and deep diagnostics remain separate. Single fresh-process observations were:

| Observation              |       S |       L |
| ------------------------ | ------: | ------: |
| Bounded context          |  1.47 s | 11.96 s |
| Decision context         |  1.69 s | 11.91 s |
| Bounded impact           |  5.06 s | 37.72 s |
| Absent-cache index build | 10.49 s | 89.13 s |

These are preparation diagnostics with one warmup, sample and build per profile,
not the required 5/100/10 protocol or a threshold pass. They precede the parser
optimization. Its separate three-pair source comparison improves impact median
from 3.18 to 2.46 seconds with identical output and unchanged source/index bytes.
This remains well above the target and does not establish a cumulative speedup.

A later three-pair comparison of confirming-inventory byte reuse lowers impact
median from 2.46 to 1.97 seconds with identical responses and unchanged source
and index bytes. Sol reviewed the bounded capture and fallback; three focused
tests and integrated format, lint, type and build checks pass. This remains a
source diagnostic above the latency target, with no installed or p95 claim.

A further three-pair comparison moves the literal-marker check ahead of the
Markdown lexer, only for the canonical synchronous default parser. Impact median
falls from 2.14 to 1.63 seconds with identical responses and unchanged source/index
bytes. Configured parsers keep their existing behavior. The 61 parser/verifier
cases pass, and the actual packed CLI smoke passes after restoring the required
CI browser environment. The two comparisons use different baselines and do not
establish a cumulative speedup, installed latency or a threshold pass.

Full S/L folder and snapshot builds also complete with the actual packed CLI at
historical source `817b9a2`. The source oracle reconciles 1,000/10,000 architecture
artifacts and 5,000/50,000 authored relationships. A separate comparison matches
all 11,026 rendered unit objects and publication metadata between folder and
snapshot output. These results establish source and output consistency at that
revision; the large generated representations and current performance limits
remain visible in the evidence.

Native task reconciliation records graph 26/28, Explorer 12/16, publication 9/14, impact 7/14, optional provider 14/15, exports 11/13 and final
qualification preparation 3/3. Final qualification remains 0/3 and real reader
sessions remain 0/6. The eight Explorer browser/transport journeys and the actual packed native/Mermaid
compatibility case pass. The legacy diagram-bearing reader journey and nine proposal-guard cases also pass after Sol review. Graph acceptance now includes full F-CORE determinism, unchanged interface move/deletion and cache-built/untracked-source discovery. Remaining publication and export criteria stay explicit.

At public `faebfff`, Linux Node 22/24 passes all 657 tests. Both Windows jobs
pass 638 tests but fail one upgrade fixture at its default five-second budget:
real-child concurrency on Node 22 and Git-backed rollback preservation on Node 24. Both required packed-export phases are skipped after those failures, so the
isolated-install experiment remains unevaluated. The two queued macOS jobs are
cancelled without execution; the prior `c99abe2` macOS passes remain historical.
The reviewed test-only repairs pass both focused cases locally and require new hosted confirmation. CodeQL, Security,
Assurance, product model, repository conventions and portal checks pass at
`faebfff`. Safari/WebKit remains excluded by owner choice.

- [Windows upgrade fixture coordination and local results](evidence/upgrade-fixtures-38921dd/review.json).
- [Deterministic history, dirty proposals and independent impact paths](../issue-137/evidence/history-manifest-b3b6500/review.json).
- [Actual public ProductShape impact metadata and historical boundary](../issue-137/evidence/public-provider-4db0c21/review.json).
- [Impact guard failures and partial current paths](../issue-137/evidence/impact-guards-33b2c4e/review.json).
- [Graph acceptance and read-only stale-cache discovery](../issue-132/evidence/a03-functional-b12f1fb/review.json).
- [Proposal guard failures and unchanged current publication](../issue-132/evidence/proposal-guards-b5dee85/review.json).
- [Legacy diagram-bearing reader and search journeys](../issue-139/evidence/legacy-reader-8fef0b6/review.json).
- [Complete Explorer browser/transport journeys and rendered states](../issue-140/evidence/transport-matrix-fd0aeb7/review.json).
- [Actual packed legacy native/Mermaid compatibility](../issue-139/evidence/legacy-diagrams-22c6cdb/review.json).
- [Ordinary export/publication compatibility and outside-layout limits](../issue-141/evidence/export-compatibility-2d7b880/review.json).
- [Latest exact-head hosted results and remaining platform failures](evidence/hosted-faeb-checkpoint.json).
- [Reviewed Close/search synchronization and both-engine check](evidence/provider-close-3dfa999/review.json).
- [Bounded offline npm diagnostics](evidence/npm-diagnostics-90e9d64/review.json).
- [Guarded marker-free parsing, paired comparison and actual packed smoke](evidence/citation-marker-3cab2f0/review.json).
- [Full installed S/L publication and body accounting](evidence/full-publication-817b9a2.json).
- [Complete snapshot/folder unit reconciliation](evidence/snapshot-folder-reconciliation-f8d23e4.json).
- [Current static, native and product citation checks](evidence/prepublish-0fba480/review.json).
- [Reviewed Windows fixture repair and focused results](evidence/windows-375be8a/review.json).
- [Independent rendered states and both-engine results](../issue-140/evidence/rendered-state-bbc6b06/review.json).
- [Hosted 3b2 checkpoint and remaining Windows failures](evidence/hosted-3b2-checkpoint.json).
- [Installed destination-conflict evidence](../issue-141/evidence/packed-conflicts-badd91c/review.json).
- [Latest packed checks and the explicit strict-validation conflict](evidence/batch-06215b5/review.json).
- [Partial fixture binding, source states and limits](evidence/explorer-producer-fixture-binding.json).
- [Hosted ad7 checkpoint and exact Windows failures](evidence/hosted-ad7-checkpoint.json).
- [Integrated local checks and exact source-bound raw results](evidence/replacement-candidate/review.json).
- [Installed package, workload identities, raw S/L results and limits](evidence/installed-bounded-diagnostics-85d4.json).
- [Parser comparison and raw output parity](evidence/citation-parser-source-comparison/README.md).
- [Confirming-inventory reuse comparison and observation limits](evidence/impact-capture-c86e6d1/review.json).
- [Earlier impact read comparison](evidence/impact-sync-source-comparison/README.md).
- [Explorer task reconciliation](../issue-140/evidence/task-reconciliation-4438.md) and [export task reconciliation](../issue-141/evidence/task-reconciliation-85d4.md).
- [Rendered appearance evidence](../issue-140/evidence/rendered-ff97f19/review.json).
- [Earlier checkpoints and exact source admissions](candidate-history.md).
- [Release isolation](release-isolation.md).
