# Design

<!-- pdac-scope: cited -->

## Context

The audit and license checks already fail closed and the generated-output contract already protects authored data. The failures come from an lstat-to-open identity assumption in `atomic-output.mjs`, three vulnerable runtime dependency resolutions, and two exact font license exceptions pinned to older package versions.

The hosted CodeQL SARIF for the repaired source contains no findings. Its only remaining gate failure was the expired exception for the now-absent `js/file-system-race` result; remove that exact stale exception and preserve the existing High threshold.

<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:8ef95cb49549967275a46362840b5e8b272696b14cabb7c80a321e5b7719ffff" -->

## Goals / Non-Goals

**Goals:** Bind captured file identity to the opened descriptor; bind directory durability sync to a verified directory descriptor; resolve vulnerable packages in the locked tree and consumer install; keep the exact-package license policy aligned with the actual packed SBOM.

**Non-Goals:** Change audit severities, suppress CodeQL alerts, widen the global license allowlist, alter product behavior, or change the accepted license scope or rationale.

## Decisions

- Open regular files with the existing no-follow and nonblocking flags, then derive device/inode from `fstat` on that descriptor. Continue to verify descriptor and no-follow path identity before and after content inspection; close the descriptor on every failure. This removes the pre-open stat as the source of trusted identity while preserving fail-closed handling for symlinks, non-files, replacement during capture, and unsupported identity.
- Open the recovery directory with `O_DIRECTORY` and `O_NOFOLLOW` where the platform supports them, derive its identity from `fstat`, and compare no-follow path metadata with the retained descriptor before record creation and directory sync. Fsync the retained descriptor, then close it, so durability applies to the directory whose identity was checked. Keep record creation exclusive and verify the record through its file descriptor as before. Windows continues to skip directory fsync, while file capture continues to reject a path that does not name the opened regular file.
- Add root overrides for the affected transitive `cross-spawn` and `ws` packages; update the CLI's direct DOMPurify dependency and its root override together. Regenerate the lock through npm so local and consumer installs resolve the same fixed versions.
- Update only the two stale font PURLs to version 5.3.1. Preserve their current SPDX allowance, owner, rationale, and expiry while pointing evidence at the exact registry tarballs verified to contain OFL-1.1 text. Qualify against the SBOM generated from the packed CLI consumer install.

## Risks / Trade-offs

- Descriptor and path checks cannot make path-based file creation equivalent to `openat`; persistent directory substitution must be detected and fail the publication. The retained descriptor ensures the directory fsync is anchored to the verified object.
- A dependency override affects every matching package in the root tree. Keep each override on the named vulnerable package, inspect the resulting audit paths, and verify packed consumer compatibility.
- The font packages are runtime transitive dependencies. Exact exceptions remain necessary because OFL-1.1 is intentionally outside the global permissive-license allowlist.

## Migration Plan

Update source and manifests, regenerate the root lockfile, run regression tests and repository verification, then generate the actual packed-consumer SBOM and apply the existing license gate. Revert the focused commit to roll back if any check exposes a compatibility regression; no data migration is involved.
