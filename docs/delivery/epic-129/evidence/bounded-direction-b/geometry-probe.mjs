import { mkdtemp, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
const base = resolve(process.cwd(), "packages/cli/src");
const load = (p) => import(pathToFileURL(base + "/" + p));
const { compileArchitectureGraph } = await load(
  "architecture-artifacts/graph.mjs",
);
const { projectUmlComponentView } = await load("arc42-site/uml-projection.mjs");
const { componentNotation } = await load(
  "arc42-site/uml-component-notation.mjs",
);
const { measureSvgLabels } = await load("arc42-site/svg-text-metrics.mjs");
const { layoutComponentView, DEFAULT_LAYOUT_OPTIONS } = await load(
  "arc42-site/elk-layout.mjs",
);
const { renderUmlSvg } = await load("arc42-site/uml-svg.mjs");
const out = await mkdtemp(
  resolve(process.argv[2] || resolve(tmpdir(), "arcshape-bounded-geometry-")),
);
console.log("Output directory:", out);
for (const root of ["examples/online-store", "."]) {
  const { graph, diagnostics } = await compileArchitectureGraph(root);
  if (diagnostics.length) throw Error(JSON.stringify(diagnostics));
  for (const view of graph.nodes.filter(
    (n) => n.metadata?.notation?.language === "uml",
  )) {
    const p = projectUmlComponentView(view, graph),
      usages = p.connectors.filter((e) => e.kind === "usage");
    const metrics = await measureSvgLabels([
      ...p.elements.map((e) => e.title),
      ...usages.map((e) => p.entities[e.id].title),
    ]);
    const n = componentNotation(
      p,
      metrics.slice(0, p.elements.length),
      metrics.slice(p.elements.length),
    );
    for (const direction of ["RIGHT", "DOWN"]) {
      const geometry = await layoutComponentView(n, {
        ...DEFAULT_LAYOUT_OPTIONS,
        "elk.direction": direction,
      });
      const name = view.id.split(":")[1] + "-" + direction;
      await writeFile(
        out + "/" + name + ".json",
        JSON.stringify(
          { elements: n.elements, connectors: n.connectors, geometry },
          null,
          2,
        ),
        { flag: "wx" },
      );
      await writeFile(
        out + "/" + name + ".svg",
        renderUmlSvg(n, geometry, { interactive: false }),
        { flag: "wx" },
      );
      console.log(name, geometry.width, geometry.height);
    }
  }
}
