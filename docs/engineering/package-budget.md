# npm package budget

The `@arcshape/cli` tarball has a finite unpacked-size ceiling of 5 MiB
(5,242,880 bytes) and a file-count ceiling of 420 files. The size allowance
covers the CLI, offline renderer assets, architecture guidance, and bundled
provider capabilities. The file-count limit remains a separate guard against
unbounded package sprawl.

`tests/package-smoke.test.mjs` measures the actual npm tarball and checks both
ceilings. Its export and required-asset assertions remain in force, so meeting
the size budget does not permit removing public APIs or required package
content. This npm distribution budget does not change the separate catalog,
skill, interactive-output, or publication-output budgets.
