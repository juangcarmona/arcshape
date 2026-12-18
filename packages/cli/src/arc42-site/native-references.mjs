import { readFile, realpath, stat, lstat } from "node:fs/promises";
import {
  resolve,
  dirname,
  relative,
  sep,
  extname,
  join,
  isAbsolute,
} from "node:path";
import { Marked } from "marked";

const comment = /^<!--\s*arcshape-diagram-source:\s*([^<>\r\n]+?)\s*-->\s*$/;
const inside = (root, path) => {
  const rel = relative(root, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};

async function localPath(root, document, href, extension, missing = false) {
  if (
    !href ||
    /[:\\?#%\x00-\x1f]/.test(href) ||
    href.startsWith("/") ||
    extname(href) !== extension
  )
    throw new Error(`${document}: expected a local ${extension} path: ${href}`);
  const candidate = resolve(root, dirname(document), href);
  if (!inside(root, candidate))
    throw new Error(`${document}: path escapes documentation root: ${href}`);
  // Validate the real parent before reading a target or writing a new preview.
  const parent = await realpath(dirname(candidate));
  if (!inside(root, parent))
    throw new Error(`${document}: symlink escapes documentation root: ${href}`);
  try {
    if ((await lstat(candidate)).isSymbolicLink())
      throw new Error(
        `${document}: diagram references must not be symlinks: ${href}`,
      );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  let actual;
  try {
    actual = await realpath(candidate);
  } catch (error) {
    if (!missing || error.code !== "ENOENT") throw error;
    actual = join(parent, candidate.slice(dirname(candidate).length + 1));
  }
  if (!inside(root, actual))
    throw new Error(`${document}: symlink escapes documentation root: ${href}`);
  try {
    const info = await stat(actual);
    if (
      !info.isFile() ||
      info.size > (extension === ".json" ? 256 * 1024 : 16 * 1024 * 1024)
    )
      throw new Error(
        `${document}: diagram reference must name a bounded regular file: ${href}`,
      );
  } catch (error) {
    if (!missing || error.code !== "ENOENT") throw error;
  }
  return actual;
}

// Marked omits link definitions from its token list. Locate tokens in the
// original text so edits retain those definitions and other skipped text.
export function tokenOffsets(tokens, body) {
  let cursor = 0;
  return tokens.map((token) => {
    const start = body.indexOf(token.raw, cursor);
    if (start < 0) throw new Error("Cannot locate Markdown token in source.");
    cursor = start + token.raw.length;
    return { start, end: cursor };
  });
}

export async function nativeReferences(
  body,
  { docsDir, document, validate = true },
) {
  const root = await realpath(docsDir);
  const marked = new Marked({ gfm: true });
  const normalized = body.replace(/\r\n?/g, "\n");
  const tokens = marked.lexer(normalized);
  const offsets = tokenOffsets(tokens, normalized);
  const references = [];
  let markers = 0;
  marked.walkTokens(tokens, (token) => {
    if (
      token.type === "html" &&
      token.text.includes("arcshape-diagram-source:")
    )
      markers++;
  });
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (
      token.type !== "html" ||
      !token.text.includes("arcshape-diagram-source:")
    )
      continue;
    const match = comment.exec(token.text);
    let previous = i - 1;
    while (previous >= 0 && tokens[previous].type === "space") previous--;
    const paragraph = tokens[previous];
    const image =
      paragraph?.type === "paragraph" &&
      paragraph.tokens?.length === 1 &&
      paragraph.tokens[0];
    if (!match || image?.type !== "image" || !image.text?.trim())
      throw new Error(
        `${document}: native source comment must immediately follow one titled PNG or SVG image`,
      );
    const imageExtension = extname(image.href);
    if (![".svg", ".png"].includes(imageExtension))
      throw new Error(
        `${document}: expected a local .svg or .png path: ${image.href}`,
      );
    const stem = image.href.slice(0, -4);
    const sourcePath = await localPath(
      root,
      document,
      match[1].trim(),
      ".json",
    );
    const previewPath = await localPath(
      root,
      document,
      stem + ".svg",
      ".svg",
      true,
    );
    const pngPath = await localPath(
      root,
      document,
      stem + ".png",
      ".png",
      true,
    );
    const companionPath = await localPath(
      root,
      document,
      image.href.slice(0, -4) + ".md",
      ".md",
      true,
    );
    if (
      references.some(
        (r) => r.previewPath === previewPath || r.sourcePath === sourcePath,
      )
    )
      throw new Error(
        `${document}: ambiguous native source/preview association`,
      );
    const source = await readFile(sourcePath, "utf8");
    if (validate) {
      const { parseNativeDiagram } = await import("./native-diagrams.mjs");
      parseNativeDiagram(source, { location: `${document}: ${match[1]}` });
    }
    references.push({
      source,
      sourcePath,
      previewPath,
      pngPath,
      pngSelected: imageExtension === ".png",
      companionPath,
      title: image.text,
      start: offsets[previous].start,
      end: offsets[i].end,
      raw: tokens
        .slice(previous, i + 1)
        .map((t) => t.raw)
        .join(""),
    });
  }
  if (references.length !== markers)
    throw new Error(
      `${document}: native preview references must be standalone image/comment pairs`,
    );
  return references;
}
