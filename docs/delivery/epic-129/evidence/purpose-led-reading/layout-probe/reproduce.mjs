// Disposable layout experiment; neither adapter is used by ArcShape.
import {
  readFile,
  writeFile,
  mkdtemp,
  copyFile,
  symlink,
} from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
const repo = process.cwd();
const output = await mkdtemp(
  resolve(process.argv[2] || resolve(tmpdir(), "arcshape-layout-proof-")),
);
console.log("Output directory:", output);
try {
  await symlink(
    resolve(repo, "node_modules"),
    resolve(output, "node_modules"),
    "dir",
  );
} catch (error) {
  if (error.code !== "EEXIST") throw error;
}
const load = (file) =>
  import(pathToFileURL(resolve(repo, "packages/cli/src", file)).href);
const { compileArchitectureGraph } = await load(
  "architecture-artifacts/graph.mjs",
);
const { projectUmlComponentView } = await load("arc42-site/uml-projection.mjs");
const { componentNotation } = await load(
  "arc42-site/uml-component-notation.mjs",
);
const { measureSvgLabels } = await load("arc42-site/svg-text-metrics.mjs");
const { layoutComponentView: baseline, DEFAULT_LAYOUT_OPTIONS } = await load(
  "arc42-site/elk-layout.mjs",
);
const { renderUmlSvg } = await load("arc42-site/uml-svg.mjs");
const here = dirname(fileURLToPath(import.meta.url));
for (const name of ["grouped", "compound"]) {
  const target = resolve(output, "elk-" + name + ".mjs");
  await copyFile(
    resolve(repo, "packages/cli/src/arc42-site/elk-layout.mjs"),
    target,
  );
  const result = spawnSync("patch", [target], {
    input: await readFile(resolve(here, name + ".patch")),
    encoding: "utf8",
  });
  if (result.status !== 0)
    throw Error(
      "Experiment patch no longer matches the baseline: " +
        name +
        " " +
        result.stderr,
    );
}
const { layoutComponentView: grouped } = await import(
  pathToFileURL(resolve(output, "elk-grouped.mjs")).href
);
const { layoutComponentView: compound } = await import(
  pathToFileURL(resolve(output, "elk-compound.mjs")).href
);
const { graph, diagnostics } = await compileArchitectureGraph(
  resolve(repo, "examples/online-store"),
);
if (diagnostics.length) throw Error(JSON.stringify(diagnostics));
const cases = [
  ["full", "VIEW-SHOP-COMPONENTS", null, null],
  [
    "checkout",
    "VIEW-SHOP-COMPONENTS",
    ["BLK-WEB", "BLK-CATALOG", "BLK-ORDERS", "IF-CATALOG", "IF-ORDERS"],
    ["CONN-WEB-CATALOG", "CONN-WEB-ORDERS", "CONN-ORDERS-CATALOG"],
  ],
  [
    "events",
    "VIEW-SHOP-COMPONENTS",
    ["BLK-ORDERS", "BLK-NOTIFICATIONS", "BLK-BUS", "IF-PUBLISH", "IF-CONSUME"],
    ["CONN-ORDERS-PUBLISH", "CONN-NOTIFICATIONS-CONSUME"],
  ],
];
for (const [name, id, ids, edges] of cases) {
  const p = projectUmlComponentView(
    graph.nodes.find((n) => n.id === "arcshape:" + id),
    graph,
  );
  if (ids) {
    const allowed = new Set(ids.map((x) => "arcshape:" + x));
    p.elements = p.elements.filter((e) => allowed.has(e.id));
    p.connectors = p.connectors.filter(
      (e) =>
        allowed.has(e.from) &&
        allowed.has(e.to) &&
        (e.kind === "provided-interface" || edges.includes(e.id.split(":")[1])),
    );
  }
  const n = componentNotation(
    p,
    await measureSvgLabels(p.elements.map((e) => e.title)),
  );
  for (const direction of ["RIGHT", "DOWN"])
    for (const [method, layout] of [
      ["baseline", baseline],
      ["grouped", grouped],
      ["compound", compound],
    ]) {
      try {
        const geometry = await layout(n, {
          ...DEFAULT_LAYOUT_OPTIONS,
          "elk.direction": direction,
        });
        let overlaps = [];
        for (let i = 0; i < geometry.edges.length; i++)
          for (let j = i + 1; j < geometry.edges.length; j++) {
            const a = geometry.edges[i],
              b = geometry.edges[j];
            for (let k = 1; k < a.points.length; k++)
              for (let l = 1; l < b.points.length; l++) {
                const [p, q] = [a.points[k - 1], a.points[k]],
                  [r, s] = [b.points[l - 1], b.points[l]];
                for (const axis of ["x", "y"]) {
                  const other = axis === "x" ? "y" : "x";
                  if (
                    p[axis] === q[axis] &&
                    r[axis] === s[axis] &&
                    p[axis] === r[axis]
                  ) {
                    const len =
                      Math.min(
                        Math.max(p[other], q[other]),
                        Math.max(r[other], s[other]),
                      ) -
                      Math.max(
                        Math.min(p[other], q[other]),
                        Math.min(r[other], s[other]),
                      );
                    if (len > 0.01) overlaps.push([a.id, b.id, len]);
                  }
                }
              }
          }
        const stem = name + "-" + direction + "-" + method;
        await writeFile(
          resolve(output, stem + ".svg"),
          renderUmlSvg(n, geometry, { interactive: false }),
          { flag: "wx" },
        );
        await writeFile(
          resolve(output, stem + ".json"),
          JSON.stringify(
            {
              geometry,
              overlaps,
              elements: n.elements,
              connectors: n.connectors,
            },
            null,
            2,
          ),
          { flag: "wx" },
        );
        console.log(
          stem,
          geometry.width,
          geometry.height,
          "overlaps",
          overlaps.length,
        );
      } catch (e) {
        console.log(name, direction, method, "ERROR", e.message);
      }
    }
}
