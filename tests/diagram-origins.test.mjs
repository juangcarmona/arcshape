import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { prepareDiagrams } from "../packages/cli/src/arc42-site/prepare-diagrams.mjs";
import { extractNativeSources } from "../packages/cli/src/arc42-site/render.mjs";

const docsDir = resolve("docs/architecture");
const file = "05-building-block-view/README.md";
const pair =
  "![Containers](./diagrams/containers.png)\n<!-- arcshape-diagram-source: ./diagrams/containers.archify.json -->";
const json = await readFile(
  resolve(docsDir, "05-building-block-view/diagrams/containers.archify.json"),
  "utf8",
);

describe("diagram origin occurrences", () => {
  it("preserves reference definitions and locates the actual image after them", async () => {
    const definition = "[reference]: https://example.invalid\n\n";
    const prepared = await prepareDiagrams(
      { file, body: definition + pair + "\n" },
      docsDir,
      "off",
    );
    expect(prepared.body.startsWith(definition)).toBe(true);
    expect(extractNativeSources(prepared.body)).toHaveLength(1);
    expect([...prepared.origins.keys()]).toEqual([0]);
  });
  it("keeps bindings on the authored image occurrence despite identical inline and nested sources", async () => {
    const body = `<!-- arcshape-reader-origin:0 -->\n\n\`\`\`\`markdown\n${pair}\n\`\`\`\`\n\n> \`\`\`archify\n${json
      .split("\n")
      .map((line) => "> " + line)
      .join("\n")}\n> \`\`\`\n\n\`\`\`archify\n${json}\n\`\`\`\n\n${pair}\n`;
    const prepared = await prepareDiagrams({ file, body }, docsDir, "off");
    expect(extractNativeSources(prepared.body)).toHaveLength(3);
    expect([...prepared.origins.keys()]).toEqual([2]);
    expect(prepared.origins.get(2).reference.sourcePath).toBe(
      resolve(
        docsDir,
        "05-building-block-view/diagrams/containers.archify.json",
      ),
    );
    expect(prepared.body).toContain(pair);
  });
});
