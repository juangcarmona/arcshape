---
id: VIEW-CLI-DEPLOYMENT
type: architecture-view
title: Local CLI deployment
summary: Relates the application, its Node.js host and the supported local execution environment.
arc42-section: "07"
status: current
schema: arcshape/v1
includes:
  - BLK-CLI-APPLICATION
  - NODE-ADOPTER-HOST
  - ENV-ADOPTER-LOCAL
  - DEP-CLI-LOCAL
view-profile:
  purpose: Locate the CLI application on its host and environment without confusing deployment with software composition.
  perspective: deployment
  scope: BLK-CLI-APPLICATION
---

# Local CLI deployment

This perspective selects the explicit software, target and environment assignment. The enclosing application is the same one used by the container and component views. Hosting topology is a separate concern from C4 software decomposition.

The [section 07 deployment diagram](./README.md#published-artifacts-and-adopter-deployment) remains in its original location and provides the broader publication boundaries. The selected graph here focuses on local execution; it does not invent an actual provider or customer deployment.
