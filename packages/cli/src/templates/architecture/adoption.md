# Incremental extraction and merge

Keep the existing narrative as the source of truth while extracting one useful artifact at a time. For a legacy document, first identify the interface and its owner, preserve all surrounding authored prose byte-for-byte, and link to the new artifact rather than rewriting the section. Record evidence and uncertainty; do not infer missing contracts.

Merge extracted artifacts only when they share one responsibility, ownership, review lifecycle, and context-selection need. Keep separate artifacts when identity, review, reuse, or selective loading differs. Keep ADRs in section 09. An existing README remains section navigation; a typed architecture artifact has its own identity and format. The existing reader's support for typed supporting-file metadata is not implied by this guidance.

The `F-LEGACY` fixture exercise copies a narrative, adds one interface and owner, and checks that every other original narrative byte and ADR location is preserved.
