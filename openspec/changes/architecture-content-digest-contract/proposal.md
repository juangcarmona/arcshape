<!-- pdac-scope: cited -->

# Proposal

## Why

Architecture citation implementations need one stable, independently testable rule for the bytes covered by a whole-file content signature. Freezing the versioned byte contract and exact cross-platform vectors before implementation prevents platform line-ending or text-decoding behavior from silently changing citation state.

## What Changes

- Define the standalone `sha256-v1` architecture digest namespace and its byte-level normalization and hashing contract, conforming to the public PDaC digest payload semantics without changing PDaC grammar or behavior.
- Publish fixed LF, CRLF, lone-CR, Unicode NFC/NFD, BOM, trailing-whitespace, and invalid-UTF-8 conformance cases, including exact expected normalized bytes and digests where valid.
- Define whole-file input and self/cyclic pin behavior so citation resolution can diagnose cycles without excluding authored text or iterating hashes.
- Keep this slice to the digest helper contract and vectors. Citation grammar parsing, stable-ID resolution, create/verify commands, and drift reporting remain later #134 work after #130's registry contract is admitted.

## Capabilities

### New Capabilities

- `architecture-content-digest`: Defines the versioned whole-file architecture content signature and its exact byte-level conformance contract.

### Modified Capabilities

None.

## Impact

- Planned helper boundary: `packages/cli/src/architecture-artifacts/citations/digest-v1.mjs`, exporting pure byte normalization and `sha256-v1:<hex>` computation. Strict UTF-8 target validation remains a caller responsibility and must happen before a target can be reported current.
- Fixed vectors establish equal normalized digest payloads for LF, CRLF, and lone-CR forms; preserve all non-line-ending bytes including BOM and trailing whitespace; and distinguish Unicode NFC from NFD.
- Product authority is `FR-ARCHITECTURE-CITATIONS`, with the cite-content use case and citation term as supporting context. Related artifacts were checked via impact: `TERM-ARCHITECTURE-ARTIFACT`, `TERM-ARCHITECTURE-DOCUMENTATION`, `UC-VALIDATE-ARCHITECTURE`, `FR-ARCHITECTURE-IMPACT`, `FR-CLI-COMMANDS`, `ACT-AI-ASSISTANT`, `ACT-REPOSITORY-MAINTAINER`, `BC-ARCHITECTURE-KNOWLEDGE`, and `BR-PRODUCT-DEFINITION-AUTHORITY`. They are not altered by this byte-contract slice; parser/resolver and CLI behavior remain outside its implementation scope.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->
