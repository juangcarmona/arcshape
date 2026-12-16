import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  compileArchitectureGraph,
  createProposalGraph,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { createArchitecturePublication } from "../packages/cli/src/arc42-site/publication.mjs";

const roots = [];

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { force: true, recursive: true })),
  );
});

describe("public proposal guard validation", () => {
  const invalidCases = [
    {
      name: "duplicate expected-base guards are located",
      prepare: ({ digest }) => {
        const guard = `arcshape:base=${digest}`;
        return {
          proposalFiles: [],
          options: { expectBase: [guard, guard] },
          expected: [
            {
              code: "PROPOSAL_GUARD_INVALID",
              file: guard,
              field: "expect-base",
            },
          ],
        };
      },
    },
    {
      name: "replacement and removal guards cannot overlap",
      prepare: async ({ root, digest }) => {
        const path = join(root, "proposal-overlap.md");
        await writeFile(
          path,
          artifact("base", {
            status: "proposed",
            replaces: { id: "arcshape:base", hash: digest },
          }),
        );
        return {
          proposalFiles: [path],
          options: {
            expectBase: [`arcshape:base=${digest}`],
            removals: ["arcshape:base"],
          },
          expected: [
            {
              code: "PROPOSAL_GUARD_CONFLICT",
              file: "arcshape:base",
              field: "remove",
            },
            {
              code: "PROPOSAL_REMOVAL_GUARD_REQUIRED",
              file: "docs/architecture/01-introduction/current.md",
              field: "remove",
            },
          ],
        };
      },
    },
    {
      name: "unused expected-base guards are located",
      prepare: ({ digest }) => ({
        proposalFiles: [],
        options: { expectBase: [`arcshape:base=${digest}`] },
        expected: [
          {
            code: "PROPOSAL_GUARD_UNUSED",
            file: "arcshape:base",
            field: "expect-base",
          },
        ],
      }),
    },
    {
      name: "removal without its required base guard is located",
      prepare: () => ({
        proposalFiles: [],
        options: { removals: ["arcshape:base"] },
        expected: [
          {
            code: "PROPOSAL_REMOVAL_GUARD_REQUIRED",
            file: "docs/architecture/01-introduction/current.md",
            field: "remove",
          },
        ],
      }),
    },
    {
      name: "same-layer proposed identities cannot be duplicated",
      prepare: async ({ root }) => {
        const first = join(root, "proposal-first.md");
        const second = join(root, "proposal-second.md");
        await writeFile(first, artifact("new-unit", { status: "proposed" }));
        await writeFile(second, artifact("new-unit", { status: "proposed" }));
        return {
          proposalFiles: [first, second],
          options: {},
          expected: [
            {
              code: "PROPOSAL_DUPLICATE_ID",
              file: "proposal-second.md",
              field: "id",
            },
          ],
        };
      },
    },
  ];

  it.each(invalidCases)("$name", async ({ prepare }) => {
    const { root, base, baseBytes } = await fixture();
    const defaultPublication = createArchitecturePublication({
      graph: base.graph,
    }).manifest;
    const digest = base.graph.nodes[0].sourceDigest;
    const { proposalFiles, options, expected } = await prepare({
      root,
      digest,
    });
    const result = await createProposalGraph(base.graph, proposalFiles, {
      root,
      ...options,
    });

    expect(result.graph).toBeNull();
    expect(diagnosticLocations(result.diagnostics)).toEqual(expected);
    expect(
      result.diagnostics.every(({ message }) => message.trim().length > 0),
    ).toBe(true);
    await expectCurrentSnapshotUnchanged(root, base.graph, baseBytes, {
      defaultPublication,
    });
  });

  it("accepts one guarded proposal addition without changing the current graph", async () => {
    const { root, base, baseBytes } = await fixture();
    const proposalPath = join(root, "proposal-addition.md");
    await writeFile(proposalPath, artifact("new-unit", { status: "proposed" }));

    const result = await createProposalGraph(base.graph, [proposalPath], {
      root,
    });

    expect(result.diagnostics).toEqual([]);
    expect(result.graph.nodes).toContainEqual(
      expect.objectContaining({ id: "arcshape:new-unit", status: "proposed" }),
    );
    expect(base.graph.nodes.map(({ id }) => id)).toEqual(["arcshape:base"]);
    await expectCurrentSnapshotUnchanged(root, base.graph, baseBytes);
  });

  it("rejects removal after the current source digest changes", async () => {
    const { root, base } = await fixture();
    const source = "docs/architecture/01-introduction/current.md";
    const changedBytes = Buffer.from(artifact("base", { summary: "updated" }));
    await writeFile(join(root, source), changedBytes);
    const changed = await compileArchitectureGraph(root);
    expect(changed.diagnostics).toEqual([]);
    expect(changed.graph.nodes[0].sourceDigest).not.toBe(
      base.graph.nodes[0].sourceDigest,
    );

    const result = await createProposalGraph(changed.graph, [], {
      root,
      removals: ["arcshape:base"],
      expectBase: [`arcshape:base=${base.graph.nodes[0].sourceDigest}`],
    });

    expect(result.graph).toBeNull();
    expect(diagnosticLocations(result.diagnostics)).toEqual([
      {
        code: "PROPOSAL_BASE_STALE",
        file: source,
        field: "remove",
      },
      {
        code: "PROPOSAL_GUARD_UNUSED",
        file: "arcshape:base",
        field: "expect-base",
      },
    ]);
    expect(
      result.diagnostics.every(({ message }) => message.trim().length > 0),
    ).toBe(true);
    await expectCurrentSnapshotUnchanged(
      root,
      changed.graph,
      new Map([[source, changedBytes]]),
    );
  });

  it("rejects a guarded replacement whose base identity is absent", async () => {
    const { root, base, baseBytes } = await fixture();
    const proposalPath = join(root, "proposal-missing-base.md");
    const digest = base.graph.nodes[0].sourceDigest;
    await writeFile(
      proposalPath,
      artifact("new-unit", {
        status: "proposed",
        replaces: { id: "arcshape:missing", hash: digest },
      }),
    );

    const result = await createProposalGraph(base.graph, [proposalPath], {
      root,
      expectBase: [`arcshape:missing=${digest}`],
    });

    expect(result.graph).toBeNull();
    expect(diagnosticLocations(result.diagnostics)).toEqual([
      {
        code: "PROPOSAL_BASE_MISSING",
        file: "proposal-missing-base.md",
        field: "replaces",
      },
    ]);
    expect(result.diagnostics[0].message.trim().length).toBeGreaterThan(0);
    await expectCurrentSnapshotUnchanged(root, base.graph, baseBytes);
  });

  it("keeps default publication metadata unchanged by a guarded replacement", async () => {
    const { root, base, baseBytes } = await fixture();
    const before = createArchitecturePublication({
      graph: base.graph,
    }).manifest;
    const proposalPath = join(root, "proposal-replacement.md");
    const digest = base.graph.nodes[0].sourceDigest;
    await writeFile(
      proposalPath,
      artifact("base", {
        status: "proposed",
        title: "Proposed base title",
        summary: "proposed replacement",
        replaces: { id: "arcshape:base", hash: digest },
      }),
    );

    const result = await createProposalGraph(base.graph, [proposalPath], {
      root,
      expectBase: [`arcshape:base=${digest}`],
    });

    expect(result.diagnostics).toEqual([]);
    expect(result.graph.nodes).toContainEqual(
      expect.objectContaining({
        id: "arcshape:base",
        title: "Proposed base title",
        status: "proposed",
      }),
    );
    const current = await compileArchitectureGraph(root);
    expect(current.diagnostics).toEqual([]);
    const after = createArchitecturePublication({
      graph: current.graph,
    }).manifest;
    expect(JSON.stringify(after)).toBe(JSON.stringify(before));
    await expectCurrentSnapshotUnchanged(root, base.graph, baseBytes);
  });
});

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-proposal-guards-"));
  roots.push(root);
  const source = "docs/architecture/01-introduction/current.md";
  const sourcePath = join(root, source);
  await mkdir(join(root, "docs/architecture/01-introduction"), {
    recursive: true,
  });
  const bytes = Buffer.from(artifact("base"));
  await writeFile(sourcePath, bytes);
  const base = await compileArchitectureGraph(root);
  expect(base.diagnostics).toEqual([]);
  expect(base.graph.nodes.map(({ id }) => id)).toEqual(["arcshape:base"]);
  return { root, base, baseBytes: new Map([[source, bytes]]) };
}

