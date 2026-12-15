import { marked } from "marked";
import { parse as parseHtml } from "parse5";

const LOCAL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const VERSIONED_HASH_PATTERN =
  /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*-v[0-9]+):([0-9a-f]{64})$/;
const SUPPORTED_HASH = "sha256-v1";

/**
 * Parse live native architecture citation comments in Markdown.
 *
 * Offsets are zero-based JavaScript UTF-16 indices into the original source.
 * Lines and columns are one-based; a leading BOM counts as one source unit.
 * @param {string} markdown
 * @param {{ path?: string }} [options]
 * @returns {Array<object>}
 */
export function parseArchitectureCitations(markdown, options = {}) {
  if (typeof markdown !== "string") {
    throw new TypeError("Architecture citation source must be a string");
  }

  const sourcePath = options.path ?? "<markdown>";
  const lines = indexSourceLines(markdown);
  const htmlCommentCandidates = new Map();
  const htmlSlices = [];
  const tagContext = { open: false, quote: null };
  collectHtmlCommentCandidates(
    marked.lexer(markdown),
    markdown,
    lines,
    0,
    htmlCommentCandidates,
    htmlSlices,
    tagContext,
  );

  // parse5 supplies HTML's tokenizer/tree-builder rules without executing
  // scripts or loading a browser DOM. Marked's HTML-token spans below keep
  // comments in Markdown code and escaped text inert.
  const htmlDocument = parseHtml(
    maskMarkdownOutsideHtml(markdown, htmlSlices),
    {
      sourceCodeLocationInfo: true,
    },
  );
  const liveCommentOffsets = new Set();
  visitHtmlNodes(htmlDocument, (node) => {
    if (node.nodeName === "#comment" && node.sourceCodeLocation) {
      liveCommentOffsets.add(node.sourceCodeLocation.startOffset);
    }
  });

  const citations = [];
  for (const [startOffset, candidate] of htmlCommentCandidates) {
    if (!liveCommentOffsets.has(startOffset)) continue;
    if (!isNativeMarkerStart(candidate.body)) continue;
    const position = sourcePosition(startOffset, lines);
    citations.push(
      parseMarker({
        sourcePath,
        startOffset,
        endOffset: candidate.endOffset,
        line: position.line,
        column: position.column,
        raw: markdown.slice(startOffset, candidate.endOffset),
        body: candidate.body,
        closed: candidate.closed,
      }),
    );
  }
  return citations.sort((left, right) => left.startOffset - right.startOffset);
}

function indexSourceLines(source) {
  const lines = [];
  let start = 0;
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (character !== "\n" && character !== "\r") continue;
    const breakLength =
      character === "\r" && source[index + 1] === "\n" ? 2 : 1;
    lines.push({
      start,
      end: index,
      breakEnd: index + breakLength,
      text: source.slice(start, index),
    });
    if (breakLength === 2) index += 1;
    start = index + 1;
  }
  lines.push({
    start,
    end: source.length,
    breakEnd: source.length,
    text: source.slice(start),
  });
  return lines;
}

function collectHtmlCommentCandidates(
  tokens,
  source,
  lines,
  fromOffset,
  candidates,
  htmlSlices,
  tagContext,
) {
  let cursor = fromOffset;
  for (const token of tokens ?? []) {
    if (typeof token.raw !== "string") continue;
    const location = locateToken(token.raw, source, lines, cursor);
    if (!location) continue;

    if (token.type === "html") {
      const normalizedRaw = token.raw.replace(/\r\n?/g, "\n");
      addMappedHtmlSlices(normalizedRaw, location.rawLines, htmlSlices);
      advanceTagContext(normalizedRaw, tagContext);
      let rawCursor = 0;
      while ((rawCursor = normalizedRaw.indexOf("<!--", rawCursor)) >= 0) {
        const sourceOffset = mappedRawOffset(
          rawCursor,
          normalizedRaw,
          location.rawLines,
        );
        const close = normalizedRaw.indexOf("-->", rawCursor + 4);
        const rawEnd = close < 0 ? normalizedRaw.length : close + 3;
        candidates.set(sourceOffset, {
          body: normalizedRaw.slice(rawCursor + 4, close < 0 ? rawEnd : close),
          endOffset: mappedRawOffset(rawEnd, normalizedRaw, location.rawLines),
          closed: close >= 0,
        });
        rawCursor += 4;
      }
    } else if (tagContext.open && !token.tokens?.length) {
      const normalizedRaw = token.raw.replace(/\r\n?/g, "\n");
      addMappedHtmlSlices(normalizedRaw, location.rawLines, htmlSlices);
      advanceTagContext(normalizedRaw, tagContext);
    }

    const children = token.type === "list" ? token.items : token.tokens;
    if (Array.isArray(children) && children.length > 0) {
      collectHtmlCommentCandidates(
        children,
        source,
        lines,
        location.startOffset,
        candidates,
        htmlSlices,
        tagContext,
      );
    }

    cursor = Math.max(cursor, location.endOffset);
  }
}

