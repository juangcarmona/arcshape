# A06 provider analysis from Terra

Read-only preparatory analysis, 2026-12-15. Actual #132 and full #134 input admission remains pending; these observations do not qualify the complete provider.

Installed public @prodshape/cli package.json is exactly 0.26.0, Node >=22, public bin dist/bin.js. Actual disposable complete copied product fixture used `.product/config.yaml` with `product-root: custom/product`. Recursive whole-fixture file/directory/symlink+SHA-256 inventory, including ignored paths, was unchanged after every tested invocation. No graph command was run.

- `node <public-bin> inspect BR-PRODUCT-DEFINITION-AUTHORITY --format json`, cwd repository root, exit0: id,type,title,status,path,digest,outgoing[],incoming[]. Path correctly custom/product/model/...; inspect has no --root option, so explicit cwd is essential.
- `context <id> --depth 1 --format json --root <repo>` exit0, schema product-definition-as-code/context/v1alpha1: requested records include id,type,title,file,digest,citation,body; related records omit body. Depth0 rejects with exit2. Depth1 can return many related items; bound captured output/timeout and never use this for default metadata.
- Missing ID inspect/context: exit1 stderr Unknown artifact ID, no JSON.
- `citations verify consumer --root <repo> --format json`, schema product-definition-as-code/citations/v1alpha1: citations include id,digest,source,line,form,status; diagnostics include severity,code,message,file,target,line. Mixed current/stale/missing fixture yielded current, stale PRODUCT061 warning, unresolved PRODUCT060 error and exit1. Empty citations exited0.
- **Stale-only citation report exited0** with status stale/PRODUCT061. Therefore exit0 cannot imply verified; preserve original status and diagnostics.
- Unregistered draft-like changes/active/chg-probe/proposed files did not replace baseline inspect or expose draft-only ID. This is limited evidence: no valid change.md was constructed. Valid Product Change overlay exclusion, context/citation draft exclusion, tampering, timeout/overflow/malformed JSON, actual Windows execution and larger workloads remain untested.

Design: explicit opt-in for every provider call including resolve/metadata; no install/network/subprocess on default native operations. Resolve public JS bin from public package metadata and spawn process.execPath with argument arrays, bounded timeout/output, no shell/.cmd; retain Windows regression. Public inspect/context may compile the model internally: do not claim no internal preload. Separate provider availability from citation freshness and original causes. Only tested0.26.0 operations have evidence; newer source checkout is not version qualification. Accepted baseline is not inferred solely from lifecycle; externally record the actual accepted revision. Human-reviewed correspondence may involve CTX/CON/SH/PART/QA, preserving local architectural allocation/navigation and unresolved product references when unavailable, never copied fallback definitions.


## Independent integration follow-up (2026-12-16)

After the initial Sol admission at7df3c4f, root found two actual unresolved API boundaries. A disposable POSIX permission probe showed that `readProductProviderPermission` accepts an external configuration symlink and waits indefinitely on a FIFO; the probe child was terminated at1500 ms with `ETIMEDOUT`. The shared graph config loader already reads descriptor-safely, so the repair should reuse that owner rather than introduce another path grammar or scan the full graph merely to read permission.

A second probe used the actual public0.26.0 context operation. With `maxEnvelopeBytes=4537`, the adapter returned available content of3891 bytes and retained4437 bytes of raw process stdout containing another complete copy of the selected body. The complete returned JSON was8966 bytes. Checking only projected content therefore does not enforce the caller's envelope and duplicates selected detail in context. Repair metadata/context process projections and bound the whole returned outcome; preserve public citation verification reports and statuses without filtering PDaC records.

Both repairs are queued for Luna followed by exact Sol review; they are not yet implemented. Earlier passing provider checks remain historical evidence at their exact revision, not proof these newly probed cases work. [Actual probe observations](evidence/provider-followup-probes.json).


## Hosted canonical-bin alias finding

At exact candidate `8937b75`, both macOS Node variants returned `custom-bin-mismatch` for qualified public-bin fixtures. The resolver compares a lexical caller CLI path with `require.resolve`'s canonical package location. A root Linux directory-alias fixture reproduced canonical `available/invalid-json` versus alias `unsupported/custom-bin-mismatch` for the same actual bin. [Actual two-path observation](evidence/provider-cli-alias-probe.jsonl). Correct canonical identity comparison must still reject a different bin and preserve exact version/schema/runtime qualification. No production repair is admitted yet.

The same hosted run flagged `js/file-system-race` in the test-only read-only inventory helper. Source `247eebfd7c241e8c16e31b83390dcb61090be6e1` uses descriptor-bound regular reads and post-read identity/version checks; Sol independently accepted normal reads and rejected replacement, mutation, symlink and FIFO probes. Its source-reviewed port is `0da12d7bc58e2fb51a502a5e589f0b005f719ee9` in the separate platform follow-up worktree, preserving latest context/permission tests. Hosted CodeQL confirmation and root candidate integration remain pending. No exception or threshold change is involved.
