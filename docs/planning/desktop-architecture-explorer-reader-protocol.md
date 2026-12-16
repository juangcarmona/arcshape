# Desktop architecture explorer review protocol

This fixed task set prepares a future human review of the ArcShape Explorer
using the synthetic F-CORE fixture. It records no reader results and does not
qualify a stable release. The fixture's current, proposed, superseded and stale
labels are authored examples, not human approvals or production facts.

<!-- pdac:cite id="FR-READER-VIEW" digest="sha256:673e3a5fb9197cb0d017ce4c37b8152ccfbffc06af99035aa16dd390342fdc37" -->
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

The protocol exercises the standalone publication variant. ProductShape-backed
provider observations are not part of this fixture, and their absence is not a
current observation or approval.

## Facilitator setup

Use the published F-CORE example generated from
`packages/cli/src/templates/architecture/examples/f-core/`. Recruit at least
three technical and three non-technical readers. Give each reader the five
prompts without coaching or showing the answer key. Ask them to think aloud and
name the view or source that supports each answer. Do not record names, audio,
video or screen recordings; use reader codes and keep notes local.

Score each task 1 only when the answer meets its key below and identifies a
supporting view or source. Otherwise score 0. Each reader must score at least
4/5. A critical confusion about current versus proposed architecture, which
source owns product intent, or a content signature as approval or proof that a
design is wrong blocks acceptance even when the numeric score is 4/5 or higher.
Record the confusion, correct the design or documentation, then retest the
failed distinction with readers from the affected audience. Do not count a
coached retry as a correct first answer.

## Reader tasks

1. What capability does this example describe? Name two major building blocks
   and explain their relationship.
2. Follow the reservation interface through a related runtime scenario and
   deployment. Which relationship describes behavior, and which describes
   placement?
3. Find the current decision associated with the reservation interface. Name
   one related quality condition or risk.
4. Distinguish the current, proposed and superseded decision examples. Which
   source describes this standalone fixture's context? Does the publication
   include a ProductShape source of product intent or provider observation?
5. Inspect the stale citation state for the reservation interface. Find its
   cited source and explain what the stale result means to a reviewer.

## Source-reviewed answer key

1. `CTX-reservation` describes reserving a shared resource for a time-bounded
   claim. `BLK-platform` owns the booking boundary and `BLK-reservation` is its
   child service. The source is synthetic. Sources: `CTX-reservation.md`,
   `BLK-platform.md`, and `BLK-reservation.md`.
2. `RUN-retry` describes the response-loss retry behavior through
   `CONN-reservation` and `IF-RESERVE`. `DEP-reservation` places
   `BLK-reservation` on `NODE-app` in `ENV-production`. The retry flow is
   behavior; the deployment relation is placement. These are authored examples,
   not evidence of deployed behavior. Sources: `RUN-retry.md`,
   `CONN-reservation.md`, `IF-RESERVE.md`, and `DEP-reservation.md`.
3. `ADR-0002` is the fixture's current decision: persist the idempotency key and
   response payload with the reservation in one durable transaction. `QSC-reservation`
   describes returning the original reservation without a duplicate write, or
   `RISK-reservation` describes how record loss could allow a duplicate. This
   status is synthetic and does not record human approval. Sources:
   `ADR-0002.md`, `QSC-reservation.md`, and `RISK-reservation.md`.
4. `ADR-0002` is current, `ADR-0001` is proposed, and `ADR-0000` is superseded.
   These labels describe fixture metadata, not real approval. `CTX-reservation`
   describes the standalone fixture's local context; it is not a ProductShape
   product definition. The publication reports `productProvider.requested` as
   false, `state` as `not-requested`, and zero reported references. There is no
   ProductShape source of product intent or provider observation in this
   standalone fixture. `not-requested` is not a current observation or approval.
   Sources: `ADR-0000.md`, `ADR-0001.md`, `ADR-0002.md`, `CTX-reservation.md`,
   and the publication observation summary.
5. The synthetic review consumer pins `IF-RESERVE`. The fixture changes that
   source after creating the pin, and the published Explorer shows `stale 1`.
   The source no longer matches the recorded content signature, so it needs
   review. Stale does not prove that the architecture is wrong or approved.
   The reader should identify or open `IF-RESERVE`. Sources: the published
   Explorer detail for `IF-RESERVE.md` and the synthetic review consumer.

## Per-reader scorecard

Make one blank copy per reader. The six target slots are three technical and
three non-technical readers; they are planning slots, not completed sessions.
Record a brief answer/evidence note for each task, elapsed time, and navigation
trouble. Use no identifying details.

| Reader code | Audience                  | Elapsed time |
| ----------- | ------------------------- | ------------ |
|             | Technical / non-technical |              |

| Task | Score (0 or 1) | Brief answer and supporting view/source | Navigation trouble |
| ---- | -------------- | --------------------------------------- | ------------------ |
| 1    |                |                                         |                    |
| 2    |                |                                         |                    |
| 3    |                |                                         |                    |
| 4    |                |                                         |                    |
| 5    |                |                                         |                    |

Total: ____ / 5 Critical confusion: none / describe: ____________________

Correction needed: ____________________ Retest audience/result: ____________________

## Exercisability and synthetic stale fixture

The canonical fixture contains the sources named above and an independently
authored expected-relations manifest. `tests/architecture-publication.test.mjs`
creates the review consumer with the public `arcshape citations create`
command, changes the cited interface body, and verifies that the public
`arcshape citations verify` command reports stale. It then builds the
interactive folder and snapshot publications with current, proposed and
superseded units selected. The test checks the published F-CORE graph and
statuses, the `IF-RESERVE` stale count and source-loading behavior, and runs the
generated views in Chromium and Firefox. Those checks establish that the
sources and states used by all five prompts are present and navigable in the
actual generated output. They are automated exercisability checks, not human
comprehension results.
