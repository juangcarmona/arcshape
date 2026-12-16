# Installed public export CLI evidence

The focused test in `tests/export-compatibility-packed.test.mjs` packs the
declared `@arcshape/cli` package, installs that tarball into a separate
temporary adopter with scripts and network access disabled, and runs its
installed `bin.arcshape` target from the F-LEGACY, F-MIXED and F-CORE fixture
roots. The fixture runs both Obsidian and single-page Confluence sync through
the public command dispatcher. It does not import the exporter modules or link
the adopter's `node_modules` to the repository workspace.

The package bound by the recorded run was `@arcshape/cli@0.4.0`, packed as
`arcshape-cli-0.4.0.tgz` (1,080,494 compressed bytes; 4,853,288 unpacked bytes;
411 package files). Its SHA-256 was
`1abbc8d858beb42f5f17f2c56f1c5fcebc034ffb37587f5ed8df9beb886f801e`.
The installed public bin resolves from the packed package's declared
`bin.arcshape` entry.

For each fixture, the test checks a non-empty projection, byte-preserved
Markdown and ADR mapping, readable source provenance and unchecked/authority
labels, exclusion of the consumer note, and unchanged source bytes. It compares
the fixture's complete file-and-byte inventory across dry runs; after each real
sync it excludes only the owned vault output or the owned Confluence sync
manifest. Confluence requests go only to a test-owned HTTPS server bound to
`127.0.0.1`; its test certificate is trusted only by the CLI child process.

This evidence covers installed CLI execution and local adapter behavior. It
does not qualify remote Confluence publication, destination conflict/version
handling, the complete optional ProductShape state matrix, or the remaining
OpenSpec acceptance tasks.
