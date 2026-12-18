import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const graphMocks = vi.hoisted(() => ({
  loadFreshArchitectureGraph: vi.fn(),
  verifyArchitectureGraphSnapshot: vi.fn(),
}));

vi.mock("../packages/cli/src/architecture-artifacts/graph.mjs", async () => {
  const actual = await vi.importActual(
    "../packages/cli/src/architecture-artifacts/graph.mjs",
  );
  return {
    ...actual,
    loadFreshArchitectureGraph: graphMocks.loadFreshArchitectureGraph,
    verifyArchitectureGraphSnapshot: graphMocks.verifyArchitectureGraphSnapshot,
  };
});

import { openArchitectureMetadataSnapshot } from "../packages/cli/src/architecture-artifacts/queries.mjs";

const exampleArtifacts = resolve(
  "packages/cli/src/templates/architecture/examples/f-core/artifacts",
);

function loadedSnapshot({
  title = "Snapshot A",
  root = "/canonical/project",
} = {}) {
  const first = {
    id: "arcshape:IF-RESERVE",
    type: "interface",
    title,
    summary: "A bounded metadata summary.",
    section: "05",
    status: "current",
    source: "docs/architecture/IF-RESERVE.md",
    metadata: { tags: ["api", "reservation"] },
  };
  const second = {
    id: "arcshape:ADR-0001",
    type: "architecture-decision",
    title: "Reservation decision",
    summary: "A decision summary.",
    section: "09",
    status: "current",
    source: "docs/architecture/ADR-0001.md",
    metadata: { tags: ["decision"] },
  };
  const graph = {
    nodes: [first, second],
    edges: [
      { from: first.id, to: second.id, relation: "decides-for" },
      { from: first.id, to: second.id, relation: "decides-for" },
      { from: second.id, to: first.id, relation: "motivated-by" },
    ],
    scopeFingerprint: "scope-fingerprint",
    inventoryFingerprint: "inventory-fingerprint",
    compilerVersion: "graph-compiler-v1",
    contractVersion: "arcshape/v1",
    lifecycleSelection: {
      statuses: ["current"],
      fingerprint: "lifecycle-fingerprint",
    },
  };
  return { graph, scope: { root } };
}

