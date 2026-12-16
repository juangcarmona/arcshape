import { describe, expect, it, vi } from "vitest";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import { parseArchitectureCitations } from "../packages/cli/src/architecture-artifacts/citations/parser.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const digest = "a".repeat(64);
const localMarker = (id = "IF-RESERVE", hash = `sha256-v1:${digest}`) =>
  `<!-- arcshape:cite id="${id}" hash="${hash}" -->`;

describe("architecture citation marker parser", () => {
  it("skips HTML rendering when the Markdown lexer finds no native candidate", () => {
    const render = vi.spyOn(marked, "parse");
    try {
      expect(
        parseArchitectureCitations("Plain Markdown without markers."),
      ).toEqual([]);
      expect(render).not.toHaveBeenCalled();
    } finally {
      render.mockRestore();
    }
  });

  it("keeps running custom Marked tokenizers for marker-free source", () => {
    const previousExtensions = marked.defaults.extensions;
    marked.use({
      extensions: [
        {
          name: "citation-parser-fast-path-test",
          level: "block",
          start: (source) => source.indexOf("ordinary"),
          tokenizer(source) {
            if (source.startsWith("ordinary"))
              throw new Error("custom marker-free tokenizer ran");
          },
        },
      ],
    });
    try {
      expect(() =>
        parseArchitectureCitations("ordinary Markdown text."),
      ).toThrow("custom marker-free tokenizer ran");
    } finally {
      marked.setOptions({ extensions: previousExtensions });
    }
  });

  it("keeps a lexer configured before parser import on marker-free source", () => {
    const result = execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { marked } from "marked";
let calls = 0;
marked.lexer = () => {
  calls += 1;
  throw new Error("pre-import custom lexer ran");
};
const { parseArchitectureCitations } = await import("./packages/cli/src/architecture-artifacts/citations/parser.mjs");
let error;
try {
  parseArchitectureCitations("Plain Markdown without markers.");
} catch (caught) {
  error = caught.message;
}
process.stdout.write(JSON.stringify({ calls, error }));`,
      ],
      { cwd: repositoryRoot, encoding: "utf8" },
    );

    expect(JSON.parse(result)).toEqual({
      calls: 1,
      error: "pre-import custom lexer ran",
    });
  });

  it("preserves the synchronous-rendering error under Marked async defaults", () => {
    const previousAsync = marked.defaults.async;
    marked.setOptions({ async: true });
    try {
      expect(() =>
        parseArchitectureCitations("Plain Markdown without markers."),
      ).toThrow("Architecture citation Markdown rendering must be synchronous");
    } finally {
      marked.setOptions({ async: previousAsync });
    }
  });

  it("finds live comments in nested Markdown and skips literal examples", () => {
    const literal = localMarker();
    const liveQuoted = localMarker("IF-QUOTED");
    const liveListed = localMarker("IF-LISTED");
    const liveInlineHtml = localMarker("IF-INLINE");
    const source = [
      "# Literal and live markers",
      "",
      "```markdown",
      literal,
      "```",
      "",
      `    ${literal}`,
      `Inline code \`${literal}\` and escaped \\<!-- arcshape:cite id=\"IF-ESCAPED\" -->`,
      `> ${liveQuoted}`,
      "",
      "- nested list",
      `  ${liveListed}`,
      "",
      `Before ${liveInlineHtml} after.`,
      "",
      `<!-- arcshape:cite id=\"IF-MULTI-A\" hash=\"sha256-v1:${digest}\" --><!-- arcshape:cite id=\"IF-MULTI-B\" hash=\"sha256-v1:${digest}\" -->`,
    ].join("\n");

    const parsed = parseArchitectureCitations(source, {
      path: "docs/guide.md",
    });
    expect(parsed.map(({ targetId }) => targetId)).toEqual([
      "arcshape:IF-QUOTED",
      "arcshape:IF-LISTED",
      "arcshape:IF-INLINE",
      "arcshape:IF-MULTI-A",
      "arcshape:IF-MULTI-B",
    ]);
    expect(parsed.every(({ status }) => status === "valid")).toBe(true);
    expect(
      parsed.every(({ sourcePath }) => sourcePath === "docs/guide.md"),
    ).toBe(true);
  });

  it("reports exact original UTF-16 offsets and one-based coordinates with BOM and CRLF", () => {
    const marker = localMarker("IF-LOCATION");
    const source = `\uFEFF😀 heading\r\n> ${marker}\r\n`;
    const offset = source.indexOf(marker);
    const [parsed] = parseArchitectureCitations(source, {
      path: "consumer.md",
    });
    expect(parsed).toMatchObject({
      sourcePath: "consumer.md",
      startOffset: offset,
      endOffset: offset + marker.length,
      line: 2,
      column: 3,
      raw: marker,
      status: "valid",
    });
  });

  it("counts a leading BOM in the original-source column", () => {
    const marker = localMarker("IF-BOM-COLUMN");
    const [parsed] = parseArchitectureCitations(`\uFEFF${marker}`);
    expect(parsed).toMatchObject({
      startOffset: 1,
      endOffset: marker.length + 1,
      line: 1,
      column: 2,
      raw: marker,
      status: "valid",
    });
  });

  it("keeps the following HTML token after a CRLF-only Marked whitespace token", () => {
    const marker = localMarker("IF-CRLF-WHITESPACE");
    const source = `x\r\n\r\n${marker}`;
    expect(parseArchitectureCitations(source)).toMatchObject([
      {
        startOffset: 5,
        endOffset: 5 + marker.length,
        line: 3,
        column: 1,
        raw: marker,
        status: "valid",
      },
    ]);
  });

  it("keeps repeated same-line markers at their individual original positions", () => {
    const marker = localMarker("IF-REPEATED");
    const source = `${marker}${marker}`;
    const parsed = parseArchitectureCitations(source);
    expect(
      parsed.map(({ startOffset, endOffset, line, column, raw }) => ({
        startOffset,
        endOffset,
        line,
        column,
        raw,
      })),
    ).toEqual([
      {
        startOffset: 0,
        endOffset: marker.length,
        line: 1,
        column: 1,
        raw: marker,
      },
      {
        startOffset: marker.length,
        endOffset: marker.length * 2,
        line: 1,
        column: marker.length + 1,
        raw: marker,
      },
    ]);
  });

  it.each([
    ["inline code", (marker) => `\`${marker}\` then ${marker}`],
    ["escaped source", (marker) => `\\${marker} then ${marker}`],
    ["BOM and astral prefix", (marker) => `\uFEFF😀 ${marker}${marker}`],
  ])(
    "maps live comments after %s to their actual offsets",
    (_name, makeSource) => {
      const marker = localMarker("IF-SAME-SOURCE");
      const source = makeSource(marker);
      const parsed = parseArchitectureCitations(source);
      const expectedOffsets =
        _name === "BOM and astral prefix"
          ? [source.indexOf(marker), source.lastIndexOf(marker)]
          : [source.lastIndexOf(marker)];
      expect(
        parsed.map(({ startOffset, endOffset, line, column, raw }) => ({
          startOffset,
          endOffset,
          line,
          column,
          raw,
        })),
      ).toEqual(
        expectedOffsets.map((startOffset) => ({
          startOffset,
          endOffset: startOffset + marker.length,
          line: 1,
          column: startOffset + 1,
          raw: marker,
        })),
      );
    },
  );

  it("maps nested stripped tokens and multiline attributes to original coordinates", () => {
    const marker = `<!-- arcshape:cite\r\n  hash = "sha256-v1:${digest}"\r\n  id = "IF-NESTED" -->`;
    const source = `- 😀 lead\r\n  > ${marker.replaceAll("\r\n", "\r\n  > ")}\r\n`;
    const offset = source.indexOf("<!--");
    const sourceEnd = source.indexOf("-->", offset) + 3;
    const [parsed] = parseArchitectureCitations(source);
    expect(parsed).toMatchObject({
      startOffset: offset,
      endOffset: sourceEnd,
      line: 2,
      column: 5,
      raw: source.slice(offset, sourceEnd),
      targetId: "arcshape:IF-NESTED",
      status: "valid",
    });
  });

  it("maps lone-CR line breaks using original source coordinates", () => {
    const marker = localMarker("IF-LONE-CR");
    const source = `\uFEFFheading\r${marker}\rtrailing`;
    const offset = source.indexOf(marker);
    const [parsed] = parseArchitectureCitations(source);
    expect(parsed).toMatchObject({
      startOffset: offset,
      endOffset: offset + marker.length,
      line: 2,
      column: 1,
      raw: marker,
      status: "valid",
    });
  });

  it.each(["\n", "\r\n", "\r"])(
    "maps Marked whitespace and nested tokens across %s source lines",
    (newline) => {
      const marker = localMarker("IF-LINE-MAP");
      const multiline = `<!-- arcshape:cite${newline}  id="IF-MULTILINE-MAP"${newline}  hash="sha256-v1:${digest}" -->`;
      const cases = [
        ["paragraph", `lead${newline}${newline}${marker}`, [marker], [0]],
        ["blockquote", `> lead${newline}>${newline}> ${marker}`, [marker], [0]],
        ["list", `- lead${newline}${newline}  ${marker}`, [marker], [0]],
        ["multiline", `lead${newline}${newline}${multiline}`, [multiline], [0]],
        [
          "nested repeated marker",
          `- item${newline}  > ${marker}${newline}${newline}  > ${marker}`,
          [marker, marker],
          [0, -1],
        ],
        [
          "fenced literal and following marker",
          `lead${newline}${newline}${"```"}md${newline}${marker}${newline}${"```"}${newline}${newline}${marker}`,
          [marker],
          [-1],
        ],
        [
          "raw-text literal and following marker",
          `<textarea>${marker}</textarea>${newline}${newline}${marker}`,
          [marker],
          [-1],
        ],
      ];

      for (const [name, source, expectedMarkers, offsets] of cases) {
        const parsed = parseArchitectureCitations(source);
        const expectedOffsets = expectedMarkers.map((expectedMarker, index) => {
          if (offsets[index] === -1) return source.lastIndexOf(expectedMarker);
          return source.indexOf(expectedMarker, Math.max(0, offsets[index]));
        });
        expect(
          parsed.map(({ startOffset, endOffset, line, column, raw }) => ({
            startOffset,
            endOffset,
            line,
            column,
            raw,
          })),
          name,
        ).toEqual(
          expectedMarkers.map((expectedMarker, index) => {
            const startOffset = expectedOffsets[index];
            const prefix = source.slice(0, startOffset);
            const lineBreaks = [...prefix.matchAll(/\r\n|\r|\n/g)];
            const lastBreak = lineBreaks.at(-1);
            return {
              startOffset,
              endOffset: startOffset + expectedMarker.length,
              line: lineBreaks.length + 1,
              column:
                startOffset -
                (lastBreak ? lastBreak.index + lastBreak[0].length : 0) +
                1,
              raw: expectedMarker,
            };
          }),
        );
        expect(
          parsed.every(({ status }) => status === "valid"),
          name,
        ).toBe(true);
      }
    },
  );

  it("ignores marker text inside HTML attributes and raw-text elements", () => {
    const literal = localMarker("IF-HTML-LITERAL");
    const liveInElement = localMarker("IF-HTML-LIVE");
    const liveAfterRawText = localMarker("IF-AFTER-RAWTEXT");
    const source = [
      `<div title='${literal}'>${liveInElement}</div>`,
      `Text <textarea>${literal}</textarea> end`,
      `Text <script>${literal}</script> end`,
      `Text <textarea>${literal}</textarea> ${liveAfterRawText}`,
      `<div><textarea>\n\n${literal}\n\n</textarea></div>`,
      `<title>\n\n${literal}\n\n</title>`,
      `<textarea>${literal}</textarea><script>const text = '${literal}';</script>`,
      `<style>.x::after { content: '${literal}'; }</style>`,
    ].join("\n");
    const parsed = parseArchitectureCitations(source);
    expect(parsed.map(({ targetId }) => targetId)).toEqual([
      "arcshape:IF-HTML-LIVE",
      "arcshape:IF-AFTER-RAWTEXT",
    ]);
    expect(parsed.map(({ startOffset }) => startOffset)).toEqual([
      source.indexOf(liveInElement),
      source.lastIndexOf(liveAfterRawText),
    ]);
  });

  it("uses HTML tokenizer rules for plaintext and form-feed closing tags", () => {
    const plaintextMarker = localMarker("IF-PLAINTEXT");
    const afterPlaintext = localMarker("IF-AFTER-PLAINTEXT");
    const textareaMarker = localMarker("IF-TEXTAREA");
    const afterTextarea = localMarker("IF-AFTER-TEXTAREA");
    const plaintext = `<plaintext>${plaintextMarker}</plaintext>${afterPlaintext}`;
    const textarea = `<textarea>${textareaMarker}</textarea\f>${afterTextarea}`;

    expect(parseArchitectureCitations(plaintext)).toEqual([]);
    const parsedTextarea = parseArchitectureCitations(textarea);
    expect(parsedTextarea.map(({ targetId }) => targetId)).toEqual([
      "arcshape:IF-AFTER-TEXTAREA",
    ]);
    expect(parsedTextarea[0]).toMatchObject({
      startOffset: textarea.lastIndexOf(afterTextarea),
      raw: afterTextarea,
      status: "valid",
    });
  });

  it("recognizes comment nodes inside inline SVG title and script elements", () => {
    const svgTitle = localMarker("IF-SVG-TITLE");
    const svgScript = localMarker("IF-SVG-SCRIPT");
    const source = `<svg><title>${svgTitle}</title><script>${svgScript}</script></svg>`;
    const parsed = parseArchitectureCitations(source);
    expect(parsed.map(({ targetId }) => targetId)).toEqual([
      "arcshape:IF-SVG-TITLE",
      "arcshape:IF-SVG-SCRIPT",
    ]);
    expect(
      parsed.map(({ startOffset, endOffset }) => [startOffset, endOffset]),
    ).toEqual([
      [source.indexOf(svgTitle), source.indexOf(svgTitle) + svgTitle.length],
      [source.indexOf(svgScript), source.indexOf(svgScript) + svgScript.length],
    ]);
  });

  it.each([
    [
      "link titles containing raw-text markup",
      (marker) => `[hello](x "<textarea>")\n\n${marker}`,
    ],
    [
      "link titles containing plaintext markup",
      (marker) => `[hello](x "<plaintext>")\n\n${marker}`,
    ],
    [
      "image alt text containing raw-text markup",
      (marker) => `![alt <textarea>](x)\n\n${marker}`,
    ],
    [
      "reference definition titles containing raw-text markup",
      (marker) => `[link]: /url "<textarea>"\n\n${marker}`,
    ],
  ])("uses rendered Markdown semantics for %s", (_name, makeSource) => {
    const marker = localMarker("IF-RENDERED-CONTEXT");
    const source = makeSource(marker);
    expect(parseArchitectureCitations(source)).toMatchObject([
      {
        targetId: "arcshape:IF-RENDERED-CONTEXT",
        startOffset: source.indexOf(marker),
        endOffset: source.indexOf(marker) + marker.length,
        raw: marker,
        status: "valid",
      },
    ]);
  });

  it("only recognizes a sentinel at the start of an actual HTML comment node", () => {
    const nested = localMarker("IF-NESTED-CANDIDATE");
    const live = localMarker("IF-AFTER-NESTED-CANDIDATE");
    const source = `<!-- an ordinary comment contains ${nested} -->\n\n${live}`;
    expect(
      parseArchitectureCitations(source).map(({ targetId, startOffset }) => [
        targetId,
        startOffset,
      ]),
    ).toEqual([["arcshape:IF-AFTER-NESTED-CANDIDATE", source.indexOf(live)]]);
  });

  it("chooses a sentinel absent from the source before instrumenting comments", () => {
    const marker = localMarker("IF-SENTINEL-COLLISION");
    const source = `ARCSHAPE-CITATION-CANDIDATE-0-\n${marker}`;
    expect(parseArchitectureCitations(source)).toMatchObject([
      {
        targetId: "arcshape:IF-SENTINEL-COLLISION",
        startOffset: source.indexOf(marker),
        endOffset: source.indexOf(marker) + marker.length,
        raw: marker,
        status: "valid",
      },
    ]);
  });

  it("maps HTML's --!> comment terminator to the original source span", () => {
    const canonical = localMarker("IF-BANG-TERMINATOR");
    const marker = `${canonical.slice(0, -3)}--!>`;
    const source = `before\n${marker}\nafter`;
    const [parsed] = parseArchitectureCitations(source);
    expect(parsed).toMatchObject({
      targetId: "arcshape:IF-BANG-TERMINATOR",
      startOffset: source.indexOf(marker),
      endOffset: source.indexOf(marker) + marker.length,
      raw: marker,
      status: "malformed",
    });
    expect(parsed.diagnostics.map(({ code }) => code)).toContain(
      "NONCANONICAL_COMMENT_TERMINATOR",
    );
  });

  it("leaves abrupt ordinary comments unchanged while finding later live markers", () => {
    const literal = localMarker("IF-ABRUPT-LITERAL");
    const live = localMarker("IF-AFTER-ABRUPT-COMMENT");
    const direct = `<div><!--> ${live}</div>`;
    expect(parseArchitectureCitations(direct)).toMatchObject([
      {
        targetId: "arcshape:IF-AFTER-ABRUPT-COMMENT",
        startOffset: 11,
        raw: live,
        status: "valid",
      },
    ]);

    const source = [
      "<div><!-->",
      "",
      "```html",
      literal,
      "```",
      "",
      `<textarea>${literal}</textarea>`,
      "",
      `${live}</div>`,
    ].join("\n");
    const parsed = parseArchitectureCitations(source);
    expect(
      parsed.map(({ targetId, startOffset }) => [targetId, startOffset]),
    ).toEqual([["arcshape:IF-AFTER-ABRUPT-COMMENT", source.indexOf(live)]]);
  });

  it("does not let tag-like text inside an ordinary comment hide a live marker", () => {
    const live = localMarker("IF-AFTER-COMMENT");
    const source = "<!-- <div title=' -->\n\n`<plaintext>`\n\n" + live;
    const parsed = parseArchitectureCitations(source);
    expect(
      parsed.map(({ targetId, startOffset }) => [targetId, startOffset]),
    ).toEqual([["arcshape:IF-AFTER-COMMENT", source.indexOf(live)]]);
  });

  it.each([
    [
      "blockquote",
      (marker) => `> ${marker.replaceAll("\n", "\n> ")}\n\n${marker}`,
    ],
    [
      "list item",
      (marker) => `- ${marker.replaceAll("\n", "\n  ")}\n\n${marker}`,
    ],
  ])(
    "maps repeated multiline markers to the first %s occurrence",
    (_name, makeSource) => {
      const marker = `<!-- arcshape:cite\n  id="IF-REPEATED-MULTILINE" hash="sha256-v1:${digest}" -->`;
      const source = makeSource(marker);
      const parsed = parseArchitectureCitations(source);
      expect(parsed.map(({ startOffset }) => startOffset)).toEqual([
        source.indexOf("<!--"),
        source.lastIndexOf("<!--"),
      ]);
      expect(parsed.every(({ status }) => status === "valid")).toBe(true);
    },
  );

  it("keeps attribute-contained comments inert and resumes after a real tag close", () => {
    const beforeClose = localMarker("IF-UNFINISHED-ATTRIBUTE");
    const afterClose = localMarker("IF-AFTER-ATTRIBUTE");
    const source = `<div title='${beforeClose}\n'>${afterClose}`;
    const parsed = parseArchitectureCitations(source);
    expect(
      parsed.map(({ targetId, startOffset }) => [targetId, startOffset]),
    ).toEqual([["arcshape:IF-AFTER-ATTRIBUTE", source.indexOf(afterClose)]]);

    const unterminated = `<div title='${beforeClose}`;
    expect(parseArchitectureCitations(unterminated)).toEqual([]);
  });

  it("classifies a live unterminated marker without reporting fenced literals", () => {
    const source = [
      "```md",
      "<!-- arcshape:cite",
      "```",
      '<!-- arcshape:cite id="IF-OPEN" hash="sha256-v1:',
    ].join("\n");
    const parsed = parseArchitectureCitations(source);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      targetId: "arcshape:IF-OPEN",
      status: "malformed",
    });
    expect(parsed[0].diagnostics.map(({ code }) => code)).toContain(
      "UNTERMINATED_COMMENT",
    );
  });

  it("does not mistake quoted fenced examples for live comments", () => {
    const source = [
      "> ```markdown",
      `> ${localMarker("IF-QUOTED-CODE")}`,
      "> ```",
      `> ${localMarker("IF-QUOTED-LIVE")}`,
    ].join("\n");
    expect(
      parseArchitectureCitations(source).map(({ targetId }) => targetId),
    ).toEqual(["arcshape:IF-QUOTED-LIVE"]);
  });

  it("accepts strict attributes in either order and local or qualified IDs", () => {
    const qualified = `<!-- arcshape:cite  hash = "sha256-v1:${digest}"  id = "arcshape:ADR-001" -->`;
    const local = `<!-- arcshape:cite id="constructor" hash="sha256-v1:${digest}" -->`;
    expect(
      parseArchitectureCitations(`${qualified}\n${local}`).map((item) => item),
    ).toMatchObject([
      { targetId: "arcshape:ADR-001", status: "valid" },
      { targetId: "arcshape:constructor", status: "valid" },
    ]);
  });

  it.each([
    [
      "duplicate id",
      `<!-- arcshape:cite id="IF-A" id="IF-B" hash="sha256-v1:${digest}" -->`,
      "DUPLICATE_ATTRIBUTE",
    ],
    [
      "unknown ordinary attribute",
      `<!-- arcshape:cite id="IF-A" hash="sha256-v1:${digest}" title="unsafe" -->`,
      "UNKNOWN_ATTRIBUTE",
    ],
    [
      "prototype-named attribute",
      `<!-- arcshape:cite id="IF-A" hash="sha256-v1:${digest}" __proto__="x" -->`,
      "UNKNOWN_ATTRIBUTE",
    ],
    [
      "invalid provider qualification",
      `<!-- arcshape:cite id="prodshape:FR-X" hash="sha256-v1:${digest}" -->`,
      "INVALID_ID",
    ],
    [
      "unquoted value",
      `<!-- arcshape:cite id=IF-A hash="sha256-v1:${digest}" -->`,
      "DOUBLE_QUOTED_VALUE_REQUIRED",
    ],
    [
      "broken hash payload",
      `<!-- arcshape:cite id="IF-A" hash="sha256-v1:${"A".repeat(64)}" -->`,
      "INVALID_HASH",
    ],
  ])("marks %s as malformed", (_name, source, diagnostic) => {
    const [parsed] = parseArchitectureCitations(source);
    expect(parsed.status).toBe("malformed");
    expect(parsed.diagnostics.map(({ code }) => code)).toContain(diagnostic);
  });

  it.each(["blake3-v1", "sha256-v2"])(
    "classifies a complete unknown hash version %s as unsupported",
    (algorithm) => {
      const [parsed] = parseArchitectureCitations(
        localMarker("IF-UNSUPPORTED", `${algorithm}:${digest}`),
      );
      expect(parsed).toMatchObject({
        targetId: "arcshape:IF-UNSUPPORTED",
        hash: `${algorithm}:${digest}`,
        status: "unsupported",
      });
      expect(parsed.diagnostics.map(({ code }) => code)).toContain(
        "UNSUPPORTED_HASH_VERSION",
      );
    },
  );

  it("does not claim ProductShape comments or escaped marker text", () => {
    const source = [
      '<!-- pdac:cite id="FR-X" digest="sha256:abc" -->',
      '\\<!-- arcshape:cite id="IF-ESCAPED" -->',
      `\`${localMarker()}\``,
    ].join("\n");
    expect(parseArchitectureCitations(source)).toEqual([]);
  });

  it("rejects non-string input instead of coercing it", () => {
    expect(() =>
      parseArchitectureCitations(Buffer.from(localMarker())),
    ).toThrow(TypeError);
  });
});
