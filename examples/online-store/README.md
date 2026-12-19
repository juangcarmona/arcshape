# Online store architecture example

A fictional, bounded shop for exercising the ArcShape reader with real responsibilities and failure cases. Browse catalog → record an order pending payment → publish an event → request a notification. Payment, stock allocation and shipping are outside scope. No deployment or performance result is claimed.

The canonical input is [architecture Markdown](docs/architecture/README.md). Four purpose-led UML Component views reuse the same services, stores and contracts; the semantic map also exposes participants, runtime, a proposed ADR, quality and risk. Existing notation is used without a second model or another renderer.

Build from the repository root:

```sh
node packages/cli/src/bin/arcshape.mjs site build --docs examples/online-store/docs/architecture --format interactive --status current --status proposed --diagram-engine uml --out /tmp/arcshape-online-store
```

Open the generated reader with a local static server. The example remains independent of ProductShape.
