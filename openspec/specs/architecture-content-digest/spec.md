# Architecture Content Digest Specification

<!-- pdac-scope: cited -->

## Purpose

Defines the byte-level contract for reproducible, versioned whole-file architecture content signatures before citation parsing and resolution are implemented.

## Requirements

### Requirement: Normalize architecture digest bytes deterministically

The architecture digest SHALL replace each CRLF and lone CR byte sequence with LF and SHALL preserve every other input byte unchanged.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Equivalent line endings
- **WHEN** identical UTF-8 content is supplied with LF, CRLF, or lone-CR line endings
- **THEN** each form normalizes to the same byte sequence and digest

#### Scenario: Preserve non-line-ending bytes
- **WHEN** inputs differ by a leading UTF-8 BOM, trailing spaces or tabs, or Unicode NFC versus NFD encoding
- **THEN** those byte differences remain in the normalized input and produce the corresponding distinct digest

### Requirement: Use the architecture-specific versioned SHA-256 namespace

The architecture digest SHALL compute SHA-256 over normalized bytes and expose the result as `sha256-v1:<lowercase-hex>`; its hexadecimal payload SHALL match the public PDaC `sha256:<hex>` payload for identical normalized bytes.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

#### Scenario: Match the public digest payload
- **WHEN** an input is normalized by the architecture contract and the public PDaC byte rule
- **THEN** both SHA-256 hexadecimal payloads are identical while the architecture result retains the `sha256-v1:` namespace

### Requirement: Accept byte-array views without mutating them

The normalization and digest helpers SHALL accept `Uint8Array` inputs, including Node `Buffer` and subarray views, SHALL use only the bytes visible through the supplied view, and SHALL NOT mutate the input. Other input types SHALL raise `TypeError`.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->

#### Scenario: Hash only the supplied view
- **WHEN** a caller supplies a subarray over a larger backing buffer
- **THEN** normalization and hashing use only that subarray's visible bytes

#### Scenario: Reject non-byte inputs
- **WHEN** a caller supplies a string, `DataView`, or other non-`Uint8Array` value
- **THEN** the helper raises `TypeError` without coercing or encoding the value

### Requirement: Hash every byte supplied to the digest helper

The digest helper SHALL hash all supplied bytes after line-ending normalization, without dropping frontmatter, whitespace, BOM, or citation marker bytes.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->

#### Scenario: Include bytes without selective exclusions
- **WHEN** supplied content differs by a frontmatter, prose, whitespace, BOM, or citation marker byte
- **THEN** the normalized byte input and resulting digest reflect that difference unless it is only CRLF or lone-CR normalization
