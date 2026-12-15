import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeOrCheck } from "../packages/cli/scripts/schema-output.mjs";

describe("generated schema output", () => {
  it("checks drift without changing the existing bytes", () => {
    const directory = mkdtempSync(join(tmpdir(), "arcshape-schema-"));
    const path = join(directory, "schema.json");
    const stale = Buffer.from('{"old":true}\n');
    writeFileSync(path, stale);
    try {
      expect(() => writeOrCheck(path, '{"new":true}\n', "--check")).toThrow(
        "Generated schema is stale",
      );
      expect(readFileSync(path)).toEqual(stale);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
