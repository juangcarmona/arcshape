# Desktop architecture explorer review protocol

This is a fixed, synthetic task set for reviewing the ArcShape architecture
Explorer against the F-CORE fixture. It prepares future human sessions; it does
not report that readers completed these tasks, and it does not qualify stable
release eligibility. The fixture labels marked current, proposed, and
superseded are authored examples, not human approvals or production facts.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:ff3d03ebe93668cb0392a672fe63b9925404fab9dc2fb7891931f1f5d2ea799d" -->

The protocol exercises the standalone publication variant. ProductShape-backed
provider observations remain optional and are not exercised here. Provider
integration and qualification remain pending. No provider status or product
approval is inferred from missing observations.

## Facilitator protocol

Use the published F-CORE example generated from the source fixture at
`packages/cli/src/templates/architecture/examples/f-core/`. Give each reader the
five tasks below without coaching or showing the answer key. Ask them to think
aloud and cite a view or source that supports each answer. Record audience group,
task result, elapsed time, supporting source, and navigation trouble without
recording names, audio, or video. Recruit three technical and three
non-technical readers for the later human study; keep those outcomes separate
from automated browser checks.

## Tasks

1. Follow the reservation interface through a related runtime scenario and
   deployment. Explain which relationships describe behavior and which describe
   placement.
2. Identify the current, proposed, and superseded decisions in the fixture.
   Explain what each lifecycle label says and what it does not prove.
3. Find the current decision associated with the reservation interface, then
   name one related quality condition and one related risk.
4. Explain which source owns product intent in this standalone fixture and what
   the published data says about ProductShape/provider observations.
5. In the published Explorer, inspect the stale citation state for the
   reservation interface. Find its cited source and explain what the stale
   result means for the reviewer.

## Facilitator answer key

1. `IF-RESERVE` is the platform-owned reservation interface. `RUN-retry` uses
   it in the retry flow; `DEP-reservation` assigns `BLK-reservation` to
   `NODE-app` in `ENV-production`. A runtime relationship describes behavior;
   a deployment relationship describes placement. These are authored synthetic
   examples, not observations of deployed behavior. Sources: `IF-RESERVE.md`,
   `RUN-retry.md`, and `DEP-reservation.md` in the F-CORE fixture.
2. `ADR-0002` is authored current, `ADR-0001` is proposed, and `ADR-0000` is
   superseded. These are separate lifecycle states. The fixture README and the
   decision bodies explicitly say the examples establish no real review,
   approval, production decision, or runtime conformance. Sources:
   `ADR-0000.md`, `ADR-0001.md`, `ADR-0002.md`, and the fixture `README.md`.
3. `ADR-0002` decides for `IF-RESERVE` and `BLK-reservation`; it supersedes
   `ADR-0000`. `QSC-reservation` describes the repeated-request outcome, while
   `RISK-reservation` records the exposure from losing an idempotency record.
   Neither makes the synthetic decision a real approval. Sources: those four
   fixture artifacts and their graph relations.
4. The repository's local architecture documentation owns the standalone
   fixture's context. No ProductShape provider observation or approval is
   recorded by the publication. An absent observation is unchecked, not
   current. Source: the publication's observation summary and this repository's
   standalone architecture integration guidance.
5. The synthetic review consumer has a content pin to `IF-RESERVE`. The fixture
   changes the cited source before building the publication, so the actual
   published Explorer records `stale 1` for the reservation interface. The
   public `arcshape citations verify` command reports the same `stale` status.
   This means the source no longer matches the recorded content and needs
   review. It does not prove the source is wrong, nor does it approve or reject
   the architecture. The consumer retains a navigation target to `IF-RESERVE`.

## Reproducible synthetic stale citation

The focused `tests/architecture-publication.test.mjs` fixture creates a
temporary F-CORE repository, invokes the public `arcshape citations create`
command to write a consumer under `openspec/`, changes the cited source body,
and then builds the folder and snapshot publications. The browser test opens
the published stale state, exercises the source-load failure and retry, and
checks the displayed relationship list. The public `arcshape citations verify`
command also reports `stale`. The test does not change this repository's
consumer documents and does not create human study results.
