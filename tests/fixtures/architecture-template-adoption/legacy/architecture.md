# Legacy architecture narrative

The reservation service accepts create requests from the household client. The service validates the period, stores a reservation, and returns its identity. The surrounding prose, diagrams, and rationale remain useful to maintainers.

## 9. Architecture Decisions

### ADR-007: Keep reservation writes in one service

The reservation service owns create and cancellation operations. This decision remains in the existing ADR collection under section 09.

## Deployment notes

The service runs in the production application environment with durable storage. This paragraph remains authored narrative and is not converted as part of extracting one interface.
