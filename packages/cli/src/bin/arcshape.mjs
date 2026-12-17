#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const packageRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const packageJson = JSON.parse(
  await readFile(join(packageRoot, "package.json"), "utf8"),
);
const [command, ...args] = process.argv.slice(2);

if (command === "--version" || command === "-v") {
  process.stdout.write(`${packageJson.version ?? "0.0.0"}\n`);
} else if (command === "--help" || command === "-h" || command === undefined) {
  printHelp();
} else if (command === "init") {
  try {
    const { runInit } = await import("./init.mjs");
    const result = await runInit(args, { packageRoot });
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape init: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "agents") {
  try {
    const { runAgents } = await import("./agents/commands.mjs");
    const result = await runAgents(args, { packageRoot });
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape agents: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "site") {
  try {
    const { runSite } = await import("./site.mjs");
    const result = await runSite(args, { packageRoot });
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape site: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "session") {
  try {
    const { runSession } = await import("./session.mjs");
    const result = await runSession(args);
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape session: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "validate") {
  try {
    const { runValidate } = await import("./validate.mjs");
    const result = await runValidate(args);
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape validate: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "upgrade") {
  try {
    const { runUpgrade } = await import("./upgrade.mjs");
    const result = await runUpgrade(args);
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape upgrade: ${error.message}\n`);
    process.exitCode = error.exitCode ?? 2;
  }
} else if (command === "sync") {
  try {
    const { runSync } = await import("./sync.mjs");
    const result = await runSync(args);
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape sync: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "index") {
  try {
    const { runArchitectureIndexForCLI } =
      await import("../architecture-artifacts/graph-core.mjs");
    const result = await runArchitectureIndexForCLI(args);
    if (result.status)
      process.stdout.write(`Architecture index: ${result.status}\n`);
    else if (result.path)
      process.stdout.write(`Architecture index written: ${result.path}\n`);
    for (const diagnostic of result.diagnostics ?? [])
      process.stderr.write(
        `${diagnostic.code}: ${diagnostic.file}: ${diagnostic.message}\n`,
      );
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape index: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (command === "citations") {
  try {
    const { runArchitectureCitations } =
      await import("../architecture-artifacts/citations/cli.mjs");
    const result = await runArchitectureCitations(args);
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape citations: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (["artifacts", "graph", "context", "impact"].includes(command)) {
  try {
    const { runArchitectureQueryForCLI } =
      await import("../architecture-artifacts/queries.mjs");
    const result = await runArchitectureQueryForCLI([command, ...args]);
    process.exitCode = result.exitCode;
  } catch (error) {
    process.stderr.write(`arcshape ${command}: ${error.message}\n`);
    process.exitCode = error.exitCode ?? 2;
  }
} else {
  process.stderr.write(`Unknown command: ${command}\n\n`);
  printHelp(process.stderr);
  process.exitCode = 2;
}

function printHelp(stream = process.stdout) {
  stream.write(`ArcShape CLI\n\n`);
  stream.write(`Usage: arcshape <command> [options]\n\n`);
  stream.write(`Commands:\n`);
  stream.write(
    `  init [--target <directory>] [--no-agents | --providers <ids>] [--capabilities <ids>] [--scope project|user] [--dry-run] [--yes]\n`,
  );
  stream.write(
    `  agents detect|list|install|update|uninstall  Manage packaged agent capabilities\n`,
  );
  stream.write(
    `  site build [--docs <directory>] [--out <file>] [--status <state>] [--include-product]  Render the Markdown reader site\n`,
  );
  stream.write(
    `  validate [--docs <directory>] [--links] [--citations]  Validate docs, links, and citations\n`,
  );
  stream.write(
    `  upgrade [--dry-run] [--format text|json] [--root <directory>] [--docs <directory>] [--section-profile <01,...>] | --apply <plan.json> | --rollback <plan.json>\n`,
  );
  stream.write(
    `  sync obsidian|confluence [options]         Sync Markdown to Obsidian or Confluence\n`,
  );
  stream.write(
    `  session <command>                         Track evidence rounds and resume analysis\n`,
  );
  stream.write(
    `  index [--check]                           Build or check the disposable architecture graph index\n`,
  );
  stream.write(
    `  citations create|verify [options]          Create or verify native architecture content pins\n`,
  );
  stream.write(
    `  artifacts list|show <id>                  Discover or read architecture artifacts\n`,
  );
  stream.write(
    `  graph --id <id> [options]                 Show a bounded relation graph; --bulk exports all metadata as JSON\n`,
  );
  stream.write(
    `  context --id <id> [options]               Read a bounded architecture context\n`,
  );
  stream.write(
    `  impact --id <id> [options]                Explain bounded architecture change reach\n`,
  );
  stream.write(
    `  --help, --version                        Show help or the installed version\n\n`,
  );
  stream.write(
    `Run arcshape init from any repository directory. Agent providers and capabilities are selectable.\n`,
  );
}
