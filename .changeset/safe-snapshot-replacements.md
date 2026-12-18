---
"@arcshape/cli": patch
---

Replace owned snapshot files through a same-directory temporary file and atomic rename so a failed write preserves the previous snapshot.
