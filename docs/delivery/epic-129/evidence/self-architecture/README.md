---
title: ArcShape self-architecture review case
status: prepared-not-reviewed
source: f13387685ab31d0a88406de13bec310465152001
---

# Review the product through its own architecture

The case uses ArcShape's real source and twelve arc42 sections. Fifteen typed Markdown artifacts describe its context, stakeholder, six building blocks, interface, connections, runtime, view, quality scenario and risk. Their graph contains 62 authored and derived relations. Existing ADR bodies and lifecycle declarations remain intact; they are not silently converted into typed graph records. Two ADRs only received refreshed product citation digests.

Start with the [owner walkthroughs](../../owner-review.md). The prepared entry selects **BLK-QUERIES** and shows its immediate neighborhood: seven nodes and seven authored relations. Use Focused relationships, On focus labels and Neighborhood layout; expand the graph when a question requires it. Hover and keyboard focus highlight the relevant connections while the selected detail stays readable.

- [LAN Explorer](http://192.168.0.3:8842/#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark)
- [Portable HTML on the review server](http://192.168.0.3:8842/arcshape-architecture.html#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark)

These addresses require the review machine's LAN or VPN and the review server to remain running. The generated folder and portable file are local outputs, not a public deployment.

**Source-link limitation found through dogfooding:** the stock reader emits repository-relative Markdown source links, but its generated folder does not contain those files. Opening a source on the initial plain static server returned HTTP 404. The review server now serves exactly the 34 published source paths from immutable Git revision `f133876`, with all 34 HTTP responses checked byte for byte against that revision ([receipt](source-get.json)). This local server helper makes the owner route usable; it does not fix or qualify stock reader source-link publication. That runtime correction remains follow-up work.

## Observed behavior

The installed CLI completed eleven commands at source `f13387685ab31d0a88406de13bec310465152001`: index/check, artifact/view discovery, selected artifact, graph, context, impact, citation verification, strict validation and upgrade dry-run. Native citations and their navigation targets were current (4/4 each); optional product citation validation found 36 current pins. ProductShape is explicitly enabled for this repository; ordinary architecture queries remain standalone. No typed product-reference metadata was imported into this reader.

The decision-context response contains three items in 6,343 bytes within a 16,384-byte budget. It reports `reviewComplete: false`; source applicability is not inferred from a bounded response. Impact also reports incomplete semantics. These are useful limitations for the technical review, not successful architecture acceptance.

Chromium 156.0.8078.4 and Firefox 157.0 each rendered the 1920 × 1080 entry, hovered and keyboard-focused BLK-CLI, and highlighted three related edges. Four additional LAN visits covered both browsers against the folder and snapshot. All had zero console, page, failed-request, HTTP and external-request errors. These checks do not qualify performance or human comprehension.

![Firefox desktop review entry](firefox-desktop.png)

[Chromium desktop capture](chromium-desktop.png) and the [machine receipt](receipt.json) retain the observed build, hashes, commands and checks. The snapshot SHA-256 is `a23c6720aaead7fd25d71fb6299036c85cf015bd7ac3b57734c87279fe0a2a97`. The CLI tree is `f070835c9c681d169c52de3856bfdcf38a8d4dbc`; archive SHA-256 is `e6d37a121b0d77f09816c9033dfd0b014bb3862f2024c73d05d90c013fafce2c`. Its 413 extracted file hashes match the hosted browser candidate's package; tar archive identities differ.

## Reproduce the technical route

From the source checkout, use the installed ArcShape CLI:

```sh
arcshape artifacts show BLK-QUERIES --format json
arcshape context --id BLK-QUERIES --purpose decision --depth 2 --max-bytes 16384 --format json
arcshape impact --id BLK-QUERIES --depth 2 --max-bytes 16384 --format json
arcshape citations verify --format json
arcshape validate --strict --citations --format json
arcshape upgrade --dry-run --format json
```

The raw reports, earlier setup failures, old captures and generated outputs remain under `/home/juan/.cache/arcshape-129-dogfood/`. The first attempts exposed disabled optional product integration, fourteen stale product pins and formatter-stripped citation navigation; those were corrected before this source-bound build. The local headless launcher used its supported CI browser arguments after a local renderer sandbox startup failure; this was not a GitHub-hosted run.

The owner's orientation and technical-trace outcomes remain **unrun**. The proposed review-policy change is draft and the accepted product model remains unchanged. The separate [qualification accounting](../../qualification-accounting.md) retains the failed hosted browser protocol and incomplete final gates.
