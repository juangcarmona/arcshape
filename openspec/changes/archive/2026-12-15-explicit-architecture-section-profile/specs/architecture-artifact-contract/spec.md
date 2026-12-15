<!-- pdac-scope: cited -->

## ADDED Requirements

### Requirement: Project section profiles define expected coverage
Project configuration MAY declare a non-empty, unique `section-profile` list of section codes 01–12. When omitted, expected coverage MUST be all twelve. The profile only defines expected coverage; it MUST NOT change discovery or require a folder or typed artifact.

<!-- pdac:cite id="FR-ARCHITECTURE-ARTIFACTS" digest="sha256:e2e407546e49a081d0e0c4252f284671687152ed272c5f61f6d68459688be0ef" -->

#### Scenario: Omitted profile keeps the legacy complete expectation
- **WHEN** a valid project configuration omits `section-profile`
- **THEN** expected coverage contains sections 01 through 12 and remains distinguishable from an explicitly declared profile

#### Scenario: Declared partial profile narrows expected coverage
- **WHEN** configuration declares `section-profile: ["01", "05", "09"]`
- **THEN** expected coverage contains exactly sections 01, 05 and 09 in canonical order, independent of which section folders exist

#### Scenario: Invalid profile declaration is rejected
- **WHEN** `section-profile` is empty, contains a duplicate, or contains a code outside 01 through 12
- **THEN** project configuration conformance rejects the declaration

#### Scenario: Typed membership does not declare a section
- **WHEN** a discovered typed artifact declares an `arc42-section` outside the configured profile
- **THEN** the artifact remains discovered and the section is reported as unlisted; membership does not silently expand the expected profile or alter the existing containing-section rule
