# Issue #139 bounded route evidence

This capsule binds the focused invalid-route run to candidate source commit
`76e76e7962ce4870d0b1285de789ba67ee0a0a9a` (tree
`1e827e92f15bbf2b3e7f7a6151d24fb415d5fcb8`). The only source changes in that
commit range are in `tests/architecture-publication-routing.test.mjs`, SHA-256
`26041e9f082d996accc11fe6fbc630c3db4d390fd6d6377d777702d995cb1a72`.

The focused command passed one Vitest test containing both Chromium and Firefox
iterations, in 15.59 seconds:

```sh
LD_LIBRARY_PATH=/home/juan/.cache/arcshape-browser-libs/extracted/usr/lib/x86_64-linux-gnu \
GITHUB_ACTIONS=true PUPPETEER_SKIP_DOWNLOAD=true \
PUPPETEER_EXECUTABLE_PATH=/home/juan/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome \
TMPDIR=/home/juan/.cache/a139-route-tmp \
node_modules/.bin/vitest run tests/architecture-publication-routing.test.mjs
```

The raw final output is [focused-final.log](focused-final.log), SHA-256
`5969097fc75a8fabf7649b80435214df1ebe93f61bde29e080fd460dde26ef90`. The
earlier [focused.log](focused.log), SHA-256
`8c6c5df8b86b23810b1b60fe3bd383b9ebc3cea22c01ed82927ed528ea096957`, is
retained as a preliminary run. Root review found that its assertions could
observe the previous route's unavailable message before `hashchange`; the
final test now waits for each actual event and two animation frames, then
asserts the parsed route is null before checking the unavailable message. One
redundant final blank line from the test runner was trimmed from both captured
logs; their substantive output is unchanged.
The fixture exercises the existing moved `IF-RESERVE` source through file,
snapshot and non-root HTTP routing, and checks unknown, relative-path,
source-path-like and encoded-slash identifiers through the public
`artifactRoute` hash API. Each invalid route displays the publication's
unavailable message with no unit request, no unit script insertion and no
additional path request. The existing actual 404-to-200 retry and Back/Forward
journey remains in the same Chromium/Firefox run.

For native task 3.1, Sol's read-only review at base `7bc99652cad10d3f422c3d40af7ac6cb28b277c4`
binds publication key and safe JSON encoding to `publication.mjs` lines 70–84
and 365–377; the shell checks allowlisted mappings before creating a script at
`shell.mjs` lines 711–773. This candidate commit changes tests only. Existing
F-CORE publication assertions check metadata-first body-free overview,
unknown-unit rejection and zero request/script insertion at
`architecture-publication.test.mjs` lines 2566–2576 and 6685–6715. The prior
[A11 evidence map](../../current-a11-evidence-map.md) retains the broader
F-CORE, hostile-rendering (`7e87d11`) and installed-L (`c1fa369`) evidence; this
capsule adds traversal-like artifact-route observations only.

The admission is limited to these source and route checks. It does not claim
complete S/L body and byte accounting, latency qualification, full package or
platform qualification, human reader acceptance, or final #139 acceptance;
those obligations remain separately tracked, including native task 5.2.

On the frozen source, Prettier, ESLint and `node --check` passed for the changed
test. The final strict OpenSpec validation passed after the task updates, and
commitlint 21.2.3 passed for the source commit range. The full repository test
suite and broad S/L measurement were not run.
