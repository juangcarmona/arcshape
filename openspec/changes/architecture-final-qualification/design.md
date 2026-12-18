---
pdac-scope: cited
---

# Design

## Context

The seed change supplies deterministic, schema-valid S/L workloads and manifests. This change owns the final qualification matrix and execution protocol. See `proposal.md` for the handoff boundary. No qualification row has been executed by this planning change.

<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

<!-- pdac:cite id="CON-STANDALONE-ARCHITECTURE" digest="sha256:e89b20a31ad2fe6552c28649ea94f5380999927ee3b5e245e3dfb55e20ca492a" -->

## Goals / Non-Goals

**Goals:** Preserve one complete, executable record of final #142 qualification rows, provenance, workloads, and evidence requirements. Each executed row must identify the exact feature-complete candidate and its environment; planned rows remain pending until actually run.

**Non-Goals:** Implement architecture graph/index/browser/provider behavior, change product targets, claim performance from seed generation, or claim comprehension from automation or fewer than six real sessions. Safari/WebKit and macOS are outside the required browser and CI matrices.

## Decisions

### Candidate and evidence identity

Run against the exact feature-complete #142 candidate. Record repository identity, full source revision, package/version and packed artifact digest where applicable, command, package install mode, platform image/build/kernel, Node exact version, browser build, provider version/root where applicable, workload/profile/manifest digests, and raw evidence location. Each row has one of `planned`, `executed`, `blocked`, `failed`, or `not applicable`; only actual evidence may move a row from `planned`. A passing row does not imply a passing related row, successful publication, human approval, deployment, or adopter acceptance.

### Bounded workload and independent result oracles

The original connected decision case remains a diagnostic workload. Its requested depth is not evidence of actual traversal depth: decision-purpose lookup preserves applicable inputs and ancestry beyond a requested neighborhood depth. A case that exceeds two discovered hops or 500 visited identities is ineligible for the bounded decision target, regardless of returned page size.

Prepare a separately declared nontrivial decision neighborhood within each full S/L corpus. Its fixed construction includes a real decision and applicable constraints or quality/risk inputs around an owned interface or building block, with independently specified identities and expected paths. Keep unrelated corpus relationships outside that neighborhood so its scope is known by construction. Preserve the required total artifacts, authored relationships, consumers, kind coverage, nonempty bodies, evidence and byte ranges. Bump the generator version; never rewrite a historical report or reuse an earlier manifest identity for changed inputs. Retain the large connected case and report its observed work separately.

The fixture producer owns fixed expected identity sets and paths independently of the CLI under test. The runner checks actual nonempty returned identities, order, schema, source/freshness, serialized budget and exact omission/pagination accounting against those expectations. An intentional 16 KiB page may omit later records and remain a valid latency observation; this does not make `reviewComplete` true. Neither the requested root nor every expected result must appear on the first ID-sorted page. Unknown traversal telemetry or an absent independent oracle keeps the affected row unqualified.

The #133 query implementation owns additive actual traversal metrics before filtering and pagination. Count distinct existing visited identities and maximum first-discovered depth, with the root at zero; count compact global selections separately. These describe traversal work, not the complete cost of source freshness or graph-wide coverage scans. Preserve decision completeness, source guards and all freshness observations. The runner consumes observed metrics without imposing a new runtime depth or candidate cap.

### Platform and security matrix

On 2026-12-17, the owner removed macOS from required CI and final qualification scope because hosted macOS runner capacity is not worth pursuing. This scope decision takes precedence over the earlier RT-M22/M24 plan. Those rows are `not applicable`, not passed or failed; retained macOS observations remain historical. Linux and Windows Node 22/24, the separate security row, and all other qualification targets remain unchanged.

The repository CI workflow declares the following quality rows; declarations do not prove execution. The security workflow's Node 22.23.3 row remains separate.

| Row      | Runner                                 | Node    | Evidence to record                                                                                                       |
| -------- | -------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| RT-L22   | `ubuntu-latest`                        | 22      | resolved image/kernel, exact Node, tests/build, full candidate commit                                                    |
| RT-L24   | `ubuntu-latest`                        | 24      | resolved image/kernel, exact Node, tests/build, full candidate commit                                                    |
| RT-W22   | `windows-latest`                       | 22      | resolved image/build, exact Node, tests/build, full candidate commit                                                     |
| RT-W24   | `windows-latest`                       | 24      | resolved image/build, exact Node, tests/build, full candidate commit                                                     |
| RT-M22   | Not applicable by owner scope decision | —       | macOS is excluded from the required CI and final qualification matrices; historical observations are retained separately |
| RT-M24   | Not applicable by owner scope decision | —       | macOS is excluded from the required CI and final qualification matrices; historical observations are retained separately |
| RT-SEC22 | security workflow runner               | 22.23.3 | exact image, audit/SBOM/security result, full candidate commit                                                           |

