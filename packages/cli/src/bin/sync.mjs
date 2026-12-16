import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, writeFile } from "node:fs/promises";
import {
  dirname,
  isAbsolute,
  join,
  parse,
  relative,
  resolve,
  sep,
} from "node:path";
import { runConfluenceSync } from "./confluence.mjs";
import { syncConfluencePages } from "./confluence-pages.mjs";
import { createCanonicalExportProjection } from "../arc42-site/export-projection.mjs";
import {
  captureAtomicOutput,
  captureRegularFileBinding,
  publishRegularFileBinding,
  quarantineRemoveRegularFileBinding,
  releaseRegularFileBinding,
  verifyAtomicOutput,
  verifyRegularFileBinding,
} from "../../assets/archify/renderers/shared/atomic-output.mjs";

const MANIFEST_NAME = ".arcshape-sync.json";

export async function runSync(args) {
  const [provider, ...providerArgs] = args;
  if (provider === "--help" || provider === "-h" || provider === undefined) {
    printHelp();
    return { exitCode: 0 };
  }
  if (provider === "confluence") {
    const options = parseConfluenceOptions(providerArgs);
    if (options.help) {
      printHelp();
      return { exitCode: 0 };
    }
    if (options.spaceId || options.parentId || options.titlePrefix) {
      if (options.pageId)
        throw new Error(
          "use either --page-id or the multi-page --space-id/--parent-id destination",
        );
      return syncConfluencePages(options);
    }
    return runConfluenceSync(options);
  }
  if (provider !== "obsidian")
    throw new Error("supported sync providers: obsidian, confluence");

  const options = parseOptions(providerArgs);
  if (options.help) {
    printHelp();
    return { exitCode: 0 };
  }
  if (!options.vault) throw new Error("sync obsidian requires --vault <path>");

  const repository = resolve(process.cwd());
  const docsRoot = resolve(repository, options.docs ?? "docs/architecture");
  const vaultRoot = resolve(repository, options.vault);
  const relativeTarget = options.path ?? `Architecture/${basename(repository)}`;
  const targetRoot = resolve(vaultRoot, relativeTarget);
  if (!isInside(vaultRoot, targetRoot) || targetRoot === vaultRoot)
    throw new Error("--path must select a child directory inside the vault");
  if (!(await isDirectory(vaultRoot)))
    throw new Error(`Obsidian vault directory does not exist: ${vaultRoot}`);
  if (await hasSymlink(vaultRoot, targetRoot))
    throw new Error("Obsidian target path contains a symbolic link");

  const projection = await createCanonicalExportProjection({
    root: repository,
    docsDir: docsRoot,
    includes: options.include ?? [],
    statuses: options.statuses,
    includeProduct: options.includeProduct,
  });
  const sourceRoots = [
    docsRoot,
    ...projection.includeSelections.map(({ path }) =>
      resolve(repository, path),
    ),
  ];
  const commonRoot = commonAncestor(sourceRoots);
  const sourceFiles = projection.units.map((unit) => ({
    source: unit.source,
    path: relative(commonRoot, resolve(repository, unit.source))
      .split(sep)
      .join("/"),
    content: unit.bytes,
    provenance: unit,
  }));
  if (sourceFiles.length === 0)
    throw new Error(`no Markdown files found under ${docsRoot}`);
  const provenancePath = "_arcshape-provenance.md";
  const sourcePathCollision = sourceFiles.some(
    (source) => source.path === provenancePath,
  );
  const sourceMappings = sourceFiles
    .filter((source) => !source.generated)
    .map((source) => ({
      source: source.source,
      destination: source.path,
      identity: source.provenance?.identity ?? source.source,
    }));
  const provenanceContent = renderVaultProvenance(projection);
  sourceFiles.push({
    path: provenancePath,
    content: Buffer.from(provenanceContent),
    generated: true,
  });
  const preflightConflicts = [];
  const mappedPaths = new Set();
  for (const source of sourceFiles) {
    if (
      !source.path ||
      isAbsolute(source.path) ||
      source.path === ".." ||
      source.path.startsWith(`..${sep}`)
    )
      preflightConflicts.push({
        path: source.source ?? source.path,
        reason: "source mapping escapes the target root",
      });
    if (mappedPaths.has(source.path))
      preflightConflicts.push({
        path: source.path,
        reason: "multiple sources map to the same vault path",
      });
    mappedPaths.add(source.path);
  }
  if (sourcePathCollision)
    preflightConflicts.push({
      path: provenancePath,
      reason: "generated provenance sidecar collides with an authored source",
    });
  for (const selection of projection.blockedIncludes)
    preflightConflicts.push({
      path: selection.path,
      reason: `explicit include is ${selection.state}; excluded or empty content is not exported`,
    });
  const manifestPath = join(targetRoot, MANIFEST_NAME);
  const manifestCapture = await captureVaultFile(manifestPath, vaultRoot);
  if (manifestCapture.status !== "captured")
    throw new Error(
      `cannot safely inspect sync manifest: ${manifestCapture.reason?.code ?? "unknown"}`,
    );
  let manifest;
  try {
    manifest = readManifest(manifestCapture.content);
  } catch (error) {
    releaseVaultCapture(manifestCapture);
    throw error;
  }
  const nextManifest = {
    version: 1,
    files: { ...manifest.files },
    ...(manifest.provenance ? { provenance: manifest.provenance } : {}),
  };
  const created = [];
  const updated = [];
  const unchanged = [];
  const publicationWarnings = [];
  const conflicts = [...preflightConflicts];
  const hasMappingHistory = Array.isArray(manifest.provenance?.mappings);
  const previousMappings = new Map(
    (manifest.provenance?.mappings ?? [])
      .filter(
        (mapping) =>
          typeof mapping?.source === "string" &&
          typeof mapping?.destination === "string",
      )
      .map((mapping) => [mapping.source, mapping.destination]),
  );
  for (const mapping of sourceMappings) {
    const previousDestination = previousMappings.get(mapping.source);
    if (
      previousDestination !== undefined &&
      previousDestination !== mapping.destination
    )
      conflicts.push({
        path: mapping.source,
        reason: `explicit include changes the existing destination mapping from ${previousDestination} to ${mapping.destination}`,
      });
    if (previousDestination === undefined && !hasMappingHistory) {
      const legacyCandidates = legacyMappingCandidates(mapping.source).filter(
        (path) => path !== mapping.destination && manifest.files[path],
      );
      if (legacyCandidates.length)
        conflicts.push({
          path: mapping.source,
          reason: `explicit include makes legacy destination mapping ambiguous with ${legacyCandidates.join(", ")}`,
        });
    }
  }
  const seenSourcePaths = new Set();
  const plan = [];

  for (const source of sourceFiles) {
    seenSourcePaths.add(source.path);
    const destination = resolve(targetRoot, source.path);
    if (!isInside(targetRoot, destination)) {
      conflicts.push({ path: source.path, reason: "resolved outside target" });
      continue;
    }
    if (await hasSymlink(targetRoot, destination)) {
      conflicts.push({
        path: source.path,
        reason: "target path is a symbolic link",
      });
      continue;
    }

    const sourceDigest = digest(source.content);
    const previousDigest = manifest.files[source.path];
    const destinationCapture = await captureVaultFile(destination, vaultRoot);
    if (destinationCapture.status !== "captured") {
      conflicts.push({
        path: source.path,
        reason: `target could not be bound safely: ${destinationCapture.reason?.code ?? "unknown"}`,
      });
      continue;
    }
    const destinationContent = destinationCapture.content;

    if (destinationContent === undefined) {
      plan.push({
        source,
        destination,
        action: "created",
        sourceDigest,
        destinationCapture,
      });
    } else {
      const destinationDigest = digest(destinationContent);
      if (destinationDigest === sourceDigest) {
        plan.push({
          source,
          destination,
          action: "unchanged",
          sourceDigest,
          destinationCapture,
        });
      } else if (
        previousDigest !== undefined &&
        destinationDigest === previousDigest
      ) {
        plan.push({
          source,
          destination,
          action: "updated",
          sourceDigest,
          destinationCapture,
        });
      } else {
        releaseVaultCapture(destinationCapture);
        conflicts.push({
          path: source.path,
          reason: "vault copy has local edits; review or reconcile it manually",
        });
      }
    }
  }

  const orphaned = Object.keys(manifest.files).filter(
    (path) => !seenSourcePaths.has(path),
  );
  if (conflicts.length) {
    releasePlanCaptures(plan);
    releaseVaultCapture(manifestCapture);
    const result = {
      action: options.dryRun ? "dry-run" : "sync",
      provider: "obsidian",
      source: docsRoot,
      target: targetRoot,
      created,
      updated,
      unchanged,
      orphaned,
      conflicts,
      provenance: nextManifest.provenance,
      includeSelections: projection.includeSelections,
      observations: serializeObservations(projection.observations),
    };
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return { exitCode: 1, result };
  }
  if (!options.dryRun) {
    const freshness = await projection.verifyFresh();
    if (!freshness.fresh) {
      releasePlanCaptures(plan);
      releaseVaultCapture(manifestCapture);
      throw new Error("canonical sources changed before vault synchronization");
    }
  }
  let partial = false;
  for (const item of plan) {
    const { source, destination, action, sourceDigest, destinationCapture } =
      item;
    if (action === "unchanged") {
      const verified = verifyVaultCapture(destinationCapture);
      if (verified.status !== "match") {
        conflicts.push({
          path: source.path,
          reason: "vault target changed after synchronization preflight",
        });
        partial = created.length + updated.length > 0;
        break;
      }
      unchanged.push(source.path);
      nextManifest.files[source.path] = sourceDigest;
      if (source.generated) {
        nextManifest.provenance = exportProvenance(projection, sourceMappings);
      }
      continue;
    }
    if (options.dryRun) {
      if (action === "created") created.push(source.path);
      else updated.push(source.path);
      nextManifest.files[source.path] = sourceDigest;
      if (source.generated) {
        nextManifest.provenance = exportProvenance(projection, sourceMappings);
      }
      continue;
    }
    const freshness = await projection.verifyFresh();
    if (!freshness.fresh) {
      conflicts.push({
        path: source.source ?? source.path,
        reason: "canonical sources changed during vault synchronization",
      });
      partial = created.length + updated.length > 0;
      break;
    }
    const published = await publishVaultFile({
      source,
      destination,
      destinationCapture,
      vaultRoot,
    });
    if (
      published.status !== "committed" &&
      published.status !== "committed-with-warning"
    ) {
      conflicts.push({
        path: source.source ?? source.path,
        reason: `vault target changed or could not be published safely: ${published.reason?.code ?? published.status}`,
      });
      partial = created.length + updated.length > 0;
      break;
    }
    if (published.status === "committed-with-warning")
      publicationWarnings.push({
        path: source.path,
        reason: published.cleanupState?.code ?? "staging-cleanup-warning",
      });
    if (action === "created") created.push(source.path);
    else updated.push(source.path);
    nextManifest.files[source.path] = sourceDigest;
    if (source.generated) {
      nextManifest.provenance = {
        ...exportProvenance(projection, sourceMappings),
        ...(partial ? { publicationState: "partial" } : {}),
      };
    }
  }
  if (!options.dryRun && conflicts.length === 0) {
    const finalFreshness = await projection.verifyFresh();
    if (!finalFreshness.fresh) {
      conflicts.push({
        path: docsRoot,
        reason: "canonical sources changed before vault ownership was recorded",
      });
      partial = created.length + updated.length > 0;
    }
  }
  const hasPublishedFiles = created.length + updated.length > 0;
  if (!options.dryRun && hasPublishedFiles && (partial || conflicts.length)) {
    nextManifest.provenance = {
      ...nextManifest.provenance,
      publicationState: "partial",
    };
  }
  const manifestContent = `${JSON.stringify(nextManifest, null, 2)}\n`;
  const manifestChanged =
    manifestCapture.content === undefined ||
    digest(manifestCapture.content) !== digest(Buffer.from(manifestContent));
  if (
    !options.dryRun &&
    (hasPublishedFiles || manifestChanged) &&
    (conflicts.length === 0 || hasPublishedFiles)
  ) {
    // A partial manifest records exactly which projected bytes were published.
    // It may be committed after source drift, but still must match its own
    // preflight target identity and bytes.
    const manifestResult = await publishManifest({
      manifestPath,
      manifestCapture,
      content: manifestContent,
      vaultRoot,
    });
    if (
      manifestResult.status !== "committed" &&
      manifestResult.status !== "committed-with-warning"
    ) {
      conflicts.push({
        path: MANIFEST_NAME,
        reason: `sync manifest changed or could not be published safely: ${manifestResult.reason?.code ?? manifestResult.status}`,
      });
      partial = true;
    }
    if (manifestResult.status === "committed-with-warning")
      publicationWarnings.push({
        path: MANIFEST_NAME,
        reason: manifestResult.cleanupState?.code ?? "staging-cleanup-warning",
      });
  }
  releasePlanCaptures(plan);
  releaseVaultCapture(manifestCapture);

  const result = {
    action: options.dryRun ? "dry-run" : "sync",
    provider: "obsidian",
    source: docsRoot,
    target: targetRoot,
    created,
    updated,
    unchanged,
    orphaned,
    conflicts,
    provenance: nextManifest.provenance,
    includeSelections: projection.includeSelections,
    observations: serializeObservations(projection.observations),
    ...(publicationWarnings.length ? { publicationWarnings } : {}),
    ...(partial ? { publicationState: "partial" } : {}),
  };
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  return { exitCode: conflicts.length ? 1 : 0, result };
}

