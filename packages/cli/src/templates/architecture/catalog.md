# Architecture template catalog

This compact index maps each registered kind to one focused body. Load the linked body only when the task needs that artifact family. Shared frontmatter is in [metadata guidance](metadata.md).

| Kind | Guidance | Load when |
| --- | --- | --- |
| `context-definition` | [Context-definition](families/context-definition.md) | Use for a locally owned architecture context; link product meaning only after reviewed binding. |
| `architecture-view` | [Architecture view](families/architecture-view.md) | Use to name a structural, runtime, or deployment view over stable artifact IDs. |
| `stakeholder` | [Stakeholder](families/stakeholder.md) | Use to record an actor and the concerns that shape architecture decisions. |
| `constraint` | [Constraint](families/constraint.md) | Use for a technical or environmental limit and the artifacts it applies to. |
| `solution-approach` | [Solution approach](families/solution-approach.md) | Use to explain an architecture choice and its rationale. |
| `participant` | [Participant](families/participant.md) | Use for an actor or external system participating in runtime behavior. |
| `building-block` | [Building block](families/building-block.md) | Use for a responsibility with an independent identity, review boundary, or reusable context. |
| `interface` | [Interface](families/interface.md) | Use for a contract exposed by a block, including compatibility and error behavior. |
| `connection` | [Connection](families/connection.md) | Use for one declared interaction between architecture elements. |
| `runtime-scenario` | [Runtime scenario](families/runtime-scenario.md) | Use for an observable flow through declared interfaces or connections. |
| `deployment-environment` | [Deployment environment](families/deployment-environment.md) | Use to describe the purpose and operational boundary of an environment. |
| `infrastructure-node` | [Infrastructure node](families/infrastructure-node.md) | Use for an infrastructure responsibility and optional containment. |
| `deployment` | [Deployment](families/deployment.md) | Use to map a software block to an infrastructure target and environment. |
| `crosscutting-concept` | [Crosscutting concept](families/crosscutting-concept.md) | Use for a design rule that applies across named artifacts or explicitly everywhere. |
| `architecture-decision` | [Architecture decision](families/architecture-decision.md) | Use for an explicit choice, its state, scope, and supersession links. |
| `quality-scenario` | [Quality scenario](families/quality-scenario.md) | Use for a measurable stimulus, response, and affected quality concern. |
| `risk` | [Risk](families/risk.md) | Use for an uncertain exposure and the artifacts it can affect. |
| `technical-debt` | [Technical debt](families/technical-debt.md) | Use for a known compromise, its cost, and affected artifacts. |
| `technical-term` | [Technical term](families/technical-term.md) | Use for a technical definition owned by architecture; cite external terminology when appropriate. |
