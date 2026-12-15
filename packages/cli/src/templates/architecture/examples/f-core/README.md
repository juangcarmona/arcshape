# F-CORE: reservation architecture

This synthetic standalone example has a locally owned context definition, a booking parent, a reservation child, an interface owned by the parent and explicitly implemented by the child, client connection, retry scenario, idempotency concept, proposed/current/superseded ADR examples, quality scenario, deployment, risk, and an unrelated concept.

The expected relation manifest is the independent acceptance record. Structural, runtime, and deployment view artifacts each refer to the same BLK-reservation identity. ADR-0001 remains proposed. ADR-0000 and ADR-0002 declare synthetic superseded and current fixture states, respectively; those labels are not real human approval, production decisions, deployed behavior, or runtime conformance. The original artifacts label evidence, inference, and uncertainty; the two added ADRs explicitly describe their synthetic purpose and limits.

The expected relation manifest is independently authored and lists expected identities and authored edges. Its two derived-edge examples are representative, not an exhaustive oracle. This example is validated with the #130 parser, artifact validator, and relationship validator. That does not establish current reader compatibility for typed supporting-file metadata.