function printHelp() {
  process.stdout.write(
    "Usage: arcshape sync obsidian --vault <directory> [--docs <directory>] [--include <Markdown-file-or-directory>] [--status <lifecycle>] [--include-product] [--path <vault-subdirectory>] [--dry-run]\n\n",
  );
  process.stdout.write(
    "       arcshape sync confluence --base-url <url> --page-id <id> [--docs <directory>] [--include <Markdown-file-or-directory>] [--status <lifecycle>] [--include-product] [--dry-run]\n",
  );
  process.stdout.write(
    "       arcshape sync confluence --base-url <url> --space-id <id> --parent-id <id> [--docs <directory>] [--include <file-or-directory>] [--status <lifecycle>] [--include-product] [--title-prefix <name>] [--dry-run]\n",
  );
  process.stdout.write(
    "Sync canonical Markdown to Obsidian or Confluence. Multi-page sync creates one page per arc42 section under a parent page.\n",
  );
  process.stdout.write(
    "Vault and page edits are preserved and reported as conflicts. Confluence credentials use CONFLUENCE_EMAIL and CONFLUENCE_API_TOKEN by default.\n",
  );
}

function parseConfluenceOptions(args) {
  const options = { dryRun: false, help: false };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--include-product") options.includeProduct = true;
    else if (
      [
        "--base-url",
        "--page-id",
        "--space-id",
        "--parent-id",
        "--title-prefix",
        "--include",
        "--docs",
        "--status",
        "--email-env",
        "--token-env",
      ].includes(arg)
    ) {
      const value = args[index + 1];
      if (!value || value.startsWith("--"))
        throw new Error(`${arg} requires a value`);
      if (arg === "--base-url") options.baseUrl = value;
      else if (arg === "--page-id") options.pageId = value;
      else if (arg === "--space-id") options.spaceId = value;
      else if (arg === "--parent-id") options.parentId = value;
      else if (arg === "--title-prefix") options.titlePrefix = value;
      else if (arg === "--include") (options.include ??= []).push(value);
      else if (arg === "--docs") options.docs = value;
      else if (arg === "--status") (options.statuses ??= []).push(value);
      else if (arg === "--email-env") options.emailEnv = value;
      else options.tokenEnv = value;
      index += 1;
    } else throw new Error(`Unknown Confluence sync option: ${arg}`);
  }
  return options;
}

