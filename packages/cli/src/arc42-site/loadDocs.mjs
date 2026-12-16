/**
 * loadDocs.mjs — scan an arc42 documentation folder, validate the document contract
 * and parse every section. Mirrors productshape's "honest diagnostics" principle:
 * a broken model fails generation rather than producing a page that silently
 * omits part of the documentation.
 */
import { readdir, realpath } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  join,
  basename,
  dirname,
  sep,
  relative,
  resolve,
  isAbsolute,
} from "node:path";
import * as yaml from "js-yaml";
import { isGeneratedCompanion } from "./bundle-format.mjs";
import {
  parseArtifactMarkdown,
  validateParsedArtifact,
  CURRENT_STATUSES,
  sectionCoverageFor,
} from "../architecture-artifacts/index.mjs";
import {
  loadProjectScope,
  readScopedSource,
} from "../architecture-artifacts/graph.mjs";

const ALLOWED_KEYS = new Set(["title", "arc42-section", "description"]);
const SECTION_FILE = /^(\d{2})-(.+)\.md$/;
const SECTION_DIRECTORY = /^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const SECTION_NUMBERS = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
);

export class Diagnostic extends Error {
  constructor(message) {
    super(message);
    this.name = "Diagnostic";
  }
}

export function isOutsideRoot(path, pathApi = { sep, isAbsolute }) {
  return (
    path === ".." ||
    path.startsWith(`..${pathApi.sep}`) ||
    pathApi.isAbsolute(path)
  );
}

async function resolveDocsRelative(scope, docsDir, requestedPath) {
  let realDocsDir;
  try {
    realDocsDir = await realpath(docsDir);
  } catch {
    return requestedPath;
  }
  const physicalPath = relative(scope.root, realDocsDir);
  if (isOutsideRoot(physicalPath)) return requestedPath;

  const architecturePaths = new Set();
  for (const item of scope.inventory) {
    if (!item.roles?.includes("architecture")) continue;
    let parent = dirname(item.path).split(sep).join("/");
    while (parent && parent !== ".") {
      architecturePaths.add(parent);
      parent = dirname(parent).split(sep).join("/");
    }
  }
  for (const path of [...architecturePaths].sort()) {
    try {
      if ((await realpath(resolve(scope.root, path))) === realDocsDir)
        return path;
    } catch {
      // Stale or unsafe inventory paths remain excluded by the source scope.
    }
  }
  return physicalPath.split(sep).join("/");
}

/**
 * Parse the `---\nkey: value\n---` frontmatter block of a Markdown file.
 * Returns { frontmatter, body } or throws a Diagnostic naming the file.
 */
export function parseFrontmatter(raw, fileName) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) {
    throw new Diagnostic(`${fileName}: missing YAML frontmatter block`);
  }
  let frontmatter;
  try {
    frontmatter = yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) ?? {};
  } catch (error) {
    throw new Diagnostic(
      `${fileName}: unparseable frontmatter: ${error.message}`,
    );
  }
  if (typeof frontmatter !== "object" || Array.isArray(frontmatter)) {
    throw new Diagnostic(`${fileName}: frontmatter must be a mapping`);
  }
  return { frontmatter, body: match[2] };
}

/**
 * Load and validate an arc42 docs folder.
 *
 * Contract:
 *  - README.md exists, optionally has title/description, never `arc42-section`.
 *  - New documentation uses one NN-slug directory per section; its README.md
 *    carries the section frontmatter contract and other Markdown is supporting
 *    material owned by that section.
 *  - The legacy root-level NN-slug.md layout remains supported for migration.
 *  - Each canonical section has exactly the keys: title, arc42-section,
 *    description; arc42-section values are unique and match the number.
 *
 * @param {string} docsDir absolute path to the docs/architecture folder
 * @returns {{ readme: object, sections: object[], stackName: string }}
 */
