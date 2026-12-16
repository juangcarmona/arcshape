# Tasks

<!-- pdac-scope: cited -->

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->
<!-- pdac:cite id="FR-ARCHITECTURE-GRAPH" digest="sha256:2de3662adbd2ce820797778a561fc0eb242979730cc46d554e05ba458fe0c049" -->
<!-- pdac:cite id="QR-ARCHITECTURE-QUERY-LATENCY" digest="sha256:dbb3e42ea4cab77ead09050c97e84d50a3556213fc09673c9a2232dd78563711" -->

## 1. Generate from the existing authority

- [x] 1.1 Extend the existing registry-backed generator to emit deterministic CommonJS standalone project-validator code with current AJV options; verify two generation runs are byte-identical, `--check` covers schema and code, and a deliberately stale generated sibling is rejected without changing sources.
- [x] 1.2 Switch only the lazy project-validator getter to that generated function; verify independently expected valid and invalid configurations and exact old/new public diagnostic arrays, retaining wrapper-only rules, locations and lazy artifact-schema behavior. Document ownership and regeneration beside the generator/API.

## 2. Verify startup and distribution

- [x] 2.1 Measure fresh-process complete public-wrapper and CLI behavior on the same fixtures before/after; record exact source/schema/Node/host, samples, bytes and module loading, and verify no AJV compiler or browser/publication dependency loads on the fresh cached metadata route. Keep exploratory observations separate from accepted full S/L performance qualification.
- [x] 2.2 Verify the actual packed tarball includes and resolves the generated sibling with its existing lightweight runtime dependencies and public API; record bytes/files under current finite package guards and ensure the installed configuration checks retain the same success/error behavior.

## 3. Integrate and record

- [x] 3.1 Run applicable schema-generation, formatting, lint, type, build and focused conformance checks, strict native validation and current PDaC provider enumeration; refresh only consumption pins changed by this work and record actual results without claiming full epic eligibility.

## Workflow follow-up

- Obtain exact Sol source review and fix findings before integrating the implementation into the isolated candidate.
- Archive only when tracked work is actually complete; `skip_specs: true` means there is no spec delta to synchronize.
- Final S/L/platform/provider/browser measurements and six real readers remain #142/#143 qualification; this optimization does not imply a release-line merge or publication.
