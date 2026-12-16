<!-- pdac-scope: cited -->

# Proposal

## Why

Architecture references must remain readable and attributable when the same repository knowledge is read as Markdown, in generated sites or through existing Obsidian/Confluence connections. An external projection must not hide drift or become a competing editable definition.

<!-- pdac:cite id="FR-EXTERNAL-DOCS-INTEGRATIONS" digest="sha256:f929081da500e66834eb9a2e1dd6c4ef16dd6a066168d275b49cee6989c37616" -->
<!-- pdac:cite id="UC-SYNC-ARCHITECTURE-DOCS" digest="sha256:eea2764fd67e5e75df376230b55b8ae83eb194be5cea3056b2a0905f31872b9e" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

## What Changes

- Route existing external adapters through the shared allowed publication/source-unit selection, retaining configured roots/exclusions and default-current lifecycle without exporting caches, private consumers or unselected proposals.
- Preserve readable reference labels, canonical identity/source and actual as-of citation observations, or an explicit unsupported/unverified limitation when a target strips markers or cannot represent interaction/navigation.
- Keep repository Markdown, ADR filenames/history, native/Mermaid sources, local destination-edit conflict handling and opt-in sync behavior. Exercise local fixture vaults and mocked Confluence only; no real workspace publication is part of this delivery.
- Audit legacy includes and source-to-page mapping so explicit supplementary documentation remains supported through reviewed scope rules rather than an independent recursive bypass.

<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-ARCHITECTURE-UPGRADE" digest="sha256:8ff5c4d3e4b5392da22870524251eee992b9cd220e046c7c936577d916f8501e" -->

## Capabilities

### New Capabilities

- `architecture-export-provenance`: Scope-preserving external projections, readable reference provenance and explicit target limitations across Markdown, Obsidian and Confluence.

### Modified Capabilities

None. Existing diagram, graph, citation and publication contracts stay with their producers; this change adds adapter behavior and fixture parity without creating another editable store.

## Impact

Owns #141 (A13) under epic #129 R3. Expected implementation areas are bin/sync.mjs, bin/confluence.mjs, bin/confluence-pages.mjs, shared publication/source-unit projection helpers and focused compatibility fixtures/documentation. Current source inspection found a separate Obsidian walker and separate Confluence include walker; base Confluence pages already use the shared reader. A local component-only Marked → DOMPurify probe confirms that citation comments are stripped while a readable link remains, so unchanged sanitization alone cannot preserve verifiable pins.

## Product authority and analysis

Implements accepted CHG-ARCHITECTURE-ARTIFACTS merged in #144 at c987797b1973194f4fce3f5abd6668d7e636e7a8. The whole 55-artifact model was read during epic analysis; public inspect/impact and full texts were checked for every artifact cited here. Actor, architecture bounded-context and documentation-term neighbors were reviewed and left unchanged. This work preserves product authority and standalone operation rather than copying approved product bodies. No product-definition drift or model edits are proposed.

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Named inputs and readiness

#131 examples3ff8fc7ffb2ab531b5c553f5b7e0ee2bd00f9050 and extended F-COREf5f698b52041e4ac528852633896b733aaf8e601 are admitted. Actual #134 report/create/verify/CLI API6dd89e726939efda2ca64f07debbca608b6c6d63 is Sol-reviewed and admitted; #139 publication-unit/routes API remains pending; #139's reviewed plan67877fe0ecf86126ca4fd1860d5dc0be3b091669 is not runtime admission. Record their exact actual producer contracts before implementation. #135 optional product mapping and #138 upgrade result/mapping observations are completion inputs; #138's currently reviewed initial operations only change configuration and do not move authored files. Source admission permits isolated candidate integration, not stable eligibility or release-line merge.