export async function loadDocs(docsDir, options = {}) {
  docsDir = resolve(docsDir);
  let projectRoot = options.root ? resolve(options.root) : undefined;
  let scopeOptions = options.scopeOptions ?? {};
  if (!projectRoot && options.scope?.root) projectRoot = resolve(process.cwd());
  if (!projectRoot) {
    const canonicalLayout =
      basename(docsDir) === "architecture" &&
      basename(dirname(docsDir)) === "docs";
    projectRoot = canonicalLayout ? resolve(docsDir, "../..") : docsDir;
    if (!canonicalLayout) scopeOptions = { ...scopeOptions, roots: ["."] };
  }
  const requestedDocsRelative = relative(projectRoot, docsDir)
    .split(sep)
    .join("/");
  let sourceScope = options.scope;
  if (!sourceScope) {
    sourceScope = await loadReaderScope(docsDir, projectRoot, scopeOptions);
  }
  let docsRelative = requestedDocsRelative;
  if (options.scope) {
    let requestedRootMatchesScope = false;
    try {
      requestedRootMatchesScope =
        (await realpath(projectRoot)) === sourceScope.root;
    } catch {
      // Retain the verified scope root when the requested root cannot resolve.
    }
    if (!requestedRootMatchesScope)
      docsRelative = relative(sourceScope.root, docsDir).split(sep).join("/");
  }
  docsRelative = await resolveDocsRelative(sourceScope, docsDir, docsRelative);
  const scopeProblems = [
    ...(sourceScope.configDiagnostics ?? []),
    ...(sourceScope.traversalDiagnostics ?? []),
  ];
  if (scopeProblems.length)
    throw new Diagnostic(
      `ArcShape source scope is unsafe or invalid; source symlinks must resolve safely:\n  - ${scopeProblems
        .map(({ file, code, message }) => `${file}: ${code}: ${message}`)
        .join("\n  - ")}`,
    );
  // Consumer discovery can include documents under conventional architecture
  // paths, but that role alone never grants publication eligibility.
  const architectureInventory = sourceScope.inventory.filter((item) =>
    item.roles?.includes("architecture"),
  );
  const sourcePath = (...parts) =>
    [docsRelative, ...parts].filter(Boolean).join("/");
  const inventoryPaths = new Set(architectureInventory.map(({ path }) => path));
  const inventoryByPath = new Map(
    architectureInventory.map((item) => [item.path, item]),
  );
  const sourceBytes = new Map();
  const readSource = async (path) => {
    const item = inventoryByPath.get(path);
    if (!item)
      throw new Diagnostic(`${path}: source is outside the shared inventory`);
    const bytes = await readScopedSource(sourceScope, item);
    if (
      bytes.length !== item.bytes ||
      `sha256:${createHash("sha256").update(bytes).digest("hex")}` !==
        item.rawDigest
    )
      throw new Diagnostic(
        `${path}: SOURCE_CHANGED while reading the shared source inventory`,
      );
    sourceBytes.set(path, bytes);
    return bytes.toString("utf8");
  };
  const includedPrefixes = new Set(inventoryPaths);
  for (const path of inventoryPaths) {
    let parent = dirname(path).split(sep).join("/");
    while (parent && parent !== ".") {
      includedPrefixes.add(parent);
      parent = dirname(parent).split(sep).join("/");
    }
  }
  const included = (path) => inventoryPaths.has(path);
  const includedUnder = (path) => includedPrefixes.has(path);
  const requestedStatuses = options.statuses ?? ["current"];
  if (
    !Array.isArray(requestedStatuses) ||
    requestedStatuses.length === 0 ||
    requestedStatuses.some(
      (status) =>
        typeof status !== "string" || !CURRENT_STATUSES.includes(status),
    )
  )
    throw new Diagnostic(
      `Lifecycle selection must be a non-empty list of admitted statuses (${CURRENT_STATUSES.join(", ")}).`,
    );
  const entries = await readdir(docsDir, { withFileTypes: true });
  const mdFiles = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.md$/i.test(entry.name) &&
        included(sourcePath(entry.name)),
    )
    .map((entry) => entry.name)
    .sort();
  const directoryNames = entries
    .filter(
      (entry) => entry.isDirectory() && includedUnder(sourcePath(entry.name)),
    )
    .map((entry) => entry.name)
    .sort();

  const readmeName = mdFiles.find((name) => name.toLowerCase() === "readme.md");
  if (!readmeName) {
    throw new Diagnostic(
      `${docsDir}: no README.md found — the navigation index is required`,
    );
  }

  const problems = mdFiles
    .filter((name) => name !== readmeName && !SECTION_FILE.test(name))
    .map(
      (name) =>
        `${name}: unexpected root-level Markdown file; use a section directory for supporting material`,
    );
  const sectionFiles = mdFiles.filter((name) => SECTION_FILE.test(name));
  const sectionDirectories = directoryNames.filter((name) =>
    SECTION_DIRECTORY.test(name),
  );
  for (const name of directoryNames) {
    if (/^\d{2}-/.test(name) && !SECTION_DIRECTORY.test(name)) {
      problems.push(
        `${name}: invalid section directory name; use NN-slug with lowercase letters, numbers, and hyphens`,
      );
    }
  }

  // --- README: navigation index, never a section itself.
  const readmeRaw = await readSource(sourcePath(readmeName));
  const readmeParsed = /^---\r?\n/.test(readmeRaw)
    ? parseFrontmatter(readmeRaw, readmeName)
    : { frontmatter: {}, body: readmeRaw };
  for (const key of Object.keys(readmeParsed.frontmatter)) {
    if (key === "arc42-section") {
      problems.push(
        `${readmeName}: README must not carry arc42-section (it is navigation, not a section)`,
      );
    } else if (!["title", "description"].includes(key)) {
      problems.push(`${readmeName}: unexpected frontmatter key "${key}"`);
    }
  }
  for (const key of ["title", "description"]) {
    if (
      key in readmeParsed.frontmatter &&
      (typeof readmeParsed.frontmatter[key] !== "string" ||
        !readmeParsed.frontmatter[key].trim())
    ) {
      problems.push(
        `${readmeName}: ${key} must be a nonempty string when present`,
      );
    }
  }

  // --- Canonical section directories and legacy flat section files.
  const candidates = [
    ...sectionDirectories.map((name) => ({
      kind: "directory",
      name,
      number: SECTION_DIRECTORY.exec(name)[1],
    })),
    ...sectionFiles.map((name) => ({
      kind: "file",
      name,
      number: SECTION_FILE.exec(name)[1],
    })),
  ];
  if (candidates.length === 0) {
    problems.push(
      `${docsDir}: no NN-slug section directories or legacy NN-slug.md section files found`,
    );
  }
  let sectionCoverage;
  try {
    sectionCoverage = sectionCoverageFor(
      sourceScope.config,
      candidates.map(({ number }) => number),
    );
  } catch (error) {
    problems.push(`.arcshape/config.yaml: ${error.message}`);
    sectionCoverage = sectionCoverageFor({}, []);
  }

  let sectionCoverage;
  try {
    sectionCoverage = sectionCoverageFor(
      sourceScope.config,
      candidates.map(({ number }) => number),
    );
  } catch (error) {
    problems.push(`.arcshape/config.yaml: ${error.message}`);
    sectionCoverage = sectionCoverageFor({}, []);
  }

  const sections = [];
  const typedSourcesHandled = new Set();
  const seenNumbers = new Map();
  for (const candidate of candidates) {
    const { kind, name, number } = candidate;
    if (!SECTION_NUMBERS.includes(number)) {
      problems.push(`${name}: section number must be between 01 and 12`);
    }
    if (seenNumbers.has(number)) {
      problems.push(
        `${name}: duplicate section number ${number} (also ${seenNumbers.get(number)})`,
      );
      continue;
    }
    seenNumbers.set(number, name);

    const section =
      kind === "directory"
        ? await readSectionDirectory(
            docsDir,
            name,
            number,
            problems,
            inventoryPaths,
            requestedStatuses,
            docsRelative,
            includedPrefixes,
            typedSourcesHandled,
            readSource,
          )
        : await readSectionFile(
            docsDir,
            name,
            number,
            problems,
            sourcePath(name),
            readSource,
          );
    if (section) sections.push(section);
  }

  for (const number of sectionCoverage.expectedSections) {
    if (!seenNumbers.has(number))
      problems.push(`required arc42 section ${number} is missing`);
  }

  if (problems.length > 0) {
    const error = new Diagnostic(
      `arc42 document contract violations:\n  - ${problems.join("\n  - ")}`,
    );
    error.problems = problems;
    throw error;
  }

  sections.sort((left, right) => left.number.localeCompare(right.number));

  const renderedFiles = new Set([
    readmeName,
    ...sections.flatMap((section) => [
      section.file,
      ...(section.supporting ?? []).map(({ file }) => file),
    ]),
  ]);
  for (const file of typedSourcesHandled) renderedFiles.add(sourcePath(file));
  for (const section of sections) {
    renderedFiles.add(sourcePath(section.file));
    for (const item of section.supporting ?? [])
      renderedFiles.add(sourcePath(item.file));
  }
  for (const item of architectureInventory) {
    if (renderedFiles.has(item.path)) continue;
    let typed = item.classification === "typed-artifact";
    if (!typed) {
      try {
        const raw = await readSource(item.path);
        const parsed = parseArtifactMarkdown(raw, item.path);
        typed = parsed.typed && Object.hasOwn(parsed.metadata ?? {}, "type");
      } catch (error) {
        problems.push(
          `${item.path}: could not classify shared source (${error.message})`,
        );
        continue;
      }
    }
    if (typed)
      problems.push(
        `${item.path}: typed source is in the shared inventory but is not supported by this reader layout`,
      );
  }
  if (problems.length > 0) {
    const error = new Diagnostic(
      `arc42 document contract violations:\n  - ${problems.join("\n  - ")}`,
    );
    error.problems = problems;
    throw error;
  }

  // Derive a name from the docsDir's parent (e.g. .../my-project/docs/architecture → "my-project").
  // Falls back to the docsDir folder name itself if there is no meaningful parent.
  const parent = basename(dirname(docsDir));
  const grandparent = basename(dirname(dirname(docsDir)));
  const stackName =
    parent === "docs" ? grandparent : parent || basename(docsDir);

  return {
    sourceRoot: docsRelative,
    sourceBytes,
    readme: {
      file: readmeName,
      title: String(
        readmeParsed.frontmatter.title ?? "Architecture Documentation",
      ),
      description: String(readmeParsed.frontmatter.description ?? ""),
      body: readmeParsed.body,
    },
    sections,
    sectionCoverage,
    stackName,
  };
}

