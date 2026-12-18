# Declared C4 navigation

Runtime source: `8bfae1afc56989d7cabc5eaa261435b03dcff732`, tree `1ccc81e221be65945b7b59d41db572bc3f47b129`. Integrating the checked PR177 merge changes parents only; the tree remains identical. Issues #174/#176 own the profile contract/navigation, with #139/#140/#142 integration.

## Real path

Start in arc42 section 03 and select the system in its existing diagram. Enter the context Explorer, open the container refinement, select the local application and enter its six components. Ancestor links lead back through the authored hierarchy. Runtime and local deployment are separate associated perspectives. A component without an authored code refinement says so explicitly. Return restores the original diagram and selection.

![System context](context-level.png)

![Container scope](container-level.png)

![Six components inside the same application](component-level.png)

![Separate local deployment perspective](deployment-perspective.png)

## Evidence and limits

- Exact-source interactive build: both Chromium156.0.8078.4 and Firefox157.0 pass 6/6 tests at 1440×900 and 1920×1080. The suite includes original native click/clear/return, C4 HTTP/local-file dark journeys, keyboard/touch controls, ancestor links, fitted maps, absent code, unpublished parent/related targets, and no page errors/external runtime requests.
- Sol independently reviewed the exact source, passed 29 focused tests and separately replayed both F-CORE golden cases. Root's corrected broader regression run passed 217 tests in 10 files. Formatting, lint, typecheck, generated schemas, build, architecture links, strict change validation and product citation checks passed.
- The first regression attempt found two stale golden hashes. Old/new compilers on identical F-CORE inputs produce exactly the same 25 nodes and 88 edges; only compilerVersion and its derived scopeFingerprint differ. Normalizing those two fields recovers the original exact byte hash. Both initial failure and corrected logs plus independent parity data are retained.
- All 60 original diagram assets remain byte-identical. The application and dispatcher are distinct records; the original container figure now explicitly binds the application. Component purpose is decomposition/responsibilities, not an inferred call graph. Deployment records describe the documented local topology, not a customer's observed production environment.
- Existing assurance now builds the source-pinned architecture fixture and executes this walkthrough in both required engines. Its public summary requires both outcomes to succeed; actual summary-script tests exercise nine outcome combinations. Safari/WebKit and macOS ARM remain outside the required matrix.
- The receipt hashes 56 captures and the inventory hashes 179 generated files. Four representative captures are committed here; the full matrix remains at the recorded original cache path.

This is implementation evidence. Owner visual acceptance, remaining epic latency qualification, CI/merge/site deployment and package publication are separate. No package version, tag or release is requested.
