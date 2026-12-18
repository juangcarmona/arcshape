---
id: ENV-ADOPTER-LOCAL
type: deployment-environment
title: Local adopter execution
summary: Runs the installed tooling against a repository selected by its maintainer.
arc42-section: "07"
status: current
schema: arcshape/v1
purpose: Execute ArcShape locally with repository access and the supported Node.js runtime, without an ArcShape backend.
evidence:
  - path: packages/cli/package.json
  - path: docs/architecture/07-deployment-view/README.md
---

# Local adopter execution

This describes the supported local execution topology, rather than a named customer's production environment. The maintainer chooses the repository and explicitly invokes operations. It does not imply publication, cloud provisioning or access to an external provider.