/**
 * Resolve the source scope used by both the publication graph and its reader
 * bodies. A selected reader directory may replace only the implicit default
 * architecture root; project configuration and explicit roots stay intact.
 */
export async function loadReaderScope(docsDir, projectRoot, scopeOptions = {}) {
  return loadProjectScope(resolve(projectRoot), {
    ...scopeOptions,
    readerDocsDir: resolve(docsDir),
  });
}

async function readSectionDirectory(
  docsDir,
  directory,
  number,
  problems,
  inventoryPaths,
  requestedStatuses,
  docsRelative,
  includedPrefixes,
  typedSourcesHandled,
  readSource,
) {
  const sectionReadme = [docsRelative, directory, "README.md"]
    .filter(Boolean)
    .join("/");
  if (!inventoryPaths.has(sectionReadme)) {
    problems.push(
      `${sectionReadme}: section README is not present in the shared source inventory`,
    );
    return undefined;
  }
  let raw;
  try {
    raw = await readSource(sectionReadme);
  } catch (error) {
    if (error.code === "ENOENT") {
      problems.push(
        `${directory}: missing canonical section README.md; supporting documents cannot define an arc42 section`,
      );
      return undefined;
    }
    throw error;
  }

  let parsed;
  try {
    parsed = parseFrontmatter(raw, `${directory}/README.md`);
  } catch (error) {
    problems.push(error.message);
    return undefined;
  }
  const section = validateSectionFrontmatter(
    parsed,
    `${directory}/README.md`,
    number,
    problems,
  );
  const supporting = await collectSupportingDocuments(
    join(docsDir, directory),
    directory,
    number,
    problems,
    inventoryPaths,
    requestedStatuses,
    docsRelative,
    includedPrefixes,
    typedSourcesHandled,
    readSource,
  );
  return {
    ...section,
    slug: directory.slice(3),
    file: `${directory}/README.md`,
    directory,
    supporting,
  };
}

