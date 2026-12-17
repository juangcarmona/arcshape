import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { loadDocs } from "../arc42-site/loadDocs.mjs";
import {
  legacyProductCitationResult,
  sameRepositoryRelativePath,
  verifyProductProviderCitations,
} from "../product-provider-v1.mjs";
import { validateMarkdownLinks } from "./validate-links.mjs";
import {
  compileArchitectureGraph,
  createProposalGraph,
  readRepositoryEvidence,
  readScopedSource,
  verifyArchitectureGraphSnapshot,
} from "../architecture-artifacts/graph.mjs";
import {
  evaluateArchitectureCitationSources,
  hasLiveCommentNamespace,
  parseArchitectureCitations,
  verifyArchitectureCitations,
} from "../architecture-artifacts/citations/index.mjs";

const SCHEMA_VERSION = "arcshape/validation-v1";

/**
 * Run the shared architecture validation policy.
 * @param {string[]} args CLI arguments after the command name
 * @param {{cwd?: string, productShapeCliPath?: string, emit?: boolean, stdout?: import('node:stream').Writable, stderr?: import('node:stream').Writable}} runtime
 * Set emit:false for a caller that consumes `{ exitCode, result }` directly.
 */
export async function runValidate(args, runtime = {}) {
  return runValidateAttempt(args, runtime, 0);
}