function parseOptions(args) {
  const options = { dryRun: false, help: false };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--include-product") options.includeProduct = true;
    else if (
      ["--vault", "--docs", "--include", "--path", "--status"].includes(arg)
    ) {
      const value = args[index + 1];
      if (!value || value.startsWith("--"))
        throw new Error(`${arg} requires a value`);
      if (arg === "--vault") options.vault = value;
      else if (arg === "--docs") options.docs = value;
      else if (arg === "--include") (options.include ??= []).push(value);
      else if (arg === "--status") (options.statuses ??= []).push(value);
      else options.path = value;
      index += 1;
    } else throw new Error(`Unknown sync option: ${arg}`);
  }
  return options;
}

async function captureVaultFile(path, vaultRoot) {
  if (await hasSymlink(vaultRoot, path))
    return {
      status: "unsupported",
      reason: { code: "target-path-contains-symbolic-link" },
    };
  if (!(await isDirectory(dirname(path))))
    return {
      status: "captured",
      kind: "absent",
      content: undefined,
      snapshot: null,
      binding: null,
    };
  const output = captureAtomicOutput(path, {
    requestedEntryPolicy: "regular-or-absent",
  });
  if (output.status !== "captured") return output;
  if (output.snapshot.target.kind === "absent")
    return {
      status: "captured",
      kind: "absent",
      content: undefined,
      snapshot: output.snapshot,
      binding: null,
    };
  const bound = captureRegularFileBinding(path, {
    subject: "obsidian-vault-preflight",
    expectedIdentity: {
      device: output.snapshot.target.device,
      inode: output.snapshot.target.inode,
    },
    expectedMode: output.snapshot.target.mode,
    expectedLinks: 1,
    includeContent: true,
  });
  if (bound.status !== "captured") return bound;
  return {
    status: "captured",
    kind: "file",
    content: bound.content.buffer,
    snapshot: output.snapshot,
    binding: bound.binding,
  };
}

