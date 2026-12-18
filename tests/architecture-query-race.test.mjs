import { beforeEach, describe, expect, it, vi } from "vitest";
import { futimes } from "node:fs";
import {
  cp,
  mkdtemp,
  mkdir,
  open,
  readFile,
  readdir,
  realpath,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const race = vi.hoisted(() => ({ configure: undefined }));

vi.mock(
  "../packages/cli/src/architecture-artifacts/graph.mjs",
  async (load) => {
    const actual = await load();
    return {
      ...actual,
      configureArchitectureQueryRace: (configure) => {
        race.configure = configure;
      },
      verifyArchitectureGraphSnapshot: async (...args) => {
        await race.configure?.();
        return actual.verifyArchitectureGraphSnapshot(...args);
      },
    };
  },
);

import { runArchitectureQuery } from "../packages/cli/src/architecture-artifacts/queries.mjs";
import { configureArchitectureQueryRace } from "../packages/cli/src/architecture-artifacts/graph.mjs";

const example = resolve(
  "packages/cli/src/templates/architecture/examples/f-core",
);
const sourceRaceFixtureTimeout = process.platform === "win32" ? 20_000 : 5_000;

async function fixture() {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), "arcshape-query-race-")),
  );
  await mkdir(join(root, "docs/architecture/f-core"), { recursive: true });
  await cp(
    join(example, "artifacts"),
    join(root, "docs/architecture/f-core/artifacts"),
    { recursive: true },
  );
  return root;
}

async function fileInventory(root, directory = "") {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((left, right) =>
    left.name.localeCompare(right.name),
  )) {
    const relative = join(directory, entry.name);
    if (entry.isDirectory())
      files.push(...(await fileInventory(root, relative)));
    else
      files.push([
        relative,
        (await readFile(join(root, relative))).toString("base64"),
      ]);
  }
  return files;
}

async function run(root) {
  let output = "";
  let error = "";
  const result = await runArchitectureQuery(
    [
      "context",
      "--id",
      "IF-RESERVE",
      "--purpose",
      "decision",
      "--format",
      "json",
    ],
    {
      root,
      stdout: { write: (value) => (output += value) },
      stderr: { write: (value) => (error += value) },
    },
  );
  return { ...result, output, error };
}

async function sameSizeEdit(path, replacement) {
  const handle = await open(path, "r+");
  try {
    const before = await handle.stat();
    const content = await handle.readFile("utf8");
    const updated = content.replace(
      /authored (?:synthetic|fictional|imaginary) contract example/,
      replacement,
    );
    if (updated === content) throw new Error("Race marker was not found.");
    if (Buffer.byteLength(updated) !== Buffer.byteLength(content))
      throw new Error("Race edit must preserve source size.");
    await handle.write(updated, 0, "utf8");
    await new Promise((resolve, reject) => {
      futimes(handle.fd, before.atime, before.mtime, (error) =>
        error ? reject(error) : resolve(),
      );
    });
  } finally {
    await handle.close();
  }
}

function recordExpectedSameSizeEdit(inventory, relativePath, replacement) {
  const entry = inventory.find(([path]) => path === relativePath);
  if (!entry)
    throw new Error(`Expected race source is missing: ${relativePath}`);
  const content = Buffer.from(entry[1], "base64").toString("utf8");
  const updated = content.replace(
    /authored (?:synthetic|fictional|imaginary) contract example/,
    replacement,
  );
  if (updated === content)
    throw new Error("Expected race marker was not found.");
  entry[1] = Buffer.from(updated).toString("base64");
}

describe("architecture query source-change protocol", () => {
  beforeEach(() => configureArchitectureQueryRace(undefined));

  it(
    "retries a same-size, restored-mtime edit and emits only the retried revision",
    async () => {
      const root = await fixture();
      const path = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      try {
        const expectedInventory = await fileInventory(root);
        configureArchitectureQueryRace(async () => {
          configureArchitectureQueryRace(undefined);
          await sameSizeEdit(path, "authored fictional contract example");
          recordExpectedSameSizeEdit(
            expectedInventory,
            join("docs/architecture/f-core/artifacts", "IF-RESERVE.md"),
            "authored fictional contract example",
          );
        });
        const result = await run(root);
        expect(result.exitCode, result.error).toBe(0);
        const data = JSON.parse(result.output);
        const item = data.items.find(({ id }) => id === "arcshape:IF-RESERVE");
        expect(item.body).toContain("authored fictional contract example");
        expect(item.body).not.toContain("authored synthetic contract example");
        expect(data.sourceSnapshotFreshness).toBe("verified-before-emission");
        expect(await fileInventory(root)).toEqual(expectedInventory);
      } finally {
        configureArchitectureQueryRace(undefined);
        await rm(root, { recursive: true, force: true });
      }
    },
    sourceRaceFixtureTimeout,
  );

  it("returns SOURCE_CHANGED after the second shared snapshot check also observes an edit", async () => {
    const root = await fixture();
    const path = join(root, "docs/architecture/f-core/artifacts/IF-RESERVE.md");
    const revisions = [
      "authored fictional contract example",
      "authored imaginary contract example",
    ];
    let edits = 0;
    try {
      const expectedInventory = await fileInventory(root);
      configureArchitectureQueryRace(async () => {
        if (edits >= revisions.length) return;
        const replacement = revisions[edits++];
        await sameSizeEdit(path, replacement);
        recordExpectedSameSizeEdit(
          expectedInventory,
          join("docs/architecture/f-core/artifacts", "IF-RESERVE.md"),
          replacement,
        );
      });
      const result = await run(root);
      expect(edits).toBe(2);
      expect(result.exitCode).toBe(1);
      expect(result.output).toBe("");
      expect(result.error).toContain("SOURCE_CHANGED");
      expect(await fileInventory(root)).toEqual(expectedInventory);
    } finally {
      configureArchitectureQueryRace(undefined);
      await rm(root, { recursive: true, force: true });
    }
  });
});
