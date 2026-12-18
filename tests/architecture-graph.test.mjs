import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { futimes } from "node:fs";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import fsPromises from "node:fs/promises";
import {
  cp,
  lstat,
  mkdtemp,
  mkdir,
  open,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as yaml from "js-yaml";
import {
  compileArchitectureGraph,
  compileArchitectureGraphFromSources,
  createProposalGraph,
  isPathWithin,
  loadFreshArchitectureGraph,
  loadProjectScope,
  readRepositoryEvidence,
  readScopedSource,
  runArchitectureIndex,
  selectArchitectureLifecycle,
  verifyArchitectureGraphSnapshot,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { RELATIONSHIPS } from "../packages/cli/src/architecture-artifacts/registry.mjs";
import { runArchitectureQuery } from "../packages/cli/src/architecture-artifacts/queries.mjs";
import { loadHistoricalArchitectureGraph } from "../packages/cli/src/architecture-artifacts/history.mjs";
import { createArchitecturePublication } from "../packages/cli/src/arc42-site/publication.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";
import { evaluateArchitectureCitationSources } from "../packages/cli/src/architecture-artifacts/citations/verify.mjs";
import { digestEvidenceBytes } from "../packages/cli/src/architecture-artifacts/evidence/digest.mjs";

const block = (id) =>
  `---\nid: ${id}\ntype: context-definition\ntitle: ${id}\nsummary: ${id} summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: ${id} definition\n---\nBody ${id}\n`;
async function project() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-graph-"));
  await mkdir(join(root, "docs/architecture/01-introduction"), {
    recursive: true,
  });
  return realpath(root);
}

async function withSourceReadHook(path, hook, run) {
  const originalOpen = fsPromises.open;
  fsPromises.open = async (target, ...args) => {
    const selectedSource = String(target) === path;
    if (selectedSource) await hook("before-open");
    const handle = await originalOpen(target, ...args);
    const originalRead = handle.readFile.bind(handle);
    handle.readFile = async (...readArgs) => {
      if (selectedSource) await hook("before-read");
      const bytes = await originalRead(...readArgs);
      if (selectedSource) await hook("after-read", bytes);
      return bytes;
    };
    return handle;
  };
  syncBuiltinESMExports();
  try {
    return await run();
  } finally {
    fsPromises.open = originalOpen;
    syncBuiltinESMExports();
  }
}

describe("architecture graph inventory and index", () => {
  it("keeps explicit supplementary files exact and reports excluded selections", async () => {
    const root = await project();
    try {
      await mkdir(join(root, "docs/architecture/proposals"), {
        recursive: true,
      });
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await writeFile(join(root, "README.md"), "Selected README\n");
      await writeFile(join(root, "sibling.md"), "Not selected\n");
      await writeFile(
        join(root, "docs/architecture/proposals/draft.md"),
        "Private proposal\n",
      );
      await writeFile(join(root, ".arcshape/cache/private.md"), "Cache\n");

      const scope = await loadProjectScope(root, {
        supplementaryFiles: ["README.md"],
        supplementaryRoots: ["docs/architecture", ".arcshape/cache"],
      });
      expect(scope.traversalDiagnostics).toEqual([]);
      expect(scope.consumerRoots).not.toContain(".");
      expect(scope.inventory.map(({ path }) => path)).not.toContain(
        "sibling.md",
      );
      expect(scope.inventory.map(({ path }) => path)).not.toContain(
        "docs/architecture/proposals/draft.md",
      );
      expect(scope.inventory.map(({ path }) => path)).not.toContain(
        ".arcshape/cache/private.md",
      );
      expect(scope.blockedSupplementaryPaths).toEqual([
        ".arcshape/cache",
        "docs/architecture/proposals",
      ]);

      const selected = scope.inventory.find(({ path }) => path === "README.md");
      expect((await readScopedSource(scope, selected)).toString()).toBe(
        "Selected README\n",
      );
      await expect(
        readScopedSource(scope, {
          path: "sibling.md",
          roles: ["consumer"],
        }),
      ).rejects.toThrow("SOURCE_SCOPE_ESCAPE");
      await expect(
        readScopedSource(scope, {
          path: ".arcshape/cache/private.md",
          roles: ["consumer"],
        }),
      ).rejects.toThrow("SOURCE_SCOPE_EXCLUDED");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps filesystem and provided-byte compilation graph output identical", async () => {
    const root = await project();
    try {
      const source = join(root, "docs/architecture/01-introduction/current.md");
      await writeFile(source, block("current"));
      const filesystem = await compileArchitectureGraph(root);
      const scope = await loadProjectScope(root);
      const sources = new Map();
      for (const item of scope.inventory.filter((entry) =>
        entry.roles.includes("architecture"),
      ))
        sources.set(item.path, await readScopedSource(scope, item));
      const provided = compileArchitectureGraphFromSources(scope, sources);
      expect(provided.diagnostics).toEqual(filesystem.diagnostics);
      expect(provided.graph).toEqual(filesystem.graph);

      const changed = new Map(sources);
      changed.set(
        "docs/architecture/01-introduction/current.md",
        Buffer.from(block("different")),
      );
      const mismatched = compileArchitectureGraphFromSources(scope, changed);
      expect(mismatched.graph).toBeNull();
      expect(mismatched.diagnostics).toContainEqual(
        expect.objectContaining({
          code: "SOURCE_CHANGED",
          file: "docs/architecture/01-introduction/current.md",
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps provided-byte compilation identical for the complete F-CORE example", async () => {
    const root = await project();
    const template = fileURLToPath(
      new URL(
        "../packages/cli/src/templates/architecture/examples/f-core/artifacts/",
        import.meta.url,
      ),
    );
    try {
      await cp(template, join(root, "docs/architecture/f-core"), {
        recursive: true,
      });
      const filesystem = await compileArchitectureGraph(root);
      expect(filesystem.graph).toBeTruthy();
      const scope = await loadProjectScope(root);
      const sources = new Map();
      for (const item of scope.inventory.filter((entry) =>
        entry.roles.includes("architecture"),
      ))
        sources.set(item.path, await readScopedSource(scope, item));
      expect(sources.size).toBe(25);
      const provided = compileArchitectureGraphFromSources(scope, sources);
      expect(provided.diagnostics).toEqual(filesystem.diagnostics);
      expect(provided.graph).toEqual(filesystem.graph);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects unsafe roots and keeps valid trailing-slash normalization bounded", async () => {
    const root = await project();
    try {
      const source = join(root, "docs/architecture/01-introduction/current.md");
      await writeFile(source, block("current"));
      for (const invalidRoot of ["/", "////", root]) {
        const result = await compileArchitectureGraph(root, {
          roots: [invalidRoot],
        });
        expect(result.graph, invalidRoot).toBeNull();
        expect(result.diagnostics).toContainEqual(
          expect.objectContaining({
            code: "SOURCE_ROOT_ESCAPE",
            file: invalidRoot,
            field: "path",
          }),
        );
      }

      const rootPath = "docs/architecture/01-introduction";
      const script = `
        import { relative, sep } from 'node:path';
        const { loadProjectScope } = await import(${JSON.stringify(
          new URL(
            "../packages/cli/src/architecture-artifacts/graph.mjs",
            import.meta.url,
          ).href,
        )});
        const scope = await loadProjectScope(${JSON.stringify(root)}, {
          roots: [${JSON.stringify(rootPath)} + "/".repeat(200_000)],
        });
        process.stdout.write(JSON.stringify({
          roots: scope.roots,
          files: scope.files.map((file) => relative(scope.root, file).split(sep).join('/')),
          diagnostics: scope.traversalDiagnostics,
        }));
      `;
      const child = spawn(
        process.execPath,
        ["--input-type=module", "-e", script],
        {
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      let stdout = "";
      let stderr = "";
      child.stdout.setEncoding("utf8").on("data", (part) => (stdout += part));
      child.stderr.setEncoding("utf8").on("data", (part) => (stderr += part));
      const outcome = await new Promise((resolve) => {
        const timeout = setTimeout(() => {
          child.kill("SIGKILL");
          resolve({ timedOut: true });
        }, 5000);
        child.once("close", (code, signal) => {
          clearTimeout(timeout);
          resolve({ code, signal });
        });
      });
      expect(outcome.timedOut ?? false, stderr).toBe(false);
      expect(outcome.code, stderr).toBe(0);
      expect(JSON.parse(stdout)).toEqual({
        roots: [rootPath],
        files: ["docs/architecture/01-introduction/current.md"],
        diagnostics: [],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it("reuses raw hashes only when bytes need no citation normalization", async () => {
    const root = await project();
    const backing = Buffer.from([0xaa, 0x6f, 0x6b, 0x00, 0xbb]);
    const vectors = [
      {
        name: "empty",
        bytes: Buffer.alloc(0),
        raw: "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        normalized:
          "sha256-v1:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      },
      {
        name: "ascii",
        bytes: Buffer.from("plain ASCII, no CR"),
        raw: "sha256:d590d430effa788c9d679b08eff6298e4b9b3018c47a58d0b9265aa1e2f0cafd",
        normalized:
          "sha256-v1:d590d430effa788c9d679b08eff6298e4b9b3018c47a58d0b9265aa1e2f0cafd",
      },
      {
        name: "bom-utf8",
        bytes: Buffer.from([
          0xef, 0xbb, 0xbf, 0x63, 0x61, 0x66, 0xc3, 0xa9, 0x0a,
        ]),
        raw: "sha256:4a11f1d25609535d67a4bae1b4212aae53569b08cbae632034cc7ef5f70f4464",
        normalized:
          "sha256-v1:4a11f1d25609535d67a4bae1b4212aae53569b08cbae632034cc7ef5f70f4464",
      },
      {
        name: "binary-trailing",
        bytes: Buffer.from([0x00, 0xff, 0x80, 0x2d, 0x00]),
        raw: "sha256:9c054c78d85360d36f729d3b0ddeda51dd6c47e8d94a2181b9e444a64ee1a80e",
        normalized:
          "sha256-v1:9c054c78d85360d36f729d3b0ddeda51dd6c47e8d94a2181b9e444a64ee1a80e",
      },
      {
        name: "lf",
        bytes: Buffer.from("one\ntwo\n"),
        raw: "sha256:c3f9c8c283a2b1f2f1896f27a01cbe3cddc0c9d93f752e4639035a0f5b36f6e8",
        normalized:
          "sha256-v1:c3f9c8c283a2b1f2f1896f27a01cbe3cddc0c9d93f752e4639035a0f5b36f6e8",
      },
      {
        name: "crlf",
        bytes: Buffer.from("one\r\ntwo\r\n"),
        raw: "sha256:6f4792b265fe72790b344fd3ef5294701d9d087bed9fce815c0f4bbad6d2ed87",
        normalized:
          "sha256-v1:c3f9c8c283a2b1f2f1896f27a01cbe3cddc0c9d93f752e4639035a0f5b36f6e8",
      },
      {
        name: "lone-cr",
        bytes: Buffer.from("one\rtwo\r"),
        raw: "sha256:bccbc54e5d50f2a59ed94b37795c3614d186c251e67ee2c058c5e2df79d3ab02",
        normalized:
          "sha256-v1:c3f9c8c283a2b1f2f1896f27a01cbe3cddc0c9d93f752e4639035a0f5b36f6e8",
      },
      {
        name: "subarray-view",
        bytes: backing.subarray(1, 4),
        raw: "sha256:e75f5a71e974f738de7fb29ecafb8072554c66a1e3074e59409b6f1e4615ca83",
        normalized:
          "sha256-v1:e75f5a71e974f738de7fb29ecafb8072554c66a1e3074e59409b6f1e4615ca83",
      },
    ];
    try {
      const directory = join(root, "docs/architecture/01-introduction/vectors");
      await mkdir(directory, { recursive: true });
      await Promise.all(
        vectors.map(({ name, bytes }) =>
          writeFile(join(directory, `${name}.md`), bytes),
        ),
      );
      const { inventory } = await loadProjectScope(root);
      for (const vector of vectors) {
        const record = inventory.find(({ path }) =>
          path.endsWith(`/vectors/${vector.name}.md`),
        );
        expect(record, vector.name).toBeDefined();
        expect(record.rawDigest, vector.name).toBe(vector.raw);
        expect(record.digest, vector.name).toBe(vector.normalized);
        expect(record.rawDigest, vector.name).toBe(
          digestEvidenceBytes(vector.bytes),
        );
        expect(record.digest, vector.name).toBe(
          computeArchitectureDigestV1(vector.bytes),
        );
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it("returns the validated cached-or-memory scope and rechecks it through the graph owner", async () => {
    const root = await project();
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/current.md"),
        block("current"),
      );
      const snapshot = await loadFreshArchitectureGraph(root);
      expect(snapshot.graph.nodes.map(({ id }) => id)).toEqual([
        "arcshape:current",
      ]);
      expect(snapshot.scope.root).toBe(root);
      expect(await verifyArchitectureGraphSnapshot(snapshot)).toMatchObject({
        fresh: true,
        diagnostics: [],
      });
      await writeFile(
        join(root, "docs/architecture/01-introduction/current.md"),
        block("changed"),
      );
      expect(await verifyArchitectureGraphSnapshot(snapshot)).toMatchObject({
        fresh: false,
        diagnostics: [expect.objectContaining({ code: "SOURCE_CHANGED" })],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("binds verified freshness to the exact graph and scope snapshot", async () => {
    const root = await project();
    try {
      const source = join(root, "docs/architecture/01-introduction/current.md");
      await writeFile(source, block("current"));
      const oldSnapshot = await loadFreshArchitectureGraph(root);
      await writeFile(source, block("replacement"));
      const newSnapshot = await loadFreshArchitectureGraph(root);

      expect(
        await verifyArchitectureGraphSnapshot({
          ...oldSnapshot,
          scope: newSnapshot.scope,
        }),
      ).toMatchObject({
        fresh: false,
        diagnostics: [
          expect.objectContaining({ code: "GRAPH_SNAPSHOT_INVALID" }),
        ],
      });
      expect(
        await verifyArchitectureGraphSnapshot({
          graph: {},
          scope: newSnapshot.scope,
        }),
      ).toMatchObject({
        fresh: false,
        diagnostics: [
          expect.objectContaining({ code: "GRAPH_SNAPSHOT_INVALID" }),
        ],
      });
      expect(await verifyArchitectureGraphSnapshot(newSnapshot)).toMatchObject({
        fresh: true,
        diagnostics: [],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("detects a selected source moving after snapshot load", async () => {
    const root = await project();
    try {
      const source = join(root, "docs/architecture/01-introduction/current.md");
      await writeFile(source, block("current"));
      const snapshot = await loadFreshArchitectureGraph(root);
      const moved = join(root, "docs/architecture/01-introduction/moved.md");
      await rename(source, moved);

      expect(await verifyArchitectureGraphSnapshot(snapshot)).toMatchObject({
        fresh: false,
        diagnostics: [expect.objectContaining({ code: "SOURCE_CHANGED" })],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("re-evaluates configured roots when verifying an implicit reader snapshot", async () => {
    const root = await project();
    try {
      const readerRoot = join(root, "examples/custom-reader");
      await mkdir(join(readerRoot, "01-purpose"), { recursive: true });
      await writeFile(
        join(readerRoot, "01-purpose/current.md"),
        block("custom"),
      );
      const snapshot = await loadFreshArchitectureGraph(root, {
        scopeOptions: { readerDocsDir: readerRoot },
      });
      expect(snapshot.scope.roots).toEqual(["examples/custom-reader"]);

      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\n",
      );
      expect(
        await verifyArchitectureGraphSnapshot(snapshot, root, {
          readerDocsDir: readerRoot,
        }),
      ).toMatchObject({
        fresh: false,
        diagnostics: [expect.objectContaining({ code: "SOURCE_CHANGED" })],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reads declared repository evidence outside source roots through the guarded graph reader", async () => {
    const root = await project();
    const bytes = Buffer.from([0, 0xff, 0x0a, 0x42]);
    try {
      await mkdir(join(root, "evidence"), { recursive: true });
      await writeFile(join(root, "evidence/raw.bin"), bytes);
      const scope = await loadProjectScope(root);
      expect(await readRepositoryEvidence(scope, "evidence/raw.bin")).toEqual(
        bytes,
      );
      await expect(
        readRepositoryEvidence(scope, "../outside.bin"),
      ).rejects.toThrow("EVIDENCE_PATH_INVALID");
      await expect(
        readRepositoryEvidence(scope, join(root, "evidence/raw.bin")),
      ).rejects.toThrow("EVIDENCE_PATH_INVALID");
      if (process.platform !== "win32") {
        const { symlink } = await import("node:fs/promises");
        await symlink("raw.bin", join(root, "evidence/alias.bin"));
        await expect(
          readRepositoryEvidence(scope, "evidence/alias.bin"),
        ).rejects.toThrow("PATH_SYMLINK");
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("records the complete F-CORE graph bytes after relationship projection", async () => {
    const root = await project();
    try {
      await cp(
        join(
          process.cwd(),
          "packages/cli/src/templates/architecture/examples/f-core/artifacts",
        ),
        join(root, "docs/architecture/f-core"),
        { recursive: true },
      );
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.nodes).toHaveLength(25);
      expect(graph.edges).toHaveLength(88);
      // The compiler version also participates in the scope fingerprint.
      expect(
        createHash("sha256").update(JSON.stringify(graph)).digest("hex"),
      ).toBe(
        "5e3a165cfb206390dbbfa53e0413978c05c1de35cca8772fb99bbd1bd049a977",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("A03 AC1 keeps full F-CORE bytes and relation sets stable across reversed input order", async () => {
    const root = await project();
    const fixtureRoot = fileURLToPath(
      new URL(
        "../packages/cli/src/templates/architecture/examples/f-core/",
        import.meta.url,
      ),
    );
    try {
      await cp(
        join(fixtureRoot, "artifacts"),
        join(root, "docs/architecture/f-core"),
        { recursive: true },
      );
      const expected = JSON.parse(
        await readFile(join(fixtureRoot, "expected-relations.json"), "utf8"),
      );
      const forwardRoots = ["docs", "docs/architecture"];
      const reverseRoots = [...forwardRoots].reverse();
      const defaultGraph = await compileArchitectureGraph(root);
      const forward = await compileArchitectureGraph(root, {
        roots: forwardRoots,
      });
      const reversed = await compileArchitectureGraph(root, {
        roots: reverseRoots,
      });
      const repeated = await compileArchitectureGraph(root, {
        roots: forwardRoots,
      });
      expect(defaultGraph.diagnostics).toEqual([]);
      expect(forward.diagnostics).toEqual([]);
      expect(reversed.diagnostics).toEqual([]);
      expect(repeated.diagnostics).toEqual([]);

      const scope = await loadProjectScope(root);
      const sources = new Map();
      for (const item of scope.inventory.filter((entry) =>
        entry.roles.includes("architecture"),
      ))
        sources.set(item.path, await readScopedSource(scope, item));
      const providedReversed = compileArchitectureGraphFromSources(
        scope,
        new Map([...sources].reverse()),
      );
      expect(providedReversed.diagnostics).toEqual([]);

      const canonicalBytes = JSON.stringify(defaultGraph.graph);
      expect(defaultGraph.graph.compilerVersion).toBe(
        expected.expectedCompilerVersion,
      );
      expect(JSON.stringify(providedReversed.graph)).toBe(canonicalBytes);
      expect(createHash("sha256").update(canonicalBytes).digest("hex")).toBe(
        expected.expectedGraphSha256,
      );
      expect(JSON.stringify(forward.graph)).toBe(
        JSON.stringify(reversed.graph),
      );
      expect(JSON.stringify(forward.graph)).toBe(
        JSON.stringify(repeated.graph),
      );
      expect(defaultGraph.graph.nodes.map(({ id }) => id).sort()).toEqual(
        [...expected.expectedIdentities].sort(),
      );
      expect(
        defaultGraph.graph.edges.filter(({ authored }) => authored),
      ).toHaveLength(expected.expectedAuthoredEdgeCount);
      expect(
        defaultGraph.graph.edges.filter(({ authored }) => !authored),
      ).toHaveLength(expected.expectedDerivedEdgeCount);
      const expectedRelation = (relation) =>
        relation
          .replace(/^(destination|source)\..+$/, "$1")
          .replace(/^steps\[\d+\]\.relationship$/, "relationship");
      const authoredTriples = defaultGraph.graph.edges
        .filter(({ authored }) => authored)
        .map(({ from, relation, to }) => [
          from.slice("arcshape:".length),
          expectedRelation(relation),
          to.slice("arcshape:".length),
        ])
        .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      expect(authoredTriples).toEqual(
        expected.authoredEdges
          .map(([from, relation, to]) => [from, expectedRelation(relation), to])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      );
      const relationSet = (graph) =>
        graph.edges
          .filter(({ authored }) => !authored)
          .map(({ from, relation, to, source, field, line }) => [
            from,
            relation,
            to,
            source,
            field,
            line,
          ])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      for (const output of [forward, reversed, repeated, providedReversed])
        expect(relationSet(output.graph)).toEqual(
          relationSet(defaultGraph.graph),
        );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("A03 AC2 preserves IF-RESERVE identity on an unchanged move and locates references after deletion", async () => {
    const root = await project();
    const fixtureRoot = fileURLToPath(
      new URL(
        "../packages/cli/src/templates/architecture/examples/f-core/",
        import.meta.url,
      ),
    );
    const originalPath = "docs/architecture/f-core/artifacts/IF-RESERVE.md";
    const movedPath = "docs/architecture/05-building-block-view/IF-RESERVE.md";
    try {
      await cp(
        join(fixtureRoot, "artifacts"),
        join(root, "docs/architecture/f-core/artifacts"),
        { recursive: true },
      );
      const before = await compileArchitectureGraph(root);
      expect(before.diagnostics).toEqual([]);
      const originalBytes = await readFile(join(root, originalPath));
      const identity = "arcshape:IF-RESERVE";
      const beforeNode = before.graph.nodes.find(({ id }) => id === identity);
      expect(beforeNode).toBeDefined();

      await mkdir(join(root, "docs/architecture/05-building-block-view"), {
        recursive: true,
      });
      await rename(join(root, originalPath), join(root, movedPath));
      expect(await readFile(join(root, movedPath))).toEqual(originalBytes);
      const afterMove = await compileArchitectureGraph(root);
      expect(afterMove.diagnostics).toEqual([]);
      expect(afterMove.graph.nodes).toContainEqual(
        expect.objectContaining({
          id: identity,
          source: movedPath,
          sourceDigest: beforeNode.sourceDigest,
        }),
      );

      await rm(join(root, movedPath));
      const afterDelete = await compileArchitectureGraph(root);
      expect(afterDelete.graph).toBeNull();
      expect(afterDelete.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: "RELATIONSHIP_TARGET_MISSING",
            file: "docs/architecture/f-core/artifacts/BLK-reservation.md",
            field: "implements-interfaces",
          }),
          expect.objectContaining({
            code: "CONNECTION_INTERFACE_INVALID",
            file: "docs/architecture/f-core/artifacts/CONN-reservation.md",
            field: "destination.interface",
          }),
        ]),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps CLI sync inventory observations byte-identical and detects replacement", async () => {
    const root = await project();
    const source = join(root, "docs/architecture/01-introduction/current.md");
    const supplementaryDirectory = join(root, "docs/notes/nested");
    const supplementarySource = join(supplementaryDirectory, "guide.md");
    const replacement = join(
      root,
      "docs/architecture/01-introduction/replaced.md",
    );
    const replacementAfterRead = join(
      root,
      "docs/architecture/01-introduction/replaced-after-read.md",
    );
    try {
      await writeFile(source, block("current").replaceAll("\n", "\r\n"));
      await mkdir(supplementaryDirectory, { recursive: true });
      await writeFile(supplementarySource, block("guide"));
      const asyncScope = await loadProjectScope(root);
      const asyncSnapshot = await loadFreshArchitectureGraph(root);
      const syncSnapshot = await loadFreshArchitectureGraph(
        root,
        {},
        { inventoryReadMode: "sync" },
      );
      expect(syncSnapshot.scope.inventory).toEqual(asyncScope.inventory);
      expect(syncSnapshot.scope.configDiagnostics).toEqual(
        asyncScope.configDiagnostics,
      );
      expect(syncSnapshot.scope.traversalDiagnostics).toEqual(
        asyncScope.traversalDiagnostics,
      );
      expect(syncSnapshot.graph.nodes).toEqual(asyncSnapshot.graph.nodes);
      expect(syncSnapshot.graph.edges).toEqual(asyncSnapshot.graph.edges);
      expect(await verifyArchitectureGraphSnapshot(syncSnapshot)).toMatchObject(
        {
          fresh: true,
          diagnostics: [],
        },
      );
      const scopeOptions = {
        supplementaryFiles: ["docs/notes/nested/guide.md"],
      };
      const asyncSupplementary = await loadFreshArchitectureGraph(root, {
        scopeOptions,
      });
      const syncSupplementary = await loadFreshArchitectureGraph(
        root,
        { scopeOptions },
        { inventoryReadMode: "sync" },
      );
      expect(syncSupplementary.scope).toEqual(asyncSupplementary.scope);
      expect(syncSupplementary.graph).toEqual(asyncSupplementary.graph);

      const originalOpenSync = fs.openSync;
      let replacedDuringOpen = false;
      fs.openSync = (path, ...args) => {
        if (path === source && !replacedDuringOpen) {
          replacedDuringOpen = true;
          fs.renameSync(source, replacement);
          fs.writeFileSync(source, block("replacement"));
        }
        return originalOpenSync(path, ...args);
      };
      syncBuiltinESMExports();
      try {
        const raced = await loadFreshArchitectureGraph(
          root,
          {},
          { inventoryReadMode: "sync" },
        );
        expect(replacedDuringOpen).toBe(true);
        expect(raced.graph).toBeNull();
        expect(raced.diagnostics).toEqual([
          expect.objectContaining({ code: "SOURCE_CHANGED" }),
        ]);
      } finally {
        fs.openSync = originalOpenSync;
        syncBuiltinESMExports();
      }

      const originalReadFileSync = fs.readFileSync;
      const originalSourceOpenSync = fs.openSync;
      const originalSourceCloseSync = fs.closeSync;
      const originalFstatSync = fs.fstatSync;
      const originalLstatSync = fs.lstatSync;
      let selectedSourceDescriptor;
      let replacedAfterRead = false;
      const sourceDescriptors = new Set();
      const closedSourceDescriptors = new Set();
      const replacementLedger = {
        source,
        replacementAfterRead,
        mutationCount: 0,
        descriptorEvents: [],
        pathChecks: [],
        read: null,
        mutations: [],
      };
      const jsonStatValue = (value) =>
        typeof value === "bigint" ? value.toString() : value;
      const statIdentity = (stat) => ({
        dev: jsonStatValue(stat.dev),
        ino: jsonStatValue(stat.ino),
        size: jsonStatValue(stat.size),
        mtimeMs: jsonStatValue(stat.mtimeMs),
        ctimeMs: jsonStatValue(stat.ctimeMs),
        mtimeNs: stat.mtimeNs?.toString(),
        ctimeNs: stat.ctimeNs?.toString(),
      });
      const captureStatPair = (stat, target) => {
        const capture = (options) => {
          try {
            return statIdentity(stat(target, options));
          } catch (error) {
            return { error: error.code || error.message };
          }
        };
        return {
          numeric: capture({ bigint: false }),
          bigint: capture({ bigint: true }),
        };
      };
      const captureIdentities = () => ({
        descriptor: captureStatPair(
          originalFstatSync,
          selectedSourceDescriptor,
        ),
        source: captureStatPair(originalLstatSync, source),
        moved: captureStatPair(originalLstatSync, replacementAfterRead),
      });
      const recordDescriptorEvent = (event) => {
        if (replacementLedger.descriptorEvents.length < 24) {
          replacementLedger.descriptorEvents.push(event);
        }
      };
      fs.openSync = (path, ...args) => {
        const descriptor = originalSourceOpenSync(path, ...args);
        const selectedPath = String(path);
        if (path === source) {
          const reused = closedSourceDescriptors.has(descriptor);
          sourceDescriptors.add(descriptor);
          selectedSourceDescriptor = descriptor;
          recordDescriptorEvent({
            event: "open-selected-source",
            path: selectedPath,
            descriptor,
            reused,
          });
        } else if (
          sourceDescriptors.has(descriptor) &&
          closedSourceDescriptors.has(descriptor)
        ) {
          recordDescriptorEvent({
            event: "open-reused-source-descriptor",
            path: selectedPath,
            descriptor,
          });
        }
        return descriptor;
      };
      fs.closeSync = (descriptor) => {
        if (sourceDescriptors.has(descriptor)) {
          recordDescriptorEvent({
            event: "close",
            descriptor,
          });
          closedSourceDescriptors.add(descriptor);
        }
        return originalSourceCloseSync(descriptor);
      };
      fs.lstatSync = (path, ...args) => {
        try {
          const result = originalLstatSync(path, ...args);
          const targetPath = resolve(root, String(path));
          if (
            replacementLedger.mutationCount > 0 &&
            (targetPath === source || targetPath === replacementAfterRead)
          ) {
            replacementLedger.pathChecks.push({
              path: targetPath,
              identity: statIdentity(result),
            });
          }
          return result;
        } catch (error) {
          const targetPath = resolve(root, String(path));
          if (
            replacementLedger.mutationCount > 0 &&
            (targetPath === source || targetPath === replacementAfterRead)
          ) {
            replacementLedger.pathChecks.push({
              path: targetPath,
              error: error.code || error.message,
            });
          }
          throw error;
        }
      };
      fs.readFileSync = (descriptor, ...args) => {
        const bytes = originalReadFileSync(descriptor, ...args);
        if (descriptor === selectedSourceDescriptor && !replacedAfterRead) {
          replacedAfterRead = true;
          const beforeMutation = captureIdentities();
          fs.renameSync(source, replacementAfterRead);
          const afterRename = captureIdentities();
          fs.writeFileSync(source, block("changed after read"));
          const afterReplacementWrite = captureIdentities();
          replacementLedger.read = {
            path: source,
            descriptor,
            byteLength: bytes.length,
            sha256: createHash("sha256").update(bytes).digest("hex"),
            beforeMutation,
          };
          replacementLedger.mutationCount += 1;
          replacementLedger.mutations.push({
            afterRename,
            afterReplacementWrite,
          });
        }
        return bytes;
      };
      syncBuiltinESMExports();
      try {
        const raced = await loadFreshArchitectureGraph(
          root,
          {},
          { inventoryReadMode: "sync" },
        );
        try {
          expect(replacedAfterRead).toBe(true);
          expect(selectedSourceDescriptor).toBeTypeOf("number");
          expect(raced.graph).toBeNull();
          expect(raced.diagnostics).toEqual([
            expect.objectContaining({ code: "SOURCE_CHANGED" }),
          ]);
        } catch (error) {
          replacementLedger.failure = {
            name: error.name,
            message: String(error.message).slice(0, 2000),
          };
          replacementLedger.diagnostics = Array.isArray(raced.diagnostics)
            ? raced.diagnostics.slice(0, 12).map((diagnostic) => ({
                code: diagnostic.code,
                file: diagnostic.file,
                field: diagnostic.field,
                message: String(diagnostic.message || "").slice(0, 500),
              }))
            : null;
          console.error(
            `[sync-inventory-after-read-ledger] ${JSON.stringify(replacementLedger)}`,
          );
          throw error;
        }
      } finally {
        fs.openSync = originalSourceOpenSync;
        fs.closeSync = originalSourceCloseSync;
        fs.readFileSync = originalReadFileSync;
        fs.lstatSync = originalLstatSync;
        syncBuiltinESMExports();
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("compiles a cache miss from its bounded initial source capture", async () => {
    const root = await project();
    const sourcePath = join(
      root,
      "docs/architecture/01-introduction/current.md",
    );
    const source = block("current");
    try {
      await writeFile(sourcePath, source);
      const originalOpen = fsPromises.open;
      let sourceReads = 0;
      fsPromises.open = async (path, ...args) => {
        if (String(path) === sourcePath) sourceReads += 1;
        return originalOpen(path, ...args);
      };
      syncBuiltinESMExports();
      let loaded;
      try {
        loaded = await loadFreshArchitectureGraph(
          root,
          {},
          { captureArchitectureSourceBytes: true },
        );
      } finally {
        fsPromises.open = originalOpen;
        syncBuiltinESMExports();
      }

      expect(loaded.source).toBe("memory");
      expect(loaded.graph.nodes.map(({ id }) => id)).toEqual([
        "arcshape:current",
      ]);
      expect(
        loaded.sourceByteCapture.entries.get(
          "docs/architecture/01-introduction/current.md",
        ).bytes,
      ).toEqual(Buffer.from(source));
      // One inventory read captures the bytes used by the pure compiler; the
      // second is the full-inventory freshness barrier before returning.
      expect(sourceReads).toBe(2);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves sequential traversal diagnostic order across containment batches", async () => {
    const root = await project();
    const outside = await mkdtemp(join(tmpdir(), "arcshape-outside-"));
    const { symlink } = await import("node:fs/promises");
    try {
      const architecture = join(root, "docs/architecture/01-introduction");
      await mkdir(join(architecture, "b-nested"), { recursive: true });
      await writeFile(join(architecture, "b-nested/ok.md"), "narrative\n");
      await writeFile(join(outside, "secret.md"), "private\n");
      await symlink(
        join(outside, "secret.md"),
        join(architecture, "a-escape.md"),
      );
      await symlink(architecture, join(architecture, "b-nested/loop"));
      await symlink(
        join(outside, "secret.md"),
        join(architecture, "z-escape.md"),
      );

      const { diagnostics } = await compileArchitectureGraph(root);
      expect(
        diagnostics.map(({ file, code, message }) => [file, code, message]),
      ).toEqual([
        [
          "docs/architecture/01-introduction/a-escape.md",
          "SOURCE_SYMLINK_ESCAPE",
          "Source path could not be traversed safely (PATH_ESCAPE).",
        ],
        [
          "docs/architecture/01-introduction/b-nested/loop",
          "SOURCE_SYMLINK_CYCLE",
          "Source directory symlink creates a traversal cycle.",
        ],
        [
          "docs/architecture/01-introduction/z-escape.md",
          "SOURCE_SYMLINK_ESCAPE",
          "Source path could not be traversed safely (PATH_ESCAPE).",
        ],
        [
          "docs/architecture/01-introduction/a-escape.md",
          "SOURCE_SYMLINK_ESCAPE",
          "Source path could not be traversed safely (PATH_ESCAPE).",
        ],
        [
          "docs/architecture/01-introduction/b-nested/loop",
          "SOURCE_SYMLINK_CYCLE",
          "Source directory symlink creates a traversal cycle.",
        ],
        [
          "docs/architecture/01-introduction/z-escape.md",
          "SOURCE_SYMLINK_ESCAPE",
          "Source path could not be traversed safely (PATH_ESCAPE).",
        ],
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it("includes ignored and untracked in-scope Markdown and deduplicates overlapping roots", async () => {
    const root = await project();
    try {
      await writeFile(
        join(root, ".gitignore"),
        "docs/architecture/01-introduction/ignored.md\n",
      );
      await writeFile(
        join(root, "docs/architecture/01-introduction/ignored.md"),
        block("ignored"),
      );
      await writeFile(
        join(root, "docs/architecture/01-introduction/new.md"),
        block("new"),
      );
      const { graph, diagnostics } = await compileArchitectureGraph(root, {
        roots: ["docs", "docs/architecture"],
      });
      expect(diagnostics).toEqual([]);
      expect(graph.nodes.map(({ localId }) => localId)).toEqual([
        "ignored",
        "new",
      ]);
      expect(
        graph.inventory.filter(({ path }) => path.endsWith("ignored.md")),
      ).toHaveLength(1);
      const reversed = await compileArchitectureGraph(root, {
        roots: ["docs/architecture", "docs"],
      });
      const opposite = await compileArchitectureGraph(root, {
        roots: ["docs", "docs/architecture"],
      });
      expect(JSON.stringify(opposite.graph)).toBe(
        JSON.stringify(reversed.graph),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps default subtree exclusions boundary-safe and custom exclusions unchanged", async () => {
    const root = await project();
    try {
      await mkdir(join(root, "docs/architecture/proposals"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/architecture/proposals-nearby"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/architecture/custom-excluded"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/architecture/custom-excluded-nearby"), {
        recursive: true,
      });
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      await mkdir(join(root, ".arcshape/cache-nearby"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nexclusions: [docs/architecture/custom-excluded/**, docs/architecture/01-introduction/ignored.md, '!docs/architecture/01-introduction/reopened.md']\n",
      );
      await writeFile(
        join(root, "docs/architecture/proposals/blocked.md"),
        block("default-proposal"),
      );
      await writeFile(
        join(root, "docs/architecture/proposals-nearby/kept.md"),
        block("nearby-proposal"),
      );
      await writeFile(
        join(root, "docs/architecture/custom-excluded/blocked.md"),
        block("custom-excluded"),
      );
      await writeFile(
        join(root, "docs/architecture/custom-excluded-nearby/kept.md"),
        block("custom-nearby"),
      );
      await writeFile(
        join(root, "docs/architecture/01-introduction/ignored.md"),
        block("custom-ignored"),
      );
      await writeFile(
        join(root, "docs/architecture/01-introduction/reopened.md"),
        block("custom-negated"),
      );
      await writeFile(join(root, ".arcshape/cache/blocked.md"), "blocked\n");
      await writeFile(
        join(root, ".arcshape/cache-nearby/kept.md"),
        "nearby consumer\n",
      );
      if (process.platform !== "win32") {
        await mkdir(join(root, "docs/architecture/Proposals"), {
          recursive: true,
        });
        await writeFile(
          join(root, "docs/architecture/Proposals/kept.md"),
          block("case-different"),
        );
      }

      const result = await compileArchitectureGraph(root, {
        supplementaryRoots: [
          "docs/architecture/proposals",
          ".arcshape/cache",
          ".arcshape/cache-nearby",
        ],
      });

      expect(result.diagnostics).toEqual([]);
      expect(result.graph.nodes.map(({ localId }) => localId)).toEqual(
        expect.arrayContaining([
          "nearby-proposal",
          "custom-nearby",
          "custom-negated",
        ]),
      );
      expect(result.graph.nodes.map(({ localId }) => localId)).not.toContain(
        "default-proposal",
      );
      expect(result.graph.nodes.map(({ localId }) => localId)).not.toContain(
        "custom-excluded",
      );
      expect(result.graph.nodes.map(({ localId }) => localId)).not.toContain(
        "custom-ignored",
      );
      if (process.platform !== "win32")
        expect(result.graph.nodes.map(({ localId }) => localId)).not.toContain(
          "case-different",
        );
      expect(result.scope.blockedSupplementaryPaths).toEqual(
        expect.arrayContaining([
          "docs/architecture/proposals",
          ".arcshape/cache",
        ]),
      );
      expect(result.scope.inventory.map(({ path }) => path)).toContain(
        ".arcshape/cache-nearby/kept.md",
      );
      expect(result.scope.inventory.map(({ path }) => path)).not.toContain(
        ".arcshape/cache/blocked.md",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves scope results for configured roots with dot segments and rejects absolute roots", async () => {
    const root = await project();
    try {
      const source = join(root, "docs/architecture/01-introduction/current.md");
      await writeFile(source, block("current"));
      await mkdir(join(root, ".arcshape/cache-nearby"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/cache-nearby/note.md"),
        "consumer note\n",
      );

      const normalized = await compileArchitectureGraph(root, {
        roots: ["docs/architecture"],
        supplementaryRoots: [".arcshape/cache-nearby"],
      });
      const dotSegments = await compileArchitectureGraph(root, {
        roots: ["docs/architecture/01-introduction/.."],
        supplementaryRoots: [".arcshape/temporary/../cache-nearby"],
      });
      expect(dotSegments.diagnostics).toEqual(normalized.diagnostics);
      expect(dotSegments.graph.nodes).toEqual(normalized.graph.nodes);
      expect(dotSegments.graph.edges).toEqual(normalized.graph.edges);
      expect(dotSegments.scope.inventory).toEqual(normalized.scope.inventory);

      await expect(
        readScopedSource(normalized.scope, {
          path: "docs/architecture/proposals/../01-introduction/current.md",
          roles: ["architecture"],
        }),
      ).rejects.toThrow("SOURCE_SCOPE_EXCLUDED");

      const absoluteRoot = await loadProjectScope(root, {
        roots: [join(root, "docs/architecture")],
      });
      expect(absoluteRoot.traversalDiagnostics).toContainEqual(
        expect.objectContaining({ code: "SOURCE_ROOT_ESCAPE" }),
      );
      const invalidSupplementaryFile = await loadProjectScope(root, {
        supplementaryFiles: ["docs/architecture/01-introduction/../current.md"],
      });
      expect(invalidSupplementaryFile.traversalDiagnostics).toContainEqual(
        expect.objectContaining({ code: "SOURCE_ROOT_ESCAPE" }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps consumer inventory separate from native artifacts", async () => {
    const root = await project();
    try {
      await mkdir(join(root, "docs/product/model"), { recursive: true });
      await writeFile(
        join(root, "docs/product/model/requirement.md"),
        "---\nid: product-requirement\ntype: product-requirement\n---\nProduct data",
      );
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.nodes).toEqual([]);
      expect(graph.inventory).toContainEqual(
        expect.objectContaining({
          path: "docs/product/model/requirement.md",
          classification: "consumer-source",
          roles: ["consumer"],
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("applies declared exclusions and rejects an escaping source symlink", async () => {
    const root = await project();
    const outside = await mkdtemp(join(tmpdir(), "arcshape-outside-"));
    try {
      const architecture = join(root, "docs/architecture/01-introduction");
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nexclusions:\n  - docs/architecture/01-introduction/excluded.md\n",
      );
      await writeFile(join(architecture, "excluded.md"), block("excluded"));
      await writeFile(join(architecture, "kept.md"), block("kept"));
      await writeFile(join(outside, "outside.md"), block("outside"));
      const { symlink } = await import("node:fs/promises");
      await symlink(
        join(outside, "outside.md"),
        join(architecture, "escape.md"),
      );
      const result = await compileArchitectureGraph(root);
      expect(result.graph).toBeNull();
      expect(result.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SYMLINK_ESCAPE",
      );
      expect(result.scope.inventory.map(({ path }) => path)).not.toContain(
        "docs/architecture/01-introduction/excluded.md",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it("fails closed on unsafe configuration paths, source cycles, and cache symlinks", async () => {
    const root = await project();
    const outside = await mkdtemp(join(tmpdir(), "arcshape-outside-"));
    const { symlink } = await import("node:fs/promises");
    try {
      await writeFile(join(outside, "config.yaml"), "schema: arcshape/v1\n");
      await symlink(outside, join(root, ".arcshape"));
      const unsafeConfig = await compileArchitectureGraph(root);
      expect(unsafeConfig.diagnostics.map(({ code }) => code)).toContain(
        "PROJECT_CONFIG_PATH_UNSAFE",
      );
      await rm(join(root, ".arcshape"), { recursive: true, force: true });

      const architecture = join(root, "docs/architecture");
      await symlink(architecture, join(architecture, "loop"));
      const cycle = await compileArchitectureGraph(root);
      expect(cycle.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SYMLINK_CYCLE",
      );
      await rm(join(architecture, "loop"));

      await symlink(
        join(architecture, "01-introduction"),
        join(architecture, "alias"),
      );
      const alias = await compileArchitectureGraph(root);
      expect(alias.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SYMLINK_ALIAS",
      );
      await rm(join(architecture, "alias"));

      await mkdir(join(root, ".arcshape"), { recursive: true });
      await symlink(outside, join(root, ".arcshape/cache"));
      const check = await runArchitectureIndex(["--check"], { root });
      expect(check.exitCode).toBe(1);
      expect(check.diagnostics.map(({ code }) => code)).toContain(
        "CACHE_PATH_UNSAFE",
      );
      await expect(runArchitectureIndex([], { root })).rejects.toThrow(
        "PATH_SYMLINK",
      );
      expect(await readdir(outside)).toEqual(["config.yaml"]);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });

  it("refuses discovered symlink targets outside configured roots even inside the repository", async () => {
    const root = await project();
    const { symlink } = await import("node:fs/promises");
    try {
      const privateDir = join(root, "docs/architecture-private");
      await mkdir(privateDir, { recursive: true });
      await writeFile(join(privateDir, "private.md"), block("private"));
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [openspec]\n",
      );
      await symlink(
        privateDir,
        join(root, "docs/architecture/01-introduction/borrowed"),
      );
      const result = await compileArchitectureGraph(root);
      expect(result.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SCOPE_ESCAPE",
      );
      expect(result.scope.inventory.map(({ path }) => path)).not.toContain(
        "docs/architecture-private/private.md",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("allows an explicitly configured in-repository symlink root and rejects cross-drive containment", async () => {
    const root = await project();
    const { symlink } = await import("node:fs/promises");
    try {
      const selected = join(root, "selected");
      await mkdir(selected, { recursive: true });
      await writeFile(join(selected, "a.md"), block("selected"));
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [architecture-alias]\nconsumer-roots: [openspec]\n",
      );
      await symlink(selected, join(root, "architecture-alias"));
      const result = await compileArchitectureGraph(root);
      expect(result.diagnostics).toEqual([]);
      expect(result.graph.nodes.map(({ localId }) => localId)).toEqual([
        "selected",
      ]);
      const asyncSnapshot = await loadFreshArchitectureGraph(root);
      const syncSnapshot = await loadFreshArchitectureGraph(
        root,
        {},
        { inventoryReadMode: "sync" },
      );
      expect(syncSnapshot.scope.inventory).toEqual(
        asyncSnapshot.scope.inventory,
      );
      expect(syncSnapshot.scope.traversalDiagnostics).toEqual(
        asyncSnapshot.scope.traversalDiagnostics,
      );
      expect(syncSnapshot.graph).toEqual(asyncSnapshot.graph);
      const { win32 } = await import("node:path");
      expect(isPathWithin("C:\\repo", "D:\\private\\file.md", win32)).toBe(
        false,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("does not return a valid cache when a later scope scan finds a cycle", async () => {
    const root = await project();
    const { symlink } = await import("node:fs/promises");
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/a.md"),
        block("a"),
      );
      await runArchitectureIndex([], { root });
      await symlink(
        join(root, "docs/architecture"),
        join(root, "docs/architecture/loop"),
      );
      const fresh = await loadFreshArchitectureGraph(root);
      expect(fresh.graph).toBeNull();
      expect(fresh.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SYMLINK_CYCLE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("fails a cache check when the final scope rescan finds a new cycle", async () => {
    const root = await project();
    const { symlink } = await import("node:fs/promises");
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/a.md"),
        block("a"),
      );
      await runArchitectureIndex([], { root });
      let scans = 0;
      const result = await runArchitectureIndex(["--check"], {
        root,
        loadScope: async (scopeRoot, options) => {
          if (++scans === 2)
            await symlink(
              join(root, "docs/architecture"),
              join(root, "docs/architecture/loop"),
            );
          return loadProjectScope(scopeRoot, options);
        },
      });
      expect(result.exitCode).toBe(1);
      expect(result.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SYMLINK_CYCLE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("fails an explicit build when the post-write scope scan finds a cycle", async () => {
    const root = await project();
    const { symlink } = await import("node:fs/promises");
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/a.md"),
        block("a"),
      );
      const result = await runArchitectureIndex([], {
        root,
        loadScope: async (scopeRoot, options) => {
          await symlink(
            join(root, "docs/architecture"),
            join(root, "docs/architecture/loop"),
          );
          return loadProjectScope(scopeRoot, options);
        },
      });
      expect(result.exitCode).toBe(1);
      expect(result.diagnostics.map(({ code }) => code)).toContain(
        "SOURCE_SYMLINK_CYCLE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps id-only legacy ADRs untyped and unknown instead of auto-current", async () => {
    const root = await project();
    try {
      const path = join(root, "docs/architecture/01-introduction/ADR-1.md");
      await writeFile(
        path,
        "---\nid: ADR-1\ntitle: Legacy decision\nstatus: Accepted\n---\nLegacy prose\n",
      );
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.nodes).toEqual([]);
      expect(graph.inventory[0]).toMatchObject({
        classification: "untyped-source",
        path: "docs/architecture/01-introduction/ADR-1.md",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps index --check read-only for a missing and corrupt cache", async () => {
    const root = await project();
    const cacheDir = join(root, ".arcshape/cache");
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/a.md"),
        block("a"),
      );
      const missing = await runArchitectureIndex(["--check"], { root });
      expect(missing.status).toBe("missing");
      await expect(readdir(cacheDir)).rejects.toMatchObject({ code: "ENOENT" });
      await mkdir(cacheDir, { recursive: true });
      const path = join(cacheDir, "index-v2.json");
      await writeFile(path, "not-json");
      const before = await readFile(path);
      const corrupt = await runArchitectureIndex(["--check"], { root });
      expect(corrupt.status).toBe("stale-or-corrupt");
      expect(await readFile(path)).toEqual(before);
      await expect(
        readFile(join(cacheDir, ".gitignore")),
      ).rejects.toMatchObject({ code: "ENOENT" });
      await writeFile(
        path,
        JSON.stringify({
          cacheVersion: 2,
          graphDigest: "sha256:forged",
          graph: { schema: "arcshape/graph-v1" },
        }),
      );
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("writes a deterministic metadata cache only for the explicit build", async () => {
    const root = await project();
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/a.md"),
        block("a"),
      );
      const built = await runArchitectureIndex([], { root });
      expect(built.exitCode).toBe(0);
      expect(built.graph?.nodes.map(({ id }) => id)).toContain("arcshape:a");
      expect(built.path).toBe(join(root, ".arcshape/cache/index-v2.json"));
      expect(
        await readFile(join(root, ".arcshape/cache/.gitignore"), "utf8"),
      ).toBe("*\n!.gitignore\n");
      const before = await readFile(built.path);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "current",
      );
      expect(await readFile(built.path)).toEqual(before);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("writes compact v2 JSON and reads prior pretty caches without rewriting", async () => {
    const root = await project();
    const sourcePath = join(root, "docs/architecture/01-introduction/a.md");
    const cachePath = join(root, ".arcshape/cache/index-v2.json");
    const runImpact = async () => {
      let output = "";
      let error = "";
      const result = await runArchitectureQuery(
        ["impact", "--id", "a", "--format", "json"],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (error += value) },
        },
      );
      expect(result.exitCode, error).toBe(0);
      return JSON.parse(output);
    };
    const withoutSnapshotSource = (report) => {
      const normalized = structuredClone(report);
      for (const state of Object.values(normalized.states))
        if (state.provenance) state.provenance.source = "<snapshot-source>";
      normalized.citations.current.source = "<snapshot-source>";
      return normalized;
    };

    try {
      await writeFile(sourcePath, block("a"));
      const memoryQuery = await runImpact();
      expect(memoryQuery.states.current.provenance.source).toBe("memory");

      const built = await runArchitectureIndex([], { root });
      expect(built.exitCode).toBe(0);
      const compactBytes = await readFile(cachePath);
      const cache = JSON.parse(compactBytes.toString("utf8"));
      expect(Object.keys(cache)).toEqual([
        "cacheVersion",
        "graphDigest",
        "citationReferencesDigest",
        "graph",
        "citationReferences",
      ]);
      expect(cache.graph).toEqual(built.graph);
      expect(cache.graphDigest).toBe(
        `sha256:${createHash("sha256")
          .update(JSON.stringify(cache.graph))
          .digest("hex")}`,
      );
      expect(cache.citationReferencesDigest).toBe(
        `sha256:${createHash("sha256")
          .update(JSON.stringify(cache.citationReferences))
          .digest("hex")}`,
      );
      expect(compactBytes).toEqual(
        Buffer.from(`${JSON.stringify(cache)}\n`, "utf8"),
      );

      const previousPrettyBytes = Buffer.from(
        `${JSON.stringify(cache, null, 2)}\n`,
        "utf8",
      );
      const bytesSaved = previousPrettyBytes.length - compactBytes.length;
      expect(bytesSaved).toBeGreaterThan(0);

      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "current",
      );
      expect(await readFile(cachePath)).toEqual(compactBytes);
      const cachedQuery = await runImpact();
      expect(cachedQuery.states.current.provenance.source).toBe("cache");
      expect(withoutSnapshotSource(cachedQuery)).toEqual(
        withoutSnapshotSource(memoryQuery),
      );
      expect(await readFile(cachePath)).toEqual(compactBytes);

      await writeFile(cachePath, previousPrettyBytes);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "current",
      );
      expect(await readFile(cachePath)).toEqual(previousPrettyBytes);
      const prettyCachedQuery = await runImpact();
      expect(prettyCachedQuery.states.current.provenance.source).toBe("cache");
      expect(withoutSnapshotSource(prettyCachedQuery)).toEqual(
        withoutSnapshotSource(memoryQuery),
      );
      expect(await readFile(cachePath)).toEqual(previousPrettyBytes);

      const corruptBytes = Buffer.from("not-json\n", "utf8");
      await writeFile(cachePath, corruptBytes);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      const fallbackQuery = await runImpact();
      expect(fallbackQuery.states.current.provenance.source).toBe("memory");
      expect(withoutSnapshotSource(fallbackQuery)).toEqual(
        withoutSnapshotSource(memoryQuery),
      );
      expect(await readFile(cachePath)).toEqual(corruptBytes);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reuses complete inventory bytes for graph and citation output", async () => {
    const root = await project();
    const baselineRoot = await project();
    const sourcePath = join(root, "docs/architecture/01-introduction/a.md");
    const consumerPath = join(root, "openspec/consumer.md");
    const baselineSourcePath = join(
      baselineRoot,
      "docs/architecture/01-introduction/a.md",
    );
    const baselineConsumerPath = join(baselineRoot, "openspec/consumer.md");
    const source = `${block("a")}<!-- arcshape:cite id="a" hash="sha256-v1:${"a".repeat(64)}" -->\n`;
    const consumer = "Consumer source with no citation.\n";
    try {
      await mkdir(join(root, "openspec"), { recursive: true });
      await mkdir(join(baselineRoot, "openspec"), { recursive: true });
      await writeFile(sourcePath, source);
      await writeFile(consumerPath, consumer);
      await writeFile(baselineSourcePath, source);
      await writeFile(baselineConsumerPath, consumer);

      const reads = new Map([
        [sourcePath, 0],
        [consumerPath, 0],
      ]);
      const built = await withSourceReadHook(
        sourcePath,
        async (phase) => {
          if (phase === "after-read")
            reads.set(sourcePath, reads.get(sourcePath) + 1);
        },
        () =>
          withSourceReadHook(
            consumerPath,
            async (phase) => {
              if (phase === "after-read")
                reads.set(consumerPath, reads.get(consumerPath) + 1);
            },
            () => runArchitectureIndex([], { root }),
          ),
      );
      const baselineReads = new Map([
        [baselineSourcePath, 0],
        [baselineConsumerPath, 0],
      ]);
      const baseline = await withSourceReadHook(
        baselineSourcePath,
        async (phase) => {
          if (phase === "after-read")
            baselineReads.set(
              baselineSourcePath,
              baselineReads.get(baselineSourcePath) + 1,
            );
        },
        () =>
          withSourceReadHook(
            baselineConsumerPath,
            async (phase) => {
              if (phase === "after-read")
                baselineReads.set(
                  baselineConsumerPath,
                  baselineReads.get(baselineConsumerPath) + 1,
                );
            },
            () =>
              runArchitectureIndex([], {
                root: baselineRoot,
                loadScope: (scopeRoot, options) =>
                  loadProjectScope(scopeRoot, options),
              }),
          ),
      );
      expect(built.exitCode).toBe(0);
      expect(baseline.exitCode).toBe(0);
      expect(built.graph).toEqual(baseline.graph);
      expect(await readFile(built.path)).toEqual(await readFile(baseline.path));
      expect(reads.get(sourcePath)).toBe(3);
      expect(reads.get(consumerPath)).toBe(3);
      expect(baselineReads.get(baselineSourcePath)).toBe(5);
      expect(baselineReads.get(baselineConsumerPath)).toBe(4);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(baselineRoot, { recursive: true, force: true });
    }
  });

  it("restarts the complete legacy build when the real capture limit is exceeded", async () => {
    const root = await project();
    const sourcePath = join(root, "docs/architecture/01-introduction/a.md");
    const consumerPath = join(root, "openspec/oversized.md");
    const oversized = Buffer.alloc(64 * 1024 * 1024 + 1, 0xff);
    const expectedDigest = `sha256:${createHash("sha256").update(oversized).digest("hex")}`;
    try {
      await mkdir(join(root, "openspec"), { recursive: true });
      await writeFile(sourcePath, block("a"));
      await writeFile(consumerPath, oversized);
      let architectureReads = 0;
      let consumerReads = 0;
      const built = await withSourceReadHook(
        sourcePath,
        async (phase) => {
          if (phase === "after-read") architectureReads += 1;
        },
        () =>
          withSourceReadHook(
            consumerPath,
            async (phase) => {
              if (phase === "after-read") consumerReads += 1;
            },
            () => runArchitectureIndex([], { root }),
          ),
      );
      expect(built.exitCode).toBe(0);
      expect(architectureReads).toBe(6);
      expect(consumerReads).toBe(5);
      const capturedFallbackCache = await readFile(built.path);
      const citationSources = JSON.parse(capturedFallbackCache.toString("utf8"))
        .citationReferences.sources;
      expect(citationSources).toContainEqual({
        source: "openspec/oversized.md",
        sourceDigest: expectedDigest,
        state: "unavailable",
        diagnostics: [{ code: "INVALID_UTF8", line: 1, column: 1 }],
      });

      const legacy = await runArchitectureIndex([], {
        root,
        loadScope: (scopeRoot, options) => loadProjectScope(scopeRoot, options),
      });
      expect(legacy.exitCode).toBe(0);
      expect(await readFile(legacy.path)).toEqual(capturedFallbackCache);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);

  it("indexes complete located citation observations in the independent v2 cache", async () => {
    const root = await project();
    const architectureDirectory = join(
      root,
      "docs/architecture/01-introduction",
    );
    const validHash = `sha256-v1:${"a".repeat(64)}`;
    const validMarker = `<!-- arcshape:cite id="a" hash="${validHash}" -->`;
    const unsupportedMarker = `<!-- arcshape:cite id="a" hash="sha512-v1:${"b".repeat(64)}" -->`;
    try {
      const architectureSource = `${block("a")}\n🧭\n${validMarker}\n`;
      await writeFile(join(architectureDirectory, "a.md"), architectureSource);
      await writeFile(join(architectureDirectory, "empty.md"), block("empty"));
      await mkdir(join(root, "openspec/consumers"), { recursive: true });
      const consumerSource = `Consumer heading.\n\`\`\`md\n${validMarker}\n\`\`\`\nEscaped: \\<!-- arcshape:cite id="a" hash="${validHash}" -->\n${unsupportedMarker}\n<div>\n${validMarker}\n</div>\n<!-- arcshape:cite id="a" hash="${validHash}"\nCITATION-NARRATIVE-SENTINEL must not be indexed as marker text.`;
      await writeFile(
        join(root, "openspec/consumers/references.md"),
        consumerSource,
      );
      await writeFile(
        join(root, "openspec/consumers/invalid-utf8.md"),
        Buffer.from([0x50, 0x72, 0x69, 0x76, 0x61, 0x74, 0x65, 0xff]),
      );
      await mkdir(join(root, ".arcshape/cache"), { recursive: true });
      const legacyPath = join(root, ".arcshape/cache/index-v1.json");
      await writeFile(legacyPath, "legacy cache remains untouched\n");

      const compiled = await compileArchitectureGraph(root);
      expect(compiled.diagnostics).toEqual([]);
      const built = await runArchitectureIndex([], { root });
      expect(built.exitCode).toBe(0);
      expect(built.path).toBe(join(root, ".arcshape/cache/index-v2.json"));
      expect(JSON.stringify(built.graph)).toBe(JSON.stringify(compiled.graph));

      const cacheBytes = await readFile(built.path);
      const cache = JSON.parse(cacheBytes.toString("utf8"));
      const { citationReferences } = cache;
      const expectedSources = compiled.graph.inventory
        .filter(
          (item) =>
            item.roles.includes("architecture") ||
            item.roles.includes("consumer"),
        )
        .map(({ path }) => path);
      expect(citationReferences.sources.map(({ source }) => source)).toEqual(
        expectedSources,
      );
      expect(citationReferences).toMatchObject({
        version: 1,
        parserVersion: "arcshape-native-citation-locations-v1",
        inventoryFingerprint: compiled.graph.inventoryFingerprint,
        sourceCount: expectedSources.length,
        referenceCount: 4,
        unavailableSourceCount: 1,
      });

      const sourceIndex = new Map(
        citationReferences.sources.map((source) => [source.source, source]),
      );
      const architecturePath = "docs/architecture/01-introduction/a.md";
      const architectureRecord = sourceIndex.get(architecturePath);
      const architectureReference = architectureRecord.references[0];
      const expectedStart = architectureSource.indexOf(validMarker);
      const expectedLine = architectureSource
        .slice(0, expectedStart)
        .split("\n").length;
      const expectedColumn =
        expectedStart - architectureSource.lastIndexOf("\n", expectedStart - 1);
      expect(architectureReference).toMatchObject({
        source: architecturePath,
        sourceDigest: compiled.graph.inventory.find(
          (item) => item.path === architecturePath,
        ).rawDigest,
        startOffset: expectedStart,
        endOffset: expectedStart + validMarker.length,
        line: expectedLine,
        column: expectedColumn,
        syntaxState: "valid",
        targetId: "arcshape:a",
        hash: validHash,
        diagnostics: [],
        diagnosticsOmitted: 0,
      });
      expect(
        sourceIndex.get("docs/architecture/01-introduction/empty.md"),
      ).toMatchObject({
        state: "checked",
        references: [],
      });
      const consumerReferences = sourceIndex.get(
        "openspec/consumers/references.md",
      );
      expect(
        consumerReferences.references.map(({ syntaxState }) => syntaxState),
      ).toEqual(["unsupported", "valid", "malformed"]);
      expect(consumerReferences.references[1]).toMatchObject({
        targetId: "arcshape:a",
        hash: validHash,
      });
      expect(
        consumerReferences.references[2].diagnostics.map(({ code }) => code),
      ).toContain("UNTERMINATED_COMMENT");
      expect(sourceIndex.get("openspec/consumers/invalid-utf8.md")).toEqual({
        source: "openspec/consumers/invalid-utf8.md",
        sourceDigest: compiled.graph.inventory.find(
          (item) => item.path === "openspec/consumers/invalid-utf8.md",
        ).rawDigest,
        state: "unavailable",
        diagnostics: [{ code: "INVALID_UTF8", line: 1, column: 1 }],
      });
      expect(cache.graphDigest).toBe(
        `sha256:${createHash("sha256")
          .update(JSON.stringify(compiled.graph))
          .digest("hex")}`,
      );
      expect(cache.citationReferencesDigest).toBe(
        `sha256:${createHash("sha256")
          .update(JSON.stringify(citationReferences))
          .digest("hex")}`,
      );
      expect(cacheBytes.toString("utf8")).not.toContain(
        "CITATION-NARRATIVE-SENTINEL",
      );
      expect(await readFile(legacyPath, "utf8")).toBe(
        "legacy cache remains untouched\n",
      );
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "current",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects legacy and incomplete citation caches read-only and keeps cached queries parser-free", async () => {
    const root = await project();
    const sourcePath = join(root, "docs/architecture/01-introduction/a.md");
    const cacheDirectory = join(root, ".arcshape/cache");
    const legacyPath = join(cacheDirectory, "index-v1.json");
    const currentPath = join(cacheDirectory, "index-v2.json");
    try {
      await writeFile(
        sourcePath,
        `${block("a")}\n<!-- arcshape:cite id="a" hash="sha256-v1:${"a".repeat(64)}" -->\n`,
      );
      await mkdir(cacheDirectory, { recursive: true });
      await writeFile(legacyPath, "legacy bytes\n");
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "missing",
      );
      const legacyGraph = await loadFreshArchitectureGraph(root);
      expect(legacyGraph.source).toBe("memory");
      expect(await readFile(legacyPath, "utf8")).toBe("legacy bytes\n");

      const built = await runArchitectureIndex([], { root });
      expect(built.exitCode).toBe(0);
      const validBytes = await readFile(currentPath);
      const duplicateCache = JSON.parse(validBytes.toString("utf8"));
      duplicateCache.citationReferences.sources.push(
        duplicateCache.citationReferences.sources[0],
      );
      duplicateCache.citationReferencesDigest = `sha256:${createHash("sha256")
        .update(JSON.stringify(duplicateCache.citationReferences))
        .digest("hex")}`;
      const duplicateBytes = `${JSON.stringify(duplicateCache, null, 2)}\n`;
      await writeFile(currentPath, duplicateBytes);
      const rejected = await loadFreshArchitectureGraph(root);
      expect(rejected.source).toBe("memory");
      expect(rejected.graph).toEqual(
        selectArchitectureLifecycle(built.graph).graph,
      );
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      expect(await readFile(currentPath, "utf8")).toBe(duplicateBytes);
      expect(await readFile(legacyPath, "utf8")).toBe("legacy bytes\n");

      const outOfScopeCache = JSON.parse(validBytes.toString("utf8"));
      outOfScopeCache.citationReferences.sources[0].source =
        "outside/not-a-consumer.md";
      outOfScopeCache.citationReferencesDigest = `sha256:${createHash("sha256")
        .update(JSON.stringify(outOfScopeCache.citationReferences))
        .digest("hex")}`;
      const outOfScopeBytes = `${JSON.stringify(outOfScopeCache, null, 2)}\n`;
      await writeFile(currentPath, outOfScopeBytes);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      expect((await loadFreshArchitectureGraph(root)).source).toBe("memory");
      expect(await readFile(currentPath, "utf8")).toBe(outOfScopeBytes);

      const incompleteCache = JSON.parse(validBytes.toString("utf8"));
      delete incompleteCache.citationReferences;
      delete incompleteCache.citationReferencesDigest;
      const incompleteBytes = `${JSON.stringify(incompleteCache, null, 2)}\n`;
      await writeFile(currentPath, incompleteBytes);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      expect((await loadFreshArchitectureGraph(root)).source).toBe("memory");
      expect(await readFile(currentPath, "utf8")).toBe(incompleteBytes);

      const missingValidTargetCache = JSON.parse(validBytes.toString("utf8"));
      const validReference = missingValidTargetCache.citationReferences.sources
        .flatMap((source) => source.references ?? [])
        .find((reference) => reference.syntaxState === "valid");
      expect(validReference).toBeDefined();
      delete validReference.targetId;
      missingValidTargetCache.citationReferencesDigest = `sha256:${createHash(
        "sha256",
      )
        .update(JSON.stringify(missingValidTargetCache.citationReferences))
        .digest("hex")}`;
      const missingValidTargetBytes = `${JSON.stringify(missingValidTargetCache, null, 2)}\n`;
      await writeFile(currentPath, missingValidTargetBytes);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      expect((await loadFreshArchitectureGraph(root)).source).toBe("memory");
      expect(await readFile(currentPath, "utf8")).toBe(missingValidTargetBytes);

      await writeFile(currentPath, validBytes);
      const loaderPath = join(root, "block-citation-imports.mjs");
      await writeFile(
        loaderPath,
        `export async function resolve(specifier, context, nextResolve) {\n  if (specifier === "marked" || specifier === "parse5" || /citations\\/(?:parser|verify)\\.mjs$/.test(specifier)) throw new Error("CITATION_PARSER_IMPORTED_DURING_METADATA_QUERY");\n  return nextResolve(specifier, context);\n}\n`,
      );
      const queryModule = pathToFileURL(
        fileURLToPath(
          new URL(
            "../packages/cli/src/architecture-artifacts/queries.mjs",
            import.meta.url,
          ),
        ),
      ).href;
      const graphModule = pathToFileURL(
        fileURLToPath(
          new URL(
            "../packages/cli/src/architecture-artifacts/graph.mjs",
            import.meta.url,
          ),
        ),
      ).href;
      const script = `import { loadFreshArchitectureGraph } from ${JSON.stringify(graphModule)};\nimport { runArchitectureQuery } from ${JSON.stringify(queryModule)};\nconst snapshot = await loadFreshArchitectureGraph(process.cwd());\nif (!snapshot.graph || snapshot.source !== "cache") process.exit(1);\nlet output = "";\nconst result = await runArchitectureQuery(["context", "--id", "a", "--format", "json"], { root: process.cwd(), stdout: { write: value => output += value }, stderr: { write: value => process.stderr.write(value) } });\nif (result.exitCode !== 0 || !JSON.parse(output).items.some(item => item.id === "arcshape:a")) process.exit(2);`;
      execFileSync(
        process.execPath,
        [
          "--no-warnings",
          "--experimental-loader",
          pathToFileURL(loaderPath).href,
          "--input-type=module",
          "-e",
          script,
        ],
        { cwd: root, encoding: "utf8", timeout: 20_000 },
      );
      expect(await readFile(currentPath)).toEqual(validBytes);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("invalidates citation indexes for same-time edits and ignored or untracked consumer changes", async () => {
    const root = await project();
    const consumerDirectory = join(root, "openspec/consumers");
    const consumerPath = join(consumerDirectory, "reference.md");
    const ignoredPath = join(consumerDirectory, "ignored.md");
    const untrackedPath = join(consumerDirectory, "new.md");
    const cachePath = join(root, ".arcshape/cache/index-v2.json");
    try {
      await mkdir(consumerDirectory, { recursive: true });
      const firstConsumer = `Reference source with a live marker.\n<!-- arcshape:cite id="a" hash="sha256-v1:${"a".repeat(64)}" -->\n`;
      await writeFile(consumerPath, firstConsumer);
      const firstBuild = await runArchitectureIndex([], { root });
      expect(firstBuild.exitCode).toBe(0);
      const firstBytes = await readFile(cachePath);
      const handle = await open(consumerPath, "r+");
      try {
        const originalTime = (await handle.stat()).mtime;
        const updated = firstConsumer.replace(
          "Reference source",
          "Reference sample",
        );
        expect(Buffer.byteLength(updated)).toBe(
          Buffer.byteLength(firstConsumer),
        );
        await handle.write(updated, 0, "utf8");
        await new Promise((resolve, reject) => {
          futimes(handle.fd, originalTime, originalTime, (error) =>
            error ? reject(error) : resolve(),
          );
        });
      } finally {
        await handle.close();
      }
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      expect(await readFile(cachePath)).toEqual(firstBytes);

      await writeFile(
        join(root, ".gitignore"),
        "openspec/consumers/ignored.md\n",
      );
      await writeFile(ignoredPath, firstConsumer);
      await writeFile(untrackedPath, firstConsumer);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      const secondBuild = await runArchitectureIndex([], { root });
      expect(secondBuild.exitCode).toBe(0);
      const indexedConsumers = JSON.parse(
        await readFile(cachePath, "utf8"),
      ).citationReferences.sources.map(({ source }) => source);
      expect(indexedConsumers).toContain("openspec/consumers/ignored.md");
      expect(indexedConsumers).toContain("openspec/consumers/new.md");

      const secondBytes = await readFile(cachePath);
      await rm(ignoredPath);
      expect((await runArchitectureIndex(["--check"], { root })).status).toBe(
        "stale-or-corrupt",
      );
      expect(await readFile(cachePath)).toEqual(secondBytes);
      const thirdBuild = await runArchitectureIndex([], { root });
      expect(thirdBuild.exitCode).toBe(0);
      const finalConsumers = JSON.parse(
        await readFile(cachePath, "utf8"),
      ).citationReferences.sources.map(({ source }) => source);
      expect(finalConsumers).not.toContain("openspec/consumers/ignored.md");
      expect(finalConsumers).toContain("openspec/consumers/new.md");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("retries inventory and final-scan races before replacing the owned cache", async () => {
    const root = await project();
    const architecturePath = join(
      root,
      "docs/architecture/01-introduction/a.md",
    );
    const consumerPath = join(root, "openspec/z.md");
    const addedConsumerPath = join(root, "openspec/added.md");
    const unrelatedPath = join(root, "unrelated.txt");
    const cacheDirectory = join(root, ".arcshape/cache");
    const cachePath = join(cacheDirectory, "index-v2.json");
    const readUnrelated = () => readFile(unrelatedPath, "utf8");
    const cacheFiles = async () => (await readdir(cacheDirectory)).sort();
    try {
      await mkdir(join(root, "openspec"), { recursive: true });
      await writeFile(architecturePath, block("a"));
      await writeFile(consumerPath, "Initial consumer.\n");
      await writeFile(unrelatedPath, "Keep these bytes.\n");
      expect((await runArchitectureIndex([], { root })).exitCode).toBe(0);

      let captures = 0;
      const retried = await withSourceReadHook(
        architecturePath,
        async (phase) => {
          if (phase !== "after-read") return;
          captures += 1;
          if (captures === 1) {
            await writeFile(architecturePath, `${block("a")}After capture.\n`);
            await writeFile(addedConsumerPath, "Added during capture.\n");
            await writeFile(
              join(root, ".arcshape/config.yaml"),
              "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [openspec]\n",
            );
          }
        },
        () => runArchitectureIndex([], { root }),
      );
      expect(retried.exitCode).toBe(0);
      expect(captures).toBe(5);
      const coherentCache = await readFile(cachePath);
      const coherent = JSON.parse(coherentCache.toString("utf8"));
      const architectureBytes = await readFile(architecturePath);
      const addedBytes = await readFile(addedConsumerPath);
      expect(coherent.graph.inventory).toContainEqual(
        expect.objectContaining({
          path: "docs/architecture/01-introduction/a.md",
          rawDigest: `sha256:${createHash("sha256").update(architectureBytes).digest("hex")}`,
        }),
      );
      expect(coherent.citationReferences.sources).toContainEqual(
        expect.objectContaining({
          source: "openspec/added.md",
          sourceDigest: `sha256:${createHash("sha256").update(addedBytes).digest("hex")}`,
        }),
      );
      expect(await readUnrelated()).toBe("Keep these bytes.\n");
      expect(await cacheFiles()).toEqual([".gitignore", "index-v2.json"]);

      const beforeExhaustedFinalScan = await readFile(cachePath);
      let exhaustedConsumerReads = 0;
      const exhaustedFinalScan = await withSourceReadHook(
        consumerPath,
        async (phase) => {
          if (phase !== "before-read") return;
          exhaustedConsumerReads += 1;
          if ([3, 6].includes(exhaustedConsumerReads))
            await writeFile(
              consumerPath,
              `Changed before final scan ${exhaustedConsumerReads}.\n`,
            );
        },
        () => runArchitectureIndex([], { root }),
      );
      expect(exhaustedFinalScan.exitCode).toBe(1);
      expect(exhaustedFinalScan.diagnostics).toContainEqual(
        expect.objectContaining({ code: "SOURCE_CHANGED", field: "source" }),
      );
      expect(exhaustedConsumerReads).toBe(6);
      expect(await readFile(cachePath)).toEqual(beforeExhaustedFinalScan);
      expect(await cacheFiles()).toEqual([".gitignore", "index-v2.json"]);

      captures = 0;
      const exhausted = await withSourceReadHook(
        architecturePath,
        async (phase) => {
          if (phase !== "after-read") return;
          captures += 1;
          await writeFile(
            architecturePath,
            `${block("a")}Changed during attempt ${captures}.\n`,
          );
        },
        () => runArchitectureIndex([], { root }),
      );
      expect(exhausted.exitCode).toBe(1);
      expect(exhausted.diagnostics).toContainEqual(
        expect.objectContaining({ code: "SOURCE_CHANGED", field: "source" }),
      );
      expect(captures).toBe(4);
      expect(await readFile(cachePath)).toEqual(coherentCache);
      expect(await readUnrelated()).toBe("Keep these bytes.\n");
      expect(await cacheFiles()).toEqual([".gitignore", "index-v2.json"]);

      captures = 0;
      const captureRetried = await withSourceReadHook(
        consumerPath,
        async (phase) => {
          if (phase !== "before-read" || captures > 0) return;
          captures += 1;
          await writeFile(consumerPath, "Changed before captured read.\n");
        },
        () => runArchitectureIndex([], { root }),
      );
      expect(captureRetried.exitCode).toBe(0);
      expect(captures).toBe(1);
      const finalCache = JSON.parse(
        (await readFile(cachePath)).toString("utf8"),
      );
      const consumerBytes = await readFile(consumerPath);
      expect(finalCache.citationReferences.sources).toContainEqual(
        expect.objectContaining({
          source: "openspec/z.md",
          sourceDigest: `sha256:${createHash("sha256").update(consumerBytes).digest("hex")}`,
        }),
      );
      expect(await readUnrelated()).toBe("Keep these bytes.\n");
      expect(await cacheFiles()).toEqual([".gitignore", "index-v2.json"]);

      const beforeFinalScanMutation = await readFile(cachePath);
      let consumerReads = 0;
      const finalScanRetried = await withSourceReadHook(
        consumerPath,
        async (phase) => {
          if (phase === "before-read" && ++consumerReads === 3)
            await writeFile(consumerPath, "Changed before final scan.\n");
        },
        () => runArchitectureIndex([], { root }),
      );
      expect(finalScanRetried.exitCode).toBe(0);
      expect(consumerReads).toBe(6);
      const afterFinalScanRetry = await readFile(cachePath);
      expect(afterFinalScanRetry).not.toEqual(beforeFinalScanMutation);
      expect(
        JSON.parse(afterFinalScanRetry.toString("utf8")).citationReferences
          .sources,
      ).toContainEqual(
        expect.objectContaining({
          source: "openspec/z.md",
          sourceDigest: `sha256:${createHash("sha256")
            .update(await readFile(consumerPath))
            .digest("hex")}`,
        }),
      );
      expect(await cacheFiles()).toEqual([".gitignore", "index-v2.json"]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("retries atomic replacements during the initial inventory and preserves the cache on exhaustion", async () => {
    const root = await project();
    const architecturePath = join(
      root,
      "docs/architecture/01-introduction/a.md",
    );
    const replacementPath = `${architecturePath}.replacement`;
    const cacheDirectory = join(root, ".arcshape/cache");
    const cachePath = join(cacheDirectory, "index-v2.json");
    const replacementIdentityObservations = [];
    const fileIdentity = async (path) => {
      const numeric = await lstat(path);
      const bigint = await lstat(path, { bigint: true });
      return {
        dev: numeric.dev,
        devIsSafeInteger: Number.isSafeInteger(numeric.dev),
        ino: numeric.ino,
        inoIsSafeInteger: Number.isSafeInteger(numeric.ino),
        bigintDev: bigint.dev.toString(),
        bigintIno: bigint.ino.toString(),
      };
    };
    const replaceSource = async (revision) => {
      await writeFile(
        replacementPath,
        `${block("a")}Atomic replacement ${revision}.\n`,
      );
      const identity = {
        revision,
        sourceBeforeRename: await fileIdentity(architecturePath),
        replacementBeforeRename: await fileIdentity(replacementPath),
      };
      await rename(replacementPath, architecturePath);
      identity.sourceAfterRename = await fileIdentity(architecturePath);
      replacementIdentityObservations.push(identity);
    };
    const mutationErrorDetails = (error) => ({
      code: typeof error?.code === "string" ? error.code.slice(0, 80) : null,
      syscall:
        typeof error?.syscall === "string" ? error.syscall.slice(0, 80) : null,
      message: String(error?.message ?? error).slice(0, 240),
    });
    const cacheFiles = async () => (await readdir(cacheDirectory)).sort();
    try {
      await writeFile(architecturePath, block("a"));
      expect((await runArchitectureIndex([], { root })).exitCode).toBe(0);
      const originalCache = await readFile(cachePath);

      let replacementCount = 0;
      let replacementAttempts = 0;
      const replacementErrors = [];
      let selectedOpens = 0;
      let selectedReads = 0;
      const retried = await withSourceReadHook(
        architecturePath,
        async (phase) => {
          if (phase === "before-open") selectedOpens += 1;
          if (phase === "before-read") selectedReads += 1;
          if (phase !== "before-open") return;
          if (replacementAttempts === 0) {
            replacementAttempts += 1;
            try {
              await replaceSource("once");
              replacementCount += 1;
            } catch (error) {
              replacementErrors.push(mutationErrorDetails(error));
              throw error;
            }
          }
        },
        () => runArchitectureIndex([], { root }),
      );
      const replacementBytes = await readFile(architecturePath);
      const intendedReplacementBytes = Buffer.from(
        `${block("a")}Atomic replacement once.\n`,
      );
      const replacementObservation = {
        attempts: replacementAttempts,
        completed: replacementCount,
        errors: replacementErrors,
        identity: replacementIdentityObservations[0],
        sourceBytes: replacementBytes.length,
        sourceDigest: `sha256:${createHash("sha256").update(replacementBytes).digest("hex")}`,
      };
      expect(replacementErrors, JSON.stringify(replacementObservation)).toEqual(
        [],
      );
      expect(replacementBytes, JSON.stringify(replacementObservation)).toEqual(
        intendedReplacementBytes,
      );
      expect(retried.exitCode).toBe(0);
      expect(replacementAttempts).toBe(1);
      expect(replacementCount).toBe(1);
      expect(selectedOpens).toBe(4);
      expect(selectedReads).toBe(3);
      const retriedCache = await readFile(cachePath);
      const retriedCacheDocument = JSON.parse(retriedCache.toString("utf8"));
      const retriedCacheInventory = retriedCacheDocument.graph.inventory.find(
        ({ path }) => path === "docs/architecture/01-introduction/a.md",
      );
      const retriedGraphInventory = retried.graph.inventory.find(
        ({ path }) => path === "docs/architecture/01-introduction/a.md",
      );
      const retriedCacheDiagnostics = {
        exitCode: retried.exitCode,
        diagnostics: retried.diagnostics,
        replacementCount,
        selectedOpens,
        selectedReads,
        originalCache: {
          bytes: originalCache.length,
          digest: `sha256:${createHash("sha256").update(originalCache).digest("hex")}`,
        },
        retriedCache: {
          bytes: retriedCache.length,
          digest: `sha256:${createHash("sha256").update(retriedCache).digest("hex")}`,
          sourceRawDigest: retriedCacheInventory?.rawDigest ?? null,
        },
        currentSource: {
          bytes: replacementBytes.length,
          rawDigest: `sha256:${createHash("sha256").update(replacementBytes).digest("hex")}`,
        },
        returnedGraphRawDigest: retriedGraphInventory?.rawDigest ?? null,
      };
      expect(
        retriedCache,
        process.platform === "win32"
          ? JSON.stringify(retriedCacheDiagnostics)
          : undefined,
      ).not.toEqual(originalCache);
      expect(retriedCacheDocument.graph.inventory).toContainEqual(
        expect.objectContaining({
          path: "docs/architecture/01-introduction/a.md",
          rawDigest: `sha256:${createHash("sha256").update(replacementBytes).digest("hex")}`,
        }),
      );

      let repeatedReplacements = 0;
      let repeatedReplacementAttempts = 0;
      let repeatedSelectedOpens = 0;
      let repeatedSelectedReads = 0;
      const repeatedReplacementErrors = [];
      const exhausted = await withSourceReadHook(
        architecturePath,
        async (phase) => {
          if (phase === "before-open") repeatedSelectedOpens += 1;
          if (phase === "before-read") repeatedSelectedReads += 1;
          if (phase !== "before-open") return;
          repeatedReplacementAttempts += 1;
          try {
            await replaceSource(repeatedReplacementAttempts);
            repeatedReplacements += 1;
          } catch (error) {
            repeatedReplacementErrors.push(mutationErrorDetails(error));
            throw error;
          }
        },
        () => runArchitectureIndex([], { root }),
      );
      const exhaustedSourceBytes = await readFile(architecturePath);
      const exhaustedCacheBytes = await readFile(cachePath).catch(() => null);
      const exhaustedCacheFiles = await cacheFiles();
      const exhaustedMutationObservation = {
        attempts: repeatedReplacementAttempts,
        completed: repeatedReplacements,
        errors: repeatedReplacementErrors,
        exitCode: exhausted.exitCode,
        diagnostics: exhausted.diagnostics,
        selectedOpens: repeatedSelectedOpens,
        selectedReads: repeatedSelectedReads,
        replacementIdentities: replacementIdentityObservations.slice(1),
        sourceBytes: exhaustedSourceBytes.length,
        sourceDigest: `sha256:${createHash("sha256").update(exhaustedSourceBytes).digest("hex")}`,
        cache: {
          bytes: exhaustedCacheBytes?.length ?? null,
          digest: exhaustedCacheBytes
            ? `sha256:${createHash("sha256").update(exhaustedCacheBytes).digest("hex")}`
            : null,
          matchesRetriedCache:
            exhaustedCacheBytes?.equals(retriedCache) ?? false,
          files: exhaustedCacheFiles,
        },
      };
      expect(
        repeatedReplacementErrors,
        JSON.stringify(exhaustedMutationObservation),
      ).toEqual([]);
      expect(
        repeatedReplacements,
        JSON.stringify(exhaustedMutationObservation),
      ).toBe(2);
      expect(exhaustedSourceBytes).toEqual(
        Buffer.from(`${block("a")}Atomic replacement 2.\n`),
      );
      expect(exhausted.exitCode).toBe(1);
      expect(exhausted.diagnostics).toContainEqual(
        expect.objectContaining({ code: "SOURCE_CHANGED" }),
      );
      expect(repeatedReplacementAttempts).toBe(2);
      expect(repeatedSelectedOpens).toBe(2);
      expect(repeatedSelectedReads).toBe(0);
      expect(await readFile(cachePath)).toEqual(retriedCache);
      expect(await cacheFiles()).toEqual([".gitignore", "index-v2.json"]);
    } finally {
      await rm(replacementPath, { force: true });
      await rm(root, { recursive: true, force: true });
    }
  });

  it("resolves runtime steps to connection identities with ordered field provenance and keeps globals compact", async () => {
    const root = await project();
    try {
      const dir = join(root, "docs/architecture/01-introduction");
      await writeFile(
        join(dir, "block-a.md"),
        `---\nid: block-a\ntype: building-block\ntitle: Block A\nsummary: Block A summary\narc42-section: "01"\nstatus: current\nresponsibility: Source\n---\n`,
      );
      await writeFile(
        join(dir, "block-b.md"),
        `---\nid: block-b\ntype: building-block\ntitle: Block B\nsummary: Block B summary\narc42-section: "01"\nstatus: current\nresponsibility: Destination\n---\n`,
      );
      await writeFile(
        join(dir, "iface-a.md"),
        `---\nid: iface-a\ntype: interface\ntitle: Interface A\nsummary: Interface A summary\narc42-section: "01"\nstatus: current\nowner: block-a\ninterface-contract: API\n---\n`,
      );
      await writeFile(
        join(dir, "link-a.md"),
        `---\nid: link-a\ntype: connection\ntitle: Link A\nsummary: Link A summary\narc42-section: "01"\nstatus: current\nsource:\n  element: block-a\n  interface: iface-a\ndestination:\n  element: block-b\ninteraction: Calls API\n---\n`,
      );
      await writeFile(
        join(dir, "scenario.md"),
        `---\nid: scenario-a\ntype: runtime-scenario\ntitle: Scenario A\nsummary: Scenario A summary\narc42-section: "01"\nstatus: current\nsteps:\n  - order: 2\n    relationship: link-a\n    direction: destination-to-source\n---\n`,
      );
      await writeFile(
        join(dir, "global-rule.md"),
        `---\nid: global-rule\ntype: constraint\ntitle: Global rule\nsummary: Global rule summary\narc42-section: "01"\nstatus: current\nstatement: Apply everywhere\napplies-to:\n  - "*"\n---\n`,
      );
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.edges).toContainEqual(
        expect.objectContaining({
          from: "arcshape:scenario-a",
          to: "arcshape:link-a",
          relation: "relationship",
          field: "steps[].relationship",
          order: 2,
          direction: "destination-to-source",
        }),
      );
      expect(graph.edges).toContainEqual(
        expect.objectContaining({
          from: "arcshape:link-a",
          to: "arcshape:iface-a",
          field: "source.interface",
        }),
      );
      expect(graph.globalRules).toEqual([
        {
          id: "arcshape:global-rule",
          field: "applies-to",
          source: "docs/architecture/01-introduction/global-rule.md",
        },
      ]);
      expect(
        graph.edges.some(({ relation }) => relation === "applies-to"),
      ).toBe(false);
      expect(
        graph.nodes.every(
          ({ bodyByteRange, metadata }) =>
            bodyByteRange && !Object.hasOwn(metadata, "body"),
        ),
      ).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps independent connection endpoint causes in bounded graph and public context results", async () => {
    const root = await project();
    const dir = join(root, "docs/architecture/01-introduction");
    try {
      await writeFile(
        join(dir, "block-a.md"),
        `---\nid: BLK-A\ntype: building-block\ntitle: Block A\nsummary: Shared endpoint\narc42-section: "01"\nstatus: current\nresponsibility: Owns both endpoints\n---\n`,
      );
      await writeFile(
        join(dir, "connection-a.md"),
        `---\nid: CON-A\ntype: connection\ntitle: Self connection\nsummary: Both endpoint fields refer to the same block.\narc42-section: "01"\nstatus: current\nsource:\n  element: BLK-A\ndestination:\n  element: BLK-A\ninteraction: Local flow\n---\n`,
      );

      const causes = async (command) => {
        let output = "";
        let errors = "";
        const result = await runArchitectureQuery(
          [
            command,
            "--id",
            "BLK-A",
            "--relation",
            "connections",
            "--format",
            "json",
            "--max-bytes",
            "4096",
          ],
          {
            root,
            stdout: { write: (value) => (output += value) },
            stderr: { write: (value) => (errors += value) },
          },
        );
        expect(result.exitCode, errors).toBe(0);
        expect(Buffer.byteLength(output, "utf8")).toBeLessThanOrEqual(4096);
        return JSON.parse(output).edges.filter(
          (edge) =>
            edge.relation === "connections" && edge.to === "arcshape:CON-A",
        );
      };

      const graphCauses = await causes("graph");
      const contextCauses = await causes("context");
      for (const result of [graphCauses, contextCauses]) {
        expect(result).toHaveLength(2);
        expect(
          result.map(({ field, endpoint, endpointPart, authored }) => ({
            field,
            endpoint,
            endpointPart,
            authored,
          })),
        ).toEqual([
          {
            field: "destination",
            endpoint: "destination",
            endpointPart: "element",
            authored: false,
          },
          {
            field: "source",
            endpoint: "source",
            endpointPart: "element",
            authored: false,
          },
        ]);
        expect(result.every((edge) => edge.line > 0)).toBe(true);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("detects same-size source edits from content bytes without relying on timestamps", async () => {
    const root = await project();
    try {
      const path = join(root, "docs/architecture/01-introduction/a.md");
      await writeFile(path, block("a"));
      const first = await compileArchitectureGraph(root);
      const handle = await open(path, "r+");
      try {
        const originalTime = (await handle.stat()).mtime;
        const original = await handle.readFile("utf8");
        const updated = original.replace("Body a", "Body b");
        await handle.write(updated, 0, "utf8");
        await new Promise((resolve, reject) => {
          futimes(handle.fd, originalTime, originalTime, (error) =>
            error ? reject(error) : resolve(),
          );
        });
      } finally {
        await handle.close();
      }
      const second = await compileArchitectureGraph(root);
      expect(first.graph.inventory[0].bytes).toBe(
        second.graph.inventory[0].bytes,
      );
      expect(first.graph.inventory[0].digest).not.toBe(
        second.graph.inventory[0].digest,
      );
      const fresh = await loadFreshArchitectureGraph(root);
      expect(fresh.source).toBe("memory");
      expect(fresh.graph.inventory[0].digest).toBe(
        second.graph.inventory[0].digest,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps a guarded replacement virtual and rejects a stale expected digest", async () => {
    const root = await project();
    try {
      const basePath = join(root, "docs/architecture/01-introduction/a.md");
      const proposalPath = join(root, "proposal.md");
      await writeFile(basePath, block("a"));
      const base = await compileArchitectureGraph(root);
      const digest = base.graph.nodes[0].sourceDigest;
      const proposal = `---\nid: a\ntype: context-definition\ntitle: Proposed title\nsummary: a summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: New definition\nreplaces:\n  id: arcshape:a\n  hash: ${digest}\n---\nProposed body\n`;
      await writeFile(proposalPath, proposal);
      const valid = await createProposalGraph(base.graph, [proposalPath], {
        root,
        expectBase: [`arcshape:a=${digest}`],
      });
      expect(valid.diagnostics).toEqual([]);
      expect(valid.graph.nodes[0].title).toBe("Proposed title");
      expect(
        (await readFile(basePath, "utf8")).includes("Proposed title"),
      ).toBe(false);
      const staleDigest = `sha256-v1:${"0".repeat(64)}`;
      await writeFile(proposalPath, proposal.replace(digest, staleDigest));
      const stale = await createProposalGraph(base.graph, [proposalPath], {
        root,
        expectBase: [`arcshape:a=${staleDigest}`],
      });
      expect(stale.graph).toBeNull();
      expect(stale.diagnostics.map(({ code }) => code)).toContain(
        "PROPOSAL_BASE_STALE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves custom architecture roots while rechecking empty and replacement overlays", async () => {
    const root = await project();
    try {
      await mkdir(join(root, "architecture/custom"), { recursive: true });
      await writeFile(
        join(root, "architecture/custom/a.md"),
        block("custom-a"),
      );
      const base = await compileArchitectureGraph(root, {
        roots: ["architecture/custom"],
      });
      expect(base.diagnostics).toEqual([]);
      expect(base.graph.roots.architecture).toEqual(["architecture/custom"]);

      const empty = await createProposalGraph(base.graph, [], { root });
      expect(empty.diagnostics).toEqual([]);
      expect(empty.graph).toEqual(
        selectArchitectureLifecycle(base.graph).graph,
      );

      const digest = base.graph.nodes[0].sourceDigest;
      const proposalDirectory = join(root, ".arcshape/proposals");
      await mkdir(proposalDirectory, { recursive: true });
      const proposalPath = join(proposalDirectory, "custom-a.md");
      await writeFile(
        proposalPath,
        block("custom-a").replace(
          "status: current",
          `status: proposed\nreplaces:\n  id: arcshape:custom-a\n  hash: ${digest}`,
        ),
      );
      const replacement = await createProposalGraph(
        base.graph,
        [proposalPath],
        {
          root,
          expectBase: [`arcshape:custom-a=${digest}`],
        },
      );
      expect(replacement.diagnostics).toEqual([]);
      expect(replacement.graph.nodes).toContainEqual(
        expect.objectContaining({
          id: "arcshape:custom-a",
          status: "proposed",
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it.runIf(process.platform !== "win32")(
    "maps proposal paths through a symlinked root without widening containment",
    async () => {
      const root = await project();
      const aliasRoot = `${root}-alias`;
      const outside = await realpath(
        await mkdtemp(join(tmpdir(), "arcshape-proposal-outside-")),
      );
      try {
        await symlink(root, aliasRoot, "dir");
        const basePath = join(root, "docs/architecture/01-introduction/a.md");
        const proposalPath = join(root, "proposal.md");
        const outsidePath = join(outside, "proposal.md");
        await writeFile(basePath, block("a"));
        const base = await compileArchitectureGraph(root);
        const digest = base.graph.nodes[0].sourceDigest;
        const proposal = `---\nid: a\ntype: context-definition\ntitle: Proposed title\nsummary: a summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: New definition\nreplaces:\n  id: arcshape:a\n  hash: ${digest}\n---\nProposed body\n`;
        await writeFile(proposalPath, proposal);
        await writeFile(outsidePath, proposal);
        const options = {
          root: aliasRoot,
          expectBase: [`arcshape:a=${digest}`],
        };

        for (const candidate of [
          "proposal.md",
          join(aliasRoot, "proposal.md"),
          proposalPath,
        ]) {
          const result = await createProposalGraph(
            base.graph,
            [candidate],
            options,
          );
          expect(result.diagnostics).toEqual([]);
          expect(result.graph.nodes[0].title).toBe("Proposed title");
        }

        const outsideResult = await createProposalGraph(
          base.graph,
          [outsidePath],
          options,
        );
        expect(outsideResult.graph).toBeNull();
        expect(outsideResult.diagnostics.map(({ code }) => code)).toContain(
          "PROPOSAL_PATH_ESCAPE",
        );

        const escapingLink = join(root, "escaping-proposal.md");
        await symlink(outsidePath, escapingLink);
        const symlinkResult = await createProposalGraph(
          base.graph,
          [join(aliasRoot, "escaping-proposal.md")],
          options,
        );
        expect(symlinkResult.graph).toBeNull();
        expect(symlinkResult.diagnostics.map(({ code }) => code)).toContain(
          "PROPOSAL_PATH_ESCAPE",
        );

        const stale = await createProposalGraph(base.graph, [proposalPath], {
          ...options,
          expectBase: [`arcshape:a=sha256-v1:${"0".repeat(64)}`],
        });
        expect(stale.graph).toBeNull();
        expect(stale.diagnostics.map(({ code }) => code)).toContain(
          "PROPOSAL_BASE_STALE",
        );
      } finally {
        await rm(aliasRoot, { recursive: true, force: true });
        await rm(root, { recursive: true, force: true });
        await rm(outside, { recursive: true, force: true });
      }
    },
  );

  it("shares the base compiler for empty overlays and rechecks scope and guarded bytes", async () => {
    const root = await project();
    try {
      const basePath = join(root, "docs/architecture/01-introduction/a.md");
      const proposalPath = join(root, "proposal.md");
      await writeFile(basePath, block("a"));
      const base = await compileArchitectureGraph(root);
      const empty = await createProposalGraph(base.graph, [], { root });
      expect(empty.diagnostics).toEqual([]);
      expect(empty.graph).toEqual(
        selectArchitectureLifecycle(base.graph).graph,
      );

      const digest = base.graph.nodes[0].sourceDigest;
      await writeFile(
        proposalPath,
        `---\nid: a\ntype: context-definition\ntitle: replacement\nsummary: summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: definition\nreplaces:\n  id: arcshape:a\n  hash: ${digest}\n---\nProposal\n`,
      );
      const noCliGuard = await createProposalGraph(base.graph, [proposalPath], {
        root,
      });
      expect(noCliGuard.diagnostics).toEqual([]);
      expect(noCliGuard.graph.nodes[0]).toMatchObject({
        title: "replacement",
        bodyByteRange: expect.any(Object),
      });
      expect(noCliGuard.graph.overlayFingerprint).toMatch(/^[a-f0-9]{64}$/);

      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nconsumer-roots: [docs]\n",
      );
      const changedScope = await createProposalGraph(
        base.graph,
        [proposalPath],
        { root },
      );
      expect(changedScope.diagnostics.map(({ code }) => code)).toContain(
        "PROPOSAL_SCOPE_STALE",
      );

      await rm(join(root, ".arcshape"), { recursive: true, force: true });
      await writeFile(basePath, block("a").replace("Body a", "Body b"));
      const changedBase = await createProposalGraph(
        base.graph,
        [proposalPath],
        {
          root,
        },
      );
      expect(changedBase.diagnostics).toContainEqual(
        expect.objectContaining({
          code: "PROPOSAL_BASE_STALE",
          file: "docs/architecture/01-introduction/a.md",
          message: expect.stringContaining("found sha256-v1:"),
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("evaluates citations from the coherent virtual consumer set for overlays", async () => {
    const root = await project();
    try {
      await mkdir(join(root, "readers"), { recursive: true });
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\nconsumer-roots: [docs/architecture, readers]\n",
      );
      const sourceA = join(root, "docs/architecture/01-introduction/a.md");
      const sourceB = join(root, "docs/architecture/01-introduction/b.md");
      const externalConsumer = join(root, "readers/consumer.md");
      const badHash = `sha256-v1:${"0".repeat(64)}`;
      const oldPin = `<!-- arcshape:cite id="a" hash="${badHash}" -->`;
      const externalPin = `<!-- arcshape:cite id="b" hash="${badHash}" -->`;
      await writeFile(sourceA, block("a"));
      await writeFile(sourceB, block("b").replace("Body b", oldPin));
      await writeFile(externalConsumer, externalPin);

      const base = await compileArchitectureGraph(root);
      expect(base.diagnostics).toEqual([]);
      const baseDigest = base.graph.nodes.find(
        ({ id }) => id === "arcshape:b",
      ).sourceDigest;
      const baseBytes = new Map();
      for (const item of base.scope.inventory)
        baseBytes.set(item.path, await readScopedSource(base.scope, item));
      const evaluate = async (overlay) => {
        const sourceBytes = new Map(baseBytes);
        for (const [path, bytes] of overlay.sourceBytes ?? [])
          sourceBytes.set(path, bytes);
        return evaluateArchitectureCitationSources({
          graph: overlay.graph,
          scope: overlay.scope,
          sourceBytes,
          source: "proposal-test",
        });
      };

      const empty = await createProposalGraph(base.graph, [], { root });
      expect(empty.baseScope.inventory).toEqual(base.scope.inventory);
      const baselineCitations = await evaluate(empty);
      const currentCitations = evaluateArchitectureCitationSources({
        graph: base.graph,
        scope: base.scope,
        sourceBytes: baseBytes,
        source: "current-test",
      });
      expect(baselineCitations.citations).toEqual(currentCitations.citations);
      expect(baselineCitations.citations).toContainEqual(
        expect.objectContaining({
          consumer: "docs/architecture/01-introduction/b.md",
          status: "stale",
        }),
      );

      const removed = await createProposalGraph(base.graph, [], {
        root,
        removals: ["arcshape:b"],
        expectBase: [`arcshape:b=${baseDigest}`],
      });
      expect(removed.diagnostics).toEqual([]);
      expect(removed.scope.inventory.map(({ path }) => path)).not.toContain(
        "docs/architecture/01-introduction/b.md",
      );
      const removalCitations = await evaluate(removed);
      expect(
        removalCitations.citations.some(
          ({ consumer }) =>
            consumer === "docs/architecture/01-introduction/b.md",
        ),
      ).toBe(false);
      expect(removalCitations.citations).toContainEqual(
        expect.objectContaining({
          consumer: "readers/consumer.md",
          targetId: "arcshape:b",
          status: "missing",
        }),
      );

      const proposalPath = join(root, "proposal-b.md");
      await writeFile(
        proposalPath,
        `---\nid: b\ntype: context-definition\ntitle: replacement\nsummary: replacement\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: replacement\nreplaces:\n  id: arcshape:b\n  hash: ${baseDigest}\n---\nClean replacement.\n`,
      );
      const replacement = await createProposalGraph(
        base.graph,
        [proposalPath],
        { root, expectBase: [`arcshape:b=${baseDigest}`] },
      );
      expect(replacement.diagnostics).toEqual([]);
      expect(replacement.scope.inventory.map(({ path }) => path)).not.toContain(
        "docs/architecture/01-introduction/b.md",
      );
      expect(
        replacement.scope.inventory.find(({ path }) => path === "proposal-b.md")
          .roles,
      ).toContain("consumer");
      const replacementCitations = await evaluate(replacement);
      expect(
        replacementCitations.citations.some(
          ({ consumer }) =>
            consumer === "docs/architecture/01-introduction/b.md",
        ),
      ).toBe(false);

      const additionPath = join(root, "private/proposal-c.md");
      await mkdir(join(root, "private"), { recursive: true });
      await writeFile(
        additionPath,
        `---\nid: c\ntype: context-definition\ntitle: addition\nsummary: addition\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: addition\n---\n${`<!-- arcshape:cite id="a" hash="${badHash}" -->`}\n`,
      );
      const addition = await createProposalGraph(base.graph, [additionPath], {
        root,
      });
      expect(addition.diagnostics).toEqual([]);
      expect(
        addition.scope.inventory.find(
          ({ path }) => path === "private/proposal-c.md",
        ).roles,
      ).toContain("consumer");
      expect((await evaluate(addition)).citations).toContainEqual(
        expect.objectContaining({
          consumer: "private/proposal-c.md",
          targetId: "arcshape:a",
          status: "stale",
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns located diagnostics for malformed proposal metadata without throwing", async () => {
    const root = await project();
    try {
      const base = await compileArchitectureGraph(root);
      const proposalPath = join(root, "proposal.md");
      await writeFile(
        proposalPath,
        "---\ntype: runtime-scenario\ntitle: Missing id\nsummary: bad\narc42-section: '01'\nstatus: proposed\nsteps: broken\n---\n",
      );
      const result = await createProposalGraph(base.graph, [proposalPath], {
        root,
      });
      expect(result.graph).toBeNull();
      expect(result.diagnostics.length).toBeGreaterThan(0);
      expect(
        result.diagnostics.every(({ file }) => file === "proposal.md"),
      ).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects object-valued replacement digests without coercion", async () => {
    const root = await project();
    try {
      await writeFile(
        join(root, "docs/architecture/01-introduction/a.md"),
        block("a"),
      );
      const base = await compileArchitectureGraph(root);
      const proposalPath = join(root, "proposal.md");
      await writeFile(
        proposalPath,
        `---\nid: a\ntype: context-definition\ntitle: replacement\nsummary: summary\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: definition\nreplaces:\n  id: arcshape:a\n  hash:\n    toString: null\n---\n`,
      );
      const result = await createProposalGraph(base.graph, [proposalPath], {
        root,
      });
      expect(result.graph).toBeNull();
      expect(result.diagnostics).toContainEqual(
        expect.objectContaining({
          code: "PROPOSAL_REPLACEMENT_GUARD_REQUIRED",
          file: "proposal.md",
          field: "replaces",
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves explicit provider namespaces in provider-reference edges", async () => {
    const root = await project();
    try {
      const source = `---\nid: context\ntype: technical-term\ntitle: Context\nsummary: Context summary\narc42-section: "01"\nstatus: current\ndefinition: Boundary\nexternal-ref:\n  provider: prodshape\n  id: Term\n---\n`;
      await writeFile(
        join(root, "docs/architecture/01-introduction/context.md"),
        source,
      );
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.edges).toContainEqual(
        expect.objectContaining({
          from: "arcshape:context",
          to: "prodshape:Term",
          relation: "external-ref",
        }),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("selects lifecycle statuses exactly and filters owned edges and global rules", async () => {
    const root = await project();
    try {
      const directory = join(root, "docs/architecture/01-introduction");
      await writeFile(
        join(directory, "current.md"),
        `---\nid: current\ntype: building-block\ntitle: Current\nsummary: Current\narc42-section: "01"\nstatus: current\nresponsibility: current\n---\n`,
      );
      await writeFile(
        join(directory, "proposal.md"),
        `---\nid: proposal\ntype: building-block\ntitle: Proposal\nsummary: Proposal\narc42-section: "01"\nstatus: proposed\nresponsibility: proposal\npart-of: current\n---\n`,
      );
      await writeFile(
        join(directory, "history.md"),
        `---\nid: history\ntype: building-block\ntitle: History\nsummary: History\narc42-section: "01"\nstatus: superseded\nresponsibility: history\n---\n`,
      );
      await writeFile(
        join(directory, "global-rule.md"),
        `---\nid: global-rule\ntype: constraint\ntitle: Global rule\nsummary: Global rule\narc42-section: "01"\nstatus: current\nstatement: Applies globally\napplies-to: ["*"]\n---\n`,
      );
      const compiled = await compileArchitectureGraph(root);
      expect(compiled.diagnostics).toEqual([]);
      const current = selectArchitectureLifecycle(compiled.graph);
      const proposal = selectArchitectureLifecycle(compiled.graph, {
        statuses: ["proposed"],
      });
      const history = selectArchitectureLifecycle(compiled.graph, {
        statuses: ["superseded"],
      });
      expect(current.graph.nodes.map(({ localId }) => localId)).toEqual([
        "current",
        "global-rule",
      ]);
      expect(current.graph.edges).toEqual([]);
      expect(current.graph.globalRules).toEqual([
        expect.objectContaining({ id: "arcshape:global-rule" }),
      ]);
      expect(proposal.graph.nodes.map(({ localId }) => localId)).toEqual([
        "proposal",
      ]);
      expect(proposal.graph.edges).toEqual(
        compiled.graph.edges
          .filter((edge) => edge.authored && edge.from === "arcshape:proposal")
          .concat(
            compiled.graph.edges.filter(
              (edge) => !edge.authored && edge.to === "arcshape:proposal",
            ),
          )
          .sort((a, b) =>
            `${a.from}\0${a.relation}\0${a.to}`.localeCompare(
              `${b.from}\0${b.relation}\0${b.to}`,
            ),
          ),
      );
      expect(proposal.graph.globalRules).toEqual([]);
      expect(history.graph.nodes.map(({ localId }) => localId)).toEqual([
        "history",
      ]);
      expect(current.graph.lifecycleSelection.statuses).toEqual(["current"]);
      expect(current.graph.lifecycleSelection.fingerprint).not.toBe(
        proposal.graph.lifecycleSelection.fingerprint,
      );
      const loaded = await loadFreshArchitectureGraph(root, {
        statuses: ["proposed"],
      });
      expect(loaded.graph.nodes.map(({ localId }) => localId)).toEqual([
        "proposal",
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("derives all 20 inverse edges across every registry inverse relation", async () => {
    const root = await project();
    try {
      const directory = join(root, "docs/architecture/01-introduction");
      const artifacts = [
        ["bb-parent", "building-block", { responsibility: "parent" }],
        [
          "bb-child",
          "building-block",
          { responsibility: "child", "part-of": "bb-parent" },
        ],
        [
          "bb-impl",
          "building-block",
          {
            responsibility: "implementation",
            "implements-interfaces": ["iface-impl"],
          },
        ],
        [
          "iface-impl",
          "interface",
          { owner: "bb-impl", "interface-contract": "API" },
        ],
        ["infra-parent", "infrastructure-node", { responsibility: "parent" }],
        [
          "infra-child",
          "infrastructure-node",
          { responsibility: "child", "part-of": "infra-parent" },
        ],
        [
          "scenario-a",
          "runtime-scenario",
          { "uses-interfaces": ["iface-impl"] },
        ],
        [
          "scenario-steps",
          "runtime-scenario",
          { steps: [{ order: 1, relationship: "connection-a" }] },
        ],
        [
          "connection-a",
          "connection",
          {
            source: { element: "bb-parent" },
            destination: { element: "bb-child" },
            interaction: "calls",
          },
        ],
        ["environment-a", "deployment-environment", { purpose: "hosting" }],
        [
          "deployment-a",
          "deployment",
          {
            software: "bb-parent",
            target: "infra-parent",
            environment: "environment-a",
          },
        ],
        [
          "constraint-a",
          "constraint",
          { statement: "rule", "applies-to": ["bb-parent"] },
        ],
        ["concept-a", "crosscutting-concept", { statement: "concept" }],
        [
          "solution-a",
          "solution-approach",
          { rationale: "choice", "motivated-by": ["concept-a"] },
        ],
        ["decision-old", "architecture-decision", { decision: "old" }],
        [
          "decision-a",
          "architecture-decision",
          {
            decision: "new",
            "decides-for": ["bb-parent"],
            "motivated-by": ["concept-a"],
            supersedes: ["decision-old"],
          },
        ],
        ["stakeholder-a", "stakeholder", { concerns: ["concept-a"] }],
        [
          "quality-a",
          "quality-scenario",
          {
            stimulus: "event",
            response: "result",
            concerns: ["concept-a"],
            "uses-scenario": ["scenario-a"],
          },
        ],
        ["risk-a", "risk", { exposure: "risk", affects: ["concept-a"] }],
        [
          "debt-a",
          "technical-debt",
          { exposure: "debt", affects: ["concept-a"] },
        ],
        ["view-a", "architecture-view", { includes: ["concept-a"] }],
      ];
      for (const [id, type, fields] of artifacts) {
        const metadata = {
          id,
          type,
          title: id,
          summary: `${id} summary`,
          "arc42-section": "01",
          status: "current",
          ...fields,
        };
        await writeFile(
          join(directory, `${id}.md`),
          `---\n${yaml.dump(metadata)}---\nBody\n`,
        );
      }
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      const authored = graph.edges.filter(
        (edge) => edge.authored && RELATIONSHIPS[edge.relation]?.inverse,
      );
      const derived = graph.edges.filter((edge) => !edge.authored);
      expect(authored).toHaveLength(22);
      expect(derived).toHaveLength(22);
      for (const edge of authored) {
        const inverse = RELATIONSHIPS[edge.relation].inverse;
        expect(derived).toContainEqual(
          expect.objectContaining({
            from: edge.to,
            to: edge.from,
            relation: inverse,
            source: edge.source,
            field: edge.field,
            line: edge.line,
          }),
        );
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("matches the manually enumerated relationship contract including endpoint causes", async () => {
    const root = await project();
    try {
      const directory = join(root, "docs/architecture/01-introduction");
      const artifacts = [
        ["bb-parent", "building-block", { responsibility: "parent" }],
        [
          "bb-child",
          "building-block",
          {
            responsibility: "child",
            "part-of": "bb-parent",
            "implements-interfaces": ["iface-impl"],
          },
        ],
        [
          "bb-impl",
          "building-block",
          {
            responsibility: "implementation",
            "part-of": "bb-parent",
            "implements-interfaces": ["iface-impl"],
          },
        ],
        [
          "iface-impl",
          "interface",
          { owner: "bb-parent", "interface-contract": "API" },
        ],
        ["infra-parent", "infrastructure-node", { responsibility: "parent" }],
        [
          "infra-child",
          "infrastructure-node",
          { responsibility: "child", "part-of": "infra-parent" },
        ],
        [
          "scenario-a",
          "runtime-scenario",
          { "uses-interfaces": ["iface-impl"] },
        ],
        [
          "scenario-steps",
          "runtime-scenario",
          { steps: [{ order: 1, relationship: "connection-a" }] },
        ],
        [
          "connection-a",
          "connection",
          {
            source: { element: "bb-parent" },
            destination: { element: "bb-child", interface: "iface-impl" },
            interaction: "calls",
          },
        ],
        [
          "connection-repeat",
          "connection",
          {
            source: { element: "bb-parent" },
            destination: { element: "bb-parent" },
            interaction: "loops back",
          },
        ],
        ["environment-a", "deployment-environment", { purpose: "hosting" }],
        [
          "deployment-a",
          "deployment",
          {
            software: "bb-parent",
            target: "infra-parent",
            environment: "environment-a",
          },
        ],
        [
          "constraint-a",
          "constraint",
          { statement: "rule", "applies-to": ["bb-parent"] },
        ],
        ["concept-a", "crosscutting-concept", { statement: "concept" }],
        [
          "solution-a",
          "solution-approach",
          { rationale: "choice", "motivated-by": ["concept-a"] },
        ],
        ["decision-old", "architecture-decision", { decision: "old" }],
        [
          "decision-a",
          "architecture-decision",
          {
            decision: "new",
            "decides-for": ["bb-parent"],
            "motivated-by": ["concept-a"],
            supersedes: ["decision-old"],
          },
        ],
        ["stakeholder-a", "stakeholder", { concerns: ["concept-a"] }],
        [
          "quality-a",
          "quality-scenario",
          {
            stimulus: "event",
            response: "result",
            concerns: ["concept-a"],
            "uses-scenario": ["scenario-a"],
          },
        ],
        ["risk-a", "risk", { exposure: "risk", affects: ["concept-a"] }],
        [
          "debt-a",
          "technical-debt",
          { exposure: "debt", affects: ["concept-a"] },
        ],
        ["view-a", "architecture-view", { includes: ["concept-a"] }],
      ];
      for (const [id, type, fields] of artifacts) {
        await writeFile(
          join(directory, `${id}.md`),
          `---\n${yaml.dump({ id, type, title: id, summary: `${id} summary`, "arc42-section": "01", status: "current", ...fields })}---\nBody\n`,
        );
      }
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);

      // These tuples are transcribed from the artifact-contract relationship table;
      // they deliberately do not consult the implementation registry.
      const expected = [
        ["bb-parent", "contains", "bb-child", "bb-child", "part-of"],
        ["bb-parent", "contains", "bb-impl", "bb-impl", "part-of"],
        ["bb-parent", "interfaces", "iface-impl", "iface-impl", "owner"],
        [
          "iface-impl",
          "implemented-by",
          "bb-impl",
          "bb-impl",
          "implements-interfaces",
        ],
        [
          "iface-impl",
          "implemented-by",
          "bb-child",
          "bb-child",
          "implements-interfaces",
        ],
        ["infra-parent", "contains", "infra-child", "infra-child", "part-of"],
        [
          "iface-impl",
          "used-by-scenario",
          "scenario-a",
          "scenario-a",
          "uses-interfaces",
        ],
        [
          "connection-a",
          "used-by-scenario",
          "scenario-steps",
          "scenario-steps",
          "steps[].relationship",
        ],
        [
          "bb-parent",
          "connections",
          "connection-a",
          "connection-a",
          "source",
          "source",
          "element",
        ],
        [
          "bb-child",
          "connections",
          "connection-a",
          "connection-a",
          "destination",
          "destination",
          "element",
        ],
        [
          "iface-impl",
          "connections",
          "connection-a",
          "connection-a",
          "destination.interface",
          "destination",
          "interface",
        ],
        [
          "bb-parent",
          "connections",
          "connection-repeat",
          "connection-repeat",
          "source",
          "source",
          "element",
        ],
        [
          "bb-parent",
          "connections",
          "connection-repeat",
          "connection-repeat",
          "destination",
          "destination",
          "element",
        ],
        [
          "bb-parent",
          "deployment-assignments",
          "deployment-a",
          "deployment-a",
          "software",
        ],
        [
          "infra-parent",
          "deployed-software",
          "deployment-a",
          "deployment-a",
          "target",
        ],
        [
          "environment-a",
          "assignments",
          "deployment-a",
          "deployment-a",
          "environment",
        ],
        [
          "bb-parent",
          "applicable-rules",
          "constraint-a",
          "constraint-a",
          "applies-to",
        ],
        ["concept-a", "motivates", "solution-a", "solution-a", "motivated-by"],
        ["bb-parent", "decisions", "decision-a", "decision-a", "decides-for"],
        ["concept-a", "motivates", "decision-a", "decision-a", "motivated-by"],
        [
          "decision-old",
          "superseded-by",
          "decision-a",
          "decision-a",
          "supersedes",
        ],
        [
          "concept-a",
          "concerned-by",
          "stakeholder-a",
          "stakeholder-a",
          "concerns",
        ],
        ["concept-a", "concerned-by", "quality-a", "quality-a", "concerns"],
        [
          "scenario-a",
          "used-by-quality-scenario",
          "quality-a",
          "quality-a",
          "uses-scenario",
        ],
        ["concept-a", "affected-by-risk", "risk-a", "risk-a", "affects"],
        ["concept-a", "affected-by-risk", "debt-a", "debt-a", "affects"],
        ["concept-a", "included-in-view", "view-a", "view-a", "includes"],
      ].map(([from, relation, to, sourceId, field, endpoint, endpointPart]) => [
        `arcshape:${from}`,
        relation,
        `arcshape:${to}`,
        `docs/architecture/01-introduction/${sourceId}.md`,
        field,
        endpoint,
        endpointPart,
      ]);
      const derived = graph.edges
        .filter((edge) => !edge.authored)
        .map((edge) => [
          edge.from,
          edge.relation,
          edge.to,
          edge.source,
          edge.field,
          edge.endpoint,
          edge.endpointPart,
        ]);
      expect(derived.map((row) => JSON.stringify(row)).sort()).toEqual(
        expected.map((row) => JSON.stringify(row)).sort(),
      );
      for (const edge of graph.edges.filter(
        (candidate) => !candidate.authored,
      )) {
        const owner = graph.edges.find(
          (candidate) =>
            candidate.authored &&
            candidate.source === edge.source &&
            candidate.field === edge.field,
        );
        expect(owner?.line).toBeDefined();
        expect(edge.line).toBe(owner.line);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps explicit product bindings external in graph, context and publication", async () => {
    const root = await project();
    const directory = join(root, "docs/architecture/01-introduction");
    const local = {
      id: "CAP-RESERVATIONS",
      type: "context-definition",
      title: "Local reservation context",
      summary: "A local artifact with an equal-looking identifier.",
      "arc42-section": "01",
      status: "current",
      category: "capability",
      definition: "Locally owned meaning.",
    };
    const external = {
      id: "CTX-product",
      type: "context-definition",
      title: "Product reservation context",
      summary: "A qualified external product binding.",
      "arc42-section": "01",
      status: "current",
      category: "capability",
      "product-ref": { provider: "productshape", id: "CAP-RESERVATIONS" },
    };
    try {
      await writeFile(
        join(directory, "local.md"),
        `---\n${yaml.dump(local)}---\nLocal body\n`,
      );
      await writeFile(
        join(directory, "external.md"),
        `---\n${yaml.dump(external)}---\nExternal body must not enter the graph.\n`,
      );
      execFileSync("git", ["init", "-q"], { cwd: root });
      execFileSync("git", ["add", "docs/architecture"], { cwd: root });
      execFileSync(
        "git",
        [
          "-c",
          "user.name=ArcShape tests",
          "-c",
          "user.email=tests@example.invalid",
          "commit",
          "-qm",
          "graph fixture",
        ],
        { cwd: root },
      );
      const revision = execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: root,
        encoding: "utf8",
      }).trim();
      const { graph, diagnostics } = await compileArchitectureGraph(root);
      expect(diagnostics).toEqual([]);
      expect(graph.compilerVersion).toBe("a03-3");

      const scope = await loadProjectScope(root);
      const sourceEntries = new Map();
      for (const item of scope.inventory.filter((entry) =>
        entry.roles.includes("architecture"),
      ))
        sourceEntries.set(item.path, await readScopedSource(scope, item));
      const fromBytes = compileArchitectureGraphFromSources(
        scope,
        sourceEntries,
      );
      expect(fromBytes.graph).toEqual(graph);
      const emptyOverlay = await createProposalGraph(graph, [], { root });
      expect(emptyOverlay.graph).toEqual(
        selectArchitectureLifecycle(graph).graph,
      );
      const historical = await loadHistoricalArchitectureGraph(root, revision);
      expect(historical.state).toBe("available");
      expect(historical.graph).toEqual(
        selectArchitectureLifecycle(graph).graph,
      );
      const edge = graph.edges.find(
        (candidate) => candidate.field === "product-ref",
      );
      expect(edge).toMatchObject({
        from: "arcshape:CTX-product",
        to: "productshape:CAP-RESERVATIONS",
        relation: "product-ref",
        authored: true,
        source: "docs/architecture/01-introduction/external.md",
      });
      expect(graph.edges).not.toContainEqual(
        expect.objectContaining({ relation: "product-ref", authored: false }),
      );
      expect(graph.nodes.map((node) => node.id)).toContain(
        "arcshape:CAP-RESERVATIONS",
      );
      expect(graph.nodes.map((node) => node.id)).not.toContain(
        "productshape:CAP-RESERVATIONS",
      );

      let output = "";
      let errors = "";
      const query = await runArchitectureQuery(
        ["context", "--id", "CTX-product", "--format", "json"],
        {
          root,
          stdout: { write: (value) => (output += value) },
          stderr: { write: (value) => (errors += value) },
        },
      );
      expect(query.exitCode, errors).toBe(0);
      const context = JSON.parse(output);
      expect(context.edges).toContainEqual(
        expect.objectContaining({
          relation: "product-ref",
          from: "arcshape:CTX-product",
          to: "productshape:CAP-RESERVATIONS",
        }),
      );
      expect(context.provider.unresolved).toContainEqual({
        id: "productshape:CAP-RESERVATIONS",
        state: "provider-unavailable",
      });

      const publication = createArchitecturePublication({
        graph,
        citationReport: null,
      });
      expect(publication.manifest.edges).toContainEqual(
        expect.objectContaining({
          relation: "product-ref",
          from: "arcshape:CTX-product",
          to: "productshape:CAP-RESERVATIONS",
        }),
      );
      expect(publication.manifest.externalReferences).toEqual({
        count: 1,
        items: [
          {
            id: "productshape:CAP-RESERVATIONS",
            provider: "productshape",
            targetId: "CAP-RESERVATIONS",
            state: "not-requested",
            causeCount: 1,
            causes: [
              {
                relation: "product-ref",
                source: "docs/architecture/01-introduction/external.md",
                field: "product-ref",
                line: expect.any(Number),
              },
            ],
            omittedCauses: 0,
          },
        ],
        omitted: 0,
      });
      expect(publication.manifest.nodes.map((node) => node.id)).not.toContain(
        "productshape:CAP-RESERVATIONS",
      );

      await runArchitectureIndex([], { root });
      const cachePath = join(root, ".arcshape/cache/index-v2.json");
      const cache = JSON.parse(await readFile(cachePath, "utf8"));
      cache.graph.compilerVersion = "a03-1";
      cache.graphDigest = `sha256:${createHash("sha256")
        .update(JSON.stringify(cache.graph))
        .digest("hex")}`;
      await writeFile(cachePath, `${JSON.stringify(cache, null, 2)}\n`);
      const rebuilt = await loadFreshArchitectureGraph(root);
      expect(rebuilt.source).toBe("memory");
      expect(rebuilt.graph.compilerVersion).toBe("a03-3");

      const malformedRoot = await project();
      try {
        await writeFile(
          join(malformedRoot, "docs/architecture/01-introduction/bad.md"),
          `---\n${yaml.dump({ ...external, id: "CTX-bad", "product-ref": { provider: "productshape" } })}---\n`,
        );
        const malformed = await compileArchitectureGraph(malformedRoot);
        expect(malformed.graph).toBeNull();
        expect(malformed.diagnostics.map(({ code }) => code)).toContain(
          "ARTIFACT_SCHEMA_INVALID",
        );
      } finally {
        await rm(malformedRoot, { recursive: true, force: true });
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it(
    "validates F-CORE overlays against full lifecycle history before presentation selection",
    async () => {
      const root = await project();
      const artifacts = fileURLToPath(
        new URL(
          "../packages/cli/src/templates/architecture/examples/f-core/artifacts/",
          import.meta.url,
        ),
      );
      try {
        await cp(artifacts, join(root, "docs/architecture/f-core/artifacts"), {
          recursive: true,
        });
        const base = await compileArchitectureGraph(root);
        expect(base.diagnostics).toEqual([]);
        expect(base.graph.nodes).toHaveLength(25);

        const interfacePath = join(
          root,
          "docs/architecture/f-core/artifacts/IF-RESERVE.md",
        );
        const original = await readFile(interfacePath);
        const identity = "arcshape:IF-RESERVE";
        const target = base.graph.nodes.find((node) => node.id === identity);
        const proposalPath = join(root, ".arcshape/proposals/IF-RESERVE.md");
        await mkdir(join(root, ".arcshape/proposals"), { recursive: true });
        await writeFile(
          proposalPath,
          original
            .toString("utf8")
            .replace("title: Reserve a resource", "title: Reviewed reservation")
            .replace("status: current", "status: proposed")
            .replace(
              "\n---\n",
              `\nreplaces:\n  id: ${identity}\n  hash: ${target.sourceDigest}\n---\n`,
            ),
        );

        const filtered = selectArchitectureLifecycle(base.graph, {
          statuses: ["current"],
        });
        expect(filtered.graph).toBeTruthy();
        for (const source of [base.graph, filtered.graph]) {
          const empty = await createProposalGraph(source, [], { root });
          expect(empty.diagnostics).toEqual([]);
          expect(empty.graph).toEqual(
            selectArchitectureLifecycle(base.graph).graph,
          );

          const proposal = await createProposalGraph(source, [proposalPath], {
            root,
            expectBase: [`${identity}=${target.sourceDigest}`],
          });
          expect(proposal.diagnostics).toEqual([]);
          expect(
            proposal.graph.nodes.find((node) => node.id === identity),
          ).toMatchObject({
            status: "proposed",
            title: "Reviewed reservation",
          });
          expect(proposal.graph.nodes).toContainEqual(
            expect.objectContaining({
              id: "arcshape:ADR-0001",
              status: "proposed",
            }),
          );
          expect(proposal.graph.nodes).toContainEqual(
            expect.objectContaining({
              id: "arcshape:ADR-0002",
              status: "current",
            }),
          );
          expect(proposal.graph.edges).toContainEqual(
            expect.objectContaining({
              from: "arcshape:ADR-0002",
              to: "arcshape:ADR-0000",
              relation: "supersedes",
              field: "supersedes",
              authored: true,
            }),
          );
          expect(
            base.graph.nodes.find((node) => node.id === identity).title,
          ).toBe("Reserve a resource");
        }

        const superseded = base.graph.nodes.find(
          (node) => node.id === "arcshape:ADR-0000",
        );
        const removedTarget = await createProposalGraph(base.graph, [], {
          root,
          removals: [superseded.id],
          expectBase: [`${superseded.id}=${superseded.sourceDigest}`],
        });
        expect(removedTarget.graph).toBeNull();
        expect(removedTarget.diagnostics).toContainEqual(
          expect.objectContaining({
            code: "RELATIONSHIP_TARGET_MISSING",
            file: "docs/architecture/f-core/artifacts/ADR-0002.md",
            field: "supersedes",
          }),
        );

        const stale = await createProposalGraph(base.graph, [proposalPath], {
          root,
          expectBase: [`${identity}=sha256-v1:${"0".repeat(64)}`],
        });
        expect(stale.graph).toBeNull();
        expect(stale.diagnostics.map(({ code }) => code)).toContain(
          "PROPOSAL_BASE_STALE",
        );
        expect(await readFile(interfacePath)).toEqual(original);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    process.platform === "win32" ? 20_000 : 5_000,
  );
});
