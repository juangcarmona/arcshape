---
id: QR-READER-COMPREHENSION
type: quality-requirement
title: Make Architecture Views Understandable to Non-Technical Readers
status: active
quality-attribute: comprehensibility
applies-to:
- JRN-UNDERSTAND-ARCHITECTURE
- UC-READ-ARCHITECTURE
verification:
- scenario: A reader without architecture-specialist knowledge can use the architecture view to explain the system's purpose and identify its major components and relationships.
- scenario: The desktop Explorer passes the defined five-task comprehension protocol with three technical and three non-technical representative readers, separately from automated interaction/accessibility checks.
uses-terms:
- TERM-ARCHITECTURE-VIEW
---

## Requirement

The architecture view must help technical and non-technical readers understand the system purpose, major components, relationships, decisions and source authority. Desktop exploration must preserve context while moving between overview, graph and detail, with current/proposed/superseded status and content-signature meaning clearly distinguished.

## Measurement

Proposed acceptance protocol: use the synthetic F-CORE fixture and a fixed answer key reviewed against its canonical architecture before sessions. Recruit at least three representative technical and three non-technical readers, reporting roles and results without treating six people as population-wide statistical proof. No coaching during task answers; readers may navigate the provided views and sources.

Five tasks: (1) explain the system purpose and name two major blocks; (2) follow the reservation interface through a relevant runtime/deployment relationship without confusing composition with placement; (3) identify the current decision and an associated risk or quality condition for an interface change; (4) distinguish current architecture from a proposal/superseded decision and identify which source owns product intent; (5) interpret a stale content citation as requiring review rather than proof of a wrong/approved design, and find the cited source.

Each participant must answer at least four of five tasks correctly according to the answer key. Any critical confusion about current versus proposed architecture, product authority or signatures as approval requires a design/documentation correction and retest of that failure with the affected audience. Record timings, answers and usability observations, with keyboard/touch access available. Automated accessibility/interaction passes do not constitute human comprehension acceptance. This protocol and its target are proposed for acceptance with this Product Change; no human evaluation is claimed to have occurred.

Implementation and protocol preparation are assessed separately from actual human results. The proposed stable-release policy requires this accepted protocol to pass before declaring the new Explorer eligible for stable publication. An explicit accepted product-policy revision may change that gate; an unrun or failed study cannot be silently waived or counted as a pass. The owner accepted this product policy as Q2 in this session. Automated interaction qualification and closing an implementation task do not certify comprehension. Study notes remain local and non-identifying; no audio/video/screen recording or participant data is sent to AI services.
