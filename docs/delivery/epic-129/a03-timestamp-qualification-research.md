---
title: Conditional timestamp freshness research
status: analysis-only
issue: 132
---

# Conditional timestamp freshness research

No timestamp hash-reuse profile is enabled or admitted by this note. The approved cache-v2 plan preserves actual-byte inventories and all path guards. The accepted product permits a separately qualified stat/ctime profile with explicit filesystem, precision and threat limits plus an actual-byte fallback; this research investigates that possibility without claiming the query latency gate is met.

## Primary evidence

Git documents that apparently unchanged stat metadata can hide same-size edits within timestamp resolution. Its racy-Git handling falls back to actual content for timestamp windows that cannot distinguish edits. This supports an explicit ambiguous-window fallback, not universal stat-cache correctness. [Git racy-git documentation](https://git-scm.com/docs/racy-git.html)

Linux multigrain timestamps were introduced to make a later change visible after ctime/mtime has been queried on an opted-in filesystem. Older coarse timestamps can collide within a jiffy. The mechanism has filesystem and clock constraints; a finite local probe cannot establish every future mutation behavior. [Kernel 6.17 multigrain timestamps](https://cdn.kernel.org/doc/html/v6.17/filesystems/multigrain-ts.html)

Linux v7.0 ext4 declares FS_MGTIME. Its superblock setup nevertheless selects one-second time granularity when the inode size cannot carry the extra timestamp fields, rather than the one-nanosecond granularity available with larger inodes. Filesystem type alone therefore does not qualify every inode or effective timestamp resolution. [Linux v7.0 ext4 super.c](https://raw.githubusercontent.com/torvalds/linux/v7.0/fs/ext4/super.c) [Ext4 inode timestamp format](https://docs.kernel.org/filesystems/ext4/inodes.html)

## Candidate inference, not an approved design

A possible future profile would bind platform/kernel, filesystem and mount identity, device/inode/mode/size, nanosecond ctime/mtime observations, boot/clock assumptions and an explicitly defined non-hostile-kernel/offline-mutation threat boundary. Ambiguous timestamp windows, unsupported filesystems, unqualified inodes and observed mount/root/clock changes must use actual bytes. Selected returned sources and reviewed evidence still require strict descriptor-safe actual-byte checks. Read-only queries must never create a calibration file; any explicit calibration belongs to an owned index-build operation and is evidence with stated limits rather than a proof of universal safety.

This does not solve path traversal cost or cache decode cost. A new profile must preserve the admitted containment and alias semantics, explain any changed race window, qualify the actual filesystems/platforms and demonstrate the exact full S/L workload. Ancestor-check coalescing remains excluded from the current approved cache slice. No implementation, hash reuse, supported-platform claim or performance qualification follows from this research.
