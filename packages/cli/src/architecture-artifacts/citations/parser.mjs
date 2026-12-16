import { lexer as canonicalMarkedLexer, marked } from "marked";
import { parse as parseHtml } from "parse5";

const LOCAL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const VERSIONED_HASH_PATTERN =
  /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*-v[0-9]+):([0-9a-f]{64})$/;
const SUPPORTED_HASH = "sha256-v1";
const DEFAULT_MARKED_LEXER = canonicalMarkedLexer;
const DEFAULT_MARKED_OPTIONS = Object.freeze({
  async: false,
  breaks: false,
  extensions: null,
  gfm: true,
  hooks: null,
  pedantic: false,
  renderer: null,
  silent: false,
  tokenizer: null,
  walkTokens: null,
});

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
  if (!markdown.includes("arcshape:cite") && canSkipLexerForAbsentMarker())
    return [];

  const lines = indexSourceLines(markdown);
  const htmlCommentCandidates = new Map();
  collectHtmlCommentCandidates(
    marked.lexer(markdown),
    markdown,
    lines,
    0,
    htmlCommentCandidates,
  );

  // Keep Marked's configured async-mode error contract, but avoid rendering
  // and parsing HTML when the syntax-aware lexer found no native candidates.
  if (htmlCommentCandidates.size === 0 && !marked.defaults?.async) return [];

  // Marked determines which source comments survive Markdown rendering;
  // parse5 then applies browser HTML comment semantics without executing code.
  const sentinelPrefix = createCandidateSentinelPrefix(markdown);
  const candidateBySentinel = new Map();
  // Keep the original offsets while letting Marked perform all Markdown
  // transformations before parse5 decides which candidates are real comments.
  const instrumentedMarkdown = injectCandidateSentinels(
    markdown,
    htmlCommentCandidates,
    sentinelPrefix,
    candidateBySentinel,
  );
  const renderedMarkdown = marked.parse(instrumentedMarkdown);
  if (typeof renderedMarkdown !== "string") {
    throw new TypeError(
      "Architecture citation Markdown rendering must be synchronous",
    );
  }
  const htmlDocument = parseHtml(renderedMarkdown);
  const liveCandidates = new Map();
  visitHtmlNodes(htmlDocument, (node) => {
    if (node.nodeName !== "#comment" || !node.data.startsWith(sentinelPrefix)) {
      return;
    }
    const sentinelEnd = node.data.indexOf("-", sentinelPrefix.length);
    if (sentinelEnd < 0) return;
    const sentinel = node.data.slice(0, sentinelEnd + 1);
    const candidate = candidateBySentinel.get(sentinel);
    if (!candidate) return;
    liveCandidates.set(candidate.startOffset, node.data.slice(sentinel.length));
  });

  const citations = [];
  for (const [startOffset, candidate] of htmlCommentCandidates) {
    const body = liveCandidates.get(startOffset);
    if (body === undefined || !isNativeMarkerStart(body)) continue;
    const position = sourcePosition(startOffset, lines);
    citations.push(
      parseMarker({
        sourcePath,
        startOffset,
        endOffset: candidate.endOffset,
        line: position.line,
        column: position.column,
        raw: markdown.slice(startOffset, candidate.endOffset),
        body,
        closed: candidate.closed,
        canonicalTerminator: candidate.canonicalTerminator,
      }),
    );
  }
  return citations.sort((left, right) => left.startOffset - right.startOffset);
}

function canSkipLexerForAbsentMarker() {
  const defaults = marked.defaults;
  const keys = Object.keys(defaults ?? {});
  const expectedKeys = Object.keys(DEFAULT_MARKED_OPTIONS);
  return (
    marked.lexer === DEFAULT_MARKED_LEXER &&
    keys.length === expectedKeys.length &&
    expectedKeys.every((key) => defaults[key] === DEFAULT_MARKED_OPTIONS[key])
  );
}

/**
 * Detect a marker namespace in comments that survive the shared Markdown to
 * HTML boundary. This is applicability discovery only; provider reports keep
 * their own complete citation grammar and result scope.
 * @param {string} markdown
 * @param {string} namespace
 */
export function hasLiveCommentNamespace(markdown, namespace) {
  if (typeof markdown !== "string")
    throw new TypeError("Comment source must be a string");
  if (typeof namespace !== "string" || !namespace.trim())
    throw new TypeError("Comment namespace must be a non-empty string");
  const rendered = marked.parse(markdown);
  if (typeof rendered !== "string")
    throw new TypeError("Markdown rendering must be synchronous");
  let found = false;
  visitHtmlNodes(parseHtml(rendered), (node) => {
    if (
      node.nodeName === "#comment" &&
      commentContainsNamespaceMarker(node.data, namespace)
    )
      found = true;
  });
  return found;
}

