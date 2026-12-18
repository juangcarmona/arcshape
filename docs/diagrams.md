# Diagram bundles

The default is a native bundle in the owning section's `diagrams/` directory:

```text
context.archify.json  # canonical editable source
context.svg           # generated vector image
context.png           # portable Markdown image
context.md            # generated fenced Mermaid alternative
```

Markdown displays the PNG. The interactive ArcShape reader resolves the adjacent native-source comment and displays one compact native widget with full-page access. Self-contained HTML embeds the native static SVG. The JSON is the source of truth; edit it and regenerate its companions rather than maintaining independent sources.

```markdown
![System context](./diagrams/context.png)
<!-- arcshape-diagram-source: ./diagrams/context.archify.json -->
```

```sh
arcshape site diagrams
arcshape site diagrams --check
arcshape site build --format interactive --out docs/architecture-interactive
arcshape site build --out docs/architecture-site/index.html
```

`site previews` remains a compatibility alias. Generation validates native input and Mermaid syntax, then writes SVG and standard Markdown companions with source/content hashes. Checks detect missing, modified or stale assets. Generation refuses authored or modified files; ordinary site builds only verify and never regenerate them. All references remain inside the real documentation root; symlink targets and ambiguous associations are rejected. Generated companion-only Markdown does not create duplicate reader pages. Ordinary authored supporting Markdown still does.

## Portable PNG previews

Generation rasterizes the sanitized SVG in a network-blocked browser with light theme and an opaque white background. PNG is lossless, normally at twice the logical dimensions, capped at 8192 pixels per axis and 16 million pixels total; files above 16 MiB are rejected. Large diagrams may therefore use a lower scale. Vector SVG remains available for unrestricted zoom. Compression and size depend on diagram content; do not assume a universal byte budget.

PNG embeds standard text metadata recording source, vector and content hashes. Checks validate chunk integrity and provenance rather than comparing newly rasterized pixels: platform-specific fonts do not invalidate an otherwise intact PNG. Authored, edited or malformed PNG output is not overwritten. A site build checks the PNG when selected or present, and does not rasterize or rewrite it.

### Upgrade existing diagrams

Existing SVG-backed bundles remain valid without PNG. To migrate selected bundles, change only the intended Markdown image extension from `.svg` to `.png`, keeping the adjacent JSON source comment, then run `arcshape site diagrams` and `arcshape site diagrams --check`. Review both generated representations before committing. Package/skill updates and site builds never change these references automatically. PNG helps readers without SVG support; this is not a claim that every Azure DevOps surface has been tested.

## Mermaid alternatives

A companion is a normal `.md` file containing only one fenced `mermaid` block. Its generated provenance is a Mermaid comment inside that block. Ordered native sequences export as sequence diagrams with notes and solid/dashed messages. Other supported native families export as semantic flowcharts: they retain labeled elements, relationships, boundaries, attributes, cardinalities, states, timing and explanatory notes. This is a portable semantic view, not a promise of identical layout or native effects. Unsupported semantics fail export explicitly; successful syntax parsing alone does not establish semantic equivalence. Review both representations when changing a diagram.

The ten gallery families and the context, container, initialization, reader-build and deployment diagrams each have all three files. The initialization activity view preserves the loop and three exclusive per-file outcomes.

## Existing Mermaid and native sources

Existing Mermaid fences and legacy native fences remain supported. Compatible top-level Mermaid flowcharts and simple sequences still derive native publication input in memory; unsupported constructs stay complete Mermaid. `--diagram-engine mermaid` opts out of that conversion (the earlier `--archify-deep-dives off` is retained as an alias). Package/skill updates and builds never migrate sources automatically. Mermaid-only documents can remain canonical when native conversion cannot preserve their meaning.

The existing conversion subset includes normal/dashed/thick directed relationships, plain rectangle/rounded/decision nodes, cycles, five directions and representable boundaries. Simple sequence conversion covers plain participants and solid/dashed filled-arrow messages, not fragments, notes, activations, creation/destruction or special arrows. The native renderer has broader coverage than this import adapter. Do not infer import/export parity from a family name.

## Publication and safety

Folder output packages the isolated runtime locally, with no backend, runtime CDN or LLM. The diagram fills the article width in a 260–560px viewport; wheel scrolling stays with the document, while deliberate zoom/pan and keyboard selection remain available. Full-page links retain selection and theme. Dedicated artifacts include SVG, native JSON and the available Mermaid Markdown companion.

Generated output ownership prevents overwriting unrelated or modified exports. Native input cannot provide privileged output paths, resource URLs or repository access. Runtime storage/parent access is sandboxed and generated SVG is sanitized. Native diagrams do not add a viewer or automatic image-upload support to Confluence/Obsidian; configured external publication must retain a readable representation before a migration is accepted.

## Formal Component view preview

The section-05 pilot is a knowledge view over existing typed Markdown. It does
not require a second diagram source: `VIEW-CLI-COMPONENTS` declares its purpose,
scope, members and optional `notation` roles. Names, interface ownership,
implementation and connection endpoints come from the canonical records. The
current subset draws components, provided interfaces and explicit usage
connections. Unsupported roles or inconsistent facts fail validation rather
than becoming guessed shapes. A C4 level describes abstraction; it does not
supply a UML element type.

A standalone HTML comment places that view alongside the section's prose:

```markdown
<!-- arcshape-view: VIEW-CLI-COMPONENTS -->
```

```sh
arcshape site build --format interactive --diagram-engine uml --out .arcshape/preview
```

This explicit preview mode builds formal SVG with pinned build-time ELK layout.
Selecting a glyph or connection opens its canonical knowledge; **Read definition**
loads only that selected source body. **Read document** and **Open in scoped
Explorer** retain a return to the diagram. Zoom, pan and focused reading change
the camera, never the canonical scope or C4 level. Touch scrolls the document
until explicit zoom or focused reading enables panning.

Other native figures retain the exact PNG/SVG selected in Markdown, without
running the vendor viewer. The preview labels unverified provenance and reports
invalid/missing selected assets; it does not silently substitute another image.
This static bridge preserves readable output, not every legacy interactive
capability. Default native publication remains available during migration.
Mermaid remains supported; PlantUML interoperability is planned, not implemented.

The pilot is awaiting owner review before additional diagram families. Full
Archify retirement remains tracked in #179; no release or accepted product
baseline change is implied by this preview. See the [design review](delivery/epic-129/architecture-browser-design-review.md)
and the [canonical view](architecture/05-building-block-view/VIEW-CLI-COMPONENTS.md).
