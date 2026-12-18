import { describe, expect, it } from "vitest";
import {
  mkdtemp,
  cp,
  mkdir,
  readFile,
  readlink,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  compileArchitectureGraphFromSources,
  createProposalGraph,
  loadFreshArchitectureGraph,
  readScopedSource,
  runArchitectureIndex,
} from "../packages/cli/src/architecture-artifacts/graph.mjs";
import { computeArchitectureDigestV1 } from "../packages/cli/src/architecture-artifacts/citations/digest-v1.mjs";
import {
  evaluateArchitectureCitationSources,
  verifyArchitectureCitations,
} from "../packages/cli/src/architecture-artifacts/citations/verify.mjs";

const block = (
  id,
  {
    body = `Body ${id}`,
    status = "current",
    frontmatter = "",
    title = id,
    summary = `Summary ${id}`,
  } = {},
) =>
  `---\nid: ${id}\ntype: context-definition\ntitle: ${title}\nsummary: ${summary}\narc42-section: "01"\nstatus: ${status}\ncategory: purpose\ndefinition: Definition ${id}\n${frontmatter}---\n${body}\n`;
const marker = (id, hash) => `<!-- arcshape:cite id="${id}" hash="${hash}" -->`;
const hash = (text) =>
  `sha256-v1:${createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("hex")}`;