function verifyVaultCapture(capture) {
  if (!capture.snapshot)
    return { status: "match", reason: { code: "parent-not-created-yet" } };
  const output = verifyAtomicOutput(capture.snapshot);
  if (output.status !== "match") return output;
  if (!capture.binding) return output;
  return verifyRegularFileBinding(capture.binding, { expectedLinks: 1 });
}

function releaseVaultCapture(capture) {
  if (capture?.binding) releaseRegularFileBinding(capture.binding);
}

function releasePlanCaptures(plan) {
  for (const item of plan) releaseVaultCapture(item.destinationCapture);
}

async function publishVaultFile({
  source,
  destination,
  destinationCapture,
  vaultRoot,
}) {
  await mkdir(dirname(destination), { recursive: true });
  if (await hasSymlink(vaultRoot, destination))
    return {
      status: "different",
      reason: { code: "target-path-contains-symbolic-link" },
    };
  let snapshot = destinationCapture.snapshot;
  if (snapshot) {
    const verified = verifyVaultCapture(destinationCapture);
    if (verified.status !== "match") return verified;
  } else {
    const output = captureAtomicOutput(destination, {
      requestedEntryPolicy: "regular-or-absent",
    });
    if (output.status !== "captured") return output;
    if (output.snapshot.target.kind !== "absent")
      return {
        status: "different",
        reason: { code: "target-created-after-preflight" },
      };
    snapshot = output.snapshot;
  }
  const candidate = join(
    dirname(destination),
    `.arcshape-sync-stage-${randomUUID()}`,
  );
  await writeFile(candidate, source.content, { flag: "wx", mode: 0o600 });
  const candidateBinding = captureRegularFileBinding(candidate, {
    subject: "obsidian-vault-staging",
    expectedSha256: createHash("sha256").update(source.content).digest("hex"),
    expectedBytes: source.content.byteLength,
    expectedLinks: 1,
  });
  if (candidateBinding.status !== "captured") return candidateBinding;
  try {
    const targetStillBound = verifyVaultCapture(destinationCapture);
    if (targetStillBound.status !== "match") return targetStillBound;
    const slotStillBound = verifyAtomicOutput(snapshot);
    if (slotStillBound.status !== "match") return slotStillBound;
    return publishRegularFileBinding(
      candidateBinding.binding,
      candidate,
      snapshot,
      { subject: "obsidian-vault" },
    );
  } finally {
    const cleanup = quarantineRemoveRegularFileBinding(
      candidateBinding.binding,
      candidate,
      { subject: "obsidian-vault-staging-cleanup" },
    );
    if (cleanup.status !== "removed" && cleanup.status !== "absent") {
      // Publication owns the candidate descriptor until this point. A cleanup
      // warning is reported by the atomic publisher when it preserves a
      // claimant; do not follow or delete an unbound replacement path here.
    }
    releaseRegularFileBinding(candidateBinding.binding);
  }
}

