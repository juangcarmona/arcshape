import { readFileSync, writeFileSync } from "node:fs";

export function writeOrCheck(path, expected, mode) {
  if (mode === "--check") {
    let actual;
    try {
      actual = readFileSync(path, "utf8");
    } catch {
      throw new Error(`Generated schema is missing: ${path}`);
    }
    if (actual !== expected)
      throw new Error(`Generated schema is stale: ${path}`);
    return false;
  }
  if (mode !== "--write")
    throw new Error(
      "Choose --check (read-only verification) or --write (explicit generation).",
    );
  writeFileSync(path, expected);
  return true;
}