async function runValidateAttempt(args, runtime, attempt) {
  let options;
  try {
    options = parseOptions(args);
  } catch (error) {
    if (runtime.emit !== false)
      (runtime.stderr ?? process.stderr).write(`${error.message}\n`);
    return {
      exitCode: 2,
      result: { valid: false, diagnostics: [error.message] },
    };
  }
  if (options.help) {
    if (runtime.emit !== false)
      (runtime.stdout ?? process.stdout).write(
        "Usage: arcshape validate [--docs <directory>] [--strict] [--links] [--citations] [--proposal <directory>] [--remove <id>] [--expect-base <id=sha256-v1:<64hex>>] [--format text|json]\n\n",
      );
    if (runtime.emit !== false)
      (runtime.stdout ?? process.stdout).write(
        "Validate arc42 structure and typed architecture artifacts. Compatibility mode checks links and citations only when selected; strict mode always checks local links and native citations. ProductShape runs only with --citations and selected PDaC pins or typed productshape bindings. --proposal adds read-only artifacts; repeat --remove ID for guarded removals.\n",
      );
    return { exitCode: 0 };
  }

  const workingDirectory = resolve(runtime.cwd ?? process.cwd());
  const docsDir = resolve(
    workingDirectory,
    options.docs ?? "docs/architecture",
  );
  const docsRelativeToWorkingDirectory = relative(workingDirectory, docsDir);
  const repositoryRoot =
    isAbsolute(docsRelativeToWorkingDirectory) ||
    docsRelativeToWorkingDirectory === ".." ||
    docsRelativeToWorkingDirectory.startsWith(`..${sep}`)
      ? docsDir
      : workingDirectory;
  let docsRelative = relative(workingDirectory, docsDir).split(sep).join("/");
  const scopeOptions = { readerDocsDir: docsDir };
  const checks = {};
  const legacyDiagnostics = [];
  const structuredDiagnostics = [];
  let docs;
  let graphResult;
  let productCitations;
  let nativeReport;
  let effectiveNativeReport;
  let proposalResult;
  let proposalFiles = [];
  let proposalError;

  try {
    graphResult = await compileArchitectureGraph(
      workingDirectory,
      scopeOptions,
    );
  } catch (error) {
    graphResult = {
      graph: null,
      diagnostics: [
        {
          code: "GRAPH_UNAVAILABLE",
          file: ".",
          field: "graph",
          message: error.message,
        },
      ],
    };
  }
  const graphDiagnostics = graphResult.diagnostics ?? [];
  const typedDiagnostics = graphDiagnostics.map((item) =>
    diag(
      item.code ?? "GRAPH_INVALID",
      item.file,
      "error",
      item.message,
      item.field,
    ),
  );
  checks.graph = check(
    graphResult.graph && typedDiagnostics.length === 0 ? "verified" : "invalid",
    true,
    typedDiagnostics,
    {
      nodes: graphResult.graph?.nodes?.length ?? 0,
      edges: graphResult.graph?.edges?.length ?? 0,
    },
  );

  try {
    docs = await loadDocs(docsDir, {
      root: workingDirectory,
      scope: graphResult.scope,
      scopeOptions,
    });
  } catch (error) {
    const problems = error.problems ?? [error.message];
    legacyDiagnostics.push(...problems);
    checks.structure = check(
      "invalid",
      true,
      problems.map((message) =>
        diag("STRUCTURE_INVALID", docsRelative, "error", message),
      ),
    );
  }
  if (docs) checks.structure = check("verified", true);
  if (docs?.sourceRoot) docsRelative = docs.sourceRoot;
  const canonicalRepositoryRoot = graphResult.scope?.root ?? repositoryRoot;

  const selectedLinks = options.mode === "strict" || options.links;
  if (selectedLinks && docs) {
    const documents = [
      docs.readme,
      ...docs.sections.flatMap((section) => [section, ...section.supporting]),
    ];
    try {
      const linkDiagnostics = await validateMarkdownLinks(
        documents,
        canonicalRepositoryRoot,
        docs?.sourceRoot
          ? resolve(canonicalRepositoryRoot, docs.sourceRoot)
          : docsDir,
      );
      checks.links = check(
        linkDiagnostics.length ? "invalid" : "verified",
        true,
        linkDiagnostics.map((message) =>
          diag("LINK_INVALID", docsRelative, "error", message),
        ),
      );
      legacyDiagnostics.push(...linkDiagnostics);
    } catch (error) {
      checks.links = check("unavailable", true, [
        diag("LINK_CHECK_UNAVAILABLE", docsRelative, "error", error.message),
      ]);
    }
  } else {
    checks.links = check("skipped", false);
  }

  const citationDocs = docs
    ? [
        docs.readme,
        ...docs.sections.flatMap((section) => [section, ...section.supporting]),
      ]
    : [];
  const selectedConsumerFiles = (graphResult.scope?.inventory ?? [])
    .filter(
      (item) =>
        item.roles?.includes("consumer") &&
        (item.path === docsRelative ||
          item.path.startsWith(`${docsRelative}/`)),
    )
    .map(({ path }) => path)
    .sort();
  const selectedArchitectureSources = (graphResult.scope?.inventory ?? [])
    .map(({ path }) => path)
    .filter(
      (path) => path === docsRelative || path.startsWith(`${docsRelative}/`),
    )
    .sort();
  const selectedReaderOutsideInventory =
    !docs &&
    !(graphResult.scope?.inventory ?? []).some(
      ({ path }) =>
        path === docsRelative || path.startsWith(`${docsRelative}/`),
    );
  let baseProductConsumers = [];
  let baseConsumerScanError;
  try {
    baseProductConsumers = await virtualConsumersWithReference(
      graphResult.scope,
      new Map(),
      selectedArchitectureSources,
      "pdac:cite",
    );
  } catch (error) {
    baseConsumerScanError = error;
  }
  const nativeRequested = options.mode === "strict" || options.citations;
  if (nativeRequested) {
    const selectedHasNativeReferences = citationDocs.some(
      ({ body = "" }) => parseArchitectureCitations(body).length > 0,
    );
    if (selectedReaderOutsideInventory) {
      checks.nativeCitations = check("unavailable", true, [
        diag(
          "CITATION_SCOPE_UNAVAILABLE",
          docsRelative,
          "error",
          "The selected architecture reader is outside the configured source inventory, so native citation coverage cannot be established.",
        ),
      ]);
    } else if (
      selectedConsumerFiles.length === 0 &&
      !selectedHasNativeReferences
    ) {
      checks.nativeCitations = check("not-applicable", false, [], {
        consumers: 0,
        reason:
          "The selected source scope contains no eligible native consumers or citations.",
      });
    } else {
      try {
        nativeReport = await verifyArchitectureCitations({
          root: canonicalRepositoryRoot,
          consumers:
            selectedConsumerFiles.length > 0
              ? selectedConsumerFiles
              : [
                  [docsRelative, docs?.readme.file ?? "README.md"]
                    .filter(Boolean)
                    .join("/"),
                ],
          scopeOptions,
        });
        effectiveNativeReport = nativeReport;
        const nativeCitations = nativeReport.citations ?? [];
        const states = new Set(nativeCitations.map(({ status }) => status));
        const status =
          nativeReport.counts?.unavailable > 0
            ? "unavailable"
            : nativeReport.exitCode !== 0 && nativeCitations.length === 0
              ? "invalid"
              : nativeCitations.length === 0
                ? "empty"
                : states.has("missing") ||
                    states.has("malformed") ||
                    states.has("unsupported") ||
                    states.has("unavailable")
                  ? "invalid"
                  : states.has("stale")
                    ? "stale"
                    : "verified";
        const nativeDiagnostics = (nativeReport.diagnostics ?? []).map((item) =>
          diag(
            item.code ?? "CITATION_INVALID",
            item.file,
            citationDiagnosticSeverity(item, options.mode),
            item.message,
            item.field,
            item.line,
            item.column,
          ),
        );
        checks.nativeCitations = check(
          status,
          status !== "empty",
          nativeDiagnostics,
          { ...nativeReport.coverage, counts: nativeReport.counts },
        );
      } catch (error) {
        checks.nativeCitations = check("unavailable", true, [
          diag(
            "CITATION_CHECK_UNAVAILABLE",
            docsRelative,
            "error",
            error.message,
          ),
        ]);
      }
    }
  } else checks.nativeCitations = check("skipped", false);

  const proposalRequested =
    options.proposal || options.removals.length || options.expectBase.length;
  if (proposalRequested) {
    try {
      const proposalDirectory = options.proposal
        ? resolve(workingDirectory, options.proposal)
        : undefined;
      const entries = proposalDirectory
        ? await readdir(proposalDirectory, { withFileTypes: true })
        : [];
      proposalFiles = entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
        .map((entry) => resolve(proposalDirectory, entry.name));
      proposalResult = await evaluateProposal({
        root: workingDirectory,
        baseGraph: graphResult.graph,
        baseScope: graphResult.scope,
        proposalFiles,
        removals: options.removals,
        expectBase: options.expectBase,
        docsRelative,
        checkCitations: nativeRequested,
        scopeOptions,
      });
      const validProposal =
        proposalResult.graph && !(proposalResult.diagnostics ?? []).length;
      checks.proposal = check(
        validProposal ? "verified" : "invalid",
        true,
        (proposalResult.diagnostics ?? []).map((item) =>
          diag(
            item.code ?? "PROPOSAL_INVALID",
            item.file,
            "error",
            item.message,
            item.field,
          ),
        ),
        {
          ...(options.proposal ? { directory: options.proposal } : {}),
          files: proposalFiles.length,
          removals: options.removals.length,
        },
      );
      if (nativeRequested) {
        const citationReport = proposalResult.citations;
        const citationCounts = citationReport?.counts ?? {};
        const citationNodes = citationReport?.citations ?? [];
        const citationStates = new Set(
          citationNodes.map(({ status }) => status),
        );
        const citationStatus =
          !citationReport || citationCounts.unavailable > 0
            ? "unavailable"
            : citationCounts.missing > 0 ||
                citationCounts.malformed > 0 ||
                citationCounts.unsupported > 0
              ? "invalid"
              : citationStates.has("stale")
                ? "stale"
                : citationReport.exitCode !== 0
                  ? "invalid"
                  : citationNodes.length === 0
                    ? "empty"
                    : "verified";
        checks.proposalCitations = check(
          citationStatus,
          citationStatus === "invalid" ||
            citationStatus === "unavailable" ||
            citationNodes.length > 0 ||
            citationReport?.exitCode !== 0,
          (citationReport?.diagnostics ?? []).map((item) =>
            diag(
              item.code ?? "PROPOSAL_CITATION_INVALID",
              item.file,
              citationDiagnosticSeverity(item, options.mode),
              item.message,
              item.field,
              item.line,
              item.column,
            ),
          ),
          {
            ...(citationReport?.coverage ?? { checked: 0, empty: true }),
            counts: citationCounts,
          },
        );
      } else {
        checks.proposalCitations = check("skipped", false);
      }
    } catch (error) {
      proposalError = error;
      checks.proposal = check("invalid", true, [
        diag("PROPOSAL_INVALID", options.proposal, "error", error.message),
      ]);
      checks.proposalCitations = check("unavailable", nativeRequested, []);
    }
  }

  if (proposalRequested && nativeRequested && proposalResult?.citations) {
    const report = proposalResult.citations;
    effectiveNativeReport = report;
    const citationNodes = report.citations ?? [];
    const counts = report.counts ?? {};
    const states = new Set(citationNodes.map(({ status }) => status));
    const status =
      counts.unavailable > 0
        ? "unavailable"
        : counts.missing > 0 || counts.malformed > 0 || counts.unsupported > 0
          ? "invalid"
          : states.has("stale")
            ? "stale"
            : report.exitCode !== 0
              ? "invalid"
              : citationNodes.length === 0
                ? "empty"
                : "verified";
    checks.nativeCitations = check(
      status,
      status !== "empty",
      (report.diagnostics ?? []).map((item) =>
        diag(
          item.code ?? "PROPOSAL_CITATION_INVALID",
          item.file,
          citationDiagnosticSeverity(item, options.mode),
          item.message,
          item.field,
          item.line,
          item.column,
        ),
      ),
      {
        ...(report.coverage ?? { checked: 0, empty: true }),
        counts,
        ...(nativeReport
          ? {
              baseObservation: {
                asOf: "base-filesystem-snapshot",
                counts: nativeReport.counts,
                citationCount: nativeReport.citations?.length ?? 0,
              },
            }
          : {}),
      },
    );
  }

  const selectedProductBindings = countProductBindings(
    graphResult.graph,
    selectedArchitectureSources,
  );
  const hasProductReferences = proposalRequested
    ? proposalResult?.graph
      ? proposalResult.productReferences === true ||
        proposalResult.productBindings > 0
      : undefined
    : baseProductConsumers.length > 0 ||
      selectedProductBindings.length > 0 ||
      citationDocs.some(({ body = "" }) =>
        hasLiveCommentNamespace(body, "pdac:cite"),
      );
  if (baseConsumerScanError) {
    checks.productCitations = check("unavailable", true, [
      diag(
        "PRODUCT_CITATION_SOURCE_UNAVAILABLE",
        docsRelative,
        "error",
        `Selected product citation sources could not be read consistently (${baseConsumerScanError.message}).`,
      ),
    ]);
  } else if (proposalRequested && !proposalResult?.graph) {
    checks.productCitations = check("unavailable", true, [
      diag(
        "PROPOSAL_PRODUCT_CITATION_COVERAGE_UNAVAILABLE",
        options.proposal ?? docsRelative,
        "error",
        `Product citation applicability could not be established for the virtual proposal (${proposalError?.message ?? "proposal evaluation failed"}).`,
      ),
    ]);
  } else if (selectedReaderOutsideInventory && options.citations) {
    checks.productCitations = check("unavailable", true, [
      diag(
        "PRODUCT_CITATION_SCOPE_UNAVAILABLE",
        docsRelative,
        "error",
        "The selected architecture reader is outside the configured source inventory, so product citation coverage cannot be established.",
      ),
    ]);
  } else if (!hasProductReferences) {
    checks.productCitations = check("not-applicable", false, [], {
      liveConsumers: 0,
      typedBindings: 0,
    });
  } else if (options.citations) {
    const bindingReferences = proposalRequested
      ? (proposalResult?.productBindingReferences ?? [])
      : selectedProductBindings;
    const productTargets = proposalRequested
      ? (proposalResult?.productTargets ?? [])
      : [
          ...new Set([
            ...baseProductConsumers,
            ...bindingReferences.map(({ source }) => source),
          ]),
        ];
    const effectiveConsumerPaths = new Set(
      (proposalRequested ? proposalResult.scope : graphResult.scope).inventory
        .filter((item) => item.roles?.includes("consumer"))
        .map(({ path }) => path),
    );
    const eligibleTargets = productTargets.filter((path) =>
      effectiveConsumerPaths.has(path),
    );
    const outOfScopeReports = productTargets
      .filter((path) => !effectiveConsumerPaths.has(path))
      .map((consumer) => productScopeUnavailable(consumer));
    const providerReports = eligibleTargets.length
      ? await verifyProposalProductConsumers(
          canonicalRepositoryRoot,
          eligibleTargets,
          runtime.productShapeCliPath,
        )
      : [];
    const proposalProductReports = [
      ...providerReports,
      ...outOfScopeReports,
    ].sort((left, right) => left.consumer.localeCompare(right.consumer, "en"));
    if (proposalProductReports.length)
      productCitations = proposalProductReports[0].result;
    const unverifiedTypedBindings = bindingReferences.filter((binding) => {
      const report = proposalProductReports.find(
        ({ consumer }) => consumer === binding.source,
      )?.result;
      return !report?.citations?.some(
        (citation) =>
          citation.id === binding.id &&
          citation.status === "current" &&
          sameRepositoryRelativePath(citation.source, binding.source),
      );
    });
    const productStatus = aggregateProductStatus(
      "empty",
      proposalProductReports.map(({ result }) => result.status),
      unverifiedTypedBindings.length,
    );
    const productDiagnosticsList = proposalProductReports.flatMap(
      ({ consumer, result }) =>
        productDiagnostics(result, consumer, options.mode),
    );
    checks.productCitations = check(
      productStatus,
      true,
      [
        ...productDiagnosticsList,
        ...(unverifiedTypedBindings.length
          ? [
              diag(
                "PRODUCT_BINDING_UNVERIFIED",
                options.proposal ?? docsRelative,
                "error",
                `${unverifiedTypedBindings.length} typed ProductShape binding(s) lack a current same-consumer PDaC pin for the bound ID; citation verification does not resolve typed metadata bindings.`,
              ),
            ]
          : []),
      ],
      {
        checked: proposalProductReports.reduce(
          (total, { result }) => total + (result.summary?.total ?? 0),
          0,
        ),
        empty: proposalProductReports.every(
          ({ result }) => !result.summary?.total,
        ),
        liveConsumers: proposalResult?.productReferences
          ? proposalResult.productConsumers.length
          : baseProductConsumers.length,
        typedBindings: bindingReferences.length,
        unverifiedTypedBindings: unverifiedTypedBindings.map(
          ({ source, id }) => ({ source, id }),
        ),
        ...(proposalRequested
          ? {
              proposalConsumers: proposalProductReports.map(
                ({ consumer, result }) => ({ consumer, ...result }),
              ),
            }
          : {}),
        consumers: proposalProductReports.map(({ consumer, result }) => ({
          consumer,
          ...result,
        })),
      },
    );
    if (productCitations && proposalRequested) {
      // The first consumer result also supplies the report-level summary.
      // Clone nested consumer records before attaching them to avoid a cycle.
      productCitations = {
        ...productCitations,
        proposalConsumers: proposalProductReports.map(
          ({ consumer, result }) => ({ consumer, result: { ...result } }),
        ),
      };
    }
  } else {
    checks.productCitations = check(
      "not-requested",
      options.mode === "strict",
      [
        ...(options.mode === "strict"
          ? [
              diag(
                "PRODUCT_CITATIONS_REQUIRED_NOT_REQUESTED",
                docsRelative,
                "error",
                "Selected product references or typed ProductShape bindings are present; pass --citations to request ProductShape verification.",
              ),
            ]
          : []),
      ],
      {
        liveConsumers:
          proposalRequested && proposalResult?.productReferences
            ? proposalResult.productConsumers.length
            : baseProductConsumers.length,
        typedBindings: proposalRequested
          ? (proposalResult?.productBindings ?? 0)
          : selectedProductBindings.length,
        bindingState:
          selectedProductBindings.length || proposalResult?.productBindings
            ? "present-unverified"
            : "none",
      },
    );
  }

  if (graphResult?.graph && graphResult.scope) {
    let freshness;
    try {
      freshness = await verifyArchitectureGraphSnapshot(
        { graph: graphResult.graph, scope: graphResult.scope },
        canonicalRepositoryRoot,
        scopeOptions,
      );
    } catch (error) {
      freshness = {
        fresh: false,
        diagnostics: [
          {
            code: "SOURCE_CHANGED",
            file: workingDirectory,
            field: "source",
            message: `Architecture sources could not be rechecked safely (${error.message}).`,
          },
        ],
      };
    }
    const proposalDriftDiagnostics = Object.values(checks)
      .flatMap((item) => item.diagnostics)
      .filter(({ code }) => code === "SOURCE_CHANGED");
    const proposalGuardDiagnostics = [];
    for (const guard of proposalResult?.sourceGuards ?? []) {
      try {
        const bytes = await readRepositoryEvidence(
          proposalResult.scope,
          guard.path,
        );
        const digest = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
        if (digest !== guard.rawDigest)
          proposalGuardDiagnostics.push({
            code: "SOURCE_CHANGED",
            file: guard.path,
            field: "source",
            message: "A proposal source changed during validation.",
          });
      } catch (error) {
        proposalGuardDiagnostics.push({
          code: "SOURCE_CHANGED",
          file: guard.path,
          field: "source",
          message: `A proposal source could not be rechecked safely (${error.message}).`,
        });
      }
    }
    const snapshotDiagnostics = [
      ...(freshness.fresh ? [] : (freshness.diagnostics ?? [])),
      ...proposalDriftDiagnostics,
      ...proposalGuardDiagnostics,
    ];
    const changed = snapshotDiagnostics.some(
      ({ code }) => code === "SOURCE_CHANGED",
    );
    if (changed && attempt === 0)
      return runValidateAttempt(args, runtime, attempt + 1);
    if (snapshotDiagnostics.length) {
      checks.sourceSnapshot = check(
        "unavailable",
        true,
        snapshotDiagnostics.map((item) =>
          diag(
            item.code ?? "GRAPH_SNAPSHOT_INVALID",
            item.file,
            "error",
            item.message,
            item.field,
          ),
        ),
      );
    } else checks.sourceSnapshot = check("verified", true);
  }

  for (const value of Object.values(checks))
    structuredDiagnostics.push(...value.diagnostics);
  const counts = {
    error: structuredDiagnostics.filter(({ severity }) => severity === "error")
      .length,
    warning: structuredDiagnostics.filter(
      ({ severity }) => severity === "warning",
    ).length,
  };
  const failed = Object.values(checks).some((item) => {
    if (!item.required) return false;
    if (item.status === "verified") return false;
    if (item.status === "stale") return options.mode === "strict";
    return true;
  });
  const result = {
    valid: !failed,
    docs: docsDir,
    sections: docs?.sections.length ?? 0,
    ...(docs ? { title: docs.readme.title } : {}),
    diagnostics: legacyDiagnostics,
    ...(productCitations ? { productCitations } : {}),
    schemaVersion: SCHEMA_VERSION,
    mode: options.mode,
    checks,
    coverage: {
      sections: docs?.sectionCoverage ?? {
        profileSource: "unavailable",
        expectedSections: [],
        observedSections: [],
        missingSections: [],
        unlistedSections: [],
      },
      typedArtifacts: {
        nodes: graphResult?.graph?.nodes?.length ?? 0,
        edges: graphResult?.graph?.edges?.length ?? 0,
      },
      nativeCitations: checks.nativeCitations?.coverage ?? {
        checked: 0,
        empty: true,
      },
      productCitations: checks.productCitations?.coverage ?? {
        checked: 0,
        empty: true,
      },
    },
    diagnosticCounts: counts,
    provenance: {
      graph: graphResult?.graph?.schema ?? null,
      nativeCitations: effectiveNativeReport?.schema ?? null,
      productProvider: productCitations?.provider?.provider ?? null,
      proposal:
        options.proposal || options.removals.length || options.expectBase.length
          ? {
              ...(options.proposal ? { directory: options.proposal } : {}),
              removals: options.removals,
              ...(proposalResult?.graph?.overlayFingerprint
                ? {
                    overlayFingerprint: proposalResult.graph.overlayFingerprint,
                  }
                : {}),
            }
          : null,
    },
  };
  if (runtime.emit !== false)
    printResult(result, options.format, {
      stdout: runtime.stdout ?? process.stdout,
      stderr: runtime.stderr ?? process.stderr,
    });
  return { exitCode: result.valid ? 0 : 1, result };
}

