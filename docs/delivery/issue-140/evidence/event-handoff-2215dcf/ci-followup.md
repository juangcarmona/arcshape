# CI follow-up: deterministic publication-change test

At `7049210fe69047b39845e9272fdaffd5bf999a96`, [Linux Node 22](https://github.com/juangcarmona/arcshape/actions/runs/50054416179/job/154308819213) passed 733/734 tests. The publication-change case expected exit 2 but received 0. Linux Node 24 passed its Quality job.

The test scheduled asynchronous source edits after receiving child stdout. The generator continued independently; awaiting edits after child exit did not establish that the second edit preceded final verification. The exact hosted interleaving was not observed. This failure does not establish a product freshness defect.

The correction uses an owned, child-only Node preload. At the existing generator progress write, it synchronously appends the fixture edit before forwarding the write. `NODE_OPTIONS` reaches the nested generator. The initial publication remains uninstrumented. Assertions require exactly two markers, both exact source edits, exit 2, the expected diagnostic and unchanged prior output. No production source, time limit or performance target changes.

Local verification: `GITHUB_ACTIONS=true PUPPETEER_SKIP_DOWNLOAD=true npm test -- tests/architecture-publication.test.mjs -t 'retries one changed-source publication and preserves the prior snapshot after a second race'` passed 1/1 selected test (20 unrelated tests skipped), 29.08 seconds total. Prettier, ESLint and diff checks passed. This was a targeted check in the shared checkout, which also contained unrelated unpublished query edits; it is not a clean-tree or full-suite qualification.

The corrected test file hashes to `17b37b5753999fd683356c59a60c8417e512514fb731a8f5d0b6775462c62c85`. The Explorer shell remains `2215dcf52659188462da8ef5071fd5eb5f4ba1628fae0d78730038e5d0f08973`; the preceding browser run and four screenshots retain their original source/test bindings. Exact final-head hosted checks remain required.
