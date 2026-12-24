# @arcshape/cli

## 0.5.0

### Minor Changes

- 873f1b1: Export the versioned architecture artifact registry, Markdown parsing and validation helpers, plus artifact and project configuration schemas. Add the optional `.arcshape/config.yaml` contract and typed relationship rules for downstream ArcShape consumers.
- 4704219: Add bounded architecture impact analysis and an explicit ProductShape metadata adapter for current-state observations.
- ccc9487: Add the guarded architecture upgrade workflow, native validation and citation tools, bounded architecture queries, reader Explorer, and safe Markdown export. Start with the packaged adoption guide; review migration plans and preserve authored content, citation pins, product authority and local edits. Package and agent-capability updates remain separate operations.
- 8bfae1a: Navigate explicitly authored C4 context, container and component views from arc42 diagrams, with stable scope identity, ancestor links and separate runtime/deployment perspectives. Add optional validated view profiles and run the real walkthrough in Chromium and Firefox assurance checks.
- 948aaf2: Package nineteen focused architecture artifact templates, compact task-based guidance routing, and a complete standalone example with incremental adoption guidance.
- 517bb09: Add read-only native architecture citation creation and verification with stable identity resolution, whole-file drift reports, and a public parser/verifier API.
- c097c42: Add a public, opt-in ProductShape provider adapter with bounded metadata, context, and citation reads.
- d2a32e2: Require Node.js 24 or newer. Node.js 22 is deprecated and no longer tested; `engines.node` now declares `>=24.0.0`, so installs on Node.js 22 will warn or fail depending on the `engine-strict` setting.
- 584543c: Add explicit section coverage profiles, a shared scoped architecture graph API, metadata index commands and guarded virtual proposals while preserving legacy narrative documentation.
- 90edbf1: Expose the versioned architecture content digest helper for citation tooling.
- 3d9a784: Add optional typed evidence references with exact raw-byte SHA-256 support, schema validation and public package exports.

### Patch Changes

- b0ef52d: Keep section overview summaries readable and preserve keyboard adjacency during scroll-only pointer transitions.
- 045c010: Avoid eager whole-graph relation-count maps for bounded graph, context, and impact results.
- b30a740: Harden file publication against file and recovery-directory substitution, and update vulnerable runtime dependency resolutions.
- ead1877: Add Overview, Focus and Columns presentations to published authored views, with containment and connection perspectives over the same declared members.
- 9dd06b4: Clarify compact map captions and explain how locators differ from relationships.
- 6371042: Keep small selected Explorer neighborhoods visible and place relationship captions away from nodes.
- 73bd3f1: Preserve exact Windows file identities when checking architecture sources for replacement during reads.
- 4f05d8c: Reduce standalone index construction overhead while retaining content and path
  verification. Document the focused discovery, decision-context, impact and
  proposal-validation route, with optional ProductShape citation checks.
  Keep combined proposal and ProductShape citation reports serializable as JSON.
- cb9a914: Connect explicitly bound native diagram figures to canonical architecture knowledge and their authored-view Explorer scope, preserving the originating diagram and selection on return.
- 216e3fa: Navigate the Architecture Explorer with pan, zoom and fit controls while keeping artifact selection and source details available.
- 9db23bd: Update `parse5` to 8.1.1, which fixes a denial of service in HTML parsing, and refresh transitive dependencies to clear the high-severity `es-toolkit` advisory.
- cba45d1: Keep the selected architecture-map artifact visibly distinct from transient hover and keyboard previews.
- 869ea35: Reuse publication indexes and the current filtered graph view while rendering the architecture Explorer.
- d441ec6: Store each self-contained snapshot publication body once in its no-script
  fallback and load selected bodies from validated local ranges. Reveal clipped selected
  and keyboard-focused graph nodes through desktop scroll containers.
- 41a21ea: Make Explorer titles readable across multiple lines and route compact-neighborhood relationships around unrelated cards when a clear detour is available.
- 06d3c39: Replace owned snapshot files through a same-directory temporary file and atomic rename so a failed write preserves the previous snapshot.
- 7049210: Avoid clearing the Architecture Explorer's adjacency preview when moving directly between graph nodes with the pointer or keyboard.
- b149b20: Add an immutable, bounded in-process architecture metadata snapshot lookup API.
- 8e712b2: Use repository-aware source URLs for architecture artifact details when the reader is built from a supported GitHub checkout.

