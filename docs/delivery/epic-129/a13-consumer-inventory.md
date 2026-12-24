# A13 consumer inspection — preparatory evidence

Repository `juangcarmona/arcshape`, ID `1421716074`; inspected combined candidate `f9a5cff317e43de60a34740d031a0315bf5f00dd`. This is a source inventory and a local component probe, not completed #141 acceptance or a real workspace publication. #134 and #139 runtime admissions still gate implementation; #135/#138 are integrated completion inputs.

| Executable consumer | Observed selection and transformation | Required owner follow-up |
| --- | --- | --- |
| `bin/site.mjs` → `arc42-site/generate.mjs` | Existing snapshot/folder generation calls scoped `loadDocs`; enumerates section/supporting narrative | #139 shared publication unit map/routes; #141 cross-reader parity |
| `arc42-site/loadDocs.mjs` | Architecture-role inventory and exclusions; current lifecycle by default; flat/directory section contract; typed unsupported layouts diagnosed | #136 explicit section profile integration; #139 complete allowed-unit projection |
| `arc42-site/shell.mjs` | Existing section/supporting navigation and content data | #139 one body-unit map and qualified routes; #140 Explorer |
| `arc42-site/native-previews.mjs`, `bundle-format.mjs`, `validate-diagrams.mjs` | Existing native bundle/Mermaid source handling; reader-backed diagram references | Preserve native/Mermaid filenames, source provenance and supported previews; no new diagram format |
| `bin/validate.mjs` | Existing loader and link/citation checks over section/supporting docs | #136 one shared graph/citation/profile policy, independent coverage |
| `bin/confluence.mjs` | Shared loader; Markdown rendered then DOMPurify sanitization in single-page mode | #141 use allowed publication units and readable provenance when comments are stripped |
| `bin/confluence-pages.mjs` | Shared loader for base pages; separate `loadIncludedPages`/recursive include walker; source-to-page mapping | #141 share scope/exclusions/lifecycle with publication, preserve opt-in include intent with explicit coverage, safe mapping and local conflicts |
| `bin/sync.mjs` Obsidian branch | Own `collectMarkdown` recursion and raw byte copying; manifest protects local edits; no shared lifecycle/exclusion interpretation | #141 consume allowed source/unit selection, retain authored marker bytes and source authority, preserve conflict/orphan behavior |
| Packaged `capabilities/skills/arc-adr/references/template.md` | Canonical ArcShape ADR template under section 09; authoring instruction rather than a second executable graph | #76/#131 guidance retains filenames/history and cites shared commands; no retired toolkit instructions |

## Component-only citation stripping probe

Actual locked Marked → DOMPurify pipeline at this revision was run locally with a readable native citation link and canonical-shaped comment. The comment survives Markdown rendering and is absent after sanitization; the readable link remains. This proves comment loss in the shared sanitization component, not complete Confluence behavior or a round-trip guarantee. #141 must preserve explicit identity/source/drift information through supported visible output or report the limitation; it cannot label a stripped marker as verifiable/current.

No network, credential lookup, real vault writes or external workspace publication was used. Full fixture commands must still exercise current/stale/unavailable native/product states, ordinary Markdown, snapshot/folder outputs, Obsidian local fixtures and mocked Confluence, including source bytes and canonical diagram/ADR links.

## Boundaries for implementation

- Default projections use the configured shared inventory/exclusions and architecture publication roles, excluding private consumers, caches and unselected proposals.
- Existing explicit include behavior needs an exact reviewed mapping through the shared selector; do not silently use the old recursive walker as a way around exclusions, or silently remove legitimate explicit include functionality.
- Native/PDaC pins and current/proposed/historical distinctions remain source observations; signatures are drift evidence, never architecture/product approval.
- Exported references identify repository truth; no copied editable product definitions or authored inverse backlinks are introduced.
- Current #138 planned deterministic configuration operations do not move files. Exercise identity/navigation preservation and explicit localized/out-of-09 conflicts, without inventing a migration mapping engine.
