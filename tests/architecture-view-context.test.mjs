import { afterEach, describe, expect, it } from "vitest";
import {
  cp,
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import {
  runArchitectureQuery,
  runArchitectureQueryForCLI,
} from "../packages/cli/src/architecture-artifacts/queries.mjs";

const roots = [];
const checkout = "VIEW-SHOP-CHECKOUT";
const pathFor = (root, id) =>
  join(root, "docs/architecture/05-building-block-view", `${id}.md`);
async function fixture(legacy = false) {
  const root = await mkdtemp(join(tmpdir(), "arcshape-view-query-"));
  roots.push(root);
  await cp(
    legacy
      ? resolve(
          "packages/cli/src/templates/architecture/examples/f-core/artifacts",
        )
      : resolve("examples/online-store/docs"),
    legacy
      ? join(root, "docs/architecture/f-core/artifacts")
      : join(root, "docs"),
    {
      recursive: true,
    },
  );
  return root;
}
async function query(root, args, cli = false) {
  let output = "",
    error = "";
  const result = await (
    cli ? runArchitectureQueryForCLI : runArchitectureQuery
  )(args, {
    root,
    stdout: {
      write: (value) => {
        output += value;
      },
    },
    stderr: {
      write: (value) => {
        error += value;
      },
    },
  });
  return {
    ...result,
    output,
    error,
    data: output.startsWith("{") ? JSON.parse(output) : undefined,
  };
}
const request = (command = "graph", view = checkout) => [
  command,
  "--id",
  "BLK-ORDERS",
  "--view",
  view,
  "--format",
  "json",
  "--depth",
  "3",
];
async function inventory(root) {
  const files = [];
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const next = join(path, entry.name);
      if (entry.isDirectory()) await visit(next);
      else
        files.push([
          next.slice(root.length),
          (await readFile(next)).toString("base64"),
        ]);
    }
  }
  await visit(root);
  return files.sort(([a], [b]) => a.localeCompare(b));
}
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

