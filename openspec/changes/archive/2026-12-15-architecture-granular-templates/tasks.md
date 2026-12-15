<!-- pdac-scope: cited -->

# Tasks

## 1. Bind implementation to the admitted registry

- [x] 1.1 Integrate the exact reviewed #130 registry revision; use `ARTIFACT_TYPES`, `RELATIONSHIPS`, `parseArtifactMarkdown`, and the exported validators from `packages/cli/src/architecture-artifacts/` as the sole kind, metadata, and relation authority. Verify the pinned revision and its focused registry tests before authoring templates.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->

## 2. Package granular template guidance

- [x] 2.1 Add the compact catalog, shared metadata and optional twelve-section editorial tree under `packages/cli/src/templates/architecture/`; verify all twelve standard sections appear and no section heading is mandated as an artifact file.
<!-- pdac:cite id="CON-ARC42-FRAMEWORK" digest="sha256:11948980ab0be21b0a7a61b2bc2d428ec4adeb5b73d808aa3d7df1b6b8329e79" -->
- [x] 2.2 Add one focused body for each admitted registry kind, with concise when-to-load summaries and family-specific responsibilities; verify a test enumerating the exported kinds finds exactly one corresponding template and valid required metadata in each.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

## 3. Author and qualify the canonical F-CORE example

- [x] 3.1 Author F-CORE under the packaged template tree, including the complete reservation artifacts, relations, evidence/inference notes, lifecycle states, and structural/runtime/deployment views over shared identities; include a descendant declaring `implements-interfaces` for an ancestor-owned interface, a negative mutation omitting that relation, and a complete standalone local-context example with no placeholders; verify both positive examples, negative rejection, and the expected relation manifest with the admitted #130 parser and validators.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->
- [x] 3.2 Make contract fixtures copy F-CORE or apply named deliberate mutations only; verify test fixtures and generated docs contain no independently edited duplicate architecture source.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## 4. Add deterministic on-demand guidance routing

- [x] 4.1 Implement and document `listTemplateGuidance()` and `selectTemplateGuidance(routeId)` over concise route metadata; verify both return path descriptors without reading family bodies until the caller requests a selected path.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
- [x] 4.2 Add the IF-RESERVE route and an independently authored expected path/UTF-8-byte fixture; verify the exact interface/scenario/concept selection, actual selected bytes, and observed absence of deployment and unrelated-concept body reads.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

## 5. Document incremental adoption and product boundaries

- [x] 5.1 Add F-LEGACY extraction and merge guidance; verify a fixture that adds only an interface and owner retains all other narrative bytes and existing ADR placement in section 09.
<!-- pdac:cite id="UC-DEFINE-ARCHITECTURE-ARTIFACTS" digest="sha256:ad6de9cb511fd7b4c4a06683990cf517c6070de82a6e1b744a702c239bba00ce" -->
- [x] 5.2 Add F-PRODUCT binding slots and a reviewed semantic CON-binding exercise; verify the documentation keeps one product-intent authority, never treats name equality as proof, and clearly marks executable ProductShape provider integration as #135-owned and still pending until its accepted public contract is exercised.
<!-- pdac:cite id="BR-PRODUCT-DEFINITION-AUTHORITY" digest="sha256:8d9b3498c0c04f5546618e31fe405629dc9d08183c03d72d4d1af5f50cf182ba" -->
<!-- pdac:cite id="TERM-APPROVED-PRODUCT-DEFINITION" digest="sha256:74777d6638a80850b5359e053457561005c60b1135b2bcd8e3581f0a936b7acd" -->
<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->
<!-- pdac:cite id="FR-PRODUCT-DEFINITION-LINKS" digest="sha256:74009436847602c7b25d8c5760d174ba41daf45dd7b0895ae0b9929c123d45fe" -->

## 6. Preserve attribution and qualify package contents

- [x] 6.1 Add source links and adjacent license notices for only the arc42 and FINOS CALM material actually adapted; verify attribution, CC BY-SA 4.0 and Apache-2.0 notices, package inclusion through `npm pack --dry-run`, and absence of retired Toolkit material. No FINOS CALM material is adapted, so no additional CALM attribution applies.
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
- [x] 6.2 Run template contract, F-CORE, route-read, legacy extraction, package, formatting, and citation checks; verify the overview stays within 2 KiB and each entry within 4 KiB, and record results for every A02-owned assertion. Record executable F-PRODUCT integration acceptance as #135-owned and pending until #135 is accepted and exercised; it is not an A02 completion gate. Final guidance-budget qualification belongs to #76/#142. Sol review follow-up qualification: 232/232 tests, lint, typecheck, generated schema check, build, format, strict OpenSpec validation, and 260/260 current citations across 34 documents; the retired-toolkit scan also remains clean. The complete README-plus-catalog discovery surface is 2,021 UTF-8 bytes; all 19 family guides are at most 1,040 bytes each. Package dry-run contains 386 files, 52 template files, and 4,280,947 unpacked bytes. #135 integration remains pending and non-gating; #76/#142 own final budget qualification.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->

## Workflow follow-up

- Archive this OpenSpec change after implementation review and the required #130 completion input is recorded. Keep executable F-PRODUCT integration acceptance explicitly #135-owned and pending if that work has not yet been accepted and exercised; its status does not block A02 archival. Final guidance-budget qualification remains with #76/#142.