function addMappedHtmlSlices(normalizedRaw, rawLines, htmlSlices) {
  for (const [rawLineIndex, rawLine] of normalizedRaw.split("\n").entries()) {
    const mapping = rawLines[rawLineIndex];
    if (mapping && rawLine.length > 0) {
      htmlSlices.push({
        start: mapping.sourceLine.start + mapping.column,
        length: rawLine.length,
      });
    }
  }
}

function advanceTagContext(raw, context) {
  for (let cursor = 0; cursor < raw.length; cursor += 1) {
    const character = raw[cursor];
    if (context.open) {
      if (context.quote) {
        if (character === context.quote) context.quote = null;
      } else if (character === '"' || character === "'") {
        context.quote = character;
      } else if (character === ">") {
        context.open = false;
      }
      continue;
    }

    if (character !== "<") continue;
    let nameOffset = cursor + 1;
    if (raw[nameOffset] === "/") nameOffset += 1;
    if (!/[A-Za-z]/.test(raw[nameOffset] ?? "")) continue;
    context.open = true;
    cursor = nameOffset;
  }
}

function maskMarkdownOutsideHtml(source, htmlSlices) {
  const characters = source.split("");
  for (let index = 0; index < characters.length; index += 1) {
    if (characters[index] !== "\r" && characters[index] !== "\n") {
      characters[index] = " ";
    }
  }
  for (const { start, length } of htmlSlices) {
    for (let offset = start; offset < start + length; offset += 1) {
      characters[offset] = source[offset];
    }
  }
  return characters.join("");
}

function visitHtmlNodes(node, visit) {
  visit(node);
  for (const child of node.childNodes ?? []) visitHtmlNodes(child, visit);
  for (const child of node.content?.childNodes ?? [])
    visitHtmlNodes(child, visit);
}

function locateToken(raw, source, lines, fromOffset) {
  const normalizedRaw = raw.replace(/\r\n?/g, "\n");
  const exactOffset = source.indexOf(raw, fromOffset);
  if (exactOffset >= 0) {
    return mapRawLines(normalizedRaw, source, lines, exactOffset);
  }

  const rawLines = normalizedRaw.split("\n");
  const firstLineIndex = rawLines.findIndex((line) => line.length > 0);
  if (firstLineIndex < 0) {
    const lineIndex = findLineIndex(lines, fromOffset);
    const breakCount = rawLines.length - 1;
    const endLine = lines[Math.min(lineIndex + breakCount, lines.length - 1)];
    return {
      startOffset: fromOffset,
      endOffset: endLine?.breakEnd ?? fromOffset,
      rawLines: [],
    };
  }

  const firstRawLine = rawLines[firstLineIndex];
  const initialLineIndex = findLineIndex(lines, fromOffset);
  for (
    let firstSourceLine = initialLineIndex;
    firstSourceLine < lines.length;
    firstSourceLine += 1
  ) {
    const sourceLine = lines[firstSourceLine];
    const minimumColumn =
      firstSourceLine === initialLineIndex
        ? Math.max(0, fromOffset - sourceLine.start)
        : 0;
    const firstColumn = sourceLine.text.indexOf(firstRawLine, minimumColumn);
    if (firstColumn < 0) continue;

    const lineMap = [];
    let matches = true;
    for (
      let rawLineIndex = firstLineIndex;
      rawLineIndex < rawLines.length;
      rawLineIndex += 1
    ) {
      const candidate = lines[firstSourceLine + rawLineIndex - firstLineIndex];
      if (!candidate) {
        matches = false;
        break;
      }
      const rawLine = rawLines[rawLineIndex];
      let column = 0;
      if (rawLine.length > 0) {
        column = candidate.text.indexOf(rawLine);
        if (column < 0) {
          matches = false;
          break;
        }
      }
      lineMap[rawLineIndex] = { sourceLine: candidate, column };
    }
    if (!matches) continue;
    lineMap[firstLineIndex] = { sourceLine, column: firstColumn };
    const startOffset = sourceLine.start + firstColumn;
    return {
      startOffset,
      endOffset: mappedRawOffset(normalizedRaw.length, normalizedRaw, lineMap),
      rawLines: lineMap,
    };
  }

  return null;
}

