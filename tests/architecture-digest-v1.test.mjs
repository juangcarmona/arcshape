import { describe, expect, it } from "vitest";
import {
  computeArchitectureDigestV1,
  normalizeArchitectureDigestBytes,
} from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";

const vectors = [
  [
    "LF",
    "23204172636869746563747572650a6c696e650a",
    "3e8d41648428b23e09527ed5b48c9fcce2e7d68d470cb27075885def65134f61",
  ],
  [
    "CRLF",
    "23204172636869746563747572650d0a6c696e650d0a",
    "3e8d41648428b23e09527ed5b48c9fcce2e7d68d470cb27075885def65134f61",
  ],
  [
    "lone CR",
    "23204172636869746563747572650d6c696e650d",
    "3e8d41648428b23e09527ed5b48c9fcce2e7d68d470cb27075885def65134f61",
  ],
  [
    "Unicode NFC",
    "636166c3a90a",
    "7b49b9e063bd91a4f9252b413261f5557b9c570aa61516989499f64a62dbcdd6",
  ],
  [
    "Unicode NFD",
    "63616665cc810a",
    "dcc492420fc77018ce8b7eb59458568e7901e9751194f4dbe7a1044ca16ccd2e",
  ],
  [
    "trailing space and tab",
    "7461696c20090a",
    "ab170bdc24573ccb202f90b2319211b44a9c5a4a285bffe581b0886f78ee2c38",
  ],
  [
    "no trailing whitespace",
    "7461696c0a",
    "bc2d901b7d0a8558810c4f24b4cf8ae94efb29e3e4d10f4349a3b1e63ef96e7d",
  ],
  [
    "leading UTF-8 BOM",
    "efbbbf23204172636869746563747572650a",
    "6b91c54d893127f88cffeb05afa1a20e8f959fdd513e99d46bce3022ce252972",
  ],
  [
    "no BOM",
    "23204172636869746563747572650a",
    "2e7cb38229f7877e569cc05dd9c8fb71b30954ad2c9978328d69f5d377f81505",
  ],
  [
    "whole-file marker bytes",
    "232057686f6c652d66696c65206d61726b657220766563746f720a3c212d2d2061726373686170653a63697465206469676573743d227368613235362d76313a3031323334353637383961626364656630313233343536373839616263646566303132333435363738396162636465663031323334353637383961626364656622202d2d3e0a",
    "8afd4682df0b83745702db002c4b61e18c9441c729348adca32c8ab24c8c1a93",
  ],
];

describe("architecture digest v1", () => {
  it.each(vectors)(
    "matches the frozen %s byte vector",
    (_name, inputHex, expectedHex) => {
      const input = Buffer.from(inputHex, "hex");
      const original = Buffer.from(input);
      expect(computeArchitectureDigestV1(input)).toBe(
        `sha256-v1:${expectedHex}`,
      );
      expect(input).toEqual(original);
    },
  );

  it("normalizes CRLF and lone CR while retaining only the supplied view", () => {
    const backing = Buffer.from([0x78, 0x0d, 0x0a, 0x79, 0x0d, 0x7a]);
    const view = backing.subarray(1, 5);
    expect(Array.from(normalizeArchitectureDigestBytes(view))).toEqual([
      0x0a, 0x79, 0x0a,
    ]);
    expect(backing).toEqual(Buffer.from([0x78, 0x0d, 0x0a, 0x79, 0x0d, 0x7a]));
  });

  it.each(["text", new DataView(new ArrayBuffer(1)), null])(
    "rejects non-byte input %s",
    (input) => {
      expect(() => normalizeArchitectureDigestBytes(input)).toThrow(TypeError);
      expect(() => computeArchitectureDigestV1(input)).toThrow(TypeError);
    },
  );
});
