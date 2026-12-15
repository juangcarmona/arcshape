import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const block =
  '---\nid: raced\ntype: context-definition\ntitle: Raced\nsummary: Raced\narc42-section: "01"\nstatus: current\ncategory: purpose\ndefinition: Raced\n---\nBody\n';

describe("architecture source descriptor reads", () => {
  it.runIf(process.platform !== "win32")(
    "rejects a regular-file-to-FIFO replacement without blocking the caller",
    async () => {
      const root = await mkdtemp(join(tmpdir(), "arcshape-read-race-"));
      const source = join(root, "docs/architecture/01-introduction/raced.md");
      await mkdir(join(root, "docs/architecture/01-introduction"), {
        recursive: true,
      });
      await writeFile(source, block);
      const graphUrl = new URL(
        "../packages/cli/src/architecture-artifacts/graph.mjs",
        import.meta.url,
      ).href;
      const script = `
        import fs from 'node:fs';
        import { syncBuiltinESMExports } from 'node:module';
        import { execFileSync } from 'node:child_process';
        const target = ${JSON.stringify(source)};
        const originalOpen = fs.promises.open;
        fs.promises.open = async (path, ...args) => {
          if (path === target) {
            fs.unlinkSync(target);
            execFileSync('mkfifo', [target]);
            process.stdout.write('replaced-with-fifo\\n');
          }
          return originalOpen.call(fs.promises, path, ...args);
        };
        syncBuiltinESMExports();
        const { loadProjectScope } = await import(${JSON.stringify(graphUrl)});
        const result = await loadProjectScope(${JSON.stringify(root)});
        process.stdout.write(JSON.stringify(result.traversalDiagnostics.map(({ code }) => code)));
      `;

      try {
        const child = spawn(
          process.execPath,
          ["--input-type=module", "-e", script],
          {
            stdio: ["ignore", "pipe", "pipe"],
          },
        );
        let stdout = "";
        let stderr = "";
        child.stdout.setEncoding("utf8").on("data", (part) => (stdout += part));
        child.stderr.setEncoding("utf8").on("data", (part) => (stderr += part));
        const outcome = await new Promise((resolve) => {
          const timeout = setTimeout(() => {
            child.kill("SIGKILL");
            resolve({ timedOut: true });
          }, 3000);
          child.once("close", (code, signal) => {
            clearTimeout(timeout);
            resolve({ code, signal });
          });
        });
        expect(outcome.timedOut ?? false, stderr).toBe(false);
        expect(outcome.code, stderr).toBe(0);
        expect(stdout).toContain("replaced-with-fifo");
        expect(stdout).toContain("SOURCE_CHANGED");
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
  );
});
