import { createHash } from "node:crypto";

/**
 * Normalize architecture citation bytes without decoding or mutating input.
 * CRLF and lone CR bytes become LF; every other visible byte is preserved.
 * @param {Uint8Array} bytes
 * @returns {Uint8Array}
 */
export function normalizeArchitectureDigestBytes(bytes) {
  if (!(bytes instanceof Uint8Array)) {
    throw new TypeError("Architecture digest input must be a Uint8Array");
  }

  const normalized = new Uint8Array(bytes.byteLength);
  let outputIndex = 0;
  for (let inputIndex = 0; inputIndex < bytes.byteLength; inputIndex += 1) {
    const byte = bytes[inputIndex];
    if (byte === 0x0d) {
      normalized[outputIndex] = 0x0a;
      outputIndex += 1;
      if (bytes[inputIndex + 1] === 0x0a) inputIndex += 1;
    } else {
      normalized[outputIndex] = byte;
      outputIndex += 1;
    }
  }

  return normalized.subarray(0, outputIndex);
}

/**
 * Compute the versioned whole-file architecture SHA-256 digest.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function computeArchitectureDigestV1(bytes) {
  const normalized = normalizeArchitectureDigestBytes(bytes);
  const hex = createHash("sha256").update(normalized).digest("hex");
  return `sha256-v1:${hex}`;
}
