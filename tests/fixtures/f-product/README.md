# F-PRODUCT provider qualification fixture

`tests/product-citations.test.mjs` builds this integration in a disposable repository. It copies the current ProductShape baseline beneath `custom/product`, configures `.product/config.yaml` to use that non-default root, and configures `.arcshape/config.yaml` to permit provider calls. It adds a valid draft Product Change that replaces `FR-ARC42-DOCUMENTATION` and adds `FR-PROVIDER-DRAFT-ONLY`. The public `change validate` command confirms that overlay is valid; `inspect`, `context`, and citation verification must continue to expose the baseline only.

The correspondence exercise is synthetic and manually authored for the fixture. The public `inspect` and `cite` operations emit citations for these selected product sources:

| Local architecture identity | Product source                    | Local meaning retained          |
| --------------------------- | --------------------------------- | ------------------------------- |
| `CTX-PRODUCT-BOUNDARY`      | `TERM-ARCHITECTURE-DOCUMENTATION` | Context identity and navigation |
| `CON-PROVIDER-PERMISSION`   | `CON-STANDALONE-ARCHITECTURE`     | Provider permission boundary    |
| `SH-PROVIDER-ADAPTER`       | `FR-PRODUCT-DEFINITION-LINKS`     | Adapter allocation              |
| `PART-PRODUCT-PROVIDER`     | `ACT-REPOSITORY-MAINTAINER`       | External participant boundary   |
| `QA-BOUNDED-PROVIDER-READ`  | `QR-ARCHITECTURE-QUERY-LATENCY`   | Bounded local quality scenario  |

`BLK-PROVIDER-ADAPTER` remains a separate architecture allocation. The test checks that existing section navigation survives, citations verify through the public CLI, and references remain in the architecture consumer when the optional provider is absent. This fixture does not assert that a real maintainer approved the correspondence or that lifecycle values establish approval.

The provider inventory regression includes hidden and ignored files, directories, symlinks, and file bytes before and after each supported public read. It never invokes ProductShape `graph`.