function check(status, required, diagnostics = [], coverage) {
  return { status, required, diagnostics, ...(coverage ? { coverage } : {}) };
}

async function virtualConsumersWithReference(
  scope,
  proposalSourceBytes,
  consumerPaths,
  namespace,
) {
  const sourceBytes = new Map(proposalSourceBytes ?? []);
  const matches = [];
  for (const path of consumerPaths) {
    let bytes = sourceBytes.get(path);
    if (!bytes) {
      const item = scope.inventory.find((candidate) => candidate.path === path);
      if (!item)
        throw new Error(
          `Selected virtual consumer '${path}' is not in the proposal inventory.`,
        );
      bytes = await readScopedSource(scope, item);
      sourceBytes.set(path, bytes);
    }
    if (hasLiveCommentNamespace(bytes.toString("utf8"), namespace))
      matches.push(path);
  }
  return matches;
}

function countProductBindings(graph, consumerPaths) {
  const selected = new Set(consumerPaths);
  const productNamespace = "productshape";
  return (graph?.nodes ?? [])
    .filter(({ source, metadata = {} }) => {
      if (!selected.has(source)) return false;
      const binding = metadata["product-ref"] ?? metadata["external-ref"];
      return (
        binding &&
        typeof binding.provider === "string" &&
        binding.provider.toLowerCase() === productNamespace
      );
    })
    .map(({ source, metadata = {} }) => {
      const binding = metadata["product-ref"] ?? metadata["external-ref"];
      return { source, id: binding.id };
    });
}

