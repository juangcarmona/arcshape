import { createHash } from "node:crypto";

/**
 * Compute a SHA-256 pin over exactly the supplied evidence bytes.
 * Uint8Array views, including Buffer subarrays, are hashed only within their
 * byteOffset/byteLength bounds. The input is never decoded or modified.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function digestEvidenceBytes(bytes) {
  if (!(bytes instanceof Uint8Array)) {
    throw new TypeError("Evidence digest input must be a Uint8Array");
  }

  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}