async function publishManifest({
  manifestPath,
  manifestCapture,
  content,
  vaultRoot,
}) {
  const source = { path: MANIFEST_NAME, content: Buffer.from(content) };
  return publishVaultFile({
    source,
    destination: manifestPath,
    destinationCapture: manifestCapture,
    vaultRoot,
  });
}

function readManifest(content) {
  try {
    if (content === undefined) return { version: 1, files: {} };
    const manifest = JSON.parse(content.toString("utf8"));
    if (
      manifest.version !== 1 ||
      manifest.files === null ||
      typeof manifest.files !== "object" ||
      Array.isArray(manifest.files) ||
      Object.values(manifest.files).some(
        (value) =>
          typeof value !== "string" || !/^sha256:[a-f\d]{64}$/.test(value),
      )
    )
      throw new Error("manifest has an unsupported or invalid format");
    if (manifest.provenance !== undefined) {
      const provenance = manifest.provenance;
      if (
        provenance === null ||
        typeof provenance !== "object" ||
        Array.isArray(provenance)
      )
        throw new Error("manifest provenance must be an object");
      if (
        provenance.mappings !== undefined &&
        (!Array.isArray(provenance.mappings) ||
          provenance.mappings.some(
            (mapping) =>
              mapping === null ||
              typeof mapping !== "object" ||
              typeof mapping.source !== "string" ||
              !mapping.source ||
              typeof mapping.destination !== "string" ||
              !mapping.destination ||
              (mapping.identity !== undefined &&
                typeof mapping.identity !== "string"),
          ))
      )
        throw new Error("manifest provenance mappings are invalid");
    }
    return manifest;
  } catch (error) {
    throw new Error(`cannot read sync manifest: ${error.message}`);
  }
}

