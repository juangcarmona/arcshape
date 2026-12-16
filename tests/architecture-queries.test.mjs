import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import {
  cp,
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runArchitectureQuery } from "../packages/cli/src/architecture-artifacts/queries.mjs";

const example = resolve(
  "packages/cli/src/templates/architecture/examples/f-core",
);

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-query-"));
  await mkdir(join(root, "docs/architecture/f-core"), { recursive: true });
  await cp(
    join(example, "artifacts"),
    join(root, "docs/architecture/f-core/artifacts"),
    { recursive: true },
  );
  return root;
}

async function fileSnapshot(root, directory = "") {
  const path = join(root, directory);
  let entries;
  try {
    entries = await readdir(path, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = join(directory, entry.name);
    if (entry.isDirectory())
      files.push(...(await fileSnapshot(root, relative)));
    else
      files.push([
        relative,
        (await readFile(join(root, relative))).toString("base64"),
      ]);
  }
  return files;
}

async function query(root, args) {
  let output = "";
  let error = "";
  const result = await runArchitectureQuery(args, {
    root,
    stdout: { write: (value) => (output += value) },
    stderr: { write: (value) => (error += value) },
  });
  return { ...result, output, error };
}

describe("bounded architecture queries", () => {
  it("keeps metadata discovery body-free and applies repeatable filters as OR within AND across", async () => {
    const root = await fixture();
    try {
      for (const [file, tag] of [
        ["BLK-platform.md", "services"],
        ["BLK-reservation.md", "persistence"],
        ["IF-RESERVE.md", "api"],
      ]) {
        const path = join(root, "docs/architecture/f-core/artifacts", file);
        const source = await readFile(path, "utf8");
        await writeFile(
          path,
          source.replace(
            "status: current\n",
            `status: current\ntags: [${tag}]\n`,
          ),
        );
      }
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/IF-RESERVE-PLAN.md"),
        '---\nid: IF-RESERVE-PLAN\ntype: interface\ntitle: Reservation plan\nsummary: Proposed reservation interface\narc42-section: "05"\nstatus: proposed\ntags: [api]\nowner: BLK-reservation\ninterface-contract: Planned reservation request.\n---\nProposal.\n',
      );
      const result = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--type",
        "interface",
        "--type",
        "building-block",
        "--section",
        "05",
        "--tag",
        "persistence",
        "--tag",
        "services",
        "--tag",
        "api",
        "--status",
        "current",
        "--status",
        "proposed",
        "--search",
        "reservation",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.items.map(({ id }) => id)).toEqual([
        "arcshape:BLK-platform",
        "arcshape:BLK-reservation",
        "arcshape:IF-RESERVE",
        "arcshape:IF-RESERVE-PLAN",
      ]);
      expect(data.items.every((item) => !Object.hasOwn(item, "body"))).toBe(
        true,
      );
      expect(Buffer.byteLength(result.output)).toBeLessThanOrEqual(16 * 1024);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reports searched roots and tags in bounded metadata without source bodies", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [design-readers]\n",
      );
      await mkdir(join(root, "design-readers"), { recursive: true });
      await writeFile(
        join(root, "design-readers/consumer.md"),
        "A selected consumer source.\n",
      );
      const artifactPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      const source = await readFile(artifactPath, "utf8");
      await writeFile(
        artifactPath,
        source.replace(
          "status: current\n",
          "status: current\ntags: [critical]\n",
        ),
      );

      for (const args of [
        [
          "artifacts",
          "list",
          "--format",
          "json",
          "--limit",
          "1",
          "--tag",
          "critical",
        ],
        ["artifacts", "show", "IF-RESERVE", "--format", "json"],
        ["context", "--id", "IF-RESERVE", "--format", "json"],
        ["graph", "--id", "IF-RESERVE", "--depth", "0", "--format", "json"],
      ]) {
        const result = await query(root, args);
        expect(result.exitCode, result.error).toBe(0);
        const data = JSON.parse(result.output);
        expect(data.scope).toEqual({
          architecture: ["docs/architecture"],
          consumer: ["design-readers"],
        });
        const item = data.items.find(({ id }) => id === "arcshape:IF-RESERVE");
        expect(item).toBeDefined();
        expect(item.tags).toEqual(["critical"]);
        if (args[0] === "graph" || args[1] === "list")
          expect(
            data.items.every((entry) => !Object.hasOwn(entry, "body")),
          ).toBe(true);
      }

      const bounded = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--depth",
        "0",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(bounded.exitCode, bounded.error).toBe(0);
      expect(Buffer.byteLength(bounded.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(bounded.output).scope.consumer).toEqual([
        "design-readers",
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-command scope fixture on slower hosted runners.

  it("reports the complete minimum when a page cannot fit the requested byte budget", async () => {
    const root = await fixture();
    try {
      const consumerRoot = `design-readers/${"reference-".repeat(24)}`;
      await mkdir(join(root, consumerRoot), { recursive: true });
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        `schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [${consumerRoot}]\n`,
      );
      const artifactPath = join(
        root,
        "docs/architecture/f-core/artifacts/IF-RESERVE.md",
      );
      const source = await readFile(artifactPath, "utf8");
      await writeFile(
        artifactPath,
        source.replace(
          "status: current\n",
          "status: current\ntags: [critical]\n",
        ),
      );
      const args = [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--tag",
        "critical",
      ];
      const tooSmall = await query(root, [...args, "--max-bytes", "1024"]);
      expect(tooSmall.exitCode, tooSmall.output).toBe(1);
      const failure = JSON.parse(tooSmall.output);
      expect(failure.diagnostics[0].code).toBe("BUDGET_TOO_SMALL");
      expect(failure.requiredMinimum).toBeGreaterThan(1024);

      const fitting = await query(root, [...args, "--max-bytes", "2048"]);
      expect(fitting.exitCode, fitting.error).toBe(0);
      expect(Buffer.byteLength(fitting.output, "utf8")).toBeLessThanOrEqual(
        2048,
      );
      expect(failure.requiredMinimum).toBe(
        Buffer.byteLength(fitting.output, "utf8"),
      );
      expect(JSON.parse(fitting.output).items).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-command fixture includes independent budget probes.

  it("uses the independent F-CORE expected paths for decision selection and omits unrelated views and default history", async () => {
    const root = await fixture();
    try {
      const manifest = JSON.parse(
        await readFile(join(example, "expected-relations.json"), "utf8"),
      );
      const expectedDecisionPath = manifest.authoredEdges.find(
        ([from, relation, to]) =>
          from === "ADR-0002" &&
          relation === "decides-for" &&
          to === "IF-RESERVE",
      );
      expect(expectedDecisionPath).toEqual([
        "ADR-0002",
        "decides-for",
        "IF-RESERVE",
      ]);
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      const ids = data.items.map(({ id }) => id);
      expect(ids).toContain("arcshape:ADR-0002");
      expect(ids).not.toContain("arcshape:ADR-0001");
      expect(ids).not.toContain("arcshape:VIEW-runtime");
      expect(data.edges).toContainEqual(
        expect.objectContaining({
          from: "arcshape:ADR-0002",
          relation: "decides-for",
          to: "arcshape:IF-RESERVE",
        }),
      );
      expect(data.coverage.reviewComplete).toBe(true);
      const bounded = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ]);
      expect(bounded.exitCode, bounded.error).toBe(0);
      expect(JSON.parse(bounded.output).coverage.reviewComplete).toBe(true);
      expect(JSON.parse(bounded.output).items.map(({ id }) => id)).toEqual(ids);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("counts every selected decision omitted by the page limit and reconstructs the full context", async () => {
    const root = await fixture();
    try {
      const base = [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ];
      const complete = await query(root, base);
      expect(complete.exitCode, complete.error).toBe(0);
      const expectedIds = JSON.parse(complete.output).items.map(({ id }) => id);
      const received = [];
      let cursor;
      let pageCount = 0;
      do {
        const page = await query(root, [
          ...base,
          "--limit",
          "1",
          "--max-bytes",
          "100000",
          ...(cursor ? ["--cursor", cursor] : []),
        ]);
        expect(page.exitCode, page.error).toBe(0);
        expect(Buffer.byteLength(page.output, "utf8")).toBeLessThanOrEqual(
          100000,
        );
        const data = JSON.parse(page.output);
        expect(data.items).toHaveLength(1);
        received.push(...data.items.map(({ id }) => id));
        if (pageCount === 0) {
          expect(data.omissions.count).toBe(expectedIds.length - 1);
          expect(data.coverage.reviewComplete).toBe(false);
        }
        cursor = data.cursor;
        pageCount++;
        expect(pageCount).toBeLessThanOrEqual(expectedIds.length);
      } while (cursor);
      expect(pageCount).toBe(expectedIds.length);
      expect(received).toEqual(expectedIds);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("keeps decision coverage incomplete on every page when earlier required evidence is unresolved", async () => {
    const root = await fixture();
    const decisionPath = join(
      root,
      "docs/architecture/f-core/artifacts/ADR-0002.md",
    );
    const original = await readFile(decisionPath, "utf8");
    try {
      const evidenceCases = [
        ["changed", "evidence/changed.bin", "sha256:" + "0".repeat(64)],
        ["missing", "evidence/missing.bin", "sha256:" + "0".repeat(64)],
        ["unverified", "evidence/unverified.bin", undefined],
      ];
      for (const [expectedState, path, digest] of evidenceCases) {
        if (expectedState === "changed") {
          await mkdir(join(root, "evidence"), { recursive: true });
          await writeFile(join(root, path), Buffer.from([0x00, 0xff]));
        }
        if (expectedState === "unverified") {
          await mkdir(join(root, "evidence"), { recursive: true });
          await writeFile(join(root, path), "unverified source evidence\n");
        }
        const evidence = `evidence:\n  - path: ${path}${digest ? `\n    digest: ${digest}` : ""}\n`;
        await writeFile(
          decisionPath,
          original.replace("status: current\n", `status: current\n${evidence}`),
        );
        const base = [
          "context",
          "--id",
          "IF-RESERVE",
          "--purpose",
          "decision",
          "--format",
          "json",
          "--limit",
          "1",
          "--max-bytes",
          "100000",
        ];
        let cursor;
        let pageCount = 0;
        do {
          const result = await query(root, [
            ...base,
            ...(cursor ? ["--cursor", cursor] : []),
          ]);
          expect(result.exitCode, result.error).toBe(0);
          const data = JSON.parse(result.output);
          expect(data.coverage.reviewComplete).toBe(false);
          if (pageCount === 0) {
            const decision = data.items.find(
              ({ id }) => id === "arcshape:ADR-0002",
            );
            expect(decision.evidence[0].state).toBe(expectedState);
          }
          cursor = data.cursor;
          pageCount++;
          expect(pageCount).toBeLessThanOrEqual(10);
        } while (cursor);
        expect(pageCount).toBeGreaterThan(1);
      }
    } finally {
      await writeFile(decisionPath, original);
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);

  it("exports bulk metadata outside the interactive budget with expected authored edges", async () => {
    const root = await fixture();
    try {
      const manifest = JSON.parse(
        await readFile(join(example, "expected-relations.json"), "utf8"),
      );
      const before = await fileSnapshot(root);
      const result = await query(root, ["graph", "--bulk", "--format", "json"]);
      expect(result.exitCode).toBe(0);
      expect(await fileSnapshot(root)).toEqual(before);
      const data = JSON.parse(result.output);
      const currentIdentities = manifest.expectedIdentities.filter(
        (id) => !["arcshape:ADR-0000", "arcshape:ADR-0001"].includes(id),
      );
      expect(data.items.map(({ id }) => id).sort()).toEqual(
        currentIdentities.sort(),
      );
      expect(data.items.every((item) => !Object.hasOwn(item, "body"))).toBe(
        true,
      );
      expect(
        data.edges
          .filter((edge) => edge.authored)
          .map(({ from, relation, to }) => [
            from.slice("arcshape:".length),
            relation
              .replace(/^(destination|source)\..+$/, "$1")
              .replace(/^steps\[\d+\]\.relationship$/, "relationship"),
            to.slice("arcshape:".length),
          ])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      ).toEqual(
        manifest.authoredEdges
          .filter(([from]) => currentIdentities.includes(`arcshape:${from}`))
          .map(([from, relation, to]) => [
            from,
            relation
              .replace(/^(destination|source)\..+$/, "$1")
              .replace(/^steps\[\d+\]\.relationship$/, "relationship"),
            to,
          ])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      );
      expect(Buffer.byteLength(result.output, "utf8")).toBeGreaterThan(
        16 * 1024,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("leaves hidden, ignored, untracked, index, cache, ignore, and checkpoint state unchanged", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".git"), { recursive: true });
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await mkdir(join(root, ".arcshape/checkpoints"), { recursive: true });
      await writeFile(join(root, ".git/index"), "index sentinel\n");
      await writeFile(join(root, ".gitignore"), "ignored.txt\n");
      await writeFile(join(root, "ignored.txt"), "ignored content\n");
      await writeFile(
        join(root, ".arcshape/cache/graph.json"),
        "cache sentinel\n",
      );
      await writeFile(
        join(root, ".arcshape/checkpoints/query.json"),
        "checkpoint sentinel\n",
      );
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-untracked.md"),
        '---\nid: BLK-untracked\ntype: building-block\ntitle: Untracked\nsummary: Untracked source\narc42-section: "05"\nstatus: current\nresponsibility: Untracked sources stay discoverable.\n---\nUntracked source.\n',
      );
      const before = await fileSnapshot(root);
      const listed = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
      ]);
      expect(listed.exitCode, listed.error).toBe(0);
      expect(JSON.parse(listed.output).hasMore).toBe(true);
      expect(await fileSnapshot(root)).toEqual(before);
      const graph = await query(root, ["graph", "--bulk", "--format", "json"]);
      expect(graph.exitCode, graph.error).toBe(0);
      expect(JSON.parse(graph.output).items.map(({ id }) => id)).toContain(
        "arcshape:BLK-untracked",
      );
      expect(await fileSnapshot(root)).toEqual(before);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("bounds serialized UTF-8 output and advances a snapshot-bound cursor", async () => {
    const root = await fixture();
    try {
      const first = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
      ]);
      expect(first.exitCode).toBe(0);
      expect(Buffer.byteLength(first.output)).toBeLessThanOrEqual(2048);
      const firstData = JSON.parse(first.output);
      expect(firstData.hasMore).toBe(true);
      const next = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
        "--cursor",
        firstData.cursor,
      ]);
      expect(next.exitCode).toBe(0);
      expect(JSON.parse(next.output).items[0].id).not.toBe(
        firstData.items[0].id,
      );
      const invalid = await query(root, [
        "artifacts",
        "list",
        "--format",
        "text",
        "--cursor",
        firstData.cursor,
      ]);
      expect(invalid.exitCode).toBe(1);
      expect(invalid.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects a cursor after the source inventory changes", async () => {
    const root = await fixture();
    try {
      const first = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
      ]);
      const cursor = JSON.parse(first.output).cursor;
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-new.md"),
        '---\nid: BLK-new\ntype: building-block\ntitle: New\nsummary: New block\narc42-section: "05"\nstatus: current\nresponsibility: New block.\n---\nNew body.\n',
      );
      const next = await query(root, [
        "artifacts",
        "list",
        "--format",
        "json",
        "--limit",
        "1",
        "--max-bytes",
        "2048",
        "--cursor",
        cursor,
      ]);
      expect(next.exitCode).toBe(1);
      expect(next.error).toContain("CURSOR_STALE");
      expect(Buffer.byteLength(next.error)).toBeLessThanOrEqual(1024);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("binds list cursors to exact case-folded search substrings", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      for (const [id, title, summary] of [
        ["BLK-search-a", "Lunarneedle A", "Leading search match"],
        ["BLK-search-b", "B", "The lunarneedle B match"],
        ["BLK-search-c", "C", "The lunarneedle C match"],
      ])
        await writeFile(
          join(directory, `${id}.md`),
          `---\nid: ${id}\ntype: building-block\ntitle: ${title}\nsummary: ${summary}\narc42-section: "05"\nstatus: current\nresponsibility: Search cursor fixture.\n---\nFixture.\n`,
        );
      const base = [
        "artifacts",
        "list",
        "--type",
        "building-block",
        "--limit",
        "1",
        "--max-bytes",
        "1024",
        "--format",
        "json",
      ];
      const first = await query(root, [...base, "--search", "lunarneedle"]);
      expect(first.exitCode, first.error).toBe(0);
      const firstPage = JSON.parse(first.output);
      expect(firstPage.items[0].id).toBe("arcshape:BLK-search-a");
      expect(firstPage.hasMore).toBe(true);
      const sameSearchDifferentCase = await query(root, [
        ...base,
        "--search",
        "LUNARNEEDLE",
        "--cursor",
        firstPage.cursor,
      ]);
      expect(
        sameSearchDifferentCase.exitCode,
        sameSearchDifferentCase.error,
      ).toBe(0);
      expect(JSON.parse(sameSearchDifferentCase.output).items[0].id).toBe(
        "arcshape:BLK-search-b",
      );
      const changedSearch = await query(root, [
        ...base,
        "--search",
        " lunarneedle",
        "--cursor",
        firstPage.cursor,
      ]);
      expect(changedSearch.exitCode).toBe(1);
      expect(changedSearch.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps oversized selected bodies out of budgeted output and reports the omission", async () => {
    const root = await fixture();
    try {
      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-large.md"),
        `---\nid: BLK-large\ntype: building-block\ntitle: Large source\nsummary: Large body\narc42-section: \"05\"\nstatus: current\nresponsibility: Large source.\n---\n${"é".repeat(2000)}\n`,
      );
      const result = await query(root, [
        "artifacts",
        "show",
        "BLK-large",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(result.exitCode).toBe(0);
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(result.output)).toMatchObject({
        omissions: { count: 1, reason: "selected-body-too-large" },
      });
      expect(JSON.parse(result.output).items[0]).not.toHaveProperty("body");

      await writeFile(
        join(root, "docs/architecture/f-core/artifacts/BLK-wide.md"),
        `---\nid: BLK-wide\ntype: building-block\ntitle: ${"界".repeat(500)}\nsummary: Wide metadata\narc42-section: \"05\"\nstatus: current\nresponsibility: Wide metadata.\n---\nBody.\n`,
      );
      const tooSmall = await query(root, [
        "artifacts",
        "show",
        "BLK-wide",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(tooSmall.exitCode).toBe(1);
      expect(Buffer.byteLength(tooSmall.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(tooSmall.output).diagnostics[0].code).toBe(
        "BUDGET_TOO_SMALL",
      );
      expect(JSON.parse(tooSmall.output).requiredMinimum).toBeGreaterThan(1024);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps raw evidence pin states separate and legacy coverage incomplete", async () => {
    const root = await fixture();
    try {
      const source = join(
        root,
        "docs/architecture/f-core/artifacts/BLK-reservation.md",
      );
      const original = await readFile(source, "utf8");
      const currentBytes = Buffer.from([0x00, 0xff, 0x0a]);
      const changedBytes = Buffer.from([0x41, 0x42]);
      await mkdir(join(root, "evidence"), { recursive: true });
      await writeFile(join(root, "evidence/current.bin"), currentBytes);
      await writeFile(join(root, "evidence/changed.bin"), changedBytes);
      await writeFile(
        join(root, "evidence/unverified.bin"),
        Buffer.from("present"),
      );
      await symlink("current.bin", join(root, "evidence/linked.bin"));
      const digest = (bytes) =>
        `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
      const evidence = [
        `  - path: evidence/current.bin\n    digest: ${digest(currentBytes)}`,
        `  - path: evidence/changed.bin\n    digest: ${digest(Buffer.from("old"))}`,
        `  - path: evidence/missing.bin\n    digest: ${digest(Buffer.from("missing"))}`,
        "  - path: evidence/unverified.bin",
        "  - path: evidence/linked.bin",
      ].join("\n");
      await writeFile(
        source,
        original.replace(
          "status: current\n",
          `status: current\nevidence:\n${evidence}\n`,
        ),
      );
      await mkdir(join(root, "docs/architecture/04-solution-strategy"), {
        recursive: true,
      });
      for (let index = 0; index < 23; index++)
        await writeFile(
          join(
            root,
            `docs/architecture/04-solution-strategy/legacy-${index}.md`,
          ),
          `Legacy architecture note ${index} without typed metadata.\n`,
        );
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      const block = data.items.find(
        (item) => item.id === "arcshape:BLK-reservation",
      );
      expect(block.evidence.map(({ state }) => state)).toEqual([
        "current-by-pin",
        "changed",
        "missing",
        "unverified",
        "unavailable",
      ]);
      expect(block.evidence[1].expected).toBe(digest(Buffer.from("old")));
      expect(block.evidence[1].actual).toBe(digest(changedBytes));
      expect(data.coverage.unclassifiedSources).toHaveLength(20);
      expect(data.coverage.unclassifiedSourcesCount).toBe(23);
      expect(data.coverage.unclassifiedSourcesOmitted).toBe(3);
      expect(data.coverage.reviewComplete).toBe(false);
      const acknowledged = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--acknowledge",
        "UNCLASSIFIED_SOURCE",
        "--format",
        "json",
      ]);
      expect(JSON.parse(acknowledged.output).coverage.reviewComplete).toBe(
        false,
      );
      expect(JSON.parse(acknowledged.output).coverage.acknowledgements).toEqual(
        ["UNCLASSIFIED_SOURCE"],
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps required decisions incomplete when filters hide current or unknown inputs", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "ADR-0003.md"),
        '---\nid: ADR-0003\ntype: architecture-decision\ntitle: Unscoped current decision\nsummary: A current decision with unresolved applicability.\narc42-section: "09"\nstatus: current\ndecision: Keep the reservation contract.\n---\nThis decision has no declared applicability.\n',
      );
      const currentDecision = await readFile(
        join(directory, "ADR-0002.md"),
        "utf8",
      );
      await writeFile(
        join(directory, "ADR-0002.md"),
        currentDecision.replace(
          "supersedes:\n  - ADR-0000",
          "supersedes:\n  - ADR-0003\n  - ADR-0000",
        ),
      );
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--type",
        "building-block",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const coverage = JSON.parse(result.output).coverage;
      expect(coverage.reviewComplete).toBe(false);
      expect(coverage.filteredRequiredCount).toBeGreaterThan(0);
      expect(coverage.filteredRequired.map(({ id }) => id)).toContain(
        "arcshape:ADR-0002",
      );
      const unknownShown = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(unknownShown.exitCode, unknownShown.error).toBe(0);
      const unknownCoverage = JSON.parse(unknownShown.output).coverage;
      expect(unknownCoverage.reviewComplete).toBe(false);
      expect(
        unknownCoverage.unknownApplicability.map(({ id }) => id),
      ).toContain("arcshape:ADR-0003");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("caps interactive graph edges while keeping bulk as the explicit full export", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "BLK-hub.md"),
        '---\nid: BLK-hub\ntype: building-block\ntitle: Hub\nsummary: Hub\narc42-section: "05"\nstatus: current\nresponsibility: Hub.\n---\nHub.\n',
      );
      for (let index = 0; index < 25; index++)
        await writeFile(
          join(directory, `BLK-spoke-${index}.md`),
          `---\nid: BLK-spoke-${index}\ntype: building-block\ntitle: Spoke ${index}\nsummary: Spoke\narc42-section: \"05\"\nstatus: current\nresponsibility: Spoke.\npart-of: BLK-hub\n---\nSpoke.\n`,
        );
      const result = await query(root, [
        "graph",
        "--id",
        "BLK-hub",
        "--direction",
        "incoming",
        "--depth",
        "1",
        "--format",
        "json",
        "--max-bytes",
        "16384",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.edges).toHaveLength(20);
      expect(data.edgeOmissions).toEqual({ count: 5 });
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        16384,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps compact graph budget failures within the requested UTF-8 limit", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "BLK-budget-hub.md"),
        '---\nid: BLK-budget-hub\ntype: building-block\ntitle: Budget hub 🧭\nsummary: Hub with many outgoing relationships\narc42-section: "05"\nstatus: current\nresponsibility: Hub.\n---\nHub.\n',
      );
      for (let index = 0; index < 25; index++)
        await writeFile(
          join(directory, `BLK-budget-spoke-${index}.md`),
          `---\nid: BLK-budget-spoke-${index}\ntype: building-block\ntitle: Spoke ${index} 🧪\nsummary: Unicode edge budget\narc42-section: "05"\nstatus: current\nresponsibility: Spoke.\npart-of: BLK-budget-hub\n---\nSpoke.\n`,
        );
      const result = await query(root, [
        "graph",
        "--id",
        "BLK-budget-hub",
        "--direction",
        "incoming",
        "--depth",
        "1",
        "--format",
        "json",
        "--max-bytes",
        "1024",
      ]);
      expect(result.exitCode).toBe(1);
      expect(Buffer.byteLength(result.output, "utf8")).toBeLessThanOrEqual(
        1024,
      );
      expect(JSON.parse(result.output).diagnostics[0].code).toBe(
        "BUDGET_TOO_SMALL",
      );
      expect(JSON.parse(result.output)).not.toHaveProperty("edges");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("caps discovery at twenty items and terminates cyclic traversal with progressing graph cursors", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      await writeFile(
        join(directory, "VIEW-hub.md"),
        '---\nid: VIEW-hub\ntype: architecture-view\ntitle: Hub\nsummary: Hub\narc42-section: "05"\nstatus: current\nincludes:\n  - VIEW-spoke-0\n---\nHub.\n',
      );
      for (let index = 0; index < 25; index++)
        await writeFile(
          join(directory, `VIEW-spoke-${index}.md`),
          `---\nid: VIEW-spoke-${index}\ntype: architecture-view\ntitle: Spoke ${index}\nsummary: Spoke\narc42-section: "05"\nstatus: current\nincludes:\n  - VIEW-hub\n---\nSpoke.\n`,
        );
      const args = [
        "graph",
        "--id",
        "VIEW-hub",
        "--direction",
        "both",
        "--depth",
        "100",
        "--format",
        "json",
      ];
      const first = await query(root, args);
      expect(first.exitCode, first.error).toBe(0);
      const firstPage = JSON.parse(first.output);
      expect(firstPage.items).toHaveLength(20);
      expect(new Set(firstPage.items.map(({ id }) => id)).size).toBe(20);
      expect(firstPage.hasMore).toBe(true);
      const second = await query(root, [...args, "--cursor", firstPage.cursor]);
      const secondPage = JSON.parse(second.output);
      expect(secondPage.items.length).toBeGreaterThan(0);
      expect(
        secondPage.items.some(({ id }) =>
          firstPage.items.some((firstItem) => firstItem.id === id),
        ),
      ).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  // This multi-query workflow needs cross-platform CI headroom; it is not an SLO sample.
  it("binds graph cursors to their canonical root identity", async () => {
    const root = await fixture();
    try {
      const directory = join(root, "docs/architecture/f-core/artifacts");
      for (const [hub, prefix, count] of [
        ["VIEW-hub-a", "VIEW-a", 25],
        ["VIEW-hub-b", "VIEW-b", 6],
      ]) {
        await writeFile(
          join(directory, `${hub}.md`),
          `---\nid: ${hub}\ntype: architecture-view\ntitle: ${hub}\nsummary: Cursor root\narc42-section: "05"\nstatus: current\nincludes:\n  - ${prefix}-0\n---\nHub.\n`,
        );
        for (let index = 0; index < count; index++)
          await writeFile(
            join(directory, `${prefix}-${index}.md`),
            `---\nid: ${prefix}-${index}\ntype: architecture-view\ntitle: ${prefix} ${index}\nsummary: Cursor member\narc42-section: "05"\nstatus: current\nincludes:\n  - ${hub}\n---\nMember.\n`,
          );
      }
      const args = [
        "graph",
        "--direction",
        "both",
        "--depth",
        "10",
        "--format",
        "json",
        "--type",
        "architecture-view",
        "--type",
        "architecture-decision",
      ];
      const first = await query(root, [...args, "--id", "VIEW-hub-a"]);
      expect(first.exitCode, first.error).toBe(0);
      const page = JSON.parse(first.output);
      expect(page.hasMore).toBe(true);
      const sameRoot = await query(root, [
        "graph",
        "--direction",
        "both",
        "--depth",
        "10",
        "--format",
        "json",
        "--type",
        "architecture-decision",
        "--type",
        "architecture-view",
        "--id",
        "arcshape:VIEW-hub-a",
        "--cursor",
        page.cursor,
      ]);
      expect(sameRoot.exitCode, sameRoot.error).toBe(0);
      expect(JSON.parse(sameRoot.output).items.length).toBeGreaterThan(0);
      const otherRoot = await query(root, [
        ...args,
        "--id",
        "VIEW-hub-b",
        "--cursor",
        page.cursor,
      ]);
      expect(otherRoot.exitCode).toBe(1);
      expect(otherRoot.error).toContain("CURSOR_INVALID");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000);

  it("accepts a declared partial section profile without treating unlisted discovered sources as cleared", async () => {
    const root = await fixture();
    try {
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        'schema: arcshape/v1\nsection-profile: ["01", "05"]\n',
      );
      await mkdir(join(root, "docs/architecture/04-solution-strategy"), {
        recursive: true,
      });
      await writeFile(
        join(root, "docs/architecture/04-solution-strategy/legacy-notes.md"),
        "Ordinary legacy notes remain untyped.\n",
      );
      for (const section of ["02", "08", "09", "10", "11"]) {
        const directory = join(root, `docs/architecture/${section}-legacy`);
        await mkdir(directory, { recursive: true });
        await writeFile(join(directory, "notes.md"), "Legacy notes.\n");
      }
      for (const section of ["02", "04", "08", "09", "10", "11"])
        await writeFile(
          join(root, `docs/architecture/${section}-flat-legacy.md`),
          `Flat legacy notes for section ${section}.\n`,
        );
      await writeFile(
        join(root, "docs/architecture/README.md"),
        "# Architecture navigation\n\nThis file only links to section documents.\n",
      );
      const result = await query(root, [
        "context",
        "--id",
        "IF-RESERVE",
        "--purpose",
        "decision",
        "--format",
        "json",
      ]);
      expect(result.exitCode, result.error).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.coverage.reviewComplete).toBe(false);
      expect(
        new Set(
          data.coverage.unclassifiedSources.map(({ section }) => section),
        ),
      ).toEqual(new Set(["02", "04", "08", "09", "10", "11"]));
      expect(data.coverage.unclassifiedSourcesCount).toBe(12);
      expect(
        data.coverage.unclassifiedSources.some(({ path }) =>
          path.endsWith("README.md"),
        ),
      ).toBe(false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns only the selected artifact at graph depth zero", async () => {
    const root = await fixture();
    try {
      const result = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "applies-to",
        "--depth",
        "0",
        "--format",
        "json",
      ]);
      expect(result.exitCode).toBe(0);
      const data = JSON.parse(result.output);
      expect(data.items.map(({ id }) => id)).toEqual(["arcshape:IF-RESERVE"]);
      expect(data.edges).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("filters graph queries by compiler-emitted endpoint and inverse relation names", async () => {
    const root = await fixture();
    try {
      const endpoint = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "destination.interface",
        "--depth",
        "1",
        "--format",
        "json",
      ]);
      expect(endpoint.exitCode).toBe(0);
      const report = JSON.parse(endpoint.output);
      expect(
        report.edges.some((edge) => edge.relation === "destination.interface"),
      ).toBe(true);
      const inverse = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--relation",
        "interfaces",
        "--depth",
        "1",
        "--format",
        "json",
      ]);
      expect(inverse.exitCode).toBe(0);
      expect(
        JSON.parse(inverse.output).edges.some(
          (edge) => edge.relation === "interfaces",
        ),
      ).toBe(true);
      expect(
        await query(root, [
          "graph",
          "--id",
          "IF-RESERVE",
          "--relation",
          "destination.interfce",
        ]),
      ).toMatchObject({ exitCode: 2 });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns named bounded errors for malformed options and unknown identities", async () => {
    const root = await fixture();
    try {
      expect((await query(root, ["context", "--id", "missing"])).exitCode).toBe(
        1,
      );
      expect(
        (await query(root, ["context", "--id", "IF-RESERVE", "--depth", "-1"]))
          .exitCode,
      ).toBe(2);
      expect(
        await query(root, [
          "graph",
          "--id",
          "IF-RESERVE",
          "--depth",
          "0",
          "--relation",
          "includes",
          "--format",
          "json",
        ]),
      ).toMatchObject({
        exitCode: 0,
        output: expect.stringContaining('"items":[{"id":"arcshape:IF-RESERVE"'),
      });
      const zeroDepth = await query(root, [
        "graph",
        "--id",
        "IF-RESERVE",
        "--depth",
        "0",
        "--format",
        "json",
      ]);
      expect(JSON.parse(zeroDepth.output).items.map(({ id }) => id)).toEqual([
        "arcshape:IF-RESERVE",
      ]);
      expect(JSON.parse(zeroDepth.output).edges).toEqual([]);
      const historical = await query(root, [
        "artifacts",
        "show",
        "ADR-0001",
        "--format",
        "json",
      ]);
      expect(historical.exitCode).toBe(0);
      expect(JSON.parse(historical.output).items[0].status).toBe("proposed");
      expect(
        (await query(root, ["artifacts", "list", "--relation", "includes"]))
          .exitCode,
      ).toBe(2);
      expect(
        (await query(root, ["artifacts", "show", "BLK-platform", "unexpected"]))
          .exitCode,
      ).toBe(2);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 20_000); // Multi-operation functional fixture on slower Windows runners.

  it("bounds malformed invocation diagnostics under the default and requested byte budgets", async () => {
    const root = await fixture();
    try {
      const oversizedOption = `--${"x".repeat(20_000)}`;
      for (const args of [
        ["context", "--id", "IF-RESERVE", oversizedOption],
        [
          "context",
          "--id",
          "IF-RESERVE",
          "--max-bytes",
          "1024",
          oversizedOption,
        ],
      ]) {
        const result = await query(root, args);
        const budget = args.includes("1024") ? 1024 : 16 * 1024;
        expect(result.exitCode).toBe(2);
        expect(result.output).toBe("");
        expect(Buffer.byteLength(result.error, "utf8")).toBeLessThanOrEqual(
          budget,
        );
        expect(result.error).not.toContain("x".repeat(1024));
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