async function expectCurrentSnapshotUnchanged(
  root,
  baseGraph,
  baseBytes,
  { defaultPublication } = {},
) {
  const current = await compileArchitectureGraph(root);
  expect(current.diagnostics).toEqual([]);
  expect(current.graph).toEqual(baseGraph);
  expect(current.graph.inventory).toEqual(baseGraph.inventory);
  if (defaultPublication) {
    const after = createArchitecturePublication({
      graph: current.graph,
    }).manifest;
    expect(JSON.stringify(after)).toBe(JSON.stringify(defaultPublication));
  }
  for (const [source, bytes] of baseBytes)
    expect(await readFile(join(root, source))).toEqual(bytes);
}

function artifact(
  id,
  { status = "current", replaces, summary = `${id} summary`, title = id } = {},
) {
  const replacement = replaces
    ? `replaces:\n  id: ${replaces.id}\n  hash: ${replaces.hash}\n`
    : "";
  return `---\nid: ${id}\ntype: context-definition\ntitle: ${title}\nsummary: ${summary}\narc42-section: "01"\nstatus: ${status}\ncategory: purpose\ndefinition: ${id} definition\n${replacement}---\nBody ${id}\n`;
}

function diagnosticLocations(diagnostics) {
  return diagnostics.map(({ code, file, field }) => ({ code, file, field }));
}