async function verifyProposalProductConsumers(root, consumers, cliPath) {
  const reports = [];
  for (const consumer of consumers) {
    const outcome = await verifyProductProviderCitations({
      root,
      consumer,
      ...(cliPath ? { cliPath } : {}),
    });
    reports.push({ consumer, result: legacyProductCitationResult(outcome) });
  }
  return reports;
}

function productDiagnostics(result, consumer, mode) {
  return (result.diagnostics ?? []).map((item) =>
    diag(
      item.code ?? "PRODUCT_CITATION_INVALID",
      item.file ?? consumer,
      result.status === "stale" || item.status === "stale"
        ? mode === "strict"
          ? "error"
          : "warning"
        : (item.severity ?? "error"),
      item.message ?? JSON.stringify(item),
      item.field,
      item.line,
      item.column,
    ),
  );
}

function productScopeUnavailable(consumer) {
  return {
    consumer,
    result: {
      status: "unavailable",
      citations: [],
      diagnostics: [
        {
          code: "PRODUCT_CITATION_SCOPE_UNAVAILABLE",
          severity: "error",
          file: consumer,
          message:
            "The selected source contains a ProductShape reference but is outside the configured consumer inventory.",
        },
      ],
      summary: { total: 0 },
      provider: {
        schema: "arcshape/product-provider-v1",
        operation: "citations",
        availability: "unavailable",
        cause: "consumer-out-of-scope",
      },
    },
  };
}