function commentContainsNamespaceMarker(comment, namespace) {
  const escaped = namespace.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${escaped}(?=\\s+[A-Za-z][A-Za-z0-9_-]*\\s*=)`).test(
    comment,
  );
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
) {
  let cursor = fromOffset;
  for (const token of tokens ?? []) {
    if (typeof token.raw !== "string") continue;
    const location = locateToken(
      token.raw,
      source,
      lines,
      cursor,
      token.type === "html" && /\r|\n/.test(token.raw),
    );
    if (!location) continue;

    if (token.type === "html") {
      const normalizedRaw = token.raw.replace(/\r\n?/g, "\n");
      let rawCursor = 0;
      while ((rawCursor = normalizedRaw.indexOf("<!--", rawCursor)) >= 0) {
        const closeComment = normalizedRaw.indexOf("-->", rawCursor + 4);
        const closeBang = normalizedRaw.indexOf("--!>", rawCursor + 4);
        const hasBangClose =
          closeBang >= 0 && (closeComment < 0 || closeBang < closeComment);
        const close = hasBangClose ? closeBang : closeComment;
        const closeLength = hasBangClose ? 4 : 3;
        const sourceOffset = mappedRawOffset(
          rawCursor,
          normalizedRaw,
          location.rawLines,
        );
        const rawEnd = close < 0 ? normalizedRaw.length : close + closeLength;
        const body = normalizedRaw.slice(
          rawCursor + 4,
          close < 0 ? rawEnd : close,
        );
        if (isNativeMarkerStart(body)) {
          candidates.set(sourceOffset, {
            startOffset: sourceOffset,
            endOffset: mappedRawOffset(
              rawEnd,
              normalizedRaw,
              location.rawLines,
            ),
            closed: close >= 0,
            canonicalTerminator: close >= 0 && !hasBangClose,
          });
        }
        rawCursor += 4;
      }
    }

    const children = token.type === "list" ? token.items : token.tokens;
    if (Array.isArray(children) && children.length > 0) {
      collectHtmlCommentCandidates(
        children,
        source,
        lines,
        location.startOffset,
        candidates,
      );
    }

    cursor = Math.max(cursor, location.endOffset);
  }
}

function createCandidateSentinelPrefix(source) {
  let prefix = "ARCSHAPE-CITATION-CANDIDATE-";
  while (source.includes(prefix)) prefix += "X";
  return prefix;
}

function injectCandidateSentinels(
  source,
  candidates,
  prefix,
  candidateBySentinel,
) {
  const orderedCandidates = [...candidates.values()].sort(
    (left, right) => left.startOffset - right.startOffset,
  );
  const parts = [];
  let cursor = 0;
  orderedCandidates.forEach((candidate, index) => {
    const insertionOffset = candidate.startOffset + "<!--".length;
    if (insertionOffset < cursor || insertionOffset > source.length) {
      throw new Error("Markdown comment candidate offsets overlap");
    }
    const sentinel = `${prefix}${index}-`;
    parts.push(source.slice(cursor, insertionOffset), sentinel);
    cursor = insertionOffset;
    candidateBySentinel.set(sentinel, candidate);
  });
  parts.push(source.slice(cursor));
  return parts.join("");
}

function visitHtmlNodes(node, visit) {
  visit(node);
  for (const child of node.childNodes ?? []) visitHtmlNodes(child, visit);
  for (const child of node.content?.childNodes ?? [])
    visitHtmlNodes(child, visit);
}

function locateToken(
  raw,
  source,
  lines,
  fromOffset,
  preferLineMapping = false,
) {
  const normalizedRaw = raw.replace(/\r\n?/g, "\n");
  const exactOffset = source.indexOf(raw, fromOffset);
  if (!preferLineMapping && exactOffset >= 0) {
    return mapRawLines(normalizedRaw, source, lines, exactOffset);
  }
  const rawLines = normalizedRaw.split("\n");
  const firstLineIndex = rawLines.findIndex((line) => line.length > 0);
  if (firstLineIndex < 0) {
    const lineIndex = findLineIndex(lines, fromOffset);
    const lineMap = [];
    let sourceLineIndex = lineIndex;
    let column = Math.max(0, fromOffset - lines[sourceLineIndex].start);
    for (
      let rawLineIndex = 0;
      rawLineIndex < rawLines.length;
      rawLineIndex += 1
    ) {
      const sourceLine = lines[sourceLineIndex];
      if (!sourceLine) break;
      lineMap[rawLineIndex] = { sourceLine, column };
      sourceLineIndex += 1;
      column = 0;
    }
    return {
      startOffset: fromOffset,
      endOffset: mappedRawOffset(normalizedRaw.length, normalizedRaw, lineMap),
      rawLines: lineMap,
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

  return exactOffset >= 0
    ? mapRawLines(normalizedRaw, source, lines, exactOffset)
    : null;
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
  if (marker.closed && !marker.canonicalTerminator) {
    diagnostics.push({
      code: "NONCANONICAL_COMMENT_TERMINATOR",
      message: 'Native architecture citation comments must end with "-->".',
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
