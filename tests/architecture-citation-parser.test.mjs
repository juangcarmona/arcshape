import { describe, expect, it } from "vitest";
import { parseArchitectureCitations } from "../packages/cli/src/architecture-artifacts/citations/parser.mjs";

const digest = "a".repeat(64);
const localMarker = (id = "IF-RESERVE", hash = `sha256-v1:${digest}`) =>
  `<!-- arcshape:cite id="${id}" hash="${hash}" -->`;

describe("architecture citation marker parser", () => {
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
