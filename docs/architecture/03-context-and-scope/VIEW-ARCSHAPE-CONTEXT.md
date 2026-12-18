---
id: VIEW-ARCSHAPE-CONTEXT
type: architecture-view
title: ArcShape system context
summary: Starts at the tooling boundary and its maintainer before entering the executable application.
arc42-section: "03"
status: current
schema: arcshape/v1
includes:
  - BLK-ARCSHAPE
  - STK-MAINTAINER
view-profile:
  purpose: Explain the local tooling boundary and its maintainer, then enter the declared container view.
  perspective: static
  scope: BLK-ARCSHAPE
  c4-level: context
diagrams:
  - source: ./diagrams/context.archify.json
    nodes:
      arcshape: BLK-ARCSHAPE
      maintainer: STK-MAINTAINER
---

# ArcShape system context

The existing section 03 context diagram is the entry into this authored C4 path. Its “ArcShape CLI” figure presents the tooling system as a black box. The next view opens that boundary to identify its local executable application. Other original context figures remain readable and explicitly unbound until their identities are authored.

The scope is the ArcShape tooling system. The related container and component views retain canonical identities and source attribution; graphical zoom does not change the declared abstraction level.