async function readSectionFile(
  docsDir,
  name,
  number,
  problems,
  sourceFile,
  readSource,
) {
  const raw = await readSource(sourceFile);
  let parsed;
  try {
    parsed = parseFrontmatter(raw, name);
  } catch (error) {
    problems.push(error.message);
    return undefined;
  }
  const section = validateSectionFrontmatter(parsed, name, number, problems);
  return {
    ...section,
    slug: SECTION_FILE.exec(name)[2],
    file: name,
    directory: undefined,
    supporting: [],
  };
}

function validateSectionFrontmatter(parsed, name, number, problems) {
  const fm = parsed.frontmatter;
  for (const key of Object.keys(fm)) {
    if (!ALLOWED_KEYS.has(key))
      problems.push(`${name}: unexpected frontmatter key "${key}"`);
  }
  for (const key of ["title", "arc42-section", "description"]) {
    if (!(key in fm)) {
      problems.push(`${name}: missing required frontmatter key "${key}"`);
    } else if (typeof fm[key] !== "string" || !fm[key].trim()) {
      problems.push(`${name}: ${key} must be a nonempty string`);
    }
  }
  if (fm["arc42-section"] !== undefined && fm["arc42-section"] !== number) {
    problems.push(
      `${name}: arc42-section "${fm["arc42-section"]}" does not match section number ${number}`,
    );
  }
  return {
    number,
    title: String(fm.title ?? name),
    description: String(fm.description ?? ""),
    body: parsed.body,
  };
}

