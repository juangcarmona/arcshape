import { Marked } from "marked";
import { nativeReferences, tokenOffsets } from "./native-references.mjs";

export async function prepareDiagrams(
  document,
  docsDir,
  deepDiveMode,
  { validate = true } = {},
) {
  let body = document.body.replace(/\r\n?/g, "\n");
  const authoredOrigins = [];
  let markerName = "arcshape-reader-origin";
  while (body.includes(`<!-- ${markerName}:`)) markerName += "-";
  function markedFence(source, origin) {
    const index = authoredOrigins.push(origin) - 1;
    return `\n\n<!-- ${markerName}:${index} -->\n\n\`\`\`archify\n${source.trimEnd()}\n\`\`\`\n\n`;
  }
  const references = await nativeReferences(body, {
    docsDir,
    document: document.file,
    validate,
  });
  for (const reference of [...references].reverse())
    body =
      body.slice(0, reference.start) +
      markedFence(reference.source, { reference }) +
      body.slice(reference.end);

  const marked = new Marked({ gfm: true });
  if (deepDiveMode !== "off") {
    const { convertMermaid } = await import("./mermaid-native.mjs");
    const tokens = marked.lexer(body);
    const offsets = tokenOffsets(tokens, body);
    const blocks = tokens.flatMap((token, index) =>
      token.type === "code" && String(token.lang).split(/\s/)[0] === "mermaid"
        ? [{ token, ...offsets[index] }]
        : [],
    );
    const edits = [];
    for (const [index, block] of blocks.entries()) {
      const location = `${document.file}: Mermaid diagram ${index + 1}`;
      const result = await convertMermaid(block.token.text, { location });
      if (result.status === "unsupported") {
        process.stderr.write(
          `${location}: retaining Mermaid (${result.reason})\n`,
        );
        continue;
      }
      edits.push({
        ...block,
        replacement: markedFence(result.source, { mermaid: block.token.text }),
      });
    }
    for (const edit of edits.reverse())
      body =
        body.slice(0, edit.start) + edit.replacement + body.slice(edit.end);
  }
  const prepared = marked.lexer(body);
  const origins = new Map();
  let ordinal = 0;
  let pending;
  for (const token of prepared) {
    const marker =
      token.type === "html" &&
      new RegExp(`^<!-- ${markerName}:(\\d+) -->\\s*$`).exec(token.raw);
    if (marker) {
      pending = authoredOrigins[Number(marker[1])];
      continue;
    }
    marked.walkTokens([token], (child) => {
      if (
        child.type === "code" &&
        String(child.lang).trim().toLowerCase() === "archify"
      ) {
        if (child === token && pending) origins.set(ordinal, pending);
        ordinal++;
      }
    });
    if (token.type !== "space") pending = undefined;
  }
  body = body.replace(new RegExp(`<!-- ${markerName}:\\d+ -->`, "g"), "");
  return { body, origins };
}
