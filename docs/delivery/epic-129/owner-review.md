---
title: Owner review of ArcShape's own architecture
status: review-incomplete
epic: 129
---

# Review ArcShape by using ArcShape

This case uses the product's actual architecture documentation and source code. It is intended for the owner's requested review from two perspectives. Neither walkthrough has been performed by the owner. Automated checks and screenshots are preparation evidence only.

## Current first-vertical checkpoint

Open [arc42 section 05](http://192.168.0.3:8865/#/section/05) on the same LAN or VPN as the review machine. The prepared browser source is `34baa4801f8ee5dfe8ff030715a76b3d526b2638`; [PR #180 and its captures](evidence/formal-component/README.md) record the exact qualification. The owner requested this real-case checkpoint before another diagram family. It is not a statistical reader study or acceptance of the entire epic.

1. Read the section explanation and identify the purpose and scope of its Component view. Can you explain what is being shown without opening source code?
2. Select the query module and use **Read definition**. Follow **Read document**, then return. Check that the selected knowledge belongs to that component.
3. Select the provided interface and a usage connection. Explain which component provides the contract and what the dependency means. Missing connectors do not prove architectural independence.
4. Select the graph compiler and follow its actual quality scenario and source-drift risk. Return to the diagram. Record any explanation or connection you cannot follow.
5. Use **Focus diagram**, **Fit diagram**, deliberate zoom/pan and keyboard selection. Return to the section. On a narrow viewport, scroll to the definition and check that the diagram does not cover it.

Record clarity, notation, legibility, interaction and knowledge-navigation findings against the displayed revision. All five owner steps remain unrun; automated checks and model review cannot complete them. Another diagram family waits for explicit owner review of this first vertical.

The broader proposed review policy is [CHG-OWNER-ARCHITECTURE-REVIEW](../../product/changes/active/chg-owner-architecture-review/change.md). It remains a draft; one owner's two perspectives are not six independent readers. That wider product-policy question is separate from the owner-requested first-vertical checkpoint above.

## Earlier public review case

[Open ArcShape's real Architecture Explorer](https://juangcarmona.github.io/arcshape/architecture/#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark). The published case contains 15 typed artifacts and 62 relations; its initial neighborhood has seven nodes and seven authored relations. Publication was checked at source `1d935616416d66a8f52a8c48a8425b9a51f6a702` in Chromium and Firefox, including source links, hover and keyboard navigation. Record the displayed revision when reviewing: the public site follows later deployments.

On 2026-12-17 the owner gave positive visual feedback and explicitly said the work was unfinished: “Me gusta. No es perfecto pero tiene buen aspecto. No podemos darlo por terminado.” Neither prepared walkthrough has a recorded outcome. This feedback does not approve the draft review policy or complete human or performance acceptance.

## Original pinned preparation

Use the [real-case evidence and desktop captures](evidence/self-architecture/README.md), built from source `f13387685ab31d0a88406de13bec310465152001`.

- [Open the Explorer](http://192.168.0.3:8842/#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark).
- [Open the portable snapshot](http://192.168.0.3:8842/arcshape-architecture.html#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark).

Both addresses require the same LAN or VPN as the review machine. The prepared entry shows seven nodes and seven authored relations around the query interface. Use **Overview** for the orientation route; use the selected artifact and the recorded commands for the technical route. The initial focused view avoids displaying all 62 relations at once. The review server additionally serves the 34 published Markdown sources from the exact build revision; the evidence records the stock reader’s source-link publication limitation.

## Case and source authority

Start at the generated reader's **Overview**, then **Artifacts**. The source is [ArcShape's architecture](../../architecture/README.md), using its existing twelve arc42 sections. Product intent is in [the product definition](../../product/model/); architecture explains implementation. The graph is derived from typed Markdown relations. Native diagram bundles and their gallery remain a separate diagram representation; Brisa gallery examples are not ArcShape components.

The existing ADRs keep their authored statuses. Proposed records are proposals even when related capabilities appear in the implementation. Treat discrepancies as questions to resolve, rather than silently promoting an ADR to accepted.

## Orientation without architecture-specialist knowledge

Use the reader without opening source code. Record where its explanations or navigation stop being sufficient.

1. Explain what ArcShape does, who uses it and where its responsibility ends. Start with sections 01 and 03.
2. Find the main building blocks in **Artifacts**. Select a block, inspect its details and related nodes, then use the relationship and label controls. Explain a relationship in plain language.
3. Find how someone reads the documentation, where outputs live and whether ProductShape is required. Follow sections 07 and 08.
4. Locate an accepted decision and a proposed decision in section 09. Explain the difference between decision status, citation freshness and a successful product validation.
5. Find one quality concern and one outstanding risk in sections 10 and 11. Identify which part of the architecture each concerns, or record where that relation is missing.

## Technical trace

Follow the actual path from an authored Markdown change to an inspected architecture artifact. Use sections 05 and 06, the artifact contract and the graph's source links.

1. Locate the Markdown/index/query boundary. Explain which inputs are canonical, which output is disposable and how a selected artifact's source is verified.
2. Use the bounded context and impact commands recorded with this case. Check their declared scope and omissions. Identify related decisions, quality inputs and risks; record unknown applicability as unknown.
3. Follow a native citation to its source. Explain what its content digest proves and what it does not prove. Distinguish native architecture citations from optional product citations.
4. Trace publication into the folder reader and portable snapshot. Verify that graph selection opens the corresponding body and source, and that hover/focus and toolbar controls help follow a relationship.
5. Locate the upgrade boundary. Explain dry-run, explicit application, conflict detection and recovery from the documented implementation. No upgrade application is required for this review.

## Human outcomes

The owner supplies these outcomes after using the concrete build. Leave unperformed steps unrun; do not infer acceptance from a screenshot or automated test. Repeat an affected route after correcting a material gap.

| Record                                 | Current value                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| Walkthrough candidate/build            | Section05 Component browser, source34baa48 / PR180; owner recheck pending          |
| Visual feedback                        | Positive direction; significant usability gaps reported                            |
| Orientation outcome                    | Owner found actions, section counts and map movement confusing                     |
| Technical-trace outcome                | Unrun                                                                              |
| Documentation/navigation gaps          | Clear actions, stable map and use of space requested; corrections pending recheck  |
| Corrections and affected-route recheck | Unrun                                                                              |
| Accepted review policy                 | Draft proposal only; baseline unchanged                                            |

Retain concise findings and build identity here. No recordings or participant data are needed. Performance qualification, platform checks and stable publication remain separate.

## Usability follow-up — 2026-12-18

The owner tried the earlier port8865 preview and reported unclear numeric section/count tiles, empty side space, hard-to-discover actions and excessive map movement. The response preserves arc42 as the entry, adds declared C4 navigation and improves stable inspection, named filters, explicit view entry and detail-on-demand. [Candidate captures](evidence/c4-usability-db16e1c/README.md) identify the exact source and browser checks. These are implementation observations; they do not supply a successful owner recheck or stable-publication acceptance.

The two affected native pins below were deliberately regenerated after reviewing the changed application ownership and runtime-view profile. Verification itself did not refresh them.

## Pinned architecture sources

These links pin the exact architecture records used to prepare the technical route. Reverify them after editing a source. Freshness does not approve a decision or prove runtime conformance.

<!-- prettier-ignore -->
[Architecture query module](<../../architecture/05-building-block-view/BLK-QUERIES.md>)
<!-- arcshape:cite id="BLK-QUERIES" hash="sha256-v1:3e93710f12b7b3e08c2e76780f8cf19aae3f7e1da94b9da62315ef9b1451c37e" -->

<!-- prettier-ignore -->
[Bounded architecture query path](<../../architecture/06-runtime-view/VIEW-QUERY-RUNTIME.md>)
<!-- arcshape:cite id="VIEW-QUERY-RUNTIME" hash="sha256-v1:0af0b93db5d073395ae73408c26695f35ab95a4b6a47b42cb37a90b64a8252ad" -->

<!-- prettier-ignore -->
[Architecture evidence can drift after review](<../../architecture/11-risks-and-technical-debt/RISK-SOURCE-DRIFT.md>)
<!-- arcshape:cite id="RISK-SOURCE-DRIFT" hash="sha256-v1:a028262b834372f8f1b87a4b11737c8da8e1aaebd27056db5238061921039583" -->
