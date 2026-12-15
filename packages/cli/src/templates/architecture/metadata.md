# Shared metadata guidance

Every typed artifact has one stable `id`, `type`, `title`, `summary`, `arc42-section`, and `status`. Use one focused file for one identity; use IDs across structural, runtime, and deployment views rather than copying the artifact. The catalog body for each kind lists its family fields.

Use a short summary that helps a reader decide whether to load the body. Section values use the two-digit arc42 section number. Current states are `draft`, `proposed`, `current`, `superseded`, and `retired`. Preserve evidence separately from inference and uncertainty.

Metadata requirements and field types come from the exported #130 registry and schemas; do not create a second field catalog. A local `context-definition` carries an architecture-owned `definition`. A `product-ref` is for a reviewed semantic binding, not a name match. Executable provider resolution and citation acceptance belong to #135.

Examples under `families/` contain replaceable template values. The complete examples under `examples/f-core/` contain no placeholders. Passing #130 validation proves only contract conformance; it does not qualify support-document behavior in the current reader.