const rawHash = (bytes) =>
  `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "arcshape-citation-verify-"));
  await mkdir(join(root, "docs/architecture/01-introduction"), {
    recursive: true,
  });
  await mkdir(join(root, "docs/proposals"), { recursive: true });
  return root;
}

async function writeTarget(root, id, text) {
  const path = join(root, `docs/architecture/01-introduction/${id}.md`);
  await writeFile(path, text);
  return path;
}

async function fileInventory(root, directory = "") {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((left, right) =>
    left.name.localeCompare(right.name),
  )) {
    const relative = directory ? `${directory}/${entry.name}` : entry.name;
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

describe("architecture citation verification", () => {
  it("evaluates the same citation state from provided source bytes", async () => {
    const root = await fixture();
    try {
      const target = block("IF-STATE");
      await writeTarget(root, "state", target);
      await writeFile(
        join(root, "docs/proposals/state.md"),
        marker("IF-STATE", hash(target)),
      );
      const loaded = await loadFreshArchitectureGraph(root, {
        statuses: ["current"],
      });
      expect(loaded.graph).toBeTruthy();
      const sourceBytes = new Map();
      for (const item of loaded.scope.inventory)
        sourceBytes.set(item.path, await readScopedSource(loaded.scope, item));
      const fromBytes = evaluateArchitectureCitationSources({
        graph: loaded.graph,
        scope: loaded.scope,
        sourceBytes,
        source: loaded.source,
      });
      const fromFilesystem = await verifyArchitectureCitations({ root });
      expect(fromBytes).toEqual(fromFilesystem);

      const consumerPath = "docs/proposals/state.md";
      const mismatch = new Map(sourceBytes);
      mismatch.set(consumerPath, Buffer.from("different selected state"));
      expect(
        evaluateArchitectureCitationSources({
          graph: loaded.graph,
          scope: loaded.scope,
          sourceBytes: mismatch,
          source: loaded.source,
        }),
      ).toMatchObject({
        exitCode: 1,
        diagnostics: [expect.objectContaining({ code: "SOURCE_CHANGED" })],
      });

      const targetPath = "docs/architecture/01-introduction/state.md";
      const changedTarget = Buffer.from(
        target.replace(
          "summary: Summary IF-STATE",
          "summary: Revised IF-STATE",
        ),
      );
      const changedBytes = new Map(sourceBytes);
      changedBytes.set(targetPath, changedTarget);
      const changedScope = {
        ...loaded.scope,
        inventory: loaded.scope.inventory.map((item) =>
          item.path === targetPath
            ? {
                ...item,
                bytes: changedTarget.length,
                digest: computeArchitectureDigestV1(changedTarget),
                rawDigest: rawHash(changedTarget),
              }
            : item,
        ),
      };
      const changedGraph = compileArchitectureGraphFromSources(
        changedScope,
        changedBytes,
      );
      expect(changedGraph.graph).toBeTruthy();
      expect(
        evaluateArchitectureCitationSources({
          graph: loaded.graph,
          scope: changedScope,
          sourceBytes: changedBytes,
        }),
      ).toMatchObject({
        exitCode: 1,
        diagnostics: [expect.objectContaining({ code: "SOURCE_CHANGED" })],
      });
      expect(
        evaluateArchitectureCitationSources({
          graph: changedGraph.graph,
          scope: changedScope,
          sourceBytes: changedBytes,
        }).citations[0],
      ).toMatchObject({ status: "stale", navigationStatus: "missing" });

      const removedScope = {
        ...loaded.scope,
        inventory: loaded.scope.inventory.filter(
          (item) => item.path !== targetPath,
        ),
      };
      const removedBytes = new Map(sourceBytes);
      removedBytes.delete(targetPath);
      const removedGraph = compileArchitectureGraphFromSources(
        removedScope,
        removedBytes,
      );
      expect(removedGraph.graph).toBeTruthy();
      expect(
        evaluateArchitectureCitationSources({
          graph: removedGraph.graph,
          scope: removedScope,
          sourceBytes: removedBytes,
        }).citations[0],
      ).toMatchObject({ status: "missing", navigationStatus: "missing" });

      const invalidTarget = Buffer.concat([
        Buffer.from(target),
        Buffer.from([0xff]),
      ]);
      const invalidBytes = new Map(sourceBytes);
      invalidBytes.set(targetPath, invalidTarget);
      const invalidScope = {
        ...loaded.scope,
        inventory: loaded.scope.inventory.map((item) =>
          item.path === targetPath
            ? {
                ...item,
                bytes: invalidTarget.length,
                digest: computeArchitectureDigestV1(invalidTarget),
                rawDigest: rawHash(invalidTarget),
              }
            : item,
        ),
      };
      const invalidGraph = compileArchitectureGraphFromSources(
        invalidScope,
        invalidBytes,
      );
      expect(invalidGraph.graph).toBeTruthy();
      expect(
        evaluateArchitectureCitationSources({
          graph: invalidGraph.graph,
          scope: invalidScope,
          sourceBytes: invalidBytes,
        }).citations[0],
      ).toMatchObject({ status: "unavailable" });

      const missing = new Map(sourceBytes);
      missing.delete(consumerPath);
      expect(
        evaluateArchitectureCitationSources({
          graph: loaded.graph,
          scope: loaded.scope,
          sourceBytes: missing,
          source: loaded.source,
        }),
      ).toMatchObject({
        exitCode: 1,
        diagnostics: [expect.objectContaining({ code: "SOURCE_CHANGED" })],
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("evaluates citations against guarded virtual proposal inventories", async () => {
    const root = await fixture();
    try {
      const target = block("IF-OVERLAY");
      await writeTarget(root, "overlay", target);
      const consumerPath = join(root, "docs/proposals/overlay.md");
      await writeFile(consumerPath, marker("IF-OVERLAY", hash(target)));
      const loaded = await loadFreshArchitectureGraph(root, {
        statuses: ["current"],
      });
      expect(loaded.graph).toBeTruthy();
      const currentBytes = new Map();
      for (const item of loaded.scope.inventory)
        currentBytes.set(item.path, await readScopedSource(loaded.scope, item));
      const current = evaluateArchitectureCitationSources({
        graph: loaded.graph,
        scope: loaded.scope,
        sourceBytes: currentBytes,
      });
      expect(current.citations[0]).toMatchObject({ status: "current" });

      const baseDigest = loaded.graph.nodes[0].sourceDigest;
      const replacement = `---\nid: IF-OVERLAY\ntype: context-definition\ntitle: Revised overlay\nsummary: Summary IF-OVERLAY\narc42-section: "01"\nstatus: proposed\ncategory: purpose\ndefinition: Definition IF-OVERLAY\nreplaces:\n  id: arcshape:IF-OVERLAY\n  hash: ${baseDigest}\n---\nReplacement body\n`;
      await mkdir(join(root, "private/proposals"), { recursive: true });
      const replacementPath = join(root, "private/proposals/replacement.md");
      await writeFile(replacementPath, replacement);
      const replaced = await createProposalGraph(
        loaded.graph,
        [replacementPath],
        { root, expectBase: [`arcshape:IF-OVERLAY=${baseDigest}`] },
      );
      expect(replaced.diagnostics).toEqual([]);
      expect(replaced.scope.inventory).toEqual(replaced.graph.inventory);
      expect(replaced.scope.inventory).toContainEqual(
        expect.objectContaining({
          path: "private/proposals/replacement.md",
          roles: ["architecture", "consumer"],
        }),
      );
      const replacementBytes = new Map(currentBytes);
      for (const [path, bytes] of replaced.sourceBytes)
        replacementBytes.set(path, bytes);
      const stale = evaluateArchitectureCitationSources({
        graph: replaced.graph,
        scope: replaced.scope,
        sourceBytes: replacementBytes,
      });
      expect(stale.citations[0]).toMatchObject({
        status: "stale",
        navigationStatus: "missing",
      });
      expect(replaced.sourceGuards).toContainEqual({
        path: "private/proposals/replacement.md",
        rawDigest: rawHash(Buffer.from(replacement)),
      });

      const removed = await createProposalGraph(loaded.graph, [], {
        root,
        removals: ["arcshape:IF-OVERLAY"],
        expectBase: [`arcshape:IF-OVERLAY=${baseDigest}`],
      });
      expect(removed.diagnostics).toEqual([]);
      const missing = evaluateArchitectureCitationSources({
        graph: removed.graph,
        scope: removed.scope,
        sourceBytes: currentBytes,
      });
      expect(missing.citations[0]).toMatchObject({
        status: "missing",
        navigationStatus: "missing",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves a leading UTF-8 BOM in source coordinates and raw spans", async () => {
    const root = await fixture();
    try {
      const target = block("IF-BOM");
      await writeTarget(root, "bom", target);
      const rawMarker = marker("IF-BOM", hash(target));
      await writeFile(
        join(root, "docs/proposals/bom.md"),
        `\uFEFF${rawMarker}`,
      );

      const result = await verifyArchitectureCitations({ root });
      expect(result.citations).toHaveLength(1);
      expect(result.citations[0]).toMatchObject({
        status: "current",
        startOffset: 1,
        endOffset: 1 + rawMarker.length,
        line: 1,
        column: 2,
        raw: rawMarker,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reports six pin outcomes with deterministic counts and authored lifecycle separately", async () => {
    const root = await fixture();
    try {
      const current = block("IF-CURRENT", { status: "proposed" });
      await writeTarget(root, "current", current);
      const staleText = block("IF-STALE", { body: "Changed prose" });
      await writeTarget(root, "stale", staleText);
      const consumer = [
        marker("IF-CURRENT", hash(current)),
        marker("IF-STALE", "sha256-v1:" + "a".repeat(64)),
        marker("IF-ABSENT", "sha256-v1:" + "b".repeat(64)),
        '<!-- arcshape:cite id="IF-BAD" hash="nope" -->',
        '<!-- arcshape:cite hash="sha512-v2:' +
          "c".repeat(64) +
          '" id="IF-UNSUPPORTED" -->',
      ].join("\n\n");
      await writeFile(join(root, "docs/proposals/mixed.md"), consumer);

      const result = await verifyArchitectureCitations({ root });
      expect(result.schema).toBe("arcshape/citations-v1");
      expect(result.coverage).toMatchObject({
        consumerCount: 3,
        citationCount: 5,
        empty: false,
      });
      expect(result.counts).toEqual({
        current: 1,
        stale: 1,
        missing: 1,
        malformed: 1,
        unsupported: 1,
        unavailable: 0,
      });
      expect(result.exitCode).toBe(1);
      expect(
        result.citations.map(({ targetId, status }) => [targetId, status]),
      ).toContainEqual(["arcshape:IF-CURRENT", "current"]);
      expect(
        result.citations.find(
          ({ targetId }) => targetId === "arcshape:IF-CURRENT",
        ),
      ).toMatchObject({
        targetLifecycle: "proposed",
        actualDigest: computeArchitectureDigestV1(Buffer.from(current)),
        navigationStatus: "missing",
      });
      expect(
        result.citations.find(
          ({ targetId }) => targetId === "arcshape:IF-ABSENT",
        ).diagnostics[0].code,
      ).toBe("TARGET_MISSING");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reuses the admitted F-CORE source with the owned F-CITATIONS consumer fixture", async () => {
    const root = await fixture();
    const fixtureRoot = new URL("./fixtures/f-citations/", import.meta.url);
    const fCoreRoot = new URL(
      "../packages/cli/src/templates/architecture/examples/f-core/",
      import.meta.url,
    );
    try {
      await cp(fCoreRoot, join(root, "docs/architecture"), { recursive: true });
      await cp(
        new URL("current.md", fixtureRoot),
        join(root, "docs/proposals/current.md"),
      );
      await cp(
        new URL("stale.md", fixtureRoot),
        join(root, "docs/proposals/stale.md"),
      );
      const before = await snapshotFiles(root);
      const result = await verifyArchitectureCitations({ root });
      expect(result.coverage.consumers).toContain("docs/proposals/current.md");
      expect(result.coverage.consumers).toContain("docs/proposals/stale.md");
      expect(result.citations).toEqual([
        expect.objectContaining({
          consumer: "docs/proposals/current.md",
          targetId: "arcshape:IF-RESERVE",
          status: "current",
          navigationStatus: "current",
          actualDigest:
            "sha256-v1:919b71141905dc6daf7b2cd45e4a2b9098da22020bc93397f77d3ee8f3b5347e",
        }),
        expect.objectContaining({
          consumer: "docs/proposals/stale.md",
          targetId: "arcshape:IF-RESERVE",
          status: "stale",
          navigationStatus: "stale",
        }),
      ]);
      expect(await snapshotFiles(root)).toEqual(before);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("associates only an actual same-block Markdown link, including CRLF output", async () => {
    const root = await fixture();
    try {
      const target = block("IF-NAVIGATION");
      await writeTarget(root, "navigation", target);
      const link =
        "[Navigation](<../architecture/01-introduction/navigation.md>)";
      for (const [name, newline] of [
        ["lf", "\n"],
        ["crlf", "\r\n"],
        ["cr", "\r"],
      ]) {
        await writeFile(
          join(root, `docs/proposals/navigation-${name}.md`),
          `${link}${newline}${marker("IF-NAVIGATION", hash(target))}`,
        );
      }
      await writeFile(
        join(root, "docs/proposals/navigation-blank-line.md"),
        `${link}\n \n${marker("IF-NAVIGATION", hash(target))}`,
      );
      await writeFile(
        join(root, "docs/proposals/navigation-code.md"),
        `    ${link}\n${marker("IF-NAVIGATION", hash(target))}`,
      );

      const result = await verifyArchitectureCitations({ root });
      for (const name of ["lf", "crlf", "cr"]) {
        expect(
          result.citations.find(
            ({ consumer }) =>
              consumer === `docs/proposals/navigation-${name}.md`,
          ),
        ).toMatchObject({ status: "current", navigationStatus: "current" });
      }
      for (const name of ["blank-line", "code"]) {
        expect(
          result.citations.find(
            ({ consumer }) =>
              consumer === `docs/proposals/navigation-${name}.md`,
          ),
        ).toMatchObject({ status: "current", navigationStatus: "missing" });
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("requires the candidate link to render as an anchor in the full consumer", async () => {
    const root = await fixture();
    try {
      const target = block("IF-RAW-HTML-NAVIGATION");
      await writeTarget(root, "raw-html-navigation", target);
      const link =
        "[Navigation](<../architecture/01-introduction/raw-html-navigation.md>)";
      const rawMarker = marker("IF-RAW-HTML-NAVIGATION", hash(target));
      await writeFile(
        join(root, "docs/proposals/raw-html-navigation.md"),
        `${link}\n\nARCSHAPE-NAVIGATION-CANDIDATE-\uE000\n\n<div>\n${link}\n${rawMarker}\n</div>`,
      );

      const result = await verifyArchitectureCitations({ root });
      expect(result.citations).toHaveLength(1);
      expect(result.citations[0]).toMatchObject({
        status: "current",
        navigationStatus: "missing",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("counts stale pins after CRLF paragraph whitespace instead of returning empty coverage", async () => {
    const root = await fixture();
    try {
      const target = block("IF-CRLF-STALE");
      await writeTarget(root, "crlf-stale", target);
      const consumer = join(root, "docs/proposals/crlf-stale.md");
      await writeFile(
        consumer,
        `intro\r\n\r\n${marker("IF-CRLF-STALE", `sha256-v1:${"b".repeat(64)}`)}`,
      );

      const result = await verifyArchitectureCitations({
        root,
        consumers: ["docs/proposals/crlf-stale.md"],
      });
      expect(result.coverage).toMatchObject({
        consumerCount: 1,
        citationCount: 1,
        empty: false,
      });
      expect(result.counts).toMatchObject({ stale: 1 });
      expect(result.exitCode).toBe(1);
      expect(result.citations[0]).toMatchObject({
        status: "stale",
        startOffset: 9,
        line: 3,
        column: 1,
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("resolves moved stable identity while reporting independently stale pins and navigation", async () => {
    const root = await fixture();
    try {
      const old = block("IF-MOVED", { body: "Old reviewed prose" });
      const current = block("IF-MOVED", { body: "New reviewed prose" });
      await writeTarget(root, "moved", current);
      await writeFile(
        join(root, "docs/proposals/one.md"),
        `[Old name](<../architecture/01-introduction/old-location.md>)\n${marker("IF-MOVED", hash(old))}`,
      );
      await writeFile(
        join(root, "docs/proposals/two.md"),
        `[Moved](<../architecture/01-introduction/moved.md>)\n${marker("IF-MOVED", hash(current))}`,
      );
      const result = await verifyArchitectureCitations({ root });
      const [first, second] = result.citations;
      expect(first).toMatchObject({
        status: "stale",
        targetPath: "docs/architecture/01-introduction/moved.md",
        navigationStatus: "stale",
        expectedDigest: hash(old),
        actualDigest: hash(current),
      });
      expect(second).toMatchObject({
        status: "current",
        targetPath: "docs/architecture/01-introduction/moved.md",
        navigationStatus: "current",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("reports metadata-only drift independently from prose drift", async () => {
    const root = await fixture();
    try {
      const authored = block("IF-METADATA", { summary: "Summary before" });
      const edited = block("IF-METADATA", { summary: "Summary after" });
      await writeTarget(root, "metadata", edited);
      await writeFile(
        join(root, "docs/proposals/metadata.md"),
        marker("IF-METADATA", hash(authored)),
      );

      const result = await verifyArchitectureCitations({
        root,
        consumers: ["docs/proposals/metadata.md"],
      });

      expect(result.citations[0]).toMatchObject({
        status: "stale",
        expectedDigest: hash(authored),
        actualDigest: hash(edited),
      });
      expect(result.citations[0].diagnostics.map(({ code }) => code)).toContain(
        "PIN_STALE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps a consumer stale after only an embedded native marker changes", async () => {
    const root = await fixture();
    try {
      const dependencyOld = block("IF-DEPENDENCY", {
        body: "Old dependency bytes",
      });
      const dependencyCurrent = block("IF-DEPENDENCY", {
        body: "Current dependency bytes",
      });
      const artifactOld = block("IF-MARKED", {
        body: `Marker-bearing artifact\n${marker("IF-DEPENDENCY", hash(dependencyOld))}`,
      });
      const artifactCurrent = block("IF-MARKED", {
        body: `Marker-bearing artifact\n${marker("IF-DEPENDENCY", hash(dependencyCurrent))}`,
      });
      await writeTarget(root, "dependency", dependencyCurrent);
      await writeTarget(root, "marked", artifactCurrent);
      await writeFile(
        join(root, "docs/proposals/marker-edit.md"),
        marker("IF-MARKED", hash(artifactOld)),
      );

      const result = await verifyArchitectureCitations({
        root,
        consumers: ["docs/proposals/marker-edit.md"],
      });

      expect(result.citations[0]).toMatchObject({
        status: "stale",
        expectedDigest: hash(artifactOld),
        actualDigest: hash(artifactCurrent),
      });
      expect(result.citations[0].diagnostics.map(({ code }) => code)).toContain(
        "PIN_STALE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("marks self and mutual citation cycles malformed without treating graph relationships as pin cycles", async () => {
    const root = await fixture();
    try {
      const self = block("IF-SELF", {
        body: `Self\n${marker("IF-SELF", "sha256-v1:" + "1".repeat(64))}`,
      });
      const left = block("IF-LEFT", {
        body: `Left\n${marker("IF-RIGHT", "sha256-v1:" + "2".repeat(64))}`,
      });
      const right = block("IF-RIGHT", {
        body: `Right\n${marker("IF-LEFT", "sha256-v1:" + "3".repeat(64))}`,
      });
      const leaf = block("IF-LEAF");
      const acyclic = block("IF-ACYCLIC", {
        body: `Acyclic dependency\n${marker("IF-LEAF", hash(leaf))}`,
      });
      await writeTarget(root, "self", self);
      await writeTarget(root, "left", left);
      await writeTarget(root, "right", right);
      await writeTarget(root, "leaf", leaf);
      await writeTarget(root, "acyclic", acyclic);
      await writeTarget(
        root,
        "owner",
        `---\nid: BLK-OWNER\ntype: building-block\ntitle: Owner\nsummary: Owner\narc42-section: "01"\nstatus: current\nresponsibility: Owns an interface.\n---\nOwner body\n`,
      );
      await writeTarget(
        root,
        "interface",
        `---\nid: IF-OWNER\ntype: interface\ntitle: Owned interface\nsummary: Interface\narc42-section: "01"\nstatus: current\nowner: BLK-OWNER\ninterface-contract: Stable test contract.\n---\nInterface body\n`,
      );
      await writeFile(
        join(root, "docs/proposals/runtime.md"),
        marker("IF-SELF", hash(self)),
      );

      const result = await verifyArchitectureCitations({ root });
      const cyclePins = result.citations.filter((item) =>
        item.diagnostics.some(({ code }) => code === "PIN_CYCLE"),
      );
      expect(
        [...new Set(cyclePins.map(({ targetId }) => targetId))].sort(),
      ).toEqual(["arcshape:IF-LEFT", "arcshape:IF-RIGHT", "arcshape:IF-SELF"]);
      expect(cyclePins.every(({ status }) => status === "malformed")).toBe(
        true,
      );
      expect(
        result.citations.find(
          ({ targetId }) => targetId === "arcshape:IF-LEAF",
        ),
      ).toMatchObject({
        status: "current",
        diagnostics: [],
      });
      expect(
        result.citations.find(
          ({ consumer }) => consumer === "docs/proposals/runtime.md",
        ),
      ).toMatchObject({
        targetId: "arcshape:IF-SELF",
        status: "malformed",
        diagnostics: [expect.objectContaining({ code: "PIN_CYCLE" })],
      });
      const graph = await loadFreshArchitectureGraph(root, {
        statuses: ["draft", "proposed", "current", "superseded", "retired"],
      });
      expect(graph.graph.edges).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            from: "arcshape:IF-OWNER",
            to: "arcshape:BLK-OWNER",
            relation: "owner",
            authored: true,
          }),
          expect.objectContaining({
            from: "arcshape:BLK-OWNER",
            to: "arcshape:IF-OWNER",
            relation: "interfaces",
            authored: false,
          }),
        ]),
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects invalid UTF-8 targets even when their byte pin matches", async () => {
    const root = await fixture();
    try {
      const head = Buffer.from(
        `---\nid: IF-INVALID-UTF8\ntype: context-definition\ntitle: Invalid\nsummary: Invalid\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Invalid\n---\nBody `,
      );
      const target = Buffer.concat([head, Buffer.from([0xff, 0x0a])]);
      await writeFile(
        join(root, "docs/architecture/01-introduction/invalid.md"),
        target,
      );
      await writeFile(
        join(root, "docs/proposals/invalid.md"),
        marker("IF-INVALID-UTF8", computeArchitectureDigestV1(target)),
      );
      const before = await fileInventory(root);
      const result = await verifyArchitectureCitations({ root });
      expect(result.citations[0]).toMatchObject({
        status: "unavailable",
        expectedDigest: computeArchitectureDigestV1(target),
        actualDigest: null,
      });
      expect(result.citations[0].diagnostics.map(({ code }) => code)).toContain(
        "TARGET_ENCODING_INVALID",
      );
      expect(result.exitCode).toBe(1);
      expect(await fileInventory(root)).toEqual(before);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("matches independent whole-file pins across BOM, line-ending and byte-preserving text variants", async () => {
    const root = await fixture();
    try {
      const base = `---\nid: IF-BYTES\ntype: context-definition\ntitle: Bytes\nsummary: Bytes\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Bytes\n---\n`;
      const variants = [
        Buffer.from(`${base}NFC: café  \n`),
        Buffer.from(`${base}NFD: cafe\u0301\n`),
        Buffer.concat([
          Buffer.from([0xef, 0xbb, 0xbf]),
          Buffer.from(`${base}BOM\r\n`),
        ]),
        Buffer.from(`${base}CRLF\r\ntrailing spaces  \r\n`),
        Buffer.from(`${base}lone CR\rnext line\r`),
      ];
      const independentlyDigest = (bytes) =>
        `sha256-v1:${createHash("sha256")
          .update(
            Buffer.from(bytes.toString("utf8").replace(/\r\n?/g, "\n"), "utf8"),
          )
          .digest("hex")}`;
      const markers = [];
      const authoredVariants = [];
      for (let index = 0; index < variants.length; index += 1) {
        const bytes = variants[index];
        const id = `IF-BYTES-${index}`;
        const authored = bytes.toString("utf8").replace("IF-BYTES", id);
        const authoredBytes = Buffer.from(authored);
        authoredVariants.push(authoredBytes);
        await writeFile(
          join(root, `docs/architecture/01-introduction/bytes-${index}.md`),
          authoredBytes,
        );
        markers.push(marker(id, independentlyDigest(authoredBytes)));
      }
      await writeFile(
        join(root, "docs/proposals/bytes.md"),
        markers.join("\n\n"),
      );

      const result = await verifyArchitectureCitations({
        root,
        consumers: ["docs/proposals/bytes.md"],
      });
      expect(result.citations).toHaveLength(variants.length);
      expect(result.citations.map(({ status }) => status)).toEqual(
        Array(variants.length).fill("current"),
      );
      expect(result.citations.map(({ actualDigest }) => actualDigest)).toEqual(
        authoredVariants.map(independentlyDigest),
      );
      expect(result.exitCode).toBe(0);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("scans configured ignored and untracked non-Git consumers without writing caches", async () => {
    const root = await fixture();
    try {
      const target = block("IF-SCOPED");
      await writeTarget(root, "scoped", target);
      await mkdir(join(root, "notes"), { recursive: true });
      await mkdir(join(root, ".arcshape"), { recursive: true });
      await writeFile(
        join(root, ".arcshape/config.yaml"),
        "schema: arcshape/v1\narchitecture-roots: [docs/architecture]\nconsumer-roots: [notes]\n",
      );
      await writeFile(join(root, ".gitignore"), "notes/ignored.md\n");
      await writeFile(
        join(root, "notes/ignored.md"),
        marker("IF-SCOPED", hash(target)),
      );
      const before = await snapshotFiles(root);
      const result = await verifyArchitectureCitations({ root });
      const after = await snapshotFiles(root);
      expect(result.coverage).toMatchObject({
        consumers: ["notes/ignored.md"],
        consumerCount: 1,
        citationCount: 1,
      });
      expect(result.citations[0].status).toBe("current");
      expect(after).toEqual(before);
      expect(await readdir(join(root, ".arcshape"))).toEqual(["config.yaml"]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rebuilds absent or stale graph cache in memory and rejects explicit missing consumers", async () => {
    const root = await fixture();
    try {
      const target = block("IF-CACHE", { body: "First body" });
      const path = await writeTarget(root, "cache", target);
      const consumerPath = join(root, "docs/proposals/cache.md");
      await writeFile(consumerPath, marker("IF-CACHE", hash(target)));
      const absent = await verifyArchitectureCitations({ root });
      expect(absent.source).toBe("memory");
      expect(absent.citations[0].status).toBe("current");
      expect(await readdir(join(root, ".arcshape")).catch(() => [])).toEqual(
        [],
      );

      await runArchitectureIndex([], { root });
      await writeFile(path, block("IF-CACHE", { body: "Changed body" }));
      await writeFile(
        consumerPath,
        marker("IF-CACHE", hash(block("IF-CACHE", { body: "Changed body" }))),
      );
      const staleCache = await verifyArchitectureCitations({ root });
      expect(staleCache.source).toBe("memory");
      expect(staleCache.citations[0].status).toBe("current");

      const missing = await verifyArchitectureCitations({
        root,
        consumers: ["docs/proposals/not-present.md"],
      });
      expect(missing.exitCode).toBe(1);
      expect(missing.diagnostics[0].code).toBe(
        "CONSUMER_MISSING_OR_OUT_OF_SCOPE",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

async function snapshotFiles(root) {
  const files = [];
  async function visit(path) {
    for (const entry of (await readdir(path, { withFileTypes: true })).sort(
      (a, b) => a.name.localeCompare(b.name, "en"),
    )) {
      const absolute = join(path, entry.name);
      const relative = absolute.slice(root.length + 1);
      if (entry.isDirectory()) {
        files.push(["directory", relative]);
        await visit(absolute);
      } else if (entry.isFile())
        files.push(["file", relative, await readFile(absolute)]);
      else if (entry.isSymbolicLink())
        files.push(["symlink", relative, await readlink(absolute)]);
    }
  }
  await visit(root);
  return files;
}
