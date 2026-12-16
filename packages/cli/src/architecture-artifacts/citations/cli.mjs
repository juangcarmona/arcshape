import { createArchitectureCitation } from "./create.mjs";
import { verifyArchitectureCitations } from "./verify.mjs";

/** Execute the native read-only architecture citation commands. */
export async function runArchitectureCitations(
  args = [],
  {
    root = process.cwd(),
    stdout = process.stdout,
    stderr = process.stderr,
  } = {},
) {
  try {
    const [command, ...options] = args;
    if (command !== "create" && command !== "verify") {
      throw new Error("Expected 'create' or 'verify'.");
    }
    const parsed = parseOptions(command, options);
    if (parsed.format === "json") {
      if (command === "create") {
        const created = await createArchitectureCitation({
          root: parsed.root ?? root,
          id: parsed.id,
          consumer: parsed.consumer,
        });
        stdout.write(
          `${JSON.stringify({
            schema: "arcshape/citations-v1",
            operation: "create",
            ...created,
            exitCode: creationExitCode(created),
          })}\n`,
        );
        return { exitCode: creationExitCode(created), result: created };
      }
      const verified = await verifyArchitectureCitations({
        root: parsed.root ?? root,
        consumers: parsed.consumers,
      });
      stdout.write(`${JSON.stringify(verified)}\n`);
      return { exitCode: verified.exitCode, result: verified };
    }

    if (command === "create") {
      const created = await createArchitectureCitation({
        root: parsed.root ?? root,
        id: parsed.id,
        consumer: parsed.consumer,
      });
      if (created.ok) stdout.write(`${created.text}\n`);
      else writeDiagnostics(stderr, created.diagnostics);
      return { exitCode: creationExitCode(created), result: created };
    }
    const verified = await verifyArchitectureCitations({
      root: parsed.root ?? root,
      consumers: parsed.consumers,
    });
    stdout.write(formatTextResult(verified));
    return { exitCode: verified.exitCode, result: verified };
  } catch (error) {
    stderr.write(`arcshape citations: ${error.message}\n`);
    return {
      exitCode: 2,
      diagnostics: [{ code: "INVOCATION_INVALID", message: error.message }],
    };
  }
}

function creationExitCode(created) {
  return created.invocationError ? 2 : created.ok ? 0 : 1;
}

function parseOptions(command, args) {
  const single = new Map();
  const consumers = [];
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    if (!option.startsWith("--"))
      throw new Error(`Unexpected argument '${option}'.`);
    if (!new Set(["--id", "--consumer", "--root", "--format"]).has(option))
      throw new Error(`Unknown option '${option}'.`);
    const value = args[index + 1];
    if (typeof value !== "string" || value.startsWith("--"))
      throw new Error(`Option '${option}' requires a value.`);
    index += 1;
    if (option === "--consumer" && command === "verify") {
      consumers.push(value);
      continue;
    }
    if (single.has(option))
      throw new Error(`Option '${option}' may appear only once.`);
    single.set(option, value);
  }
  if (command === "create" && !single.has("--id"))
    throw new Error("Option '--id' is required for citations create.");
  if (command === "verify" && single.has("--id"))
    throw new Error("Option '--id' is only valid for citations create.");
  if (command === "create" && consumers.length > 0)
    throw new Error(
      "Option '--consumer' may appear only once for citations create.",
    );
  const format = single.get("--format") ?? "text";
  if (!new Set(["text", "json"]).has(format))
    throw new Error("Option '--format' must be 'text' or 'json'.");
  return {
    id: single.get("--id"),
    consumer: command === "create" ? single.get("--consumer") : undefined,
    consumers,
    root: single.get("--root"),
    format,
  };
}

function formatTextResult(result) {
  const { coverage, counts } = result;
  const lines = [
    `Coverage: ${coverage.consumerCount} consumers, ${coverage.citationCount} citations${coverage.empty ? " (empty)" : ""}.`,
    `Results: ${Object.entries(counts)
      .map(([status, count]) => `${status}=${count}`)
      .join(" ")}.`,
  ];
  for (const citation of result.citations) {
    const target = citation.targetPath ? ` -> ${citation.targetPath}` : "";
    const identity = citation.targetId ?? "<unparsed identity>";
    const pin = citation.expectedDigest
      ? ` expected ${citation.expectedDigest}${citation.actualDigest ? ` actual ${citation.actualDigest}` : ""}`
      : "";
    lines.push(
      `${citation.consumer}:${citation.line}:${citation.column} ${citation.status} ${identity}${target}${pin}; navigation=${citation.navigationStatus}`,
    );
  }
  for (const item of result.diagnostics) {
    lines.push(
      `${item.code}: ${item.file ?? "<repository>"}${item.line ? `:${item.line}:${item.column}` : ""}: ${item.message}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

function writeDiagnostics(stream, diagnostics = []) {
  for (const item of diagnostics) {
    stream.write(
      `${item.code ?? "CITATION_ERROR"}: ${item.file ?? "<repository>"}: ${item.message}\n`,
    );
  }
}
