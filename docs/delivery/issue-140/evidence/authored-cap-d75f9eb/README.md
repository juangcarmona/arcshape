---
title: Authored connection perspective cap regression
classification: evidence
---

# Authored relationship cap

The focused regression ran at local source `d75f9ebdfe151f8186119c689aed49ff22bd3d5f`. Its complete test file is byte-identical to integrated commit `2b3156c2d680e62295f6fa06bdc20f8924307e54`, SHA-256 `970724706519c4aee9424df2f311482fb4709ad8b81df22829faee4d022ad646`. Production CLI tree `e5a6a8e73d6ecf726cfb49f2bab16890138be3a9` remains unchanged from the measured publication candidate.

One Vitest test contains actual Chromium and Firefox journeys. The fixture explicitly authors 80 members: two blocks, two owner-bound interfaces and 76 connections. A literal independent oracle defines the 304 connection-endpoint tuples and their source, field, line and authored provenance. Both engines show exactly the first 300 tuples and disclose four capped tuples. A real kind-filter change excludes the two blocks; the remaining 78 members have exactly 152 interface endpoint tuples, 152 filtered tuples and zero capped tuples. Neither selecting the perspective nor changing the filter requests a source-body resource. No artifact is selected in this journey.

[The unchanged test log](focused-test.log) records one passing test, 763 skipped tests and 11.56 seconds. Its SHA-256 is `d9d394fb45db980b16d3ddbb8e3dcaa849a31f83074ed3b5f64aacf979273670`. Prettier, ESLint, syntax and the test commit's whitespace check also passed. Sol independently reviewed the fixture, exact oracle, browser synchronization and cleanup. This adds the previously unexecuted nonzero-cap case to #140 task 2.4 and #142 conversation coverage; it establishes no latency, large-fixture or human acceptance result.