function citationDiagnosticSeverity(item, mode) {
  if (item.code === "PIN_STALE") return mode === "strict" ? "error" : "warning";
  return item.severity ?? "error";
}

function aggregateProductStatus(baseStatus, proposalStatuses, typedBindings) {
  const statuses = [baseStatus, ...proposalStatuses].map((status) =>
    status === "skipped" ? "unavailable" : status,
  );
  if (statuses.includes("invalid")) return "invalid";
  if (statuses.includes("unavailable")) return "unavailable";
  if (statuses.includes("unsupported")) return "unsupported";
  if (typedBindings > 0) return "unsupported";
  if (statuses.includes("stale")) return "stale";
  if (statuses.every((status) => status === "empty")) return "empty";
  return "verified";
}

async function evaluateProposal({
  root,
  baseGraph,
  baseScope,
  proposalFiles,
  removals,
  expectBase,
  docsRelative,
  checkCitations,
  scopeOptions,
}) {
  const overlay = await createProposalGraph(baseGraph, proposalFiles, {
    root,
    removals,
    expectBase,
  });
  if (!overlay.graph) return overlay;

  let citations;
  if (checkCitations) {
    const sourceBytes = new Map(overlay.sourceBytes ?? []);
    const proposalPaths = new Set(sourceBytes.keys());
    const consumers = (overlay.scope.inventory ?? [])
      .filter(
        (item) =>
          item.roles?.includes("consumer") &&
          (item.path === docsRelative ||
            item.path.startsWith(`${docsRelative}/`) ||
            proposalPaths.has(item.path)),
      )
      .map(({ path }) => path)
      .sort();
    const requiredPaths = new Set([
      ...consumers,
      ...overlay.graph.nodes.map(({ source }) => source),
    ]);
    let readFailure;
    for (const path of [...requiredPaths].sort()) {
      if (sourceBytes.has(path)) continue;
      const item = overlay.scope.inventory.find(
        (candidate) => candidate.path === path,
      );
      try {
        if (!item) throw new Error("SOURCE_SCOPE_MISSING");
        sourceBytes.set(path, await readScopedSource(overlay.scope, item));
      } catch (error) {
        readFailure = {
          code: "SOURCE_CHANGED",
          file: path,
          message: `Selected virtual citation source could not be read consistently (${error.message}).`,
        };
        break;
      }
    }
    if (readFailure) {
      return { ...overlay, graph: null, diagnostics: [readFailure] };
    }
    citations = evaluateArchitectureCitationSources({
      graph: overlay.graph,
      scope: overlay.scope,
      sourceBytes,
      consumers,
      source: "proposal",
    });
  }

  const effectiveConsumers = (overlay.scope.inventory ?? [])
    .filter(
      (item) =>
        item.path === docsRelative ||
        item.path.startsWith(`${docsRelative}/`) ||
        (overlay.sourceBytes ?? new Map()).has(item.path),
    )
    .map(({ path }) => path);
  const productConsumers = await virtualConsumersWithReference(
    overlay.scope,
    overlay.sourceBytes,
    effectiveConsumers,
    "pdac:cite",
  );
  const productBindingReferences = countProductBindings(
    overlay.graph,
    effectiveConsumers,
  );
  const productTargets = [
    ...new Set([
      ...productConsumers,
      ...productBindingReferences.map(({ source }) => source),
    ]),
  ].sort();

  const freshness = await verifyArchitectureGraphSnapshot(
    { graph: baseGraph, scope: overlay.baseScope ?? baseScope },
    root,
    scopeOptions,
  );
  const finalDiagnostics = [...(freshness.diagnostics ?? [])];
  for (const guard of overlay.sourceGuards ?? []) {
    try {
      const bytes = await readRepositoryEvidence(overlay.scope, guard.path);
      const digest = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
      if (digest !== guard.rawDigest)
        finalDiagnostics.push({
          code: "SOURCE_CHANGED",
          file: guard.path,
          field: "source",
          message: "A proposal source changed after citation evaluation.",
        });
    } catch (error) {
      finalDiagnostics.push({
        code: "SOURCE_CHANGED",
        file: guard.path,
        field: "source",
        message: `A proposal source could not be rechecked safely (${error.message}).`,
      });
    }
  }
  if (!freshness.fresh && !finalDiagnostics.length)
    finalDiagnostics.push({
      code: "SOURCE_CHANGED",
      file: String(root),
      field: "source",
      message:
        "The base architecture snapshot changed after citation evaluation.",
    });
  if (finalDiagnostics.length) {
    return { ...overlay, graph: null, diagnostics: finalDiagnostics };
  }
  return {
    ...overlay,
    citations,
    productReferences: productConsumers.length > 0,
    productConsumers,
    productBindings: productBindingReferences.length,
    productBindingReferences,
    productTargets,
  };
}