function mapRawLines(raw, source, lines, startOffset) {
  const rawLines = raw.split("\n");
  const lineMap = [];
  let sourceLineIndex = findLineIndex(lines, startOffset);
  for (
    let rawLineIndex = 0;
    rawLineIndex < rawLines.length;
    rawLineIndex += 1
  ) {
    const rawLine = rawLines[rawLineIndex];
    const line = lines[sourceLineIndex];
    if (!line) break;
    const minimumColumn =
      rawLineIndex === 0 ? Math.max(0, startOffset - line.start) : 0;
    let column =
      rawLine.length === 0
        ? minimumColumn
        : line.text.indexOf(rawLine, minimumColumn);
    if (column < 0) {
      sourceLineIndex += 1;
      continue;
    }
    lineMap[rawLineIndex] = { sourceLine: line, column };
    sourceLineIndex += 1;
  }
  return {
    startOffset,
    endOffset: mappedRawOffset(raw.length, raw, lineMap),
    rawLines: lineMap,
  };
}

function mappedRawOffset(rawOffset, raw, lineMap) {
  const prefix = raw.slice(0, rawOffset);
  const rawLineIndex = (prefix.match(/\n/g) ?? []).length;
  const lastBreak = prefix.lastIndexOf("\n");
  const rawColumn = rawOffset - lastBreak - 1;
  const mapping = lineMap[rawLineIndex];
  if (!mapping) {
    const finalMapping = lineMap.filter(Boolean).at(-1);
    return finalMapping ? finalMapping.sourceLine.end : 0;
  }
  return mapping.sourceLine.start + mapping.column + rawColumn;
}

function findLineIndex(lines, offset) {
  let low = 0;
  let high = lines.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (lines[middle].start <= offset) low = middle;
    else high = middle - 1;
  }
  return low;
}

function isNativeMarkerStart(body) {
  const trimmed = body.trimStart();
  return (
    trimmed.startsWith("arcshape:cite") &&
    (trimmed.length === "arcshape:cite".length ||
      /\s/.test(trimmed["arcshape:cite".length]))
  );
}

