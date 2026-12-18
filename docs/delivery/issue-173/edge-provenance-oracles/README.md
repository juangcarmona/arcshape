---
title: Publication edge provenance oracle correction
classification: evidence
---

# Edge provenance assertions

[The first PR #173 CI run](https://github.com/juangcarmona/arcshape/actions/runs/50230846195) failed on all four Linux/Windows quality jobs. The retained Linux Node 22 and 24 logs each report three failures and 761 passing tests. Two F-CORE publication cases and the compact-path case still expected edge titles to end immediately after the authorship marker. The reviewed UI appends source, field and line provenance to that marker. Production behavior and geometry assertions are unchanged.

Test-only source `70b80f8b1ce1d93be5d169bbb31b77b9f8479092` replaces the obsolete suffix expectations with structured authorship checks and the complete emitted provenance suffix. The committed publication test SHA-256 is `42ce8f8ff6cc0472d68c050ebd09c9a6abc19dad52b362412cf05536e348b5e1`. CLI subtree `e5a6a8e73d6ecf726cfb49f2bab16890138be3a9` still equals measured packed source `532b14d`; no timeout, runtime behavior or acceptance threshold changed. Sol independently reviewed this correction.

The focused [F-CORE log](fcore-journeys.log) records two passing tests, 28 skipped tests and 125.09 seconds of test time. Both tests retain their actual Chromium/Firefox publication journeys. SHA-256: `e61acba54dd70f86f298f7adfd63f79f21715c85a51a5da752a354e9cf088aa5`.

The focused [compact-path log](compact-path.log) records one passing test, 29 skipped tests and 23.84 seconds of test time. SHA-256: `e5887d291129f675491c0b20ce5808714f1f7c15f8f938896e2c064ea01816c4`. These focused results do not replace fresh complete CI on the composed head.

The complete original failed Linux logs remain in `/home/juan/.cache/arcshape-173-ci-failure/`: job `154920223744` SHA-256 `ac4f7ed15eb99bfdfe1eb01659ed30e9e9efd76a60b396433729885eb2911c0a`, and job `154920223568` SHA-256 `8ee35d9ad9171fa2e07283b5b1936e81cd7d436a6042418a73d93eb34182b76a`. The linked CI run retains the Windows results; no Windows failure count is inferred from the Linux logs.
