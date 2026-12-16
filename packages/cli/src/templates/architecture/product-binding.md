# Product binding slot and review

Use this section when a local architecture context has meaning that may already be defined by an accepted product artifact. Keep the local definition complete while standalone. Before binding, a reviewer checks the definitions, scope, and authority directly; matching names do not prove equivalence. Record the chosen product artifact and decision evidence in the change review.

| Slot | Value to record |
| --- | --- |
| Product artifact ID | `<reviewed ID or none>` |
| Semantic correspondence | `<reviewed rationale>` |
| Reviewer and date | `<review evidence>` |
| Result | `<retain local context or bind>` |

This document slot is explanatory. It does not assert executable ProductShape provider resolution, native citation validity, or integrated single-authority acceptance. Those checks are owned by #135 and remain pending until its public contract is accepted and exercised. The standalone F-CORE local context is complete without this binding.

## F-PRODUCT semantic review exercise

Candidate local context: “ArcShape architecture workflows remain available when ProductShape is absent.” Compare that meaning with the accepted product constraint `CON-STANDALONE-ARCHITECTURE`, reading its content and consequences rather than matching its title or identifier. For this instructional exercise, the meanings correspond: the product constraint owns standalone availability; architecture keeps only the implementation and operational detail it owns. The bound representation therefore carries a product reference and no second editable copy of that product meaning. A maintainer records the actual review in their change; this example does not claim that a human approval or provider check occurred.

The provider, native citation payload, resolution result, and executable acceptance remain unspecified here and owned by #135. The exercise demonstrates the authority boundary without claiming that the current reader or CLI supports it.
