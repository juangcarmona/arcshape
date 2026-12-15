# Tasks

<!-- pdac-scope: cited -->

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:8ef95cb49549967275a46362840b5e8b272696b14cabb7c80a321e5b7719ffff" -->

## 1. Bind file captures to opened descriptors

- [x] 1.1 Derive regular-file identity from the opened descriptor and preserve post-open path/content checks; add regression tests for replacement after open, symlink rejection, and fail-closed descriptor errors, verified by the focused native publication tests.
- [x] 1.2 Retain and verify the recovery-directory descriptor through record creation and directory fsync; add a substitution/failure regression test that confirms no successful recovery record is reported for a changed directory, verified by focused publication tests.

## 2. Repair vulnerable dependency resolutions

- [x] 2.1 Update the DOMPurify direct dependency and matching override, and add exact overrides for vulnerable `cross-spawn` and `ws`; regenerate the lock and verify root and packed consumer resolution plus compatibility tests.
- [x] 2.2 Refresh only the two exact font package PURLs to 5.3.1 with preserved OFL-1.1 scope and verified exact-tarball evidence; generate the packed consumer SBOM and verify both actual PURLs/licences and the license-policy gate.

## 3. Verify existing security gates

- [x] 3.1 Run the audit gate, security gate fixtures, source conformance tests, full repository verification, product citations, and OpenSpec validation; validate the hosted CodeQL SARIF and remove only its obsolete exact exception while preserving the High threshold.
