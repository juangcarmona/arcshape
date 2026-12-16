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

The latest Sol-reviewed changes fix Explorer keyboard ownership, keep enlarged
mobile controls usable and avoid HTML rendering when syntax-aware discovery
finds no native citation candidates.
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

Native task reconciliation now records Explorer 11/16, exports 11/13 and final
qualification preparation 3/3. Final qualification tasks remain 0/3; real reader
sessions remain 0/6. Detailed keyboard, responsive, state, graph-cap, export,
provider and browser-matrix gaps remain in their native task lists.

At public `3b2e1de`, Linux Node 22/24 and macOS Node 24 pass. Windows reports
OpenSSL discovery, offline-install timeout and upgrade file-identity failures;
macOS Node 22 remains pending at that checkpoint. Security and portal pass.
CodeQL flagged an unused executable evidence helper with fixed temporary output
paths. Public `91ec2b9` removes that helper while retaining its hashes, commands
and results, with no scanner exclusion or rule change. It also includes reviewed
installed conflict and deterministic-publication checks. CodeQL, Security and
portal pass at that head. The next reviewed patch corrects the Windows fixture's
numeric precision, expands OpenSSL discovery and gives offline installation a
bounded platform-specific budget. Its three focused cases pass locally; hosted
Windows results remain necessary. Safari/WebKit remains excluded by owner choice.

- [Current native checks and citation-population parity](evidence/prepublish-48b0a01/review.json).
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
