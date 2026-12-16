# Explorer task reconciliation

Sol reviewed source and existing executed evidence at
`4438a24df0e2f62e7f8af55e6a842c5a84ed530d` on 2026-12-16. This reconciliation
runs no new tests. Four complete task criteria have sufficient evidence:

| Task                     | Evidence                                                                                                                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1 Desktop workspace    | `packages/cli/src/arc42-site/shell.mjs`, the workspace assertions in `tests/architecture-publication.test.mjs`, and both desktop sizes in `b388d1f/review.json`.                                                       |
| 3.2 Relation interaction | The publication tests exercise pointer/focus preview, persistent selection, keyboard, Chromium touch and text relations. `b388d1f/review.json` records rendered highlight parity; preview requests no body.            |
| 4.1 Shared detail        | The shell uses the shared `loadUnit`. Publication and routing tests exercise qualified identity/source, retained metadata, actual resource failure and retry.                                                          |
| 4.3 Navigation           | `tests/architecture-publication-routing.test.mjs` moves and rebuilds IF-RESERVE. Publication tests cover history, retained filters, outside-filter reveal, theme, close/return focus and narrative/diagram navigation. |

The remaining tasks stay open for concrete reasons:

| Tasks   | Missing evidence                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.1–1.2 | Complete exact producer admission record and full S/L fixture binding for this UI. The record cannot retrospectively claim admission happened before runtime work. |
| 2.2     | Multi-select OR/AND/count behavior and distinct legacy-unclassified versus empty states.                                                                           |
| 3.1     | Cap-boundary truncation, hidden counts and expansion beyond the 25-node fixture.                                                                                   |
| 4.2     | Complete rendered lifecycle/native/provider/evidence authority matrix.                                                                                             |
| 5.1     | Explicit Tab exit, Escape close, search cursor and narrative shortcut assertions.                                                                                  |
| 5.2     | Long titles, enlarged text and reachable mobile filters.                                                                                                           |
| 5.3     | Meaningful forced-color, reduced-motion and dimmed-state contrast evidence.                                                                                        |

Task 6.2 still owns the complete browser/build-mode matrix. Performance
qualification and six actual readers remain separate; this review substitutes
for neither.