The temporary `macos-26-intel` fallback on candidate `cf93aa1c8eac7bb3da942d270bc7701e8abb6b22` is retained as a failed historical observation, not RT-M22/M24 evidence: Node 22 passed 673/694 tests and Node 24 passed 666/694, with timeouts dominating. Neither that fallback nor earlier ARM64 observations are part of the current required matrix or justify changing runtime limits.

### Performance and browser matrix

The reference host must be Linux x86_64 with at least four available logical CPUs, at least 8 GiB RAM, local SSD storage, and Node 22.x. Verify and record host/image and resources; no host is accepted by assumption.

| Row                                  | Workload/environment                                                                                 | Required evidence                                                                                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| PERF-REF                             | Linux x86_64; >=4 available logical CPUs; >=8 GiB RAM; local SSD; Node 22.x                          | named host/image; verified resources; exact OS/Node; S/L manifest hashes; all raw samples; cache/freshness/source/output bytes; median/p95/max |
| WEB-CHROMIUM-INTERACTIVE-1440-FILE   | Chromium; interactive folder; 1440x900; offline local `file://`                                      | exact browser/build; source snapshot; readiness and 100 warm interaction samples; output/accessibility errors                                  |
| WEB-CHROMIUM-INTERACTIVE-1920-STATIC | Chromium; interactive folder; 1920x1080; static hosting below a non-root base path                   | exact browser/build/base path; readiness and interaction samples                                                                               |
| WEB-CHROMIUM-SNAPSHOT-1440-FILE      | Chromium; single-file snapshot list and detail; 1440x900; offline local `file://`                    | exact browser/build; snapshot identity; list/detail readability and accessibility errors                                                       |
| WEB-CHROMIUM-SNAPSHOT-1920-STATIC    | Chromium; single-file snapshot list and detail; 1920x1080; static hosting below a non-root base path | exact browser/build/base path; snapshot identity; list/detail readability and accessibility errors                                             |
| WEB-FIREFOX-INTERACTIVE-1440-FILE    | Firefox; interactive folder; 1440x900; offline local `file://`                                       | exact browser/build; source snapshot; readiness and 100 warm interaction samples; output/accessibility errors                                  |
| WEB-FIREFOX-INTERACTIVE-1920-STATIC  | Firefox; interactive folder; 1920x1080; static hosting below a non-root base path                    | exact browser/build/base path; readiness and interaction samples                                                                               |
| WEB-FIREFOX-SNAPSHOT-1440-FILE       | Firefox; single-file snapshot list and detail; 1440x900; offline local `file://`                     | exact browser/build; snapshot identity; list/detail readability and accessibility errors                                                       |
| WEB-FIREFOX-SNAPSHOT-1920-STATIC     | Firefox; single-file snapshot list and detail; 1920x1080; static hosting below a non-root base path  | exact browser/build/base path; snapshot identity; list/detail readability and accessibility errors                                             |
| WEB-SAFARI                           | Safari/WebKit                                                                                        | excluded by accepted scope; not applicable                                                                                                     |

Interactive-folder and snapshot behavior are distinct output modes, and local-file and static-hosting results remain separate. Use five warmups followed by 100 warm interactions on a graph capped at 120 nodes and 300 edges. Record hover/focus, detail, and readiness separately. When a focus sample times out, retain whether the intended ArrowRight event was observed and trusted plus a separate timeout-time observation of active node, preview cue, stroke, visibility, and hit-test state. This is diagnostic evidence only: it is not a measured sample and does not change eligibility or thresholds.

### Distribution, provider, and safety matrix

| Row            | Case                                                                              | Required evidence                                                                                                                                        |
| -------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PKG-STANDALONE | Clean packed install without ProductShape present in resolution                   | archive/package identity, installed tree, author/query/citation/validation/impact/build/upgrade outcomes, provider absence assertion, scoped network log |
| PS-0260        | ProductShape 0.26.0 integrated provider; non-default configured product root      | exact package and root, authority/current/stale output, CLI and Explorer result                                                                          |
| PS-ABSENT      | ProductShape absent and no required provider check requested                      | normal standalone behavior; absence alone is not unavailable-provider failure                                                                            |
| PS-UNAVAILABLE | A required provider check is explicitly requested but its provider is unavailable | explicit unavailable diagnostic, unchanged sources, blocked status; no silent fallback claim                                                             |
| PS-UNSUPPORTED | Unsupported provider version                                                      | explicit unsupported result, no mutation                                                                                                                 |

Standalone runtime must not auto-install dependencies or make external runtime/provider calls. Explicit publication or provider operations retain their declared separate network scope. The required provider execution uses the actual configured non-default root; absence is a normal standalone state unless a required provider check is requested.

