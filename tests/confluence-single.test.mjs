import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runConfluenceSync } from "../packages/cli/src/bin/confluence.mjs";

const originalCwd = process.cwd();
const originalEmail = process.env.CONFLUENCE_EMAIL;
const originalToken = process.env.CONFLUENCE_API_TOKEN;
let root;
let page;
let fetchCalls;
let writeSpy;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "arcshape-confluence-single-"));
  const docs = join(root, "docs/architecture");
  const section = join(docs, "01-introduction-and-goals");
  await Promise.all([
    mkdir(section, { recursive: true }),
    mkdir(join(root, ".arcshape"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(docs, "README.md"),
      "# Architecture\n\nFocused single-page sync fixture.\n",
    ),
    writeFile(
      join(section, "README.md"),
      '---\ntitle: Introduction and Goals\narc42-section: "01"\ndescription: Focused single-page sync fixture\n---\n\n# Introduction and Goals\n\nBaseline architecture content.\n',
    ),
    writeFile(
      join(root, ".arcshape/config.yaml"),
      'schema: arcshape/v1\nsection-profile: ["01"]\n',
    ),
  ]);
  process.chdir(root);
  process.env.CONFLUENCE_EMAIL = "docs@example.com";
  process.env.CONFLUENCE_API_TOKEN = "not-a-real-token";
  page = {
    id: "page1",
    title: "Architecture",
    status: "current",
    version: { number: 1 },
    body: { storage: { value: "<p></p>" } },
  };
  fetchCalls = 0;
  writeSpy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  vi.stubGlobal("fetch", async (_input, init = {}) => {
    fetchCalls += 1;
    if (init.method === "PUT") {
      const request = JSON.parse(init.body);
      page.body.storage.value = request.body.value;
      page.version.number = request.version.number;
    }
    return json(page);
  });
});

afterEach(async () => {
  process.chdir(originalCwd);
  writeSpy.mockRestore();
  vi.unstubAllGlobals();
  if (originalEmail === undefined) delete process.env.CONFLUENCE_EMAIL;
  else process.env.CONFLUENCE_EMAIL = originalEmail;
  if (originalToken === undefined) delete process.env.CONFLUENCE_API_TOKEN;
  else process.env.CONFLUENCE_API_TOKEN = originalToken;
  await rm(root, { recursive: true, force: true });
});

describe("single-page Confluence sync", () => {
  it("renders explicit supplementary sources and provenance before sanitizing", async () => {
    await mkdir(join(root, "docs/extra"), { recursive: true });
    await writeFile(
      join(root, "docs/extra/note.md"),
      "# Extra note\n\n<script>alert(1)</script>\n",
    );
    const result = await runConfluenceSync({
      baseUrl: "https://example.atlassian.net/wiki",
      pageId: "page1",
      include: ["docs/extra/note.md"],
    });
    expect(result.exitCode).toBe(0);
    expect(page.body.storage.value).toContain("ArcShape source provenance");
    expect(page.body.storage.value).toContain("docs/extra/note.md");
    expect(page.body.storage.value).not.toContain("<script");
    expect(fetchCalls).toBe(3);
  });

  it("rejects an excluded include before any destination request", async () => {
    await mkdir(join(root, ".arcshape/cache"), { recursive: true });
    await writeFile(join(root, ".arcshape/cache/private.md"), "# Private\n");
    const result = await runConfluenceSync({
      baseUrl: "https://example.atlassian.net/wiki",
      pageId: "page1",
      include: [".arcshape/cache"],
    });
    expect(result.exitCode).toBe(1);
    expect(result.result.reason).toContain("blocked");
    expect(fetchCalls).toBe(0);
  });
});

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}