// Repeated filesystem/CLI integration work uses the existing Windows allowance.
// This does not change the separately qualified query latency targets.
const integrationOptions = {
  timeout: process.platform === "win32" ? 20_000 : 5_000,
};
describe("authored-view query boundaries", integrationOptions, () => {
  it.each(["incoming", "outgoing", "both"])(
    "counts authored boundary facts once with direction=%s through the real CLI",
    async (direction) => {
      const root = await mkdtemp(join(tmpdir(), "arcshape-boundary-facts-"));
      roots.push(root);
      const directory = join(root, "docs/architecture/05-building-block-view");
      await mkdir(directory, { recursive: true });
      for (const [id, type, fields] of [
        [
          "A",
          "building-block",
          "responsibility: Entry\npart-of: B\nimplements-interfaces: [API]",
        ],
        ["B", "building-block", "responsibility: Owner"],
        ["API", "interface", "owner: B\ninterface-contract: Read"],
        ["VIEW", "architecture-view", "includes: [A]"],
        ["OTHER", "architecture-view", "includes: [A]"],
      ])
        await writeFile(
          join(directory, `${id}.md`),
          `---\nid: ${id}\ntype: ${type}\ntitle: ${id}\nsummary: ${id} summary\nstatus: current\narc42-section: '05'\n${fields}\n---\n# ${id}\n`,
        );
      for (const command of ["graph", "context"]) {
        const output = execFileSync(
          process.execPath,
          [
            resolve("packages/cli/src/bin/arcshape.mjs"),
            command,
            "--id",
            "A",
            "--view",
            "VIEW",
            "--direction",
            direction,
            "--format",
            "json",
          ],
          { cwd: root, encoding: "utf8" },
        );
        const result = JSON.parse(output);
        expect(result.items.map((item) => item.id)).toEqual(["arcshape:A"]);
        expect(result.coverage.view).toMatchObject({
          outsideViewRelationshipCount: 2,
          outsideViewEdgeCount: direction === "both" ? 8 : 4,
          boundary: "explicit-members-only",
        });
        expect(result.coverage.reviewComplete).toBe(false);
      }
    },
  );
  it("keeps metadata reach inside checkout instead of crossing other view memberships", async () => {
    const root = await fixture();
    const r = await query(root, request(), true);
    expect(r.exitCode).toBe(0);
    expect(r.data.items.map((n) => n.id)).toEqual([
      "arcshape:BLK-CATALOG",
      "arcshape:BLK-ORDERS",
      "arcshape:BLK-WEB",
      "arcshape:CONN-ORDERS-CATALOG",
      "arcshape:CONN-WEB-CATALOG",
      "arcshape:CONN-WEB-ORDERS",
      "arcshape:IF-CATALOG",
      "arcshape:IF-ORDERS",
    ]);
    expect(r.data.coverage.view).toMatchObject({
      id: `arcshape:${checkout}`,
      boundary: "explicit-members-only",
      declaredMemberCount: 8,
      relationCountsScope: "whole-snapshot",
    });
    expect(r.data.coverage.view.profile).toMatchObject({
      perspective: "static",
      scope: "BLK-SHOP",
    });
    expect(r.data.coverage.view.outsideViewEdgeCount).toBeGreaterThan(0);
    const members = new Set(r.data.items.map((n) => n.id));
    for (const edge of r.data.edges)
      expect(members.has(edge.from) && members.has(edge.to)).toBe(true);
    for (const item of r.data.items) {
      expect(item).not.toHaveProperty("body");
      expect(item.inclusion).toEqual({
        view: `arcshape:${checkout}`,
        source: `docs/architecture/05-building-block-view/${checkout}.md`,
        field: "includes",
        line: 9,
      });
    }
    expect(Buffer.byteLength(r.output)).toBeLessThanOrEqual(16384);
  });

  it("reads selected bodies on demand without claiming complete decision coverage", async () => {
    const root = await fixture();
    const r = await query(root, [...request("context"), "--depth", "0"]);
    // Singleton depth must never be silently overwritten.
    expect(r.exitCode).toBe(2);
    const selected = await query(
      root,
      [
        "context",
        "--id",
        "BLK-ORDERS",
        "--view",
        checkout,
        "--depth",
        "0",
        "--format",
        "json",
      ],
      true,
    );
    expect(selected.exitCode).toBe(0);
    expect(selected.data.items).toHaveLength(1);
    expect(selected.data.items[0].body).toContain("# Order service");
    expect(selected.data.coverage.reviewComplete).toBe(false);
  });

  it("retains direction and type filters while exposing unavailable declared members", async () => {
    const root = await fixture();
    const filtered = await query(root, [
      "graph",
      "--id",
      "BLK-ORDERS",
      "--view",
      checkout,
      "--direction",
      "incoming",
      "--relation",
      "owner",
      "--type",
      "interface",
      "--format",
      "json",
    ]);
    expect(filtered.exitCode).toBe(0);
    expect(filtered.data.items.map((n) => n.id)).toEqual([
      "arcshape:IF-ORDERS",
    ]);
    const file = pathFor(root, "BLK-CATALOG");
    await writeFile(
      file,
      (await readFile(file, "utf8")).replace(
        "status: current",
        "status: proposed",
      ),
    );
    const selected = await query(root, request(), true);
    expect(selected.exitCode).toBe(0);
    expect(selected.data.coverage.view).toMatchObject({
      declaredMemberCount: 8,
      unavailableMemberCount: 1,
    });
    expect(selected.data.items.map((n) => n.id)).not.toContain(
      "arcshape:BLK-CATALOG",
    );
  });

  it.each([
    ["NO-SUCH-VIEW", "BLK-ORDERS", "VIEW_NOT_FOUND"],
    ["BLK-ORDERS", "BLK-ORDERS", "VIEW_EXPECTED"],
    [checkout, "BLK-BUS", "ARTIFACT_OUTSIDE_VIEW"],
  ])("rejects %s with focus %s explicitly", async (view, id, code) => {
    const root = await fixture();
    for (const command of ["graph", "context"]) {
      const r = await query(
        root,
        [command, "--id", id, "--view", view, "--format", "json"],
        true,
      );
      expect(r.exitCode).toBe(1);
      expect(r.output).toBe("");
      expect(JSON.parse(r.error).diagnostics[0].code).toBe(code);
    }
  });

  it("supports profileless views and reports lifecycle-filtered views as unavailable", async () => {
    const legacyRoot = await fixture(true);
    const legacy = await query(legacyRoot, [
      "graph",
      "--id",
      "IF-RESERVE",
      "--view",
      "VIEW-structure",
      "--format",
      "json",
    ]);
    expect(legacy.exitCode, legacy.error).toBe(0);
    expect(legacy.data.coverage.view).not.toHaveProperty("profile");
    const root = await fixture();
    const file = pathFor(root, checkout);
    const source = await readFile(file, "utf8");
    await writeFile(
      file,
      source.replace("status: current", "status: proposed"),
    );
    const excluded = await query(root, request(), true);
    expect(excluded.exitCode).toBe(1);
    expect(excluded.error).toContain("VIEW_NOT_FOUND");
  });

  it.each(["graph", "context"])(
    "binds %s cursors to qualified views and preserves whole pages",
    async (command) => {
      const root = await fixture();
      const first = await query(root, [...request(command), "--limit", "1"]);
      expect(first.exitCode).toBe(0);
      expect(first.data.hasMore).toBe(true);
      const second = await query(root, [
        ...request(command, `arcshape:${checkout}`),
        "--limit",
        "1",
        "--cursor",
        first.data.cursor,
      ]);
      expect(second.exitCode).toBe(0);
      expect(second.data.items[0].id).not.toBe(first.data.items[0].id);
      const other = await query(root, [
        ...request(command, "VIEW-SHOP-COMPONENTS"),
        "--limit",
        "1",
        "--cursor",
        first.data.cursor,
      ]);
      expect(other.exitCode).toBe(1);
      expect(other.error).toContain("CURSOR_INVALID");
    },
  );

  it.each(["graph", "context"])(
    "reports a sufficient retry budget for %s with a view",
    async (command) => {
      const root = await fixture();
      const small = await query(root, [
        ...request(command),
        "--max-bytes",
        "1024",
      ]);
      expect(
        Buffer.byteLength(small.output || small.error),
      ).toBeLessThanOrEqual(1024);
      expect(small.data.diagnostics[0].code).toBe("BUDGET_TOO_SMALL");
      expect(small.data.requiredMinimum).toBeGreaterThan(1024);
      const retried = await query(root, [
        ...request(command),
        "--max-bytes",
        String(small.data.requiredMinimum),
      ]);
      expect(retried.exitCode, retried.output || retried.error).toBe(0);
      expect(retried.data.items.length).toBeGreaterThan(0);
      expect(Buffer.byteLength(retried.output)).toBeLessThanOrEqual(
        small.data.requiredMinimum,
      );
      expect(retried.data.coverage.view.id).toBe(`arcshape:${checkout}`);
      for (const item of retried.data.items) {
        expect(item.inclusion.view).toBe(`arcshape:${checkout}`);
        if (command === "context") expect(item.body).toContain("\n");
        else expect(item).not.toHaveProperty("body");
      }
    },
  );

  it.each([
    ["graph", "--bulk", "--view", checkout, "--format", "json"],
    [
      "context",
      "--id",
      "BLK-ORDERS",
      "--view",
      checkout,
      "--purpose",
      "decision",
    ],
    ["artifacts", "list", "--view", checkout],
    ["impact", "--id", "BLK-ORDERS", "--view", checkout],
    ["graph", "--id", "BLK-ORDERS", "--view", checkout, "--view", checkout],
  ])("rejects incompatible view arguments: %j", async (...args) => {
    const r = await query("/does-not-exist", args);
    expect(r.exitCode).toBe(2);
    expect(r.output).toBe("");
  });

  it.each([
    ["graph", false],
    ["context", false],
    ["graph", true],
    ["context", true],
  ])(
    "paginates %s with legacy=%s and bounds its text output",
    async (command, legacy) => {
      const root = await fixture(legacy);
      const args = [
        command,
        "--id",
        legacy ? "IF-RESERVE" : "BLK-ORDERS",
        "--view",
        legacy ? "VIEW-structure" : checkout,
        "--depth",
        "3",
      ];
      const first = await query(root, [
        ...args,
        "--format",
        "json",
        "--limit",
        "1",
      ]);
      expect(first.exitCode, first.error).toBe(0);
      expect(first.data.hasMore).toBe(true);
      const second = await query(root, [
        ...args,
        "--format",
        "json",
        "--limit",
        "1",
        "--cursor",
        first.data.cursor,
      ]);
      expect(second.exitCode, second.error).toBe(0);
      expect(second.data.items[0].id).not.toBe(first.data.items[0].id);
      const text = await query(root, [...args, "--max-bytes", "1024"]);
      expect(Buffer.byteLength(text.output || text.error)).toBeLessThanOrEqual(
        1024,
      );
      if (text.exitCode === 0) expect(text.output).toContain("Members:");
      else expect(text.output || text.error).toContain("BUDGET_TOO_SMALL");
    },
  );

  it("keeps text and the real CLI source-bound without changing repository bytes", async () => {
    const root = await fixture();
    const before = await inventory(root);
    const text = await query(root, [
      "graph",
      "--id",
      "BLK-ORDERS",
      "--view",
      checkout,
    ]);
    expect(text.exitCode).toBe(0);
    expect(text.output).toContain(`View: arcshape:${checkout}`);
    expect(text.output).toContain("Included by arcshape:VIEW-SHOP-CHECKOUT");
    expect(text.output).toContain("not complete decision or impact coverage");
    const output = execFileSync(
      process.execPath,
      [resolve("packages/cli/src/bin/arcshape.mjs"), ...request()],
      { cwd: root, encoding: "utf8" },
    );
    expect(JSON.parse(output).sourceSnapshotFreshness).toBe(
      "verified-before-emission",
    );
    expect(await inventory(root)).toEqual(before);
  });
});
