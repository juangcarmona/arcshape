<!-- pdac-scope: cited -->

# Design

## Context

ProductShape already publishes the matching digest byte rule. The architecture digest is a separate namespace and must be implemented locally without a ProductShape runtime dependency. The #130 architecture-artifact registry was admitted narrowly for its stable artifact vocabulary, whole-file unit, and namespace policy from commit `859e07f42aa31c65aeaed2243fcfd6dcddcfac75`. This helper uses none of that revision's schemas or conformance helpers; those remain outside the admission.

<!-- pdac:cite id="FR-ARCHITECTURE-CITATIONS" digest="sha256:c048439bf6d2610e12f9cae2dab226f376ee2231937b27512202acc974eb12ad" -->
<!-- pdac:cite id="TERM-ARCHITECTURE-CITATION" digest="sha256:f374e91943772c34b43120414adece219806ad386c267571d7ecf09236b44034" -->

## Goals / Non-Goals

**Goals:**

- Make normalization and hashing a pure, byte-oriented helper at `packages/cli/src/architecture-artifacts/citations/digest-v1.mjs`.
- Return the architecture version marker `sha256-v1:<lowercase-hex>` while matching the public PDaC `sha256:<hex>` payload for identical normalized inputs.
- Keep strict UTF-8 target validation separate from the byte helper.

**Non-Goals:**

- Parsing or writing citation markers, resolving artifact IDs, consumer-root discovery, verification states, or create/verify CLI commands.
- Implementing registry behavior before the actual #130 contract revision is admitted.
- Changing the PDaC marker grammar, digest namespace, or implementation.

## Decisions

### Normalize bytes before hashing

The helper accepts bytes (`Uint8Array`/`Buffer`), replaces CRLF with one LF byte and each remaining CR with LF, preserves all other bytes, and applies SHA-256 to that normalized byte sequence. It does not decode and re-encode text or perform Unicode normalization. This preserves BOM, whitespace, and original Unicode byte representation. A text-first helper could accidentally remove or rewrite those bytes and is rejected.

The helper is pure and does not mutate its input. Its public result is `sha256-v1:<hex>`; tests compare only the hex payload to the public ProductShape CLI's `sha256:<hex>` record so the two marker namespaces cannot be confused.

### Keep target validation outside the digest helper

The digest helper remains byte-oriented and does not choose decoding behavior. Strict UTF-8 validation and invalid-target reporting belong to the later citation resolver, before it compares signature state. The leading BOM may be ignored by a Markdown/frontmatter reader, but the original BOM bytes remain in the digest input. This slice does not implement that validation boundary.

### Hash the complete authored target

The caller supplies the complete authored artifact bytes, including frontmatter, prose, whitespace, BOM, and any citation marker comments. There is no marker stripping or iterative convergence. The target resolver must exclude generated/build output from its canonical source inventory; the byte helper has no generated-file policy. A higher-level verifier diagnoses self-referential and cyclic pinned citations without claiming they are current.

### Freeze exact vectors

The following byte vectors were independently checked with the public ProductShape `prodshape cite --id FR-ARCHITECTURE-CITATIONS --file <fixture>` command. The displayed `sha256-v1` result is the architecture marker output; its hexadecimal payload equals the emitted PDaC `sha256` digest.

| Case | Input bytes (hex) | Normalized bytes (hex) | Expected architecture digest |
| --- | --- | --- | --- |
| LF | `23204172636869746563747572650a6c696e650a` | `23204172636869746563747572650a6c696e650a` | `sha256-v1:3e8d41648428b23e09527ed5b48c9fcce2e7d68d470cb27075885def65134f61` |
| CRLF | `23204172636869746563747572650d0a6c696e650d0a` | `23204172636869746563747572650a6c696e650a` | `sha256-v1:3e8d41648428b23e09527ed5b48c9fcce2e7d68d470cb27075885def65134f61` |
| Lone CR | `23204172636869746563747572650d6c696e650d` | `23204172636869746563747572650a6c696e650a` | `sha256-v1:3e8d41648428b23e09527ed5b48c9fcce2e7d68d470cb27075885def65134f61` |
| Unicode NFC (`café`) | `636166c3a90a` | `636166c3a90a` | `sha256-v1:7b49b9e063bd91a4f9252b413261f5557b9c570aa61516989499f64a62dbcdd6` |
| Unicode NFD (`cafe` + combining acute) | `63616665cc810a` | `63616665cc810a` | `sha256-v1:dcc492420fc77018ce8b7eb59458568e7901e9751194f4dbe7a1044ca16ccd2e` |
| Trailing space and tab | `7461696c20090a` | `7461696c20090a` | `sha256-v1:ab170bdc24573ccb202f90b2319211b44a9c5a4a285bffe581b0886f78ee2c38` |
| No trailing whitespace | `7461696c0a` | `7461696c0a` | `sha256-v1:bc2d901b7d0a8558810c4f24b4cf8ae94efb29e3e4d10f4349a3b1e63ef96e7d` |
| Leading UTF-8 BOM | `efbbbf23204172636869746563747572650a` | `efbbbf23204172636869746563747572650a` | `sha256-v1:6b91c54d893127f88cffeb05afa1a20e8f959fdd513e99d46bce3022ce252972` |
| No BOM | `23204172636869746563747572650a` | `23204172636869746563747572650a` | `sha256-v1:2e7cb38229f7877e569cc05dd9c8fb71b30954ad2c9978328d69f5d377f81505` |
| Whole-file marker bytes | `232057686f6c652d66696c65206d61726b657220766563746f720a3c212d2d2061726373686170653a63697465206469676573743d227368613235362d76313a3031323334353637383961626364656630313233343536373839616263646566303132333435363738396162636465663031323334353637383961626364656622202d2d3e0a` | `232057686f6c652d66696c65206d61726b657220766563746f720a3c212d2d2061726373686170653a63697465206469676573743d227368613235362d76313a3031323334353637383961626364656630313233343536373839616263646566303132333435363738396162636465663031323334353637383961626364656622202d2d3e0a` | `sha256-v1:8afd4682df0b83745702db002c4b61e18c9441c729348adca32c8ab24c8c1a93` |
| Invalid UTF-8 target | `c328` | No digest | Target validation fails before current-state comparison |

The whole-file marker case is the literal UTF-8 file `# Whole-file marker vector\n<!-- arcshape:cite digest="sha256-v1:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" -->\n`. Its marker-shaped comment is opaque input to the byte helper; this fixture does not establish parser grammar or assert a self-targeting current citation. The public ProductShape CLI emitted `sha256:8afd4682df0b83745702db002c4b61e18c9441c729348adca32c8ab24c8c1a93` for the same file.

### Migration Plan

No stored architecture citations exist at this slice's baseline, so there is no data migration. Later #134 parser/resolver work consumes this frozen versioned helper contract after #130 and #132 inputs are admitted.

## Risks / Trade-offs

- **[Risk]** A future implementation hashes decoded text or normalizes Unicode. **Mitigation:** Keep the helper byte-oriented and test every fixed vector against its literal bytes.
- **[Risk]** Architecture and ProductShape markers are confused because their digest payloads match. **Mitigation:** Emit and assert the distinct `sha256-v1:` architecture namespace; use PDaC only as a parity oracle.
- **[Risk]** A valid digest is mistaken for semantic approval. **Mitigation:** Preserve the product contract that signatures record reviewed content and do not prove truth, approval, or completeness.

<!-- pdac:cite id="UC-CITE-ARCHITECTURE" digest="sha256:1fbfb32bdaf175ddbf3c6e0058dd41e19c854b3843863d507b0297d45e425b99" -->
