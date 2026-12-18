---
id: DEP-CLI-LOCAL
type: deployment
title: CLI application on the adopter host
summary: Assigns the local CLI application to its Node.js host in the local execution environment.
arc42-section: "07"
status: current
schema: arcshape/v1
software: BLK-CLI-APPLICATION
target: NODE-ADOPTER-HOST
environment: ENV-ADOPTER-LOCAL
evidence:
  - path: packages/cli/package.json
  - path: docs/architecture/07-deployment-view/README.md
---

# CLI application on the adopter host

This assignment records where the application executes in the supported local topology. It does not change the application's logical composition or turn its host into a software component.