Fixture and safety coverage includes legacy narrative, mixed adoption, typed standalone, current/stale/malformed citations, invalid data, proposal/history, S/L workloads, guarded replacement/removal/addition, explicit interface implementation, dirty/non-Git recovery, source races, oversized context, same-size timestamp-restored edits, interrupted upgrades, and ignored/untracked paths. For each relevant mutation, compare effective-root and managed-output inventories and bytes before and after, including hidden, ignored, and untracked paths. Record paths and content hashes; Git status or process exit alone is insufficient.

### Human comprehension gate

Run six actual sessions: three technical and three non-technical readers. Use #131's canonical F-CORE source and the fixed #140 answer key with five tasks. Record answers, observations, elapsed times, audience, and correction/retest after critical confusion. Do not coach readers during tasks. Missing sessions remain `planned`/unrun; failed or missing sessions block claims requiring this gate. Automation does not substitute for sessions, and no session is claimed by this plan.

### Performance protocol

Use the exact #142 source/package revision and S/L fixture manifest. For query p95, run five warmups followed by 100 separately spawned CLI samples against an unchanged valid index and warm OS filesystem cache. Record all raw durations, median/p95/max, query type, source freshness work, source bytes, serialized output bytes, cache state, and exit/result digest. Measure discovery/show/bounded-context and depth-at-most-two decision/impact queries visiting no more than 500 candidates. Record direct in-process lookup after snapshot validation separately; it never replaces spawned CLI measurements.

For the secondary in-process metadata target, record a separate `metadata-lookup` row after one verified snapshot open: five warm-ups then 100 timed lookups of predetermined IDs from the exact S/L manifest. Include complete envelope serialization and UTF-8 accounting in each interval; report snapshot preparation separately, with raw samples, median/p95/max, requested IDs, output bytes, runtime, manifest digest and snapshot identity. This row is never a CLI discovery/show/context/impact result and cannot substitute for any spawned-process measurement. Build the derived index from an absent cache in ten independent runs, recording OS cache state. Report missing/stale cache, first query after edit, small-repository observation, and optional ProductShape subprocess timings separately. For browser measurements, use the five warmups and 100 repeated warm interactions after warmup at the 120-node/300-edge visible cap; record hover/focus, detail, readiness, output mode, and browser snapshot separately. Compare only to unchanged targets in the cited product requirement; any miss remains a miss pending optimization or an explicitly reviewed target change.

### Portable browser-qualification execution

The manual `Architecture browser qualification` workflow takes a full candidate commit SHA and checks out two immutable revisions: the workflow/runner revision and the requested candidate. The runner records both identities and its own protocol hash; the candidate checkout supplies the seed generator, CLI package, dependency lock, and browser dependency resolution. Setup prepares the repository's pinned peer package outside the measurement interval. The runner builds an adopter manifest and lock from the candidate's filtered lockfile and overrides, packs the candidate CLI, and installs that archive with `npm ci --offline`. It compares packed and installed package bytes with the candidate Git tree before building either workload. The install receipt records the exact adopter lock and verifies the installed CLI's direct dependency versions; it does not claim an independent inventory of every installed transitive package. The runner rechecks the candidate, package, and authored seed bytes after browser execution. The workflow has read-only repository permissions, no secrets or publication steps, and one non-cancelling concurrency group so this workload does not overlap another run of itself.

Before timing, the runner verifies Linux x86_64, Node 22, an exact four-CPU process affinity selected from the host's allowed CPUs, at least 8 GiB total and available memory, and sufficient free space. It records the output mount and backing-device observations. A local block-backed ext4/xfs/btrfs filesystem with every observed backing disk reporting `ROTA=0` is accepted on that observation. When a GitHub-hosted public `ubuntu-latest` runner reports `ROTA=1`, storage may instead be verified against the pinned public provider contract: [the retained contract record](../../../docs/delivery/epic-129/evidence/reference-provider/github-hosted-runner-contract.json) binds the published Linux x64, 4-CPU, 16-GB-memory, 14-GB-SSD runner specification to the source HTML digest. This fallback requires the actual workflow run and unique job to match GitHub's API, public repository ID, workflow/run attempt, candidate and harness revisions, `ubuntu-latest` label, runner name, and the trusted `github-hosted` runner context. It retains the raw API/context responses and guest `ROTA` values; the record says `verificationBasis: github-hosted-runner-contract` and `nonrotationalObserved: false`, not that guest telemetry observed nonrotational media. Network, overlay, tmpfs, unsupported filesystems, mixed or unknown device observations, and missing/mismatched proof block the run. A local `ROTA=0` observation remains independently valid; an environment flag cannot substitute for either evidence path. A missing or ambiguous resource observation blocks the run and produces a nonzero result with planned rows retained as unrun. The runner archives each generated S/L folder or snapshot output after byte-inventory parity and retains those archives with raw samples, browser/build identities, command logs, and per-case outcomes. A full pass requires all 16 browser rows, all 48 interaction metrics, all 16 readiness observations, clean health checks, and all four output receipts to pass. A diagnostic selection is explicitly ineligible for full qualification. A hosted virtual machine is not evidence of exclusive physical-host use. The six human-reader sessions remain a separate gate.

