---
title: Existing query and citation preservation oracles
classification: evidence
---

# Full fixture preservation

Source `034395192a5726c7b790f7b514594b9ef708b699`, following `f101a15921f064b569e51f2a12aeca4e1428c21a`, strengthens six existing tests without changing production code or adding scenarios. The CLI subtree remains `e5a6a8e73d6ecf726cfb49f2bab16890138be3a9`. This closes the identified oracle gaps in the #142 AC6 audit; hosted integration is still pending.

The tests cover successful same-size/restored-mtime source retry, second-race `SOURCE_CHANGED` refusal with no output, bounded oversized decision context, two oversized-show outcomes, invalid UTF-8 pinned-target verification, and physical-deletion historical impact. Six Vitest cases execute these outcomes. Recursive file-byte inventories include hidden files and directories and `.git` where present. Expected state starts after deliberate fixture setup/deletion and before the operation; the race cases start before query execution and update only the expected `IF-RESERVE.md` bytes for each explicitly authored edit. They never rescan unrelated paths during the query to establish a new expected state. The history query separately compares Git `HEAD` and index. Existing response, error, budget and immutability assertions remain.

Sol's review rejected the first race-oracle version because a full-root rescan inside the mutation hook could absorb collateral writes. Commit `0343951` corrects that defect. The [corrected focused log](focused.log), SHA-256 `4840040bfd5c6dea29f341bc3a39d90adf801e2c2fb4396ba22b4e392330d3c7`, records six passes, 90 skipped tests and 3.61 seconds of test time across three files. Prettier, ESLint and the changed-source whitespace check passed. A focused pass does not replace full Linux/Windows integration, performance qualification or the other AC6 cases' separately recorded evidence.

Test file SHA-256 values at the corrected source:

- `tests/architecture-query-race.test.mjs`: `cd314445c2bfe864370a791846d45901aa2b11cb41befef31fd44691fe4c5c43`
- `tests/architecture-queries.test.mjs`: `e2eaf5e0aca50dea32a9b72dbf141216660db2227d825bac0f3928f4489d1d3e`
- `tests/architecture-citation-verify.test.mjs`: `dc837d398d1efdefde9f80497f91bfca1317ee6ec610a00a2240d88a9712bbab`

The original pre-correction log remains `/home/juan/.cache/arcshape-142-preservation-oracles/ac6-preservation-tests.log`, SHA-256 `27930d731f450740ec8a30fe65b54ea8b44a2837a9df2b4ee4707777aa3f3f7c`. Its six passes do not resolve the rejected oracle weakness; only the corrected source and log are admitted here.
