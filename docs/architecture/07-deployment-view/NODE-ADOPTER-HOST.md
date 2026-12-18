---
id: NODE-ADOPTER-HOST
type: infrastructure-node
title: Adopter Node.js host
summary: Supplies the local Node.js runtime and repository filesystem used by the CLI.
arc42-section: "07"
status: current
schema: arcshape/v1
responsibility: Provides the supported Node.js runtime and local filesystem access for an explicitly invoked application.
evidence:
  - path: packages/cli/package.json
  - path: docs/architecture/07-deployment-view/README.md
---

# Adopter Node.js host

The host is an infrastructure role in the supported local topology. Its particular machine, operating system and cloud provider are not inferred. It is distinct from the software application assigned to it.
