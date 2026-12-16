---
pdac-scope: cited
---

# Proposal

## Why

The existing product-citation adapter assumes `docs/product/model` and labels every exit-zero report verified, including stale citations. ArcShape needs an explicitly optional public ProductShape integration that respects its configured baseline and preserves the actual reference state without duplicating product intent.

## What Changes

- Add a versioned, bounded public provider adapter for metadata resolution, existing PDaC citation verification and explicitly requested content expansion, initially qualifying exactly `@prodshape/cli` 0.26.0.
- Preserve standalone native operations with no provider invocation, installation, network access or mandatory runtime dependency. Distinguish provider availability from reference freshness and retain original diagnostics.
- Replace hardcoded-root detection and exit-zero freshness assumptions in the existing adapter. Publish its compatibility migration and operation/version/status table.
- Supply the executable F-PRODUCT variant of canonical F-CORE using a non-default product root and a valid draft Product Change whose overlay never becomes baseline truth. Document reviewed local-to-product correspondence and provider removal without copied fallback definitions.
- Keep required product-definition bindings visible in decision context, with explicit bounded expansion and public pin verification; unchecked sources prevent review-complete claims.
- Integrate the admitted graph reference stubs and native citation-state contract; expose one adapter for context, validation, impact and publication consumers, rather than private parallel resolvers.

## Capabilities

### New Capabilities

- `optional-product-provider`: explicit public ProductShape access, authority-preserving reference projection, bounded expansion and honest provider/reference outcomes.

### Modified Capabilities

None. Existing graph/citation capabilities are inputs; their native semantics are not redefined here.

## Impact

`packages/cli/src/bin/product-citations.mjs`, an optional architecture provider module, shared consumer adapters, packaged integration guidance/fixtures, existing subprocess regression tests and packed standalone/integrated checks. No ProductShape schema changes, private implementation imports, write-producing provider graph operation, CALM technology or separate architecture language.

### Product authority and traceability

Implements owner-approved/applied `CHG-ARCHITECTURE-ARTIFACTS`, excluding Safari/WebKit. Applied product intent and source admission do not attest implementation, accepted main, release or human review of fixture correspondences. Product PR #144 remains separate merge acceptance.

The whole product corpus and public impact neighbors were inspected before drafting. This change consumes the following requirements/use case/rule/term; their meanings remain canonical there:

`FR-PRODUCT-DEFINITION-LINKS`
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

`UC-LINK-PRODUCT-DEFINITION`
<!-- pdac:cite id="UC-LINK-PRODUCT-DEFINITION" digest="sha256:2511a18abdca2bb4cd12734436bb2c2854d128f48c750475da7a7e6debdc2c8c" -->

`BR-PRODUCT-DEFINITION-AUTHORITY`
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->

`TERM-APPROVED-PRODUCT-DEFINITION`
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->

`CON-STANDALONE-ARCHITECTURE`
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

`FR-ARCHITECTURE-CITATIONS`
<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

`FR-CLI-COMMANDS`
<!-- pdac:cite id="FR-CLI-COMMANDS" digest="sha256:f39f88a4dd4df9997e4c8f189dc65eb88bd37f85cf2eafc2f612346d4fbdb33e" -->

`FR-ARCHITECTURE-VALIDATION`
<!-- pdac:cite id="FR-ARCHITECTURE-VALIDATION" digest="sha256:c4561f30e946224fda3fc7bed556ef8149a34d4e31be1f2517f55be77538ab8c" -->

`FR-ARCHITECTURE-CONTEXT`
<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->

Actor/context/documentation neighbors provide background. Diagram creation, reverse-engineering, external export rendering and Explorer presentation remain owned by their existing capabilities/issues; this adapter supplies their explicit integration contract without redesigning them.

### Product definition drift

No additional product intent is proposed. Technical provider version qualification, output bounds and availability projection implement the applied constraints rather than approving a new product definition.

### Start admission and release isolation

Planning may complete before producer admission. Runtime implementation waits for named, reviewed #132 graph/provider stubs and #134 status-model revisions. Entire-issue closure additionally requires their real integration evidence. Feature work remains isolated under #129/#142/#143 eligibility; no stable publication or fabricated human outcome.
