<!-- pdac-scope: cited -->

# Design

## Context

See [proposal.md](proposal.md) for the outcome and [specs/arc42-section-guidance/spec.md](specs/arc42-section-guidance/spec.md) for acceptance behavior. Existing packaged assets are included from `packages/cli/src/`; no guidance directory exists yet. #130 supplies the artifact kind/relation registry and Markdown conformance functions at `packages/cli/src/architecture-artifacts/registry.mjs` and `index.mjs`. This design consumes that public in-package contract after its revision is admitted; exact kind names and required metadata always come from its exports.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

## Goals / Non-Goals

**Goals:** Package family guidance that follows the registry contract, demonstrate a complete reusable example, give future workflow consumers a stable small routing interface, and prove that route selection loads only the declared bodies.

**Non-Goals:** Add a mandatory authoring CLI, implement graph/query behavior owned by #133, define native citation behavior owned by #134, or provide executable ProductShape integration owned by #135.

<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Decisions

### Keep the index small and template bodies addressable

Place assets under `packages/cli/src/templates/architecture/`. The package contains a concise catalog with one entry per exported #130 kind, summary, family-body path, and when-to-load explanation. Family details live in separate Markdown bodies. Shared metadata guidance and the optional twelve-section editorial tree have their own focused documents. This keeps consumers such as #76 on a compact discovery surface while retaining useful detailed guidance on demand.

The documented route API is metadata-first: `listTemplateGuidance()` returns the compact kind-to-summary/path catalog, and `selectTemplateGuidance(routeId)` returns only the declared path descriptors for a named task. Callers read the returned bodies after selection. The IF-RESERVE route manifest names the interface plus its explicitly declared scenario and concept guidance. It does not infer extra paths from names, relations, or directory scans. A test supplies an observed body-reader to record actual reads, verifies the full expected path set and UTF-8 byte totals from an independently authored expectation, and asserts that deployment and unrelated-concept bodies were never requested. The expectation is not generated from the route manifest or selector.

### Keep F-CORE as the single authored example

Store the complete synthetic example and expected relation manifest beneath `examples/f-core/` inside the packaged template tree. Structural, runtime, and deployment views refer to the same block identity. Include a descendant artifact that explicitly declares `implements-interfaces` for an interface owned by an ancestor, plus a deliberate negative mutation that omits that declaration and is rejected by the #130 contract. Include a complete standalone local-context example with all required metadata and no placeholders. Tests and other evidence copy from this source or apply named, deliberate mutations; they do not carry a second editable architecture example. The example records source evidence, inference, and uncertainty, and shows a proposed or accepted decision state explicitly.

The example's artifacts are authored to the admitted #130 schema and validated by #130's exported parser and conformance functions. This keeps kind names, metadata and relationship constraints under the registry authority instead of introducing a parallel template schema. Fixture qualification proves the #130 contract only; it does not claim that the current arc42 reader accepts typed `arc42-section` metadata on supporting documents. Reader/CLI compatibility remains a separate qualification.

### Keep integration examples honest about product authority

F-PRODUCT demonstrates the documentation slot and review steps for a product-motivated context definition. A reviewed binding must identify the relevant approved product artifact by semantic review; matching names do not prove equivalence. Standalone documentation and example qualification are complete within A02. Executable provider resolution, native ProductShape citations, and single-authority integration acceptance are #135-owned and remain pending until #135's public provider contract is accepted and exercised; they do not gate A02 completion.

<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->

### Attribute adapted source portions narrowly

Arc42-derived instructional material carries the arc42 authorship attribution (Gernot Starke and Peter Hruschka), a link to [arc42's license page](https://arc42.org/license), and the CC BY-SA 4.0 license notice. Only text or examples actually adapted from FINOS CALM link to its [Apache-2.0 license](https://github.com/finos/architecture-as-code/blob/main/LICENSE) and carry the FINOS attribution. ArcShape-authored templates, example narrative, and adopter content retain their own applicable terms; source notices do not relicense the package globally.

## Risks / Trade-offs

- [The #130 registry revision changes during implementation] → Admit and pin the reviewed revision before assets are authored; validate templates and F-CORE against that revision's exported functions, then recheck its exact contract before integration.
- [A small catalog grows into an all-guidance preload] → Keep summaries and route descriptors separate from body reads and record observed body-reader calls in the routing test.
- [Expected route bytes accidentally mirror implementation output] → Keep expected paths and byte counts in an independent fixture authored from the reviewed task contract.
- [A template duplicates product intent or implies an unqualified provider] → Make authority and reviewed semantic binding explicit; defer executable integration claims to #135.
- [Source adaptation expands beyond attribution coverage] → Keep attribution adjacent to adapted material and review the exact portions against the public arc42 and FINOS sources.

## Migration Plan

The assets are additive package contents. Existing adopters can keep their narrative structure and extract only independently useful artifacts. No conversion, ADR relocation, or CLI change is required. Rollback removes the new package subtree and focused tests.

## Open Questions

None. The #130 registry slice is the required admission and completion input for A02. The #135 executable integration acceptance is a separately owned collaboration input and may remain pending after A02's standalone deliverables are complete.