describe("openArchitectureMetadataSnapshot", () => {
  let actualGraph;

  beforeEach(async () => {
    actualGraph ??= await vi.importActual(
      "../packages/cli/src/architecture-artifacts/graph.mjs",
    );
    graphMocks.loadFreshArchitectureGraph.mockReset();
    graphMocks.verifyArchitectureGraphSnapshot.mockReset();
    graphMocks.loadFreshArchitectureGraph.mockResolvedValue(loadedSnapshot());
    graphMocks.verifyArchitectureGraphSnapshot.mockResolvedValue({
      fresh: true,
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
  });

  it("returns detached metadata for distinct kinds with relation counts and no bodies", async () => {
    const handle = await openArchitectureMetadataSnapshot({
      root: "/requested/root",
    });
    const api = handle.lookupArtifactMetadata("IF-RESERVE");
    const decision = handle.lookupArtifactMetadata("arcshape:ADR-0001");

    expect(api.item).toMatchObject({
      id: "arcshape:IF-RESERVE",
      type: "interface",
      title: "Snapshot A",
      summary: "A bounded metadata summary.",
      tags: ["api", "reservation"],
      relations: { "decides-for": 2, "motivated-by": 1 },
    });
    expect(decision.item.type).toBe("architecture-decision");
    expect(api.freshness).toBe("snapshot-as-of");
    expect(api.snapshot).toMatchObject({
      root: "/canonical/project",
      statuses: ["current"],
      lifecycleFingerprint: "lifecycle-fingerprint",
      freshness: "verified-at-open",
    });
    expect(api.item).not.toHaveProperty("body");
    expect(api).not.toHaveProperty("edges");
    expect(Buffer.byteLength(JSON.stringify(api), "utf8")).toBeLessThanOrEqual(
      16_384,
    );
  });

  it("keeps handle and metadata immutable and detached from the loaded graph", async () => {
    const loaded = loadedSnapshot({ title: "Owned snapshot" });
    graphMocks.loadFreshArchitectureGraph.mockResolvedValue(loaded);
    const handle = await openArchitectureMetadataSnapshot({
      root: "/requested/root",
    });
    const result = handle.lookupArtifactMetadata("IF-RESERVE");

    expect(() => {
      handle.snapshot = {};
    }).toThrow(TypeError);
    expect(() => {
      handle.lookupArtifactMetadata = () => null;
    }).toThrow(TypeError);
    expect(() => {
      handle.snapshot.root = "/changed";
    }).toThrow(TypeError);
    expect(() => {
      handle.snapshot.statuses.push("retired");
    }).toThrow(TypeError);
    expect(() => {
      result.item.title = "Changed through result";
    }).toThrow(TypeError);
    expect(() => {
      result.item.tags.push("changed");
    }).toThrow(TypeError);
    expect(() => {
      result.item.relations["decides-for"] = 0;
    }).toThrow(TypeError);

    loaded.graph.nodes[0].title = "Changed in loaded graph";
    loaded.graph.nodes[0].metadata.tags.push("loaded-change");
    loaded.graph.edges.push({
      from: "arcshape:IF-RESERVE",
      to: "arcshape:ADR-0001",
      relation: "decides-for",
    });

    const later = handle.lookupArtifactMetadata("IF-RESERVE");
    expect(later.item).toMatchObject({
      title: "Owned snapshot",
      tags: ["api", "reservation"],
      relations: { "decides-for": 2, "motivated-by": 1 },
    });
    expect(later.snapshot.root).toBe("/canonical/project");
  });

  it("captures caller-owned lifecycle and scope values before awaiting the loader", async () => {
    let resume;
    const loaderGate = new Promise((resolveGate) => {
      resume = resolveGate;
    });
    const statuses = ["draft", "current"];
    const roots = ["docs/architecture"];
    const scopeOptions = { roots };
    graphMocks.loadFreshArchitectureGraph.mockImplementation(async () => {
      await loaderGate;
      return loadedSnapshot();
    });

    const opening = openArchitectureMetadataSnapshot({
      root: "/requested/root",
      statuses,
      scopeOptions,
    });
    statuses.reverse();
    roots[0] = "changed-after-call";
    scopeOptions.roots = ["also-changed"];
    resume();
    const handle = await opening;

    expect(graphMocks.loadFreshArchitectureGraph).toHaveBeenCalledWith(
      resolve("/requested/root"),
      {
        statuses: ["draft", "current"],
        scopeOptions: { roots: ["docs/architecture"] },
      },
    );
    expect(handle.snapshot.statuses).toEqual(["current"]);
  });

  it("prepares detached metadata before verifying the exact loaded snapshot", async () => {
    const loaded = loadedSnapshot({ title: "Before verification" });
    graphMocks.loadFreshArchitectureGraph.mockResolvedValue(loaded);
    graphMocks.verifyArchitectureGraphSnapshot.mockImplementation(
      async (received, root) => {
        expect(received).toBe(loaded);
        expect(root).toBe("/canonical/project");
        loaded.graph.nodes[0].title = "Mutation during verification";
        return { fresh: true };
      },
    );

    const handle = await openArchitectureMetadataSnapshot({
      root: "/requested/root",
    });
    expect(handle.lookupArtifactMetadata("IF-RESERVE").item.title).toBe(
      "Before verification",
    );
  });

  it("retries the whole open once after final-verification SOURCE_CHANGED", async () => {
    const first = loadedSnapshot({ title: "Snapshot A" });
    const second = loadedSnapshot({ title: "Snapshot B" });
    graphMocks.loadFreshArchitectureGraph
      .mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second);
    graphMocks.verifyArchitectureGraphSnapshot
      .mockResolvedValueOnce({
        fresh: false,
        diagnostics: [
          { code: "SOURCE_CHANGED", message: "Changed during open." },
        ],
      })
      .mockResolvedValueOnce({ fresh: true });

    const handle = await openArchitectureMetadataSnapshot({
      root: "/requested/root",
    });

    expect(graphMocks.loadFreshArchitectureGraph).toHaveBeenCalledTimes(2);
    expect(graphMocks.verifyArchitectureGraphSnapshot).toHaveBeenNthCalledWith(
      1,
      first,
      "/canonical/project",
      {},
    );
    expect(graphMocks.verifyArchitectureGraphSnapshot).toHaveBeenNthCalledWith(
      2,
      second,
      "/canonical/project",
      {},
    );
    expect(handle.lookupArtifactMetadata("IF-RESERVE").item.title).toBe(
      "Snapshot B",
    );
  });

  it("preserves non-race diagnostics and rejects invalid scope modes without loading", async () => {
    const loaded = loadedSnapshot();
    graphMocks.loadFreshArchitectureGraph.mockResolvedValue(loaded);
    graphMocks.verifyArchitectureGraphSnapshot.mockResolvedValue({
      fresh: false,
      diagnostics: [
        {
          code: "PROJECT_CONFIG_INVALID",
          file: ".arcshape/config.yaml",
          message: "Configuration is invalid.",
        },
      ],
    });

    await expect(
      openArchitectureMetadataSnapshot({ root: "/requested/root" }),
    ).rejects.toMatchObject({
      code: "PROJECT_CONFIG_INVALID",
      diagnostics: [
        { file: ".arcshape/config.yaml", message: "Configuration is invalid." },
      ],
    });
    expect(graphMocks.loadFreshArchitectureGraph).toHaveBeenCalledTimes(1);
    await expect(
      openArchitectureMetadataSnapshot({ scopeOptions: { proposalFiles: [] } }),
    ).rejects.toMatchObject({ code: "INVALID_QUERY" });
    expect(graphMocks.loadFreshArchitectureGraph).toHaveBeenCalledTimes(1);
  });

  it("validates identities and safe byte bounds and reports whole-item omissions", async () => {
    const loaded = loadedSnapshot();
    loaded.graph.nodes[0].title = "A".repeat(4_000);
    graphMocks.loadFreshArchitectureGraph.mockResolvedValue(loaded);
    graphMocks.verifyArchitectureGraphSnapshot.mockResolvedValue({
      fresh: true,
    });
    const handle = await openArchitectureMetadataSnapshot({
      root: "/requested/root",
    });

    expect(() => handle.lookupArtifactMetadata("bad/id")).toThrow(
      expect.objectContaining({ code: "INVALID_QUERY" }),
    );
    expect(() =>
      handle.lookupArtifactMetadata("IF-RESERVE", {
        maxBytes: Number.MAX_SAFE_INTEGER + 1,
      }),
    ).toThrow(expect.objectContaining({ code: "INVALID_QUERY" }));
    expect(() => handle.lookupArtifactMetadata("missing")).toThrow(
      expect.objectContaining({ code: "UNKNOWN_ARTIFACT_ID" }),
    );
    const omitted = handle.lookupArtifactMetadata("IF-RESERVE", {
      maxBytes: 1024,
    });
    expect(omitted.item).toBeNull();
    expect(omitted.omissions).toEqual({
      count: 1,
      items: [{ id: "arcshape:IF-RESERVE", reason: "UNIT_EXCEEDS_BUDGET" }],
    });
    expect(
      Buffer.byteLength(JSON.stringify(omitted), "utf8"),
    ).toBeLessThanOrEqual(1024);
    expect(() => {
      omitted.omissions.items[0].reason = "changed";
    }).toThrow();
  });

  it("reports the actual minimum when even the omission envelope cannot fit", async () => {
    const loaded = loadedSnapshot({ root: `/canonical/${"r".repeat(1_100)}` });
    loaded.graph.nodes[0].title = "A".repeat(4_000);
    graphMocks.loadFreshArchitectureGraph.mockResolvedValue(loaded);
    graphMocks.verifyArchitectureGraphSnapshot.mockResolvedValue({
      fresh: true,
    });
    const handle = await openArchitectureMetadataSnapshot({
      root: "/requested/root",
    });

    let caught;
    try {
      handle.lookupArtifactMetadata("IF-RESERVE", { maxBytes: 1024 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toMatchObject({ code: "BUDGET_TOO_SMALL" });
    expect(caught.requiredMinimumBytes).toBe(
      Buffer.byteLength(
        JSON.stringify({
          kind: "artifact-metadata",
          freshness: "snapshot-as-of",
          snapshot: handle.snapshot,
          item: null,
          omissions: {
            count: 1,
            items: [
              { id: "arcshape:IF-RESERVE", reason: "UNIT_EXCEEDS_BUDGET" },
            ],
          },
        }),
        "utf8",
      ),
    );
  });

  it("keeps an old handle on A while a fresh handle observes same-size source B", async () => {
    graphMocks.loadFreshArchitectureGraph.mockImplementation((...args) =>
      actualGraph.loadFreshArchitectureGraph(...args),
    );
    graphMocks.verifyArchitectureGraphSnapshot.mockImplementation((...args) =>
      actualGraph.verifyArchitectureGraphSnapshot(...args),
    );
    const root = await mkdtemp(join(tmpdir(), "arcshape-metadata-snapshot-"));
    try {
      const artifacts = join(root, "docs/architecture/f-core/artifacts");
      await mkdir(artifacts, { recursive: true });
      await cp(exampleArtifacts, artifacts, { recursive: true });
      const source = join(artifacts, "IF-RESERVE.md");
      const original = await readFile(source, "utf8");
      const oldTitle = original.match(/^title: (.+)$/m)?.[1];
      expect(oldTitle).toBeTruthy();
      const oldHandle = await openArchitectureMetadataSnapshot({
        root,
        statuses: ["current", "draft", "proposed", "superseded", "retired"],
      });
      const updated = original.replace(
        /^title: .+$/m,
        `title: ${"B".repeat(oldTitle.length)}`,
      );
      expect(Buffer.byteLength(updated)).toBe(Buffer.byteLength(original));
      await writeFile(source, updated);

      const oldResult = oldHandle.lookupArtifactMetadata("IF-RESERVE");
      const newHandle = await openArchitectureMetadataSnapshot({
        root,
        statuses: ["current", "draft", "proposed", "superseded", "retired"],
      });
      const newResult = newHandle.lookupArtifactMetadata("IF-RESERVE");

      expect(oldResult.item.title).toBe(oldTitle);
      expect(oldResult.freshness).toBe("snapshot-as-of");
      expect(oldResult.snapshot.inventoryFingerprint).not.toBe(
        newResult.snapshot.inventoryFingerprint,
      );
      expect(newResult.item.title).toBe("B".repeat(oldTitle.length));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