function digest(content) {
  return `sha256:${createHash("sha256").update(content).digest("hex")}`;
}

function renderVaultProvenance(projection) {
  const observations = projection.observations;
  const lines = [
    "# ArcShape export provenance",
    "",
    `Source snapshot: \`${escapeMarkdown(projection.sourceFingerprint)}\``,
    `Lifecycle selection: ${projection.statuses.map(escapeMarkdown).join(", ") || "none"}`,
    "",
    "Native ArcShape citations and optional ProductShape checks are independent observations. A current pin reports content identity; it does not report approval or implementation conformance.",
    "",
    "| Source | Identity | Lifecycle | Pin | Native | ProductShape |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const unit of projection.units) {
    const observed = observations.get(unit.source) ?? {};
    lines.push(
      `| ${escapeMarkdown(unit.source)} | ${escapeMarkdown(unit.identity)} | ${escapeMarkdown(unit.lifecycle)} | ${escapeMarkdown(unit.pin ?? "unchecked")} | ${formatObservation(observed.native)} | ${formatObservation(observed.product)} |`,
    );
  }
  if (projection.unsupported.length) {
    lines.push("", "## Unsupported or unselected architecture units", "");
    for (const unit of projection.unsupported)
      lines.push(
        `- ${escapeMarkdown(unit.id)} — ${escapeMarkdown(unit.source)}`,
      );
  }
  lines.push(
    "",
    "## Target limitations",
    "",
    "Vault Markdown remains a byte-for-byte source copy, including authored file-relative links and heading fragments. This export does not implement qualified ArcShape Explorer routes, desktop interactions, or interactive native-diagram viewers; native and Mermaid source documents remain readable references.",
    "",
  );
  return lines.join("\n");
}

