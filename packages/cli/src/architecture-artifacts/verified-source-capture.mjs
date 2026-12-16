const DEFAULT_MAX_BYTES = 64 * 1024 * 1024;
const DEFAULT_MAX_ENTRIES = 20_000;

export function createVerifiedSourceByteCollector(limits = {}) {
  return {
    entries: new Map(),
    totalBytes: 0,
    failed: false,
    maxBytes: limits.maxBytes ?? DEFAULT_MAX_BYTES,
    maxEntries: limits.maxEntries ?? DEFAULT_MAX_ENTRIES,
    roles: limits.roles ?? ["architecture", "consumer"],
  };
}

export function appendVerifiedSourceBytes(collector, item, bytes) {
  if (
    !collector ||
    collector.failed ||
    !item.roles.some((role) => collector.roles.includes(role))
  )
    return;
  const totalBytes = collector.totalBytes + bytes.length;
  if (
    collector.entries.size >= collector.maxEntries ||
    totalBytes > collector.maxBytes
  ) {
    collector.entries.clear();
    collector.totalBytes = 0;
    collector.failed = true;
    return;
  }
  collector.entries.set(item.path, bytes);
  collector.totalBytes = totalBytes;
}

/**
 * Retain references to source buffers already read by the graph owner's
 * confirming inventory. The caller uses them only after that inventory
 * matches the returned graph snapshot.
 */
export function createVerifiedSourceCapture(
  graph,
  scope,
  sourceEntries,
  limits = {},
) {
  const maxBytes = limits.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxEntries = limits.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const eligible = scope?.inventory?.filter((item) =>
    item.roles.some((role) => ["architecture", "consumer"].includes(role)),
  );
  if (
    !graph ||
    !scope ||
    !(sourceEntries instanceof Map) ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 0 ||
    !Number.isSafeInteger(maxEntries) ||
    maxEntries < 0 ||
    sourceEntries.size > maxEntries ||
    !Array.isArray(eligible) ||
    sourceEntries.size !== eligible.length
  )
    return undefined;

  const inventory = new Map(scope.inventory.map((item) => [item.path, item]));
  const entries = new Map();
  const discard = () => {
    entries.clear();
    return undefined;
  };
  let totalBytes = 0;
  for (const [path, bytes] of sourceEntries) {
    const item = inventory.get(path);
    if (
      !item ||
      !item.roles.some((role) => ["architecture", "consumer"].includes(role)) ||
      !Buffer.isBuffer(bytes) ||
      bytes.length !== item.bytes
    )
      return discard();
    totalBytes += bytes.length;
    if (totalBytes > maxBytes) return discard();
    entries.set(path, {
      roles: [...item.roles],
      rawDigest: item.rawDigest,
      byteLength: item.bytes,
      bytes,
    });
  }

  return {
    scopeFingerprint: graph.scopeFingerprint,
    inventoryFingerprint: graph.inventoryFingerprint,
    entries,
  };
}

export function clearVerifiedSourceCapture(capture) {
  capture?.entries?.clear();
}
