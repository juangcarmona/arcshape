---
title: Installed index and adoption checkpoint
epic: 129
issues: [132, 143]
status: construction-passed-adoption-partial
tested-at: 2026-12-17
---

# Construction and standalone recovery

These observations use the installed `@arcshape/cli@0.4.0` archive SHA-256
`bea4a26a1533d913ddab54bfff1579306cfa1f92590ad1db890330f2f4fc4b3a`,
packed at clean source `d20bafaf3c8513b6c7e526d61e87adb2768cda51`, CLI tree
`57ceb85ee3a6195c07237e36e1a0cf477f8807cb`. The [installed-file comparison](installed-binding.json)
records all 413 package files, independently compared byte for byte with that
retained archive. Later candidates need their own binding and affected checks.

## Index construction

The [completed construction report](construction.json), SHA-256
`862ef6b87c09be5f6b16a3a1fd1ed950a9a8192cd90b36e187096545cbb39f99`,
contains ten separately spawned absent-cache builds and ten untimed current-index
checks per profile. Startup is included. Each build's complete cache hash equals
the earlier asynchronous implementation's cache for the same source fixture.

| Profile | Artifacts / authored relations / consumers | Source bytes | Cache bytes | p95 / limit, ms |
| --- | --- | ---: | ---: | ---: |
| S | 1000 / 5000 / 200 | 7,564,087 | 4,544,074 | 1757.804 / 3000 |
| L | 10,000 / 50,000 / 2000 | 64,536,604 | 45,429,655 | 10459.502 / 15000 |

Both construction comparisons pass. Nearest-rank p95 for ten samples equals the
maximum; the report's median is the conventional mean of the middle two samples.
Source manifests and inventories match before and after the measurements.
Every graph node retains a body byte range rather than its narrative body; the
cache directory contains its own `.gitignore`. Sol independently verified the
raw statistics, cache structure, ignore file and all 413 installed files.

The [environment and seed record](environment-and-seed.json) links the admitted
generator and retained manifests. This was the shared Linux/Node 22 host; resource
facts captured after the run are labeled separately from the earlier baseline
environment. Host isolation was not independently established. No other local
functional tests or browser replay were deliberately launched during this run.
The [earlier incomplete trial](incomplete-enospc-trial.log) stopped at L build 7
when storage filled. It is excluded from these statistics. The [cleanup record](disposable-dependency-cleanup.json)
lists only obsolete generated dependency trees removed before the successful
fresh trial; source, archives, fixtures, logs and screenshots were preserved.

This supports #132's construction axis and existing metadata/location cache
contract. It does not qualify query latency, the Explorer, other platforms,
the full #142 matrix or stable publication. The historical [failed full CLI baseline](../performance-c2e-5e12/README.md)
remains separate; its twelve failures have not been relabeled as passes.

## Standalone route and recovery

The [functional receipt](standalone-and-recovery.json) records 27 plain CLI
operations: 25 exited zero and two returned their expected conflict exit 1.
Two additional installed-module children reached real prepared/published
checkpoints and were terminated with `SIGKILL`; plain CLI commands then resumed,
reapplied and rolled back each operation. Strict validation passed afterward.
Authored documentation inventories remained equal. A stale-source plan and a
later config edit were refused without overwriting the user's change.

The same archive passed index/discovery/show, bounded decision context, impact
and strict standalone proposal validation. Its shipped synthetic F-CORE files
were placed under the initialized matching arc42 sections, with relative
Markdown links adjusted and both source/placed hashes recorded. The prior
neutral-folder attempt failed the reader's supported layout and remains a
separate retained probe failure. Graph metadata and local definitions were not
changed to accommodate that mistake.

[Raw command and inventory observations](recovery-logs/) are retained beside the
receipt. The five adopter fixtures share one verified installed payload; this
is not five independent package installations. Actual journals and preimages
remain in the owned fixture paths recorded by the receipt.

The [optional ProductShape proposal replay](provider-proposal-failure.json) found
a [circular JSON report](provider-proposal-failure.stderr) and is
not a pass for this archive. Its repair and a new exact-package replay are
required before admitting the complete adopter route. Real readers remain 0/6;
stable publication remains held.
