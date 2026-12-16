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

The latest Sol-reviewed changes fix Explorer keyboard ownership and avoid HTML
rendering when syntax-aware discovery finds no native citation candidates.
Forty integrated contract/init/factory checks pass. A further 105 parser,
verifier and query tests pass at `62cce45`; Sol independently passes both new
parser regressions.
F-CORE keyboard checks pass in Chromium and Firefox. The two-provider init test
keeps its real installs, assertions and 30-second budget while discarding
unasserted console output; hosted Windows confirmation is pending.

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

Native task reconciliation now records Explorer 7/16, exports 5/13 and final
qualification preparation 3/3. Final qualification tasks remain 0/3; real reader
sessions remain 0/6. Detailed keyboard, responsive, state, graph-cap, export,
provider and browser-matrix gaps remain in their native task lists.

At public `b987689`, Ubuntu Node 22/24, Windows Node 22 and macOS Node 24 pass.
Windows Node 24 fails only the two-provider init timeout; macOS Node 22 was
cancelled. CodeQL, Security and portal pass. Fresh hosted results are required
for the combined changes. Safari/WebKit is excluded by owner choice.

- [Installed package, workload identities, raw S/L results and limits](evidence/installed-bounded-diagnostics-85d4.json).
- [Parser comparison and raw output parity](evidence/citation-parser-source-comparison/README.md).
- [Earlier impact read comparison](evidence/impact-sync-source-comparison/README.md).
- [Explorer task reconciliation](../issue-140/evidence/task-reconciliation-4438.md) and [export task reconciliation](../issue-141/evidence/task-reconciliation-85d4.md).
- [Earlier checkpoints and exact source admissions](candidate-history.md).
- [Release isolation](release-isolation.md).