function parseMarker(marker) {
  const diagnostics = [];
  const body = marker.body.trimStart();
  const rest = body.slice("arcshape:cite".length);
  const attributes = [];
  let malformed = false;
  let cursor = 0;

  if (!marker.closed) {
    diagnostics.push({
      code: "UNTERMINATED_COMMENT",
      message: "Native architecture citation comment is not closed.",
    });
    malformed = true;
  }

  while (cursor < rest.length) {
    const whitespaceStart = cursor;
    while (cursor < rest.length && /\s/.test(rest[cursor])) cursor += 1;
    if (cursor === rest.length) break;
    if (cursor === whitespaceStart) {
      diagnostics.push({
        code: "ATTRIBUTE_SEPARATOR_REQUIRED",
        message: "Whitespace is required before each citation attribute.",
      });
      malformed = true;
      break;
    }

    const nameStart = cursor;
    while (cursor < rest.length && /[A-Za-z0-9_-]/.test(rest[cursor])) {
      cursor += 1;
    }
    if (cursor === nameStart) {
      diagnostics.push({
        code: "INVALID_ATTRIBUTE_NAME",
        message: "Citation attributes must have a valid name.",
      });
      malformed = true;
      break;
    }
    const name = rest.slice(nameStart, cursor);
    while (cursor < rest.length && /\s/.test(rest[cursor])) cursor += 1;
    if (rest[cursor] !== "=") {
      diagnostics.push({
        code: "ATTRIBUTE_VALUE_REQUIRED",
        message: `Citation attribute '${name}' must have a quoted value.`,
      });
      malformed = true;
      break;
    }
    cursor += 1;
    while (cursor < rest.length && /\s/.test(rest[cursor])) cursor += 1;
    if (rest[cursor] !== '"') {
      diagnostics.push({
        code: "DOUBLE_QUOTED_VALUE_REQUIRED",
        message: `Citation attribute '${name}' must use double quotes.`,
      });
      malformed = true;
      break;
    }
    cursor += 1;
    const valueStart = cursor;
    while (cursor < rest.length && rest[cursor] !== '"') cursor += 1;
    if (cursor === rest.length) {
      diagnostics.push({
        code: "UNTERMINATED_ATTRIBUTE_VALUE",
        message: `Citation attribute '${name}' has an unterminated value.`,
      });
      malformed = true;
      break;
    }
    const value = rest.slice(valueStart, cursor);
    cursor += 1;
    if (cursor < rest.length && !/\s/.test(rest[cursor])) {
      diagnostics.push({
        code: "ATTRIBUTE_SEPARATOR_REQUIRED",
        message: "Whitespace is required between citation attributes.",
      });
      malformed = true;
      break;
    }
    attributes.push({ name, value });
  }

  const values = new Map();
  const seen = new Set();
  for (const attribute of attributes) {
    if (seen.has(attribute.name)) {
      diagnostics.push({
        code: "DUPLICATE_ATTRIBUTE",
        message: `Citation attribute '${attribute.name}' appears more than once.`,
      });
      malformed = true;
      continue;
    }
    seen.add(attribute.name);
    if (attribute.name !== "id" && attribute.name !== "hash") {
      diagnostics.push({
        code: "UNKNOWN_ATTRIBUTE",
        message: `Citation attribute '${attribute.name}' is not supported.`,
      });
      malformed = true;
      continue;
    }
    values.set(attribute.name, attribute.value);
  }

  if (!values.has("id")) {
    diagnostics.push({
      code: "ID_REQUIRED",
      message: "Native architecture citation requires an id attribute.",
    });
    malformed = true;
  }
  if (!values.has("hash")) {
    diagnostics.push({
      code: "HASH_REQUIRED",
      message: "Native architecture citation requires a hash attribute.",
    });
    malformed = true;
  }

  let targetId;
  const rawId = values.get("id");
  if (rawId !== undefined) {
    const localId = rawId.startsWith("arcshape:")
      ? rawId.slice("arcshape:".length)
      : rawId;
    if (!LOCAL_ID_PATTERN.test(localId)) {
      diagnostics.push({
        code: "INVALID_ID",
        message:
          "Citation id must be a local ArcShape id or arcshape-qualified id.",
      });
      malformed = true;
    } else if (rawId.includes(":") && !rawId.startsWith("arcshape:")) {
      diagnostics.push({
        code: "INVALID_ID_PROVIDER",
        message:
          "Only the arcshape provider namespace is valid for this marker.",
      });
      malformed = true;
    } else {
      targetId = `arcshape:${localId}`;
    }
  }

  let hash;
  let unsupported = false;
  const rawHash = values.get("hash");
  if (rawHash !== undefined) {
    const match = VERSIONED_HASH_PATTERN.exec(rawHash);
    if (!match) {
      diagnostics.push({
        code: "INVALID_HASH",
        message:
          "Citation hash must be a versioned algorithm and 64 lowercase hexadecimal digits.",
      });
      malformed = true;
    } else {
      hash = rawHash;
      if (match[1] !== SUPPORTED_HASH) {
        diagnostics.push({
          code: "UNSUPPORTED_HASH_VERSION",
          message: `Citation digest '${match[1]}' is syntactically valid but unsupported.`,
        });
        unsupported = true;
      }
    }
  }

  return {
    sourcePath: marker.sourcePath,
    startOffset: marker.startOffset,
    endOffset: marker.endOffset,
    line: marker.line,
    column: marker.column,
    raw: marker.raw,
    ...(rawId !== undefined ? { rawId } : {}),
    ...(targetId ? { targetId } : {}),
    ...(hash ? { hash } : {}),
    status: malformed ? "malformed" : unsupported ? "unsupported" : "valid",
    diagnostics,
  };
}

function sourcePosition(offset, lines) {
  const lineIndex = findLineIndex(lines, offset);
  return {
    line: lineIndex + 1,
    column: offset - lines[lineIndex].start + 1,
  };
}
