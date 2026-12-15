<!-- pdac-scope: cited -->

# Tasks

<!-- This plan documents existing Markdown authoring and reader publication behavior. -->
<!-- pdac:cite id="FR-ARC42-DOCUMENTATION" digest="sha256:e798d7d5658d930d99cc1d45bfa57631503a784e31f5d02448fdd092d73f37d7" -->
<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="FR-C4-DIAGRAM-WORKFLOWS" digest="sha256:b7ab2591c05d0fbd32176878461e9138773da63aa2fe14a2932da341682495b9" -->
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

## 1. Deployment documentation example

- [x] 1.1 Reconcile section 07’s package and publication facts against `package.json`, release workflow, and repository release evidence; verify no stale 0.1.0/pending-publication claim remains in that section.
- [x] 1.2 Add an evidence-backed Mermaid deployment view in section 07 with a unique `accTitle`; run the site build and verify it produces an inline SVG in the generated HTML.

## 2. Published-reader regression coverage

- [x] 2.1 Extend the reader browser E2E journey to navigate to section 07 and assert the deployment diagram’s accessible name and inline SVG; run the focused Playwright test.
- [x] 2.2 Verify responsive rendering at the repository’s supported narrow viewport in the same E2E journey; confirm the diagram remains within the reader’s responsive container.

## 3. Integration and documentation review

- [x] 3.1 Run the Pages-equivalent reader build from the final Markdown and verify the generated HTML includes section 07 and its diagram without external diagram assets or runtime requests.
- [x] 3.2 Review the rendered section 07 against the source Markdown and current deployment evidence; record section 11’s stale release statement as a separate follow-up rather than expanding this change.

## Workflow follow-up

- After implementation, run the repository’s required CI verification and review the generated reader artifact.
- Reassess an Archify static-view experiment only when a concrete interactive use case and canonical-source ownership are agreed.
