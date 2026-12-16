# F-PRODUCT provider qualification fixture

`tests/product-citations.test.mjs` builds this integration in a disposable repository. It copies the current ProductShape baseline beneath `custom/product`, configures `.product/config.yaml` to use that non-default root, and configures `.arcshape/config.yaml` to permit provider calls. It adds a valid draft Product Change that replaces `FR-ARC42-DOCUMENTATION` and adds `FR-PROVIDER-DRAFT-ONLY`. The public `change validate` command confirms that overlay is valid; `inspect`, `context`, and citation verification must continue to expose the baseline only.

The correspondence exercise creates five valid, typed ArcShape artifacts with distinct architecture identities, sections and locally authored body text. The public `inspect` and `cite` operations emit citations for these selected product sources:

| Local architecture identity | Type               | Section | Product source                    |
| --------------------------- | ------------------ | ------- | --------------------------------- |
| `CTX-PRODUCT-BOUNDARY`      | context-definition | 03      | `TERM-ARCHITECTURE-DOCUMENTATION` |
| `CON-PROVIDER-PERMISSION`   | constraint         | 02      | `CON-STANDALONE-ARCHITECTURE`     |
| `SH-PROVIDER-ADAPTER`       | stakeholder        | 05      | `FR-PRODUCT-DEFINITION-LINKS`     |
| `PART-PRODUCT-PROVIDER`     | participant        | 03      | `ACT-REPOSITORY-MAINTAINER`       |
| `QA-BOUNDED-PROVIDER-READ`  | quality-scenario   | 10      | `QR-ARCHITECTURE-QUERY-LATENCY`   |

`BLK-PROVIDER-ADAPTER` remains a separate architecture allocation. The test checks that the shared graph recognizes all five artifact types, each citation verifies through the public CLI, existing navigation survives, and native IDs/bodies remain when the optional provider is absent. The correspondence is predefined synthetic fixture data, not evidence that a real adopter reviewed or approved it. Product bodies are not copied into architecture artifacts, and lifecycle values do not establish product approval.

The provider inventory regression includes hidden and ignored files, directories, symlinks, and file bytes before and after each supported public read. It never invokes ProductShape `graph`.
