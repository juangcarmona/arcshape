import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  rename,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const repository = resolve(process.argv[2] ?? process.cwd());
const { compileArchitectureGraph } = await import(
  pathToFileURL(
    join(repository, "packages/cli/src/architecture-artifacts/graph.mjs"),
  ).href
);
const source = join(
  repository,
  "packages/cli/src/templates/architecture/examples/f-core",
);
const sourceRevision = execFileSync(
  "git",
  ["-C", repository, "rev-parse", "HEAD"],
  { encoding: "utf8" },
).trim();
const manifest = JSON.parse(
  await readFile(join(source, "expected-relations.json"), "utf8"),
);
const root = await mkdtemp(join(tmpdir(), "arcshape-independent-fcore-"));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const canonicalEdge = (e) => [
  e.from,
  e.relation === "source"
    ? "source.element"
    : e.relation === "destination"
      ? "destination.element"
      : e.relation === "relationship"
        ? `steps[${e.index}].relationship`
        : e.relation,
  e.to,
];
const sort = (rows) => rows.map((x) => JSON.stringify(x)).sort();
const report = {
  sourceRevision,
  reviewedCoreRevision: "855fc7313745b2342f496fb2cb5dd782fb27708c",
  manifestSha256: sha(await readFile(join(source, "expected-relations.json"))),
  checks: [],
  limitations: [
    "Independent local Linux conformance probe, not full issue closure, platform or performance qualification.",
    "Derived-edge manifest supplies representative examples only.",
  ],
};
try {
  for (const path of [...manifest.artifactFiles].reverse()) {
    const dest = join(root, "docs/architecture/f-core", path.split("/").at(-1));
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, await readFile(join(source, path)));
  }
  const first = await compileArchitectureGraph(root);
  assert.deepEqual(first.diagnostics, []);
  assert(first.graph);
  assert.deepEqual(
    first.graph.nodes.map((n) => n.id).sort(),
    [...manifest.expectedIdentities].sort(),
  );
  assert.deepEqual(
    sort(first.graph.edges.filter((e) => e.authored).map(canonicalEdge)),
    sort(
      manifest.authoredEdges.map(([a, r, b]) => [
        `arcshape:${a}`,
        r,
        `arcshape:${b}`,
      ]),
    ),
  );
  assert.equal(
    first.graph.edges.filter((edge) => edge.authored).length,
    manifest.expectedAuthoredEdgeCount,
  );
  assert.equal(
    first.graph.edges.filter((edge) => !edge.authored).length,
    manifest.expectedDerivedEdgeCount,
  );
  assert.equal(
    sha(Buffer.from(JSON.stringify(first.graph))),
    manifest.expectedGraphSha256,
  );
  report.checks.push({
    name: "Canonical F-CORE identities and independently authored edge oracle",
    result: "passed",
    nodes: first.graph.nodes.length,
    authoredEdges: first.graph.edges.filter((e) => e.authored).length,
    derivedEdges: first.graph.edges.filter((e) => !e.authored).length,
  });
  for (const [a, r, b] of manifest.expectedDerivedEdgeExamples)
    assert(
      first.graph.edges.some(
        (e) =>
          !e.authored &&
          e.from === `arcshape:${a}` &&
          e.relation === r &&
          e.to === `arcshape:${b}`,
      ),
    );
  report.checks.push({
    name: "Representative documented inverse relationships",
    result: "passed",
    examples: manifest.expectedDerivedEdgeExamples.length,
  });
  const second = await compileArchitectureGraph(root);
  assert.equal(JSON.stringify(first.graph), JSON.stringify(second.graph));
  const before = JSON.stringify(first.graph);
  for (const path of manifest.artifactFiles) {
    const dest = join(root, "docs/architecture/f-core", path.split("/").at(-1));
    const bytes = await readFile(dest);
    await rm(dest);
    await writeFile(dest, bytes);
  }
  const recreated = await compileArchitectureGraph(root);
  assert.deepEqual(recreated.diagnostics, []);
  assert.equal(before, JSON.stringify(recreated.graph));
  report.checks.push({
    name: "Repeated compilation and opposite file creation order give byte-identical graph JSON",
    result: "passed",
    graphSha256: sha(Buffer.from(before)),
  });
  const original = join(root, "docs/architecture/f-core/IF-RESERVE.md"),
    moved = join(root, "docs/architecture/moved/contract.md");
  await mkdir(dirname(moved), { recursive: true });
  await rename(original, moved);
  const move = await compileArchitectureGraph(root);
  assert.deepEqual(move.diagnostics, []);
  const movedNode = move.graph.nodes.find(
    (n) => n.id === "arcshape:IF-RESERVE",
  );
  assert.equal(movedNode.source, "docs/architecture/moved/contract.md");
  assert.equal(
    movedNode.sourceDigest,
    first.graph.nodes.find((n) => n.id === movedNode.id).sourceDigest,
  );
  assert.deepEqual(
    sort(move.graph.edges.filter((e) => e.authored).map(canonicalEdge)),
    sort(first.graph.edges.filter((e) => e.authored).map(canonicalEdge)),
  );
  report.checks.push({
    name: "Moving unchanged interface preserves identity, content digest and authored topology",
    result: "passed",
  });
  await rm(moved);
  const missing = await compileArchitectureGraph(root);
  assert.equal(missing.graph, null);
  assert(missing.diagnostics.length > 0);
  assert(
    missing.diagnostics.some(
      (d) => JSON.stringify(d).includes("IF-RESERVE") && d.file && d.field,
    ),
  );
  report.checks.push({
    name: "Deleting moved interface fails with located referring source/field diagnostics",
    result: "passed",
    diagnostics: missing.diagnostics,
  });
} finally {
  await rm(root, { recursive: true, force: true });
}
console.log(JSON.stringify(report, null, 2));
