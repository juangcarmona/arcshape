import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";

vi.mock(
  "../packages/cli/src/architecture-artifacts/graph.mjs",
  async (importOriginal) => {
    const actual = await importOriginal();
    return {
      ...actual,
      architectureGraphMatchesScope: vi.fn(() => true),
      loadFreshArchitectureGraph: vi.fn(),
      readScopedSource: vi.fn(),
      verifyArchitectureGraphSnapshot: vi.fn(),
    };
  },
);

import * as graph from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { verifyArchitectureCitations } from "../packages/cli/src/architecture-artifacts/citations/verify.mjs";

const target = `---\nid: IF-RETRY\ntype: context-definition\ntitle: Retry\nsummary: Retry\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Retry\n---\nTarget bytes.\n`;
const digest = `sha256-v1:${createHash("sha256")
  .update(Buffer.from(target))
  .digest("hex")}`;
const consumer = `<!-- arcshape:cite id="IF-RETRY" hash="${digest}" -->\n`;

function inventoryItem(path, roles, sourceText) {
  const bytes = Buffer.from(sourceText);
  return {
    path,
    roles,
    bytes: bytes.length,
    rawDigest: `sha256:${createHash("sha256").update(bytes).digest("hex")}`,
  };
}

describe("architecture citation snapshot retry", () => {
  let loaded;

  beforeEach(() => {
    vi.clearAllMocks();
    const inventory = [
      inventoryItem("docs/architecture/target.md", ["architecture"], target),
      inventoryItem("docs/proposals/consumer.md", ["consumer"], consumer),
    ];
    loaded = {
      graph: {
        nodes: [
          {
            id: "arcshape:IF-RETRY",
            source: "docs/architecture/target.md",
            status: "current",
          },
        ],
      },
      scope: {
        root: "/fixture",
        inventory,
        roots: ["docs/architecture"],
        consumerRoots: ["docs/proposals"],
      },
      source: "memory",
      diagnostics: [],
    };
    graph.loadFreshArchitectureGraph.mockResolvedValue(loaded);
    graph.readScopedSource.mockImplementation(async (_scope, item) =>
      Buffer.from(
        item.path === "docs/architecture/target.md" ? target : consumer,
      ),
    );
  });

  it("retries the complete read after a selected-source race and accepts one fresh second attempt", async () => {
    graph.verifyArchitectureGraphSnapshot
      .mockResolvedValueOnce({
        fresh: true,
        scope: loaded.scope,
        diagnostics: [],
      })
      .mockResolvedValueOnce({
        fresh: false,
        scope: loaded.scope,
        diagnostics: [{ code: "SOURCE_CHANGED" }],
      })
      .mockResolvedValueOnce({
        fresh: true,
        scope: loaded.scope,
        diagnostics: [],
      })
      .mockResolvedValueOnce({
        fresh: true,
        scope: loaded.scope,
        diagnostics: [],
      });

    const result = await verifyArchitectureCitations({ root: "/fixture" });

    expect(result.counts.current).toBe(1);
    expect(result.exitCode).toBe(0);
    expect(graph.loadFreshArchitectureGraph).toHaveBeenCalledTimes(2);
    expect(graph.readScopedSource).toHaveBeenCalledTimes(4);
    expect(graph.verifyArchitectureGraphSnapshot).toHaveBeenCalledTimes(4);
  });

  it("retries against the new path when a stable identity moves during source reads", async () => {
    const movedPath = "docs/architecture/moved/target.md";
    const moved = {
      ...loaded,
      graph: {
        nodes: [
          { id: "arcshape:IF-RETRY", source: movedPath, status: "current" },
        ],
      },
      scope: {
        ...loaded.scope,
        inventory: [
          inventoryItem(movedPath, ["architecture"], target),
          loaded.scope.inventory.find(({ roles }) =>
            roles.includes("consumer"),
          ),
        ],
      },
    };
    graph.loadFreshArchitectureGraph
      .mockResolvedValueOnce(loaded)
      .mockResolvedValueOnce(moved);
    graph.verifyArchitectureGraphSnapshot.mockImplementation(
      async (snapshot) => ({
        fresh: true,
        scope: snapshot.scope,
        diagnostics: [],
      }),
    );
    let firstRead = true;
    graph.readScopedSource.mockImplementation(async (_scope, item) => {
      if (item.path === "docs/architecture/target.md" && firstRead) {
        firstRead = false;
        throw new Error("SOURCE_CHANGED");
      }
      return Buffer.from(item.path === movedPath ? target : consumer);
    });

    const result = await verifyArchitectureCitations({ root: "/fixture" });

    expect(result.citations).toEqual([
      expect.objectContaining({
        targetId: "arcshape:IF-RETRY",
        targetPath: movedPath,
        status: "current",
      }),
    ]);
    expect(graph.loadFreshArchitectureGraph).toHaveBeenCalledTimes(2);
    expect(graph.verifyArchitectureGraphSnapshot).toHaveBeenCalledTimes(3);
  });

  it("returns SOURCE_CHANGED after the second full attempt also races", async () => {
    graph.verifyArchitectureGraphSnapshot
      .mockResolvedValueOnce({
        fresh: true,
        scope: loaded.scope,
        diagnostics: [],
      })
      .mockResolvedValueOnce({
        fresh: false,
        scope: loaded.scope,
        diagnostics: [{ code: "SOURCE_CHANGED" }],
      })
      .mockResolvedValueOnce({
        fresh: true,
        scope: loaded.scope,
        diagnostics: [],
      })
      .mockResolvedValueOnce({
        fresh: false,
        scope: loaded.scope,
        diagnostics: [{ code: "SOURCE_CHANGED" }],
      });

    const result = await verifyArchitectureCitations({ root: "/fixture" });

    expect(result.counts.unavailable).toBe(1);
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ code: "SOURCE_CHANGED" }),
    ]);
    expect(result.citations).toEqual([]);
    expect(result.exitCode).toBe(1);
    expect(graph.loadFreshArchitectureGraph).toHaveBeenCalledTimes(2);
    expect(graph.readScopedSource).toHaveBeenCalledTimes(4);
    expect(graph.verifyArchitectureGraphSnapshot).toHaveBeenCalledTimes(4);
  });
});
