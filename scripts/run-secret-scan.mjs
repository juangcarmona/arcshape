import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import {
  closeSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const scannerImage = "ghcr.io/trufflesecurity/trufflehog:3.99.2";
const introductionCommit = "273b3c42bcaf311724371f70a5d2d06dad51fae5";
const protocolReceiptCommit = "bac062b169fd5d62c254583c9140320181a20838";
const browserQualificationCommit = "73bd3f10ad50f0920822e18d6d2b7b228aa488da";
const browserOutcomeCommit = "c5161e8edd8580a3207d0cf4bc65b385562ee1fe";
const navigationDiagnosticCommit = "1876ce86d0a6ba1cba440898d2982bfd6db42e32";
const packageCommit = "c1fa369a101bf5e801c19d2078d8936e0e0755c4";
const packageSourcePath =
  "packages/cli/assets/capabilities/skills/arc-architecture/references/arc42/03-context-and-scope/tips/tip-3-16-use-the-technical-context-to-describe-protocols-or-channels.md";
const packageReportPath =
  "assets/capabilities/skills/arc-architecture/references/arc42/03-context-and-scope/tips/tip-3-16-use-the-technical-context-to-describe-protocols-or-channels.md";
const protocolReceiptPath =
  "docs/delivery/epic-129/evidence/standalone-runtime-network-97827b8.json";
const browserQualificationPath =
  "docs/delivery/epic-129/evidence/browser-7049210/outcome.json";
const browserOutcomePath =
  "docs/delivery/epic-129/evidence/browser-82454ac7/outcome.json";
const navigationDiagnosticPath =
  "docs/delivery/epic-129/evidence/navigation-diagnostic-22b4f1/series.json";

const reviewedFindings = [
  {
    file: "docs/delivery/issue-139/evidence/large-selected-c1fa369/browser-report.json",
    line: 1214,
  },
  {
    file: "docs/delivery/issue-139/evidence/large-selected-c1fa369/package-verification.json",
    line: 1128,
  },
];

function gitOutput(repositoryRoot, args, options = {}) {
  return execFileSync("git", args, {
    cwd: repositoryRoot,
    encoding: options.encoding ?? "utf8",
    input: options.input,
    maxBuffer: 8 * 1024 * 1024,
    stdio: [options.input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
  });
}

function gitBytes(repositoryRoot, revision, path) {
  return gitOutput(repositoryRoot, ["show", `${revision}:${path}`], {
    encoding: "buffer",
  });
}

function blobAt(repositoryRoot, revision, path) {
  return gitOutput(repositoryRoot, ["rev-parse", `${revision}:${path}`]).trim();
}

function blobForBytes(repositoryRoot, bytes) {
  return gitOutput(repositoryRoot, ["hash-object", "--stdin"], {
    encoding: "utf8",
    input: bytes,
  }).trim();
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function assertReviewedFile(
  repositoryRoot,
  path,
  introducedAt = introductionCommit,
) {
  const historicalBytes = gitBytes(repositoryRoot, introducedAt, path);
  const currentBytes = readFileSync(join(repositoryRoot, path));
  const historicalBlob = blobAt(repositoryRoot, introducedAt, path);
  const currentBlob = blobForBytes(repositoryRoot, currentBytes);

  if (historicalBlob !== currentBlob || !historicalBytes.equals(currentBytes)) {
    throw new Error(`Reviewed file changed since ${introducedAt}: ${path}`);
  }
}

function reportDigest(reportBytes) {
  const report = JSON.parse(reportBytes.toString("utf8"));
  const matches = [];
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    if (value.path === packageReportPath && typeof value.sha256 === "string") {
      matches.push(value.sha256);
    }
    for (const item of Object.values(value)) visit(item);
  };
  visit(report);

  if (matches.length !== 1) {
    throw new Error(
      "Reviewed package report does not contain one matching source entry",
    );
  }
  return matches[0];
}

export function assertReviewedBlob({
  path,
  historicalBlob,
  currentBlob,
  historicalBytes,
  currentBytes,
}) {
  if (historicalBlob !== currentBlob || !historicalBytes.equals(currentBytes)) {
    throw new Error(
      `Reviewed file changed since ${introductionCommit}: ${path}`,
    );
  }
}

function commitsInRange(repositoryRoot, range) {
  const head = range?.head || "HEAD";
  const args = ["rev-list", head];
  if (range?.base) args.push(`^${range.base}`);
  const output = gitOutput(repositoryRoot, args).trim();
  return new Set(output ? output.split(/\r?\n/) : []);
}

export function loadReviewedFindingTuples(repositoryRoot, range) {
  const originalSourceBlob = blobAt(
    repositoryRoot,
    introductionCommit,
    packageSourcePath,
  );
  const packagedSourceBlob = blobAt(
    repositoryRoot,
    packageCommit,
    packageSourcePath,
  );
  const currentSourceBytes = readFileSync(
    join(repositoryRoot, packageSourcePath),
  );
  const introducedSourceBytes = gitBytes(
    repositoryRoot,
    introductionCommit,
    packageSourcePath,
  );
  const packagedSourceBytes = gitBytes(
    repositoryRoot,
    packageCommit,
    packageSourcePath,
  );

  assertReviewedBlob({
    path: packageSourcePath,
    historicalBlob: originalSourceBlob,
    currentBlob: blobForBytes(repositoryRoot, currentSourceBytes),
    historicalBytes: introducedSourceBytes,
    currentBytes: currentSourceBytes,
  });
  assertReviewedBlob({
    path: packageSourcePath,
    historicalBlob: originalSourceBlob,
    currentBlob: packagedSourceBlob,
    historicalBytes: introducedSourceBytes,
    currentBytes: packagedSourceBytes,
  });

  const expectedRaw = sha256(packagedSourceBytes);
  if (
    reportDigest(
      gitBytes(repositoryRoot, introductionCommit, reviewedFindings[0].file),
    ) !== expectedRaw ||
    reportDigest(
      gitBytes(repositoryRoot, introductionCommit, reviewedFindings[1].file),
    ) !== expectedRaw
  ) {
    throw new Error(
      "Reviewed evidence reports do not match the canonical packaged source digest",
    );
  }

  const packageFindings = reviewedFindings.map(({ file, line }) => {
    assertReviewedFile(repositoryRoot, file);
    return {
      file,
      line,
      commit: introductionCommit,
      raw: expectedRaw,
    };
  });

  assertReviewedFile(
    repositoryRoot,
    protocolReceiptPath,
    protocolReceiptCommit,
  );
  const receiptBytes = gitBytes(
    repositoryRoot,
    protocolReceiptCommit,
    protocolReceiptPath,
  );
  const receipt = JSON.parse(receiptBytes.toString("utf8"));
  const protocolDigest = receipt?.provenance?.protocolSha256;
  if (!/^[a-f0-9]{64}$/.test(protocolDigest ?? "")) {
    throw new Error(
      "Reviewed runtime receipt has no canonical protocol digest",
    );
  }

  assertReviewedFile(
    repositoryRoot,
    browserQualificationPath,
    browserQualificationCommit,
  );
  const qualificationBytes = gitBytes(
    repositoryRoot,
    browserQualificationCommit,
    browserQualificationPath,
  );
  const qualification = JSON.parse(qualificationBytes.toString("utf8"));
  const qualificationProtocolDigest = qualification?.probe?.protocolSha256;
  if (!/^[a-f0-9]{64}$/.test(qualificationProtocolDigest ?? "")) {
    throw new Error(
      "Reviewed browser qualification has no canonical protocol digest",
    );
  }

  assertReviewedFile(repositoryRoot, browserOutcomePath, browserOutcomeCommit);
  const browserOutcomeBytes = gitBytes(
    repositoryRoot,
    browserOutcomeCommit,
    browserOutcomePath,
  );
  const browserOutcome = JSON.parse(browserOutcomeBytes.toString("utf8"));
  const outcomeProtocolDigest = browserOutcome?.protocolSha256;
  if (!/^[a-f0-9]{64}$/.test(outcomeProtocolDigest ?? "")) {
    throw new Error(
      "Reviewed browser outcome has no canonical protocol digest",
    );
  }

  assertReviewedFile(
    repositoryRoot,
    navigationDiagnosticPath,
    navigationDiagnosticCommit,
  );
  const navigationDiagnostic = JSON.parse(
    gitBytes(
      repositoryRoot,
      navigationDiagnosticCommit,
      navigationDiagnosticPath,
    ).toString("utf8"),
  );
  // This immutable diagnostic records the same reviewed protocol, not a credential.
  if (navigationDiagnostic.protocolSha256 !== outcomeProtocolDigest) {
    throw new Error("Navigation diagnostic differs from the reviewed protocol");
  }

  const expected = [
    ...packageFindings,
    {
      file: protocolReceiptPath,
      line: 30,
      commit: protocolReceiptCommit,
      raw: protocolDigest,
    },
    // The failed qualification records the digest of its separately retained protocol file.
    {
      file: browserQualificationPath,
      line: 33,
      commit: browserQualificationCommit,
      raw: qualificationProtocolDigest,
    },
    {
      file: browserOutcomePath,
      line: 13,
      commit: browserOutcomeCommit,
      raw: outcomeProtocolDigest,
    },
    {
      file: navigationDiagnosticPath,
      line: 8,
      commit: navigationDiagnosticCommit,
      raw: outcomeProtocolDigest,
    },
  ];
  const scannedCommits = commitsInRange(repositoryRoot, range);
  return expected.filter((finding) => scannedCommits.has(finding.commit));
}

function parseJsonLines(rawOutput) {
  if (rawOutput.length === 0) return [];
  const lines = rawOutput.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  if (lines.some((line) => line.length === 0)) {
    throw new Error("Scanner output contains an empty JSON record");
  }
  return lines.map((line) => {
    try {
      return JSON.parse(line);
    } catch {
      throw new Error("Scanner output contains malformed JSON");
    }
  });
}

function isReviewedFinding(finding, expected) {
  if (!finding || typeof finding !== "object" || Array.isArray(finding)) {
    return false;
  }
  const git = finding?.SourceMetadata?.Data?.Git;
  if (!git || typeof git !== "object") return false;
  return (
    finding.SourceID === 1 &&
    finding.SourceType === 16 &&
    finding.SourceName === "trufflehog - git" &&
    finding.DetectorType === 411 &&
    finding.DetectorName === "ProtocolsIO" &&
    finding.DecoderName === "PLAIN" &&
    finding.Verified === false &&
    finding.Raw === expected.raw &&
    finding.SecretParts?.key === expected.raw &&
    git.commit === expected.commit &&
    git.file === expected.file &&
    git.line === expected.line
  );
}

export function classifySecretScan({
  rawOutput,
  exitCode,
  repositoryRoot,
  range,
}) {
  const findings = parseJsonLines(rawOutput);
  if (exitCode === 0 && findings.length === 0)
    return { accepted: true, findingCount: 0 };
  if (exitCode !== 183)
    return {
      accepted: false,
      reason: "scanner exit status is not an allowed result",
    };

  const expected = loadReviewedFindingTuples(repositoryRoot, range);
  if (expected.length === 0 || findings.length !== expected.length) {
    return {
      accepted: false,
      reason: "finding count differs from the reviewed result",
    };
  }
  const byPath = new Map(expected.map((finding) => [finding.file, finding]));
  for (const finding of findings) {
    const file = finding?.SourceMetadata?.Data?.Git?.file;
    const tuple = byPath.get(file);
    if (!tuple || !isReviewedFinding(finding, tuple)) {
      return {
        accepted: false,
        reason: "scanner returned an unreviewed finding",
      };
    }
    byPath.delete(file);
  }
  if (byPath.size !== 0)
    return { accepted: false, reason: "a reviewed finding is missing" };
  return { accepted: true, findingCount: findings.length };
}

function scanRange(eventName, event) {
  if (eventName === "pull_request") {
    const base = event.pull_request?.base?.sha;
    const head = event.pull_request?.head?.sha;
    if (!base || !head)
      throw new Error("Pull request event is missing base or head commit");
    return { base, head };
  }
  if (eventName === "push") {
    if (!Array.isArray(event.commits))
      throw new Error("Push event is missing its commit list");
    if (event.commits.length === 0) return null;
    const head = event.after;
    const base =
      event.before === "0000000000000000000000000000000000000000"
        ? ""
        : event.before;
    if (!head || (base && !event.before))
      throw new Error("Push event is missing its before or after commit");
    return { base, head };
  }
  if (eventName === "schedule" || eventName === "workflow_dispatch")
    return { base: "", head: "" };
  throw new Error(`Unsupported secret scan event: ${eventName}`);
}

export function hasScannerError(stderr) {
  return stderr.split(/\r?\n/).some((line) => {
    if (!line) return false;
    try {
      const record = JSON.parse(line);
      return record.level === "error" || record.level === "fatal";
    } catch {
      return false;
    }
  });
}

async function runDocker(args, stdoutPath, stderrPath) {
  const stdoutFd = openSync(stdoutPath, "w", 0o600);
  const stderrFd = openSync(stderrPath, "w", 0o600);
  try {
    return await new Promise((resolvePromise, rejectPromise) => {
      const child = spawn("docker", args, {
        stdio: ["ignore", stdoutFd, stderrFd],
      });
      child.once("error", rejectPromise);
      child.once("close", (code, signal) => {
        if (signal)
          rejectPromise(
            new Error(`Scanner process ended from signal ${signal}`),
          );
        else resolvePromise(code);
      });
    });
  } finally {
    closeSync(stdoutFd);
    closeSync(stderrFd);
  }
}

async function main() {
  const repositoryRoot = resolve(process.env.GITHUB_WORKSPACE ?? process.cwd());
  const eventPath = process.env.GITHUB_EVENT_PATH;
  const runnerTemp = process.env.RUNNER_TEMP;
  const eventName = process.env.GITHUB_EVENT_NAME;
  if (!eventPath || !runnerTemp || !eventName) {
    throw new Error("GitHub Actions event and runner paths are required");
  }

  const range = scanRange(
    eventName,
    JSON.parse(readFileSync(eventPath, "utf8")),
  );
  if (range === null) {
    console.log("TruffleHog action semantics: no commits to scan.");
    return;
  }

  const resultDirectory = mkdtempSync(join(runnerTemp, "arcshape-trufflehog-"));
  const stdoutPath = join(resultDirectory, "findings.jsonl");
  const stderrPath = join(resultDirectory, "scanner.stderr");
  try {
    const status = await runDocker(
      [
        "run",
        "--rm",
        "-v",
        `${repositoryRoot}:/tmp`,
        "-w",
        "/tmp",
        scannerImage,
        "git",
        "file:///tmp/",
        "--since-commit",
        range.base,
        "--branch",
        range.head,
        "--fail",
        "--fail-on-scan-errors",
        "--no-update",
        "--no-verification",
        "--json",
      ],
      stdoutPath,
      stderrPath,
    );
    const rawOutput = readFileSync(stdoutPath, "utf8");
    const scannerStderr = readFileSync(stderrPath, "utf8");
    if (hasScannerError(scannerStderr))
      throw new Error("TruffleHog reported a scan error");

    const result = classifySecretScan({
      rawOutput,
      exitCode: status,
      repositoryRoot,
      range,
    });
    if (!result.accepted) throw new Error(result.reason);
    if (result.findingCount === 0)
      console.log("TruffleHog found no findings in the selected Git range.");
    else
      console.log(
        `TruffleHog reported ${result.findingCount} reviewed, unverified digest match(es).`,
      );
  } finally {
    rmSync(resultDirectory, { recursive: true, force: true });
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch((error) => {
    console.error(`Secret scan failed closed: ${error.message}`);
    process.exitCode = 2;
  });
}
