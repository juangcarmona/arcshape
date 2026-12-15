---
pdac-scope: cited
---

# Tasks

## 1. Add decision-state fixture examples

- [x] 1.1 Add synthetic `ADR-0000` (superseded) and `ADR-0002` (current), preserve `ADR-0001` as proposed, and add ordinary links from related reservation quality, risk, interface, and block artifacts; verify the fixture text labels the states as synthetic and makes no real approval or runtime-conformance claim.
<!-- pdac:cite id="QR-READER-COMPREHENSION" digest="sha256:86bf1fb9e05ee4d39b753960248048d0e719eeca4d7081151c3bac8fad9f3b67" -->

- [x] 1.2 Update the independently authored F-CORE expected manifest for the two files, identities, and authored links; verify the original 23 identities remain and all 19 kinds are still represented.

## 2. Verify decision graph and fixture contract

- [x] 2.1 Extend the F-CORE tests to assert the three explicit ADR states, valid `ADR-0002 supersedes ADR-0000` edge, linked reservation paths, and validator rejection of a mutation that closes a supersession cycle; verify focused architecture artifact and template tests pass.
<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

- [x] 2.2 Run repository checks, strict OpenSpec validation, architecture schema checks, and OpenSpec citation verification; verify the change makes no existing reader compatibility, UI, human-study, or #135 F-PRODUCT integration acceptance claim.

## Workflow follow-up

- Submit for code review before syncing or archiving the OpenSpec change.
- Keep reader-comprehension user study and final qualification at 0/3 until separate human evaluation is completed.