### Portable CLI performance qualification

The manual `Architecture CLI performance qualification` workflow accepts only a full lowercase candidate commit SHA, checks out that exact candidate separately from the workflow/gate revision, and verifies the checked-out SHA before setup. It runs on Linux x86_64 with Node 22, installs the candidate's locked dependencies, and prepares the repository's pinned peer cache. The existing performance runner is invoked without reduced-profile or sample arguments, preserving its S/L, five-warmup, 100-spawned-sample, and ten-absent-cache-build protocol. It writes the report and raw stdout/stderr outside the candidate checkout and retains them as an artifact even when a later gate fails. Setup failures retain an explicit blocked receipt with both profiles marked unrun.

The workflow's report gate consumes the runner's existing source, dirty-tree, host-resource, protocol, oracle, and threshold fields and independently revalidates the retained hosted-runner proof against the report's filesystem observation. It requires the five fixed qualification query IDs and absent-cache build row to pass for both S and L, with exact sample counts and target values. The three broad/deep query rows remain diagnostic-only and cannot count as qualification passes. The gate rejects incomplete, duplicated, extra, dirty-source, mismatched-revision, or threshold-miss reports. This workflow supplies manual execution and result gating only; it does not assert that a reference host or qualifying performance result has been observed, and it does not close the remaining full qualification or six-reader gates.

Supplemental observations use an explicit diagnostic-only runner scope and a separate report section. They do not execute or add query IDs to the fixed eight-row profile, change the five-warmup/100-sample/ten-build protocol, define latency thresholds, or affect the qualification gate. The representative repository workload exports the complete tracked candidate tree at its recorded revision, then uses the installed public CLI for list, show, and context queries against predeclared canonical IDs. It records the tracked export and source inventory counts/bytes/digests, output counts/bytes/digests, and verifies source, configuration, and current-cache preservation across queries. The first-query-after-edit observations use separate generated S and L seeds with their declared manifest counts and bytes. For each profile, establish and verify a current index and baseline query outside the timed interval, append one declared valid body change, then immediately time one installed public show command without an intervening query, index, or cache check. Require the exact one-file byte/digest delta, changed returned content and identity, `verified-before-emission` freshness, and an unchanged pre-edit cache. Restore the exact source and re-establish a current index outside timing. Report setup and restoration separately; the single first query is diagnostic and has no independent threshold. Direct in-process lookup remains explicitly unrun until its operation contract is resolved; no private map lookup is used as a substitute.

### Real architecture review preparation

The owner's 2026-12-17 request adds a real review case: ArcShape's own architecture, represented by the existing typed Markdown contract and derived Explorer graph. Preserve the twelve arc42 sections, diagram source bundles and existing ADR lifecycle values. Document observed implementation with repository evidence; record discrepancies without inventing approvals. Provide separate technical-trace and plain-language navigation walkthroughs and a human outcome record at `docs/delivery/epic-129/owner-review.md`.

`CHG-OWNER-ARCHITECTURE-REVIEW` is a draft proposal to replace the six-reader gate. Until the accepted product definition changes, the original sessions remain unrun. Case preparation, automated browser checks and the owner's two perspectives do not establish independent-reader comprehension. Performance and other qualification rows remain separate.

### Execution evidence

Every execution row was `planned`/unrun at the original planning handoff. The current [candidate accounting report](../../../docs/delivery/epic-129/qualification-accounting.md) records later evidence and explicit outstanding rows, preserving source/package boundaries. This design itself asserts no execution result. Final qualification requires the complete matrix to be accounted for; an omitted, blocked, failed, or unrun required row cannot be reported as qualification success.

## Risks / Trade-offs

- [Candidate drift between rows] → Bind every row to the full source revision and package identity; rerun affected rows when the candidate changes.
- [Environment names hide actual resources or versions] → Capture resolved images, exact versions, and measured CPU/memory/storage facts.
- [Automation appears to substitute for people] → Preserve six real sessions as an independent gate and leave missing sessions unrun.
- [Fixture or repository inventory misses hidden/ignored content] → Hash explicit inventories and compare effective-root and managed-output contents before and after.
- [A successful subset is mistaken for acceptance] → Maintain per-row status and require the complete matrix in the final report.

## Migration Plan

No product or runtime migration is part of this plan. Execute rows only after a feature-complete candidate, its canonical F-CORE source, the #140 answer key, the seed manifests, and appropriate environments are available. Record results with provenance in the final qualification report; keep the matrix and task obligations open until that report covers every required row.
