# Query input admission

<!-- pdac-scope: cited -->

The bounded read/proposal graph source was independently approved by Sol at `855fc7313745b2342f496fb2cb5dd782fb27708c`, ported without source changes into `f0540e4bc00496db2b91d4c5b3137eb0af8920c3`. Admitted APIs are `loadProjectScope`, `readScopedSource`, `compileArchitectureGraph`, `loadFreshArchitectureGraph`, `selectArchitectureLifecycle`, `createProposalGraph` and scoped `loadDocs`. The public graph alias preserves every previous package alias.

The optional evidence carrier/raw helper is independently approved at `95652c`, integrated and archived through `79ad255`. F-CORE with synthetic decision-state fixtures is approved at `f5f698b`; the whole canonical fixture preserves its original 23 metadata identities and adds two explicit synthetic current/superseded decisions. The full S/L producer is independently approved at `e85c8a3`, integrated through the seed branch and present here. Binding measurement environment and results remain pending.

These admissions permit query implementation, not whole A03/A04 closure, citation-cache integration, performance qualification, merge or publication. Query task 2.1 remains unchecked until its integration assertions actually execute.

Query implementation proposes three graph-owner integration additions in `graph.mjs`: the fresh-loader result carries the validated scope for both cache and memory paths; `verifyArchitectureGraphSnapshot(snapshot)` reuses the graph owner's `scopesMatch` logic; and `readRepositoryEvidence(scope, relativePath)` uses the graph owner's descriptor-safe read primitive while rejecting all symlink components. These additions were not in the admitted revisions above. They remain pending independent source review and must not be described as already admitted.

<!-- pdac:cite id="FR-ARCHITECTURE-CONTEXT" digest="sha256:3ee3243c9c702fbf893ab471d51e408c03bdf02b0ed2f9044b6c161682a077e7" -->
