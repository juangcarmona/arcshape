---
title: Packaged footprint analysis
status: analysis
issue: 142
---

# Packaged footprint

The actual dry-packed CLI at `3e33fecb01558ff377fdf43655d46528b853b554` contains 400 files, 4,502,967 unpacked bytes and 1,002,416 compressed bytes. The existing smoke test limits it to fewer than 420 files and 4,500,000 unpacked bytes; its byte limit predates this epic (October27). This is an actual pending test failure, not a passed package check.

The included file set differs from merged baseline `c987797b1973194f4fce3f5abd6668d7e636e7a8` by 390,141 bytes across 83 files. That comparison uses current npm manifest paths against baseline Git blob sizes; it is not a measured baseline tarball total. The largest additions are the generated artifact schema (73,170), graph (54,137), bounded query API (43,064), contract API (34,896), optional provider (22,197), citation evaluator (22,037) and parser (17,330). These are required shipped source, not a new UI framework or bundled dataset. Runtime tests/planning/large S/L datasets are outside this source package.

The package's existing large offline renderer assets remain necessary independent of this epic. Removing them, minifying unrelated bundles, changing catalog/skill/publication limits, or excluding required source would obscure the actual feature cost. More implementations are still pending; the current figure is not the final epic size.

Proposed engineering decision for Sol review: retain a hard finite unpacked-package guard, choose its final bound after the complete source inventory is known, and document the actual justified growth and compressed size. A provisional 5 MiB ceiling (5,242,880 bytes) leaves less than 740 KiB for the remaining lean modules and guidance. Keep the 420-file guard unless the final explicit required-file inventory demonstrates a separate need. This is a proposal, not an accepted limit change or a product-policy exception. The 2 KiB routing catalog, 4 KiB skill entrypoints, interactive 16 KiB responses and publication budgets remain their own requirements.

Evidence: [actual manifest growth diagnostic](evidence/package-growth-diagnostic.json). A Luna implementation and exact Sol source review must precede any test-budget update. Final packed install, standalone/provider and platform qualification remain necessary.