## 0.4.0

### Minor Changes

- 3cf354a: Add portable lossless PNG previews to native diagram bundles. New authoring guidance uses PNG in Markdown while preserving canonical Archify JSON, vector SVG, fenced Mermaid Markdown and native interactive HTML. PNG generation reuses the packaged browser, bounds raster dimensions and verifies source/content provenance without requiring identical pixels across platforms. Existing SVG-only bundles remain supported and are never migrated implicitly.

  To update existing diagrams, refresh ArcShape and its managed instructions with `arcshape agents update`, then give your assistant this prompt:

  ```text
  Use the updated ArcShape diagram guidance. Migrate the selected native diagram bundles to portable PNG images in Markdown, preserving each canonical JSON, vector SVG, fenced Mermaid Markdown companion and the adjacent arcshape-diagram-source comment. Keep other Mermaid and legacy diagrams unchanged. Run arcshape site diagrams and arcshape site diagrams --check; build interactive and self-contained HTML and verify the native presentation is retained. Inspect labels, light-background PNG readability, dimensions and file sizes; show me screenshots and the diff before committing. Do not overwrite edited assets or claim live Azure DevOps validation without testing my target.
  ```

  See the [bundle guide](https://github.com/juangcarmona/arcshape/blob/main/docs/diagrams.md) for compatibility and raster limits.

## 0.3.0

### Minor Changes

- b0e1ddf: Make native diagram bundles the default authoring workflow: canonical JSON with generated SVG and fenced Mermaid Markdown alternatives. Markdown displays SVG and interactive publication displays native widgets. Add coordinated generation, freshness/provenance checks and overwrite protection, while retaining existing Mermaid and native document compatibility.

  **Upgrading existing diagrams (opt-in)**

  Update `@arcshape/cli` using your project's package manager, then run `arcshape agents update` to refresh the installed AI guidance. Existing Mermaid and native diagrams remain supported; updating the package does not migrate authored documentation automatically.

  Give your coding assistant this prompt:

  ```text
  Use this project's updated ArcShape instructions to migrate its architecture diagrams to native bundles. First inventory the diagrams and review their meaning against the implementation. For each faithfully representable diagram, create a diagrams/ directory in its owning documentation section with <name>.archify.json as the editable source, <name>.svg as the generated preview, and <name>.md containing a fenced mermaid alternative. Show the SVG in the main Markdown page and add the adjacent arcshape-diagram-source comment so the interactive reader displays the native widget. Preserve labels, relationships, notes and the documentation's language. Keep original Mermaid diagrams whenever conversion would lose meaning, and report those exceptions. Do not overwrite hand-edited assets. Run arcshape site diagrams, arcshape site diagrams --check, and build both interactive and self-contained HTML. Review the SVG, Mermaid alternative and interactive rendering; show me screenshots and the diff before committing. Do not merge or publish without approval.
  ```

  See [the diagram bundle guide](https://github.com/juangcarmona/arcshape/blob/main/docs/diagrams.md) for file references, compatibility and export limits.

## 0.2.0

### Minor Changes

- 1289709: Add native diagram fences, compact interactive publication and dedicated diagram pages while preserving Mermaid and self-contained snapshots. Ship evidence-grounded authoring and opt-in migration guidance for the supported diagram families.

## 0.1.6

### Patch Changes

- 2bb75cc: Update Puppeteer to remove vulnerable transitive browser dependencies.

## 0.1.5

### Patch Changes

- f6f2262: Widen generated architecture reader content and link the engineering portal brand to the public ArcShape site.

## 0.1.4

### Patch Changes

- 88bc0e8: Render nested supporting architecture documents as collapsible reader navigation with contextual breadcrumbs.

## 0.1.3

### Patch Changes

- 67d8f35: Support canonical one-directory-per-arc42-section architecture documentation, including discoverable supporting Markdown, validation diagnostics, generated reader routes, and the section 09 ADR collection. Consolidate ArcShape's ADR workflow into `arc-adr` and package the canonical skills for dogfooding while preserving legacy flat-layout compatibility.