function diag(code, file, severity, message, field, line, column) {
  return {
    code,
    severity,
    ...(file ? { file } : {}),
    ...(field ? { field } : {}),
    ...(Number.isInteger(line) ? { line } : {}),
    ...(Number.isInteger(column) ? { column } : {}),
    message,
  };
}

function printResult(result, format, streams = {}) {
  const stdout = streams.stdout ?? process.stdout;
  const stderr = streams.stderr ?? process.stderr;
  if (format === "json") {
    stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }
  const output = result.valid ? stdout : stderr;
  output.write(
    `${result.valid ? "Valid" : "Invalid"} arc42 documentation (${result.docs}): ${result.sections} section(s)\n`,
  );
  for (const [name, item] of Object.entries(result.checks))
    output.write(`  ${item.status.padEnd(16)} ${name}\n`);
  for (const diagnostic of Object.values(result.checks).flatMap(
    ({ diagnostics }) => diagnostics,
  ))
    (diagnostic.severity === "warning" ? stdout : stderr).write(
      `  - ${diagnostic.severity} ${diagnostic.code} ${diagnostic.file ?? ""}: ${diagnostic.message}\n`,
    );
}

function parseOptions(args) {
  const options = {
    format: "text",
    mode: "compatibility",
    removals: [],
    expectBase: [],
    help: false,
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--strict") options.mode = "strict";
    else if (arg === "--links") options.links = true;
    else if (arg === "--citations") options.citations = true;
    else if (
      [
        "--docs",
        "--format",
        "--proposal",
        "--remove",
        "--expect-base",
      ].includes(arg)
    ) {
      const value = args[index + 1];
      if (!value || value.startsWith("--"))
        throw new Error(`${arg} requires a value`);
      if (arg === "--docs") options.docs = value;
      else if (arg === "--format") {
        if (value !== "text" && value !== "json")
          throw new Error("--format must be text or json");
        options.format = value;
      } else if (arg === "--proposal") options.proposal = value;
      else if (arg === "--remove") options.removals.push(value);
      else options.expectBase.push(value);
      index += 1;
    } else throw new Error(`Unknown validate option: ${arg}`);
  }
  return options;
}
