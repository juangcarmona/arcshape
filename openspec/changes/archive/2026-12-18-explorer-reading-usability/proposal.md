<!-- pdac-scope: cited -->

# Proposal

## Why

The owner tried the real port 8865 preview and could not confidently tell what the section/count tiles meant, what actions were available, or why the map moved after selection. The unselected details rail and verbose filters consume workspace before there is anything useful to inspect. This is direct owner feedback on an existing implementation, not a usability study or acceptance of the C4 candidate.

ProductShape's existing Product Explorer offers a useful comparison: named grouped navigation, bounded visual relations and secondary information revealed on demand. Reuse those interaction principles while retaining ArcShape's required pan/zoom, arc42 entry and declared architecture semantics.

## What Changes

- Give section filters readable names, explained artifact counts and visible filtering intent.
- Keep an inspected neighborhood and its node positions stable when selecting visible members; changing the neighborhood is an explicit action.
- Preserve camera and scroll when inspecting an already visible entity; retain explicit fit/recenter controls and C4 scope transitions.
- Use space for the map before selection and for simultaneous navigation, map and details after selection.
- Put advanced filters and technical provenance behind accessible disclosures while keeping source, declared levels and related perspectives discoverable.
- Show a short task-specific instruction instead of relying on hover or unexplained numbers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `architecture-publication`: understandable section filters, stable inspection and detail-on-demand in the existing offline workspace.

## Impact

Owns a bounded #140 usability correction, with #139 routing, #175 entry/return, #176 C4 navigation and #142 evidence. It follows the implemented C4 source 8bfae1a on the same focused branch and changes no canonical graph, diagram source, dependency or product baseline. Existing arc42 sections remain the entry. No package version, tag or release is authorized.

Product authority remains accepted CHG-ARCHITECTURE-ARTIFACTS. The unchanged 55-artifact model was reread and each of the ten direct authorities below was inspected and structurally impact-expanded before writing this proposal. Improving readability, persistent selection and detailed inspection specializes the already accepted Explorer/reader requirements. No product-definition drift or new authoring behavior is introduced.

<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-EXPLORER" digest="sha256:417acf95aeeb1488a058b58bf1ea7c898f0871e880aaba10f3f5b969deac092a" -->
<!-- pdac:cite id="FR-INTERACTIVE-DIAGRAMS" digest="sha256:c3b23d66ee088a457d58ae8bd22645d99e0f0618ff30fa242bd7ddf700a1f7c7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-ARTIFACT" digest="sha256:aa0c86aad3347b5e612f458f0c6a9454c0dd9332c573edc86d7fb2b7ad7088a2" -->
<!-- pdac:cite id="UC-EXPLORE-ARCHITECTURE" digest="sha256:2a0962c46c93fa18a607690cdcd44577cc9733390524e063d8de668278f41e03" -->

Neighbours checked and left unchanged: UC-CREATE-C4-DIAGRAMS, UC-READ-ARCHITECTURE, UC-PUBLISH-ARCHITECTURE-VIEW and TERM-ARCHITECTURE-VIEW retain their goals; BR-PRODUCT-DEFINITION-AUTHORITY still owns product intent. Artifact/graph/query/citation/upgrade contracts and remaining latency qualification are unaffected. Owner acceptance remains pending after new captures.
