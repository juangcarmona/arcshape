---
name: arc-c4
description: Create or revise evidence-grounded C4 architecture views in ArcShape's native JSON or explicitly authored Mermaid formats.
---

# C4 diagram workflow

1. Inspect relevant docs, runtime configuration, deployment, interfaces and tests. Ask the maintainer about external actors, boundaries or intent evidence cannot establish. Choose the smallest useful C4 level: context, container, component or code.
2. The current default is an Archify JSON source in the owning section's `diagrams/` directory. JSON is source authority; generate SVG, PNG and a faithful fenced Mermaid companion with `arcshape site diagrams`. Markdown uses PNG; interactive publication uses the native viewer. Follow [`references/diagrams/README.md`](../arc-architecture/references/diagrams/README.md) for families, source pairing and output limits.
3. Keep an explicit Mermaid choice and supported Mermaid documents. Preserve their meaning; do not silently migrate or replace them. Mermaid companions for native JSON are derived alternatives, not authority. If a family cannot be represented faithfully, report the limitation rather than fabricate equivalence.
4. Ground nodes and relationships in evidence. Label inference and unknowns. Keep names and edge labels concise. Preserve correct authored content, leave unrelated authored content unchanged, and propose focused changes; never imply planned components exist.
5. Run `arcshape site diagrams --check`, build the reader (`arcshape site build`), and inspect generated output. For native diagrams inspect interactive output as well. Report render errors and unresolved assumptions. A successful render does not prove architectural claims.