function exportProvenance(projection, mappings) {
  return {
    version: 1,
    sourceFingerprint: projection.sourceFingerprint,
    statuses: projection.statuses,
    citationCoverage: projection.citationCoverage,
    unsupported: projection.unsupported,
    mappings,
  };
}

function legacyMappingCandidates(source) {
  const parts = source.split("/");
  return parts
    .map((_, index) => parts.slice(index).join("/"))
    .filter((candidate) => candidate !== source);
}

function formatObservation(observation = {}) {
  const state = observation.state ?? "unchecked";
  const asOf = observation.asOf ? ` as of ${observation.asOf}` : "";
  const checked = observation.checked
    ? ` (${observation.checked} checked)`
    : "";
  const cause = observation.cause ? `: ${observation.cause}` : "";
  const availability = observation.availability
    ? `; availability ${observation.availability}`
    : "";
  const citations = (observation.citations ?? [])
    .map((citation) => {
      const target = citation.href ?? citation.targetPath ?? citation.id;
      return `${citation.status ?? "unchecked"}${citation.navigationStatus ? ` / navigation ${citation.navigationStatus}` : ""}${target ? ` → ${target}` : ""}`;
    })
    .join("; ");
  return `${escapeMarkdown(state)}${escapeMarkdown(asOf)}${escapeMarkdown(checked)}${escapeMarkdown(cause)}${escapeMarkdown(availability)}${citations ? `; ${escapeMarkdown(citations)}` : ""}`;
}

function serializeObservations(observations) {
  return Object.fromEntries(observations);
}

function escapeMarkdown(value) {
  return String(value ?? "")
    .replaceAll("|", "\\|")
    .replaceAll("`", "\\`")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\n", " ");
}

function isInside(root, path) {
  const rel = relative(root, path);
  return (
    rel === "" ||
    (!isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`))
  );
}

async function isDirectory(path) {
  try {
    return (await lstat(path)).isDirectory();
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function isSymlink(path) {
  try {
    return (await lstat(path)).isSymbolicLink();
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function hasSymlink(root, path) {
  const parts = relative(root, path).split(sep);
  let current = root;
  for (const part of parts) {
    current = join(current, part);
    if (await isSymlink(current)) return true;
  }
  return false;
}

function basename(path) {
  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? "architecture";
}

function commonAncestor(paths) {
  const [first, ...rest] = paths.map((path) => resolve(path));
  let candidate = first;
  while (rest.some((path) => !isInside(candidate, path))) {
    const parent = dirname(candidate);
    if (parent === candidate) return parse(candidate).root;
    candidate = parent;
  }
  return candidate;
}
