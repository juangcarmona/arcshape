import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import {
  mkdtemp,
  mkdir,
  readFile,
  readlink,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const execFileAsync = promisify(execFile);
const cli = resolve("packages/cli/src/bin/arcshape.mjs");
const artifact = `---\nid: IF-CLI\ntype: context-definition\ntitle: CLI target\nsummary: CLI target summary\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: CLI target definition\n---\nCLI target body\n`;

describe("architecture citation CLI", () => {
  it("executes create and verify as real standalone commands without writing sources", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-citation-cli-"));
    try {
      await mkdir(join(root, "docs/architecture/01-introduction"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/proposals"), { recursive: true });
      await writeFile(
        join(root, "docs/architecture/01-introduction/target.md"),
        artifact,
      );
      const before = await snapshot(root);
      const created = await execFileAsync(
        process.execPath,
        [
          cli,
          "citations",
          "create",
          "--id",
          "IF-CLI",
          "--consumer",
          "docs/proposals/future.md",
        ],
        { cwd: root, encoding: "utf8" },
      );
      expect(created.stderr).toBe("");
      expect(created.stdout).toContain(
        "../architecture/01-introduction/target.md",
      );
      expect(created.stdout).toContain(
        '<!-- arcshape:cite id="IF-CLI" hash="sha256-v1:',
      );
      expect(await snapshot(root)).toEqual(before);
      const empty = await execFileAsync(
        process.execPath,
        [
          cli,
          "citations",
          "verify",
          "--consumer",
          "docs/proposals/future.md",
          "--format",
          "json",
        ],
        { cwd: root, encoding: "utf8" },
      ).catch((error) => error);
      expect(empty.code).toBe(1);
      expect(JSON.parse(empty.stdout).diagnostics[0].code).toBe(
        "CONSUMER_MISSING_OR_OUT_OF_SCOPE",
      );
      expect(empty.stderr).toBe("");

      await writeFile(
        join(root, "docs/proposals/actual.md"),
        created.stdout.trim().split("\n").slice(-1)[0],
      );
      const beforeVerify = await snapshot(root);
      const verified = await execFileAsync(
        process.execPath,
        [
          cli,
          "citations",
          "verify",
          "--consumer",
          "docs/proposals/actual.md",
          "--format",
          "json",
        ],
        { cwd: root, encoding: "utf8" },
      );
      const result = JSON.parse(verified.stdout);
      expect(verified.stderr).toBe("");
      expect(result.schema).toBe("arcshape/citations-v1");
      expect(result.exitCode).toBe(0);
      expect(result.citations[0]).toMatchObject({
        status: "current",
        targetId: "arcshape:IF-CLI",
        navigationStatus: "missing",
      });
      expect(await snapshot(root)).toEqual(beforeVerify);
      await expect(readdir(join(root, ".arcshape"))).rejects.toMatchObject({
        code: "ENOENT",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("uses exit 2 for strict invocation errors and exit 1 without a success pin", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-citation-cli-"));
    try {
      const invalid = await execFileAsync(
        process.execPath,
        [cli, "citations", "verify", "--format", "yaml"],
        { cwd: root, encoding: "utf8" },
      ).catch((error) => error);
      expect(invalid.code).toBe(2);
      expect(invalid.stderr).toContain("must be 'text' or 'json'");
      expect(invalid.stdout).toBe("");

      for (const formatArgs of [[], ["--format", "json"]]) {
        const invalidId = await execFileAsync(
          process.execPath,
          [cli, "citations", "create", "--id", "../bad", ...formatArgs],
          { cwd: root, encoding: "utf8" },
        ).catch((error) => error);
        expect(invalidId.code).toBe(2);
        if (formatArgs.includes("json")) {
          expect(JSON.parse(invalidId.stdout)).toMatchObject({
            operation: "create",
            exitCode: 2,
            diagnostics: [{ code: "INVALID_ID" }],
          });
        } else expect(invalidId.stderr).toContain("INVALID_ID");
      }

      const missing = await execFileAsync(
        process.execPath,
        [cli, "citations", "create", "--id", "IF-MISSING", "--format", "json"],
        { cwd: root, encoding: "utf8" },
      ).catch((error) => error);
      expect(missing.code).toBe(1);
      const payload = JSON.parse(missing.stdout);
      expect(payload.ok).toBe(false);
      expect(payload).not.toHaveProperty("marker");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("verifies an unfinished escaped navigation label within a bounded time", async () => {
    const root = await mkdtemp(join(tmpdir(), "arcshape-citation-nav-"));
    try {
      await mkdir(join(root, "docs/architecture/01-introduction"), {
        recursive: true,
      });
      await mkdir(join(root, "docs/proposals"), { recursive: true });
      await writeFile(
        join(root, "docs/architecture/01-introduction/target.md"),
        artifact,
      );
      const created = await execFileAsync(
        process.execPath,
        [cli, "citations", "create", "--id", "IF-CLI"],
        { cwd: root, encoding: "utf8" },
      );
      const citation = created.stdout.trim().split("\n").at(-1);
      const consumer = `[${"\\".repeat(44)}](<a>\n${citation}`;
      await writeFile(join(root, "docs/proposals/adversarial.md"), consumer);
      const verified = await execFileAsync(
        process.execPath,
        [
          cli,
          "citations",
          "verify",
          "--consumer",
          "docs/proposals/adversarial.md",
          "--format",
          "json",
        ],
        { cwd: root, encoding: "utf8", timeout: 2500 },
      );
      const result = JSON.parse(verified.stdout);
      expect(result.exitCode).toBe(0);
      expect(result.citations[0]).toMatchObject({
        status: "current",
        navigationStatus: "missing",
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

async function snapshot(root) {
  const files = [];
  async function visit(path) {
    for (const entry of (await readdir(path, { withFileTypes: true })).sort(
      (a, b) => a.name.localeCompare(b.name, "en"),
    )) {
      const absolute = join(path, entry.name);
      const relative = absolute.slice(root.length + 1);
      if (entry.isDirectory()) {
        files.push(["directory", relative]);
        await visit(absolute);
      } else if (entry.isFile())
        files.push(["file", relative, await readFile(absolute)]);
      else if (entry.isSymbolicLink())
        files.push(["symlink", relative, await readlink(absolute)]);
    }
  }
  await visit(root);
  return files;
}
