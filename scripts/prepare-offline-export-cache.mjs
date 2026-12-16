import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const records = JSON.parse(
  await readFile(
    resolve(
      repositoryRoot,
      "tests/fixtures/export-compatibility/offline-peer-cache-records.json",
    ),
    "utf8",
  ),
);
const npmCli = process.env.npm_execpath;
if (!npmCli) {
  throw new Error("Run this cache preparation through npm run.");
}

for (const [name, record] of Object.entries(records)) {
  if (
    !record.resolved.startsWith("https://registry.npmjs.org/") ||
    !/^sha512-[A-Za-z0-9+/]+=*$/.test(record.integrity)
  ) {
    throw new Error(`Invalid offline peer cache record for ${name}.`);
  }
  await execFileAsync(
    process.execPath,
    [npmCli, "cache", "add", record.resolved],
    {
      encoding: "utf8",
      timeout: 120_000,
    },
  );
}
