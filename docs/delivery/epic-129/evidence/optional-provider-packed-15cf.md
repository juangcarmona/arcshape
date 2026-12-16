# Optional ProductShape provider: packed verification at `15cf9ed`

This record covers OpenSpec `optional-product-provider` task 4.2 only. The exact
source revision is [`15cf9ed6648447883c970b8cdc2a7ee45d752b24`](https://github.com/juangcarmona/arcshape/commit/15cf9ed6648447883c970b8cdc2a7ee45d752b24)
in repository `juangcarmona/arcshape` (GitHub repository ID `1421716074`). It
does not qualify the full #135 change or the wider #129 release.

`tests/export-compatibility-packed.test.mjs` packs the actual `@arcshape/cli`
workspace, installs that tarball into an isolated adopter with `npm ci --offline`
and runs its installed CLI. The provider case first confirms
`@prodshape/cli` is absent, then verifies default context remains `not-requested`
and explicit context reports `provider-absent` without installing it. It then
links the actual `@prodshape/cli` 0.26.0 package into the adopter and checks
default context still does not request it. Explicit context exercises the
public `inspect`, `context` and citation-verification operations; the report
retains the current pin and selected body, stays within 16 KiB, and keeps each
provider process's captured output within its 1 MiB limit. Recursive source
inventories are compared around the reads. The related packed impact case also
checks provider-absent, default-not-requested and explicit current metadata.

The provider execution boundary is in
[`product-provider-v1.mjs`](../../../../packages/cli/src/product-provider-v1.mjs):
the provider subprocess is started only by explicit adapter operations and uses
literal arguments. The packed test verifies the absent package stays absent on
default and explicit-absent paths, and that default context remains unrequested
after the package is installed. `tests/package-smoke.test.mjs` adds packed
package-export, API, and `site build --include-product` coverage on platforms
where that test runs; its packed-install test is explicitly skipped on Windows.

The hosted CI run for this source is
[run 49889557235](https://github.com/juangcarmona/arcshape/actions/runs/49889557235):

| Hosted job | Result relevant to this record |
| --- | --- |
| [Ubuntu Node 22](https://github.com/juangcarmona/arcshape/actions/runs/49889557235/job/153770162762) | 62 files, 694 tests passed; includes package smoke and all 14 packed tests |
| [Ubuntu Node 24](https://github.com/juangcarmona/arcshape/actions/runs/49889557235/job/153770245026) | 62 files, 694 tests passed; includes package smoke and all 14 packed tests |
| [macOS Node 24](https://github.com/juangcarmona/arcshape/actions/runs/49889557235/job/153770166061) | 62 files, 694 tests passed; includes package smoke and all 14 packed tests |
| [Windows Node 22](https://github.com/juangcarmona/arcshape/actions/runs/49889557235/job/153770164052) | Isolated packed test: 14/14 passed. Ordinary suite: 667 passed, 13 skipped. |
| [Windows Node 24](https://github.com/juangcarmona/arcshape/actions/runs/49889557235/job/153770258450) | Isolated packed test: 14/14 passed. Ordinary suite: 667 passed, 13 skipped. |
| [macOS Node 22](https://github.com/juangcarmona/arcshape/actions/runs/49889557235/job/153770163285) | 62 files, 694 tests passed; includes package smoke and all 14 packed tests. |

Both Windows isolated packed runs include the provider case; their ordinary
suite counts do not include package-smoke as a passing test. Task 4.2 is complete after Mac Node 22 passed. The source merged in #151 as
`99f4dadc15c90408b3c8661cd91536ae0b102355`; its tree matches the reviewed head.
Sol accepted this bounded record and the owned A06 acceptance criteria. The test's offline install verifies the
adopter install path without network access; it does not claim that every
outbound network operation of the wider CLI is globally blocked. No tarball
digest was retained in the hosted logs, so this record binds the test to its
source revision rather than presenting a separate artifact digest.