async function collectSupportingDocuments(
  sectionRoot,
  directory,
  number,
  problems,
  inventoryPaths,
  requestedStatuses,
  docsRelative,
  includedPrefixes,
  typedSourcesHandled,
  readSource,
  current = "",
) {
  const entries = await readdir(join(sectionRoot, current), {
    withFileTypes: true,
  });
  const documents = [];
  for (const entry of entries.sort((left, right) =>
    left.name.localeCompare(right.name),
  )) {
    const relativePath = current ? join(current, entry.name) : entry.name;
    const sourceFile = [
      docsRelative,
      directory,
      relativePath.split(sep).join("/"),
    ]
      .filter(Boolean)
      .join("/");
    if (entry.isDirectory()) {
      if (!includedPrefixes.has(sourceFile)) continue;
    } else if (!inventoryPaths.has(sourceFile)) continue;
    if (entry.isDirectory()) {
      documents.push(
        ...(await collectSupportingDocuments(
          sectionRoot,
          directory,
          number,
          problems,
          inventoryPaths,
          requestedStatuses,
          docsRelative,
          includedPrefixes,
          typedSourcesHandled,
          readSource,
          relativePath,
        )),
      );
      continue;
    }
    if (!entry.isFile() || !/\.md$/i.test(entry.name)) continue;
    if (relativePath.split(sep).join("/") === "README.md") continue;

    const file = `${directory}/${relativePath}`.split(sep).join("/");
    const raw = await readSource(sourceFile);
    if (isGeneratedCompanion(raw)) continue;
    let body = raw;
    let artifact;
    if (/^---\r?\n[\s\S]*?\r?\n---\r?\n/.test(raw)) {
      try {
        const parsed = parseFrontmatter(raw, file);
        body = parsed.body;
        const typed = parseArtifactMarkdown(raw, file);
        // Legacy ADRs commonly use an `id` field without ArcShape's `type`;
        // keep those as ordinary supporting documents.
        if (typed.typed && Object.hasOwn(parsed.frontmatter, "type")) {
          typedSourcesHandled.add(file);
          const issues = validateParsedArtifact(typed, {
            file,
            containingSection: number,
          });
          for (const issue of issues)
            problems.push(
              `${file}:${issue.line ? `${issue.line}:` : ""} ${issue.code} ${issue.field}: ${issue.message}`,
            );
          if (!requestedStatuses.includes(typed.metadata.status)) continue;
          artifact = typed.metadata;
          body = typed.body;
        } else if (Object.hasOwn(parsed.frontmatter, "arc42-section"))
          problems.push(
            `${file}: supporting documents cannot carry arc42-section; only ${directory}/README.md defines section ${number}`,
          );
      } catch (error) {
        problems.push(error.message);
      }
    }
    documents.push({
      file,
      relativeFile: relativePath.split(sep).join("/"),
      route: `#/section/${number}/${relativePath
        .split(sep)
        .join("/")
        .replace(/\.md$/i, "")
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`,
      title: supportingTitle(raw, basename(entry.name, ".md")),
      description: "",
      body,
      section: number,
      ...(artifact ? { artifact } : {}),
    });
  }
  return documents;
}

function supportingTitle(raw, fallback) {
  const body = raw.replace(/^---[\s\S]*?---\s*/, "");
  const heading = /^#\s+(.+)$/m.exec(body);
  return heading?.[1]?.trim() || fallback.replace(/[-_]+/g, " ");
}
