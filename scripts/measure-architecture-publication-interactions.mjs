#!/usr/bin/env node

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import {
  lstat,
  readFile,
  readlink,
  readdir,
  realpath,
  stat,
} from "node:fs/promises";
import { basename, dirname, extname, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox } from "@playwright/test";

const DEFAULTS = Object.freeze({ warmups: 5, samples: 100 });
const GRAPH_CAPS = Object.freeze({ nodes: 120, edges: 300 });
const STATIC_BASE_PATH = "/preview/docs/";

function parseArgs(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (key === "--help" || key === "-h") return { help: true };
    if (
      ![
        "--interactive-dir",
        "--snapshot-file",
        "--workload-manifest",
        "--artifact-id",
        "--source-root",
        "--source-revision",
        "--output",
        "--static-base-path",
      ].includes(key)
    )
      throw new Error(`Unknown argument: ${key}`);
    const value = args[index + 1];
    if (!value || value.startsWith("--"))
      throw new Error(`Missing value for ${key}.`);
    options[key.slice(2).replaceAll("-", "")] = value;
    index += 1;
  }
  for (const key of [
    "interactivedir",
    "snapshotfile",
    "workloadmanifest",
    "sourceroot",
    "sourcerevision",
    "output",
  ]) {
    if (!options[key])
      throw new Error(
        `Required argument is missing: --${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}.`,
      );
  }
  options.staticbasepath = options.staticbasepath ?? STATIC_BASE_PATH;
  if (
    !options.staticbasepath.startsWith("/") ||
    options.staticbasepath === "/" ||
    !options.staticbasepath.endsWith("/") ||
    options.staticbasepath
      .split("/")
      .some((part) => part === "." || part === "..")
  )
    throw new Error(
      "--static-base-path must be a non-root absolute path ending in '/'.",
    );
  return options;
}

function helpText() {
  return `Usage: node scripts/measure-architecture-publication-interactions.mjs \\
  --interactive-dir <folder-output> --snapshot-file <snapshot.html> \\
  --workload-manifest <manifest.json> --source-root <repository> \\
  --source-revision <declared-revision> --output <evidence.json> \\
  [--artifact-id <arcshape:ID>] [--static-base-path /preview/docs/]

Runs the Chromium and Firefox folder/snapshot local-file and non-root static
matrix. Each browser row uses a 1440x900 file viewport or 1920x1080 static
viewport, five warmups, and 100 raw samples per supported interaction. The
reported source revision is a declaration; this script does not attest that
the supplied outputs were built from that revision or qualify the candidate.`;
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function fileIdentity(path) {
  const bytes = await readFile(path);
  return {
    path: resolve(path),
    bytes: bytes.byteLength,
    sha256: sha256(bytes),
  };
}

async function treeIdentity(directory) {
  const root = await realpath(directory);
  const entries = [];
  let totalBytes = 0;
  async function visit(path) {
    for (const entry of (await readdir(path, { withFileTypes: true })).sort(
      (left, right) => left.name.localeCompare(right.name, "en"),
    )) {
      const absolute = resolve(path, entry.name);
      const relativePath = relative(root, absolute).split(sep).join("/");
      const info = await lstat(absolute);
      if (info.isDirectory()) {
        await visit(absolute);
      } else if (info.isFile()) {
        const identity = await fileIdentity(absolute);
        totalBytes += identity.bytes;
        entries.push({
          path: relativePath,
          bytes: identity.bytes,
          sha256: identity.sha256,
        });
      } else if (info.isSymbolicLink()) {
        const target = await readlink(absolute);
        entries.push({ path: relativePath, symbolicLink: target });
      }
    }
  }
  await visit(root);
  const canonical = JSON.stringify(entries);
  return {
    path: root,
    fileCount: entries.filter((entry) => "sha256" in entry).length,
    totalBytes,
    sha256: sha256(canonical),
  };
}

function manifestSummary(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("The workload manifest must contain a JSON object.");
  const counts = {};
  function collectCounts(value, prefix = "") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    for (const [key, nested] of Object.entries(value)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (/count$/i.test(key) && Number.isSafeInteger(nested))
        counts[path] = nested;
      else if (nested && typeof nested === "object")
        collectCounts(nested, path);
    }
  }
  collectCounts(parsed);
  return {
    profile: typeof parsed.profile === "string" ? parsed.profile : null,
    declaredProfiles:
      parsed.profiles && typeof parsed.profiles === "object"
        ? Object.keys(parsed.profiles).sort()
        : [],
    generatorVersion:
      typeof parsed.generatorVersion === "string"
        ? parsed.generatorVersion
        : null,
    counts,
  };
}

async function workloadIdentity(path) {
  const identity = await fileIdentity(path);
  const parsed = JSON.parse(await readFile(path, "utf8"));
  return { ...identity, ...manifestSummary(parsed) };
}

function parseSnapshot(html) {
  const match = html.match(
    /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!match)
    throw new Error("Snapshot is missing arc42-data publication metadata.");
  const parsed = JSON.parse(match[1]);
  if (!parsed.publication || !Array.isArray(parsed.publication.nodes))
    throw new Error("Snapshot publication metadata has no node inventory.");
  return parsed.publication;
}

function contentType(path) {
  return (
    {
      ".css": "text/css",
      ".html": "text/html",
      ".js": "text/javascript",
      ".json": "application/json",
      ".svg": "image/svg+xml",
      ".woff": "font/woff",
      ".woff2": "font/woff2",
    }[extname(path).toLowerCase()] ?? "application/octet-stream"
  );
}

async function serveDirectory(rootDirectory, basePath) {
  const root = await realpath(rootDirectory);
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://127.0.0.1");
      if (!url.pathname.startsWith(basePath)) {
        response.writeHead(404).end("Not found");
        return;
      }
      const decoded = decodeURIComponent(url.pathname.slice(basePath.length));
      const target = resolve(root, decoded || "index.html");
      if (target !== root && !target.startsWith(`${root}${sep}`)) {
        response.writeHead(404).end("Not found");
        return;
      }
      const actual = await realpath(target);
      if (actual !== root && !actual.startsWith(`${root}${sep}`)) {
        response.writeHead(404).end("Not found");
        return;
      }
      const info = await stat(actual);
      if (!info.isFile()) {
        response.writeHead(404).end("Not found");
        return;
      }
      response.writeHead(200, {
        "Content-Type": `${contentType(actual)}; charset=utf-8`,
        "Cache-Control": "no-store",
      });
      response.end(await readFile(actual));
    } catch (error) {
      response
        .writeHead(error.code === "ENOENT" ? 404 : 400)
        .end("Unavailable");
    }
  });
  await new Promise((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveListen);
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}${basePath}`,
    close: () =>
      new Promise((resolveClose, reject) =>
        server.close((error) => (error ? reject(error) : resolveClose())),
      ),
  };
}

function percentile(samples, fraction) {
  const ordered = [...samples].sort((left, right) => left - right);
  return ordered[Math.ceil(ordered.length * fraction) - 1];
}

function summarize(samples) {
  if (!samples.length) return { state: "not-applicable", rawMilliseconds: [] };
  const rawMilliseconds = samples.map((sample) => sample.milliseconds);
  const nodeCounts = samples
    .map((sample) => sample.visibleCounts?.visibleNodes)
    .filter(Number.isFinite);
  const edgeCounts = samples
    .map((sample) => sample.visibleCounts?.visibleEdges)
    .filter(Number.isFinite);
  return {
    state: "measured",
    count: rawMilliseconds.length,
    rawMilliseconds,
    medianMilliseconds: percentile(rawMilliseconds, 0.5),
    p95Milliseconds: percentile(rawMilliseconds, 0.95),
    maximumMilliseconds: Math.max(...rawMilliseconds),
    sampledVisibleCounts:
      nodeCounts.length || edgeCounts.length
        ? {
            nodeCounts,
            edgeCounts,
            peakNodes: nodeCounts.length ? Math.max(...nodeCounts) : null,
            peakEdges: edgeCounts.length ? Math.max(...edgeCounts) : null,
          }
        : null,
    clock:
      "browser performance.now(): input event to observed state and next animation frame",
  };
}

async function readGraphObservation(page) {
  return page.evaluate(() => {
    const visible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== "hidden" &&
        style.display !== "none"
      );
    };
    const nodes = [...document.querySelectorAll(".explorer-node")].filter(
      visible,
    );
    const edges = [...document.querySelectorAll(".explorer-edge")].filter(
      visible,
    );
    const count = document.querySelector(".explorer-center > .explorer-count");
    return {
      visibleNodes: nodes.length,
      visibleEdges: edges.length,
      ids: nodes.map((node) => node.dataset.id),
      matchingNodes: Number(count?.dataset.matchingArtifacts ?? NaN),
      matchingEdges: Number(count?.dataset.matchingRelationships ?? NaN),
      unlabeledNodes: nodes.filter(
        (node) => !node.getAttribute("aria-label")?.trim(),
      ).length,
    };
  });
}

async function armBrowserMeasurement(page, { kind, id, staticMode = false }) {
  await page.evaluate(
    ({ kind: requestedKind, id: requestedId, staticMode: isStatic }) => {
      window.__arcshapeInteractionMeasurement = null;
      const started = new Promise((resolveMeasurement, rejectMeasurement) => {
        const timeout = setTimeout(() => {
          document.removeEventListener(
            requestedKind === "detail" ? "click" : requestedKind,
            onEvent,
            true,
          );
          rejectMeasurement(
            new Error(
              `Timed out waiting for browser ${requestedKind} event on ${requestedId}.`,
            ),
          );
        }, 15000);
        const eventName =
          requestedKind === "focus"
            ? "focus"
            : requestedKind === "hover"
              ? "pointerenter"
              : "click";
        function onEvent(event) {
          const element =
            event.target instanceof Element
              ? event.target
              : event.target?.parentElement;
          const target = element?.closest("[data-id]") ?? null;
          let matches = target?.getAttribute("data-id") === requestedId;
          if (isStatic && requestedKind === "detail") {
            const anchor =
              element?.closest("a[href^='#static-artifact-']") ?? null;
            matches = Boolean(
              anchor &&
              anchor.getAttribute("href") === `#static-artifact-${requestedId}`,
            );
          }
          if (!matches) return;
          const eventTime = performance.now();
          document.removeEventListener(eventName, onEvent, true);
          const conditionIsReady = () => {
            if (requestedKind === "hover")
              return target.classList.contains("is-preview");
            if (requestedKind === "focus")
              return (
                document.activeElement === target &&
                target.classList.contains("is-preview")
              );
            if (isStatic) {
              const article = document.getElementById(
                `static-artifact-${requestedId}`,
              );
              return (
                location.hash === `#static-artifact-${requestedId}` &&
                Boolean(article?.textContent.trim()) &&
                article.getBoundingClientRect().top < innerHeight &&
                article.getBoundingClientRect().bottom > 0
              );
            }
            const detail = document.querySelector(".explorer-detail");
            return (
              detail?.querySelector(".detail-id")?.textContent.trim() ===
                requestedId &&
              Boolean(
                detail
                  .querySelector(".detail-body .doc-body")
                  ?.textContent.trim(),
              )
            );
          };
          const poll = () =>
            requestAnimationFrame(() => {
              if (!conditionIsReady()) {
                poll();
                return;
              }
              requestAnimationFrame(() => {
                clearTimeout(timeout);
                const completedAt = performance.now();
                resolveMeasurement({
                  milliseconds: completedAt - eventTime,
                  observedAt: completedAt,
                  visibleCounts: {
                    visibleNodes: [
                      ...document.querySelectorAll(".explorer-node"),
                    ].filter((node) => {
                      const rect = node.getBoundingClientRect();
                      return rect.width > 0 && rect.height > 0;
                    }).length,
                    visibleEdges: [
                      ...document.querySelectorAll(".explorer-edge"),
                    ].filter((edge) => {
                      const rect = edge.getBoundingClientRect();
                      return rect.width > 0 && rect.height > 0;
                    }).length,
                  },
                });
              });
            });
          poll();
        }
        document.addEventListener(eventName, onEvent, true);
      });
      window.__arcshapeInteractionMeasurement = started;
    },
    { kind, id, staticMode },
  );
}

async function takeBrowserMeasurement(page) {
  return page.evaluate(async () => window.__arcshapeInteractionMeasurement);
}

async function measuredSamples(
  page,
  {
    kind,
    id,
    sampleIds,
    initialPreviousId = id,
    staticMode = false,
    warmups,
    samples,
    action,
    reset,
  },
) {
  const raw = [];
  const warmupResults = [];
  const warmupTargets = [];
  const sampleTargets = [];
  let previousId = initialPreviousId;
  for (let index = 0; index < warmups + samples; index += 1) {
    const targetId = sampleIds
      ? sampleIds[(index + 1) % sampleIds.length]
      : id;
    if (previousId === targetId)
      throw new Error(
        `The ${kind} sample would repeat ${targetId} without an intervening target change.`,
      );
    await reset?.(previousId, targetId);
    await armBrowserMeasurement(page, {
      kind,
      id: targetId,
      staticMode,
    });
    await action(targetId, previousId);
    const result = await takeBrowserMeasurement(page);
    if (!Number.isFinite(result?.milliseconds))
      throw new Error(`Browser did not return a ${kind} timing for ${id}.`);
    previousId = targetId;
    if (index >= warmups) {
      raw.push(result);
      sampleTargets.push(targetId);
    } else {
      warmupResults.push(result);
      warmupTargets.push(targetId);
    }
  }
  return {
    ...summarize(raw),
    warmups: { count: warmupResults.length, targetIds: warmupTargets },
    sampleTargetIds: sampleTargets,
    consecutiveTargetsDiffer:
      [...warmupTargets, ...sampleTargets].every(
        (targetId, index, targets) => index === 0 || targetId !== targets[index - 1],
      ),
  };
}

async function waitForReady(page, selector) {
  await page
    .locator(selector)
    .first()
    .waitFor({ state: "visible", timeout: 30000 });
  return page.evaluate(
    () =>
      new Promise((resolveFrame) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            resolveFrame({
              navigationToReadyMilliseconds: performance.now(),
              timeOrigin: performance.timeOrigin,
            }),
          ),
        ),
      ),
  );
}

async function selectTarget(page, requestedId, manifest) {
  const ids = new Set((manifest.nodes ?? []).map((node) => node.id));
  const chosen =
    requestedId && ids.has(requestedId) ? requestedId : manifest.nodes?.[0]?.id;
  if (!chosen)
    throw new Error("Interactive publication contains no artifact nodes.");
  const search = page.getByRole("searchbox", {
    name: "Search artifact metadata",
  });
  await search.fill(chosen);
  const selector = `.explorer-node[data-id=${JSON.stringify(chosen)}]`;
  const node = page.locator(selector);
  await node.waitFor({ state: "visible", timeout: 15000 });
  await armBrowserMeasurement(page, { kind: "detail", id: chosen });
  await node.click();
  const firstSelection = await takeBrowserMeasurement(page);
  if (!Number.isFinite(firstSelection?.milliseconds))
    throw new Error(
      `Browser did not return the initial detail timing for ${chosen}.`,
    );
  await search.fill("");
  await page.locator(selector).waitFor({ state: "visible", timeout: 15000 });
  const expand = page.getByRole("button", { name: "Expand neighborhood" });
  if (await expand.isVisible()) await expand.click();
  await page.locator(selector).waitFor({ state: "visible", timeout: 15000 });
  return {
    target: {
      requestedId: requestedId ?? null,
      measuredId: chosen,
      requestedIdFound: requestedId ? ids.has(requestedId) : null,
    },
    firstSelection,
  };
}

async function measureInteractive(
  page,
  manifest,
  requestedId,
  warmups,
  samples,
) {
  const selection = await selectTarget(page, requestedId, manifest);
  const target = selection.target;
  const selector = `.explorer-node[data-id=${JSON.stringify(target.measuredId)}]`;
  const node = page.locator(selector);
  const graphAfterSetup = await readGraphObservation(page);
  const hover = await measuredSamples(page, {
    kind: "hover",
    id: target.measuredId,
    warmups,
    samples,
    reset: () => page.mouse.move(0, 0),
    action: () => node.hover(),
  });
  const focus = await measuredSamples(page, {
    kind: "focus",
    id: target.measuredId,
    warmups,
    samples,
    reset: () => page.evaluate(() => document.activeElement?.blur()),
    action: () => node.focus(),
  });
  const closeDetails = async () => {
    const close = page.getByRole("button", { name: "Close details" });
    if (await close.isVisible()) {
      await close.click();
      await page
        .locator(".explorer-detail .detail-id")
        .waitFor({ state: "detached", timeout: 10000 });
    }
  };
  const detail = await measuredSamples(page, {
    kind: "detail",
    id: target.measuredId,
    sampleIds: graphAfterSetup.ids,
    initialPreviousId: target.measuredId,
    warmups,
    samples,
    reset: closeDetails,
    action: (id) => page.locator(`.explorer-node[data-id=${JSON.stringify(id)}]`).click(),
  });
  const countAfterSamples = await readGraphObservation(page);
  return {
    target,
    graph: {
      caps: GRAPH_CAPS,
      afterSetup: graphAfterSetup,
      peakObserved: {
        visibleNodes: Math.max(
          graphAfterSetup.visibleNodes,
          countAfterSamples.visibleNodes,
        ),
        visibleEdges: Math.max(
          graphAfterSetup.visibleEdges,
          countAfterSamples.visibleEdges,
        ),
      },
      atRequestedCap:
        graphAfterSetup.visibleNodes === GRAPH_CAPS.nodes &&
        graphAfterSetup.visibleEdges === GRAPH_CAPS.edges,
      withinCaps:
        graphAfterSetup.visibleNodes <= GRAPH_CAPS.nodes &&
        graphAfterSetup.visibleEdges <= GRAPH_CAPS.edges,
    },
    hover,
    focus,
    detail: {
      firstSelection: {
        milliseconds: selection.firstSelection.milliseconds,
        clock:
          "browser performance.now(): first selection event through loaded body content and next animation frame; browser and OS caches were not cleared",
        cacheState:
          "before warmup sequence; existing browser/OS cache state is retained",
      },
      warmRepeats: {
        ...detail,
        cacheState:
          "after the first selection and five warmups; the selected source unit is present in the page-level unit cache",
      },
    },
  };
}

function snapshotLocalId(manifest, artifactId) {
  const node =
    manifest.nodes.find((entry) => entry.id === artifactId) ??
    manifest.nodes[0];
  return node ? { id: node.id, localId: node.localId } : null;
}

async function measureSnapshot(page, manifest, requestedId, warmups, samples) {
  const target = snapshotLocalId(manifest, requestedId);
  if (!target)
    throw new Error("Snapshot publication contains no artifact nodes.");
  const href = `#static-artifact-${target.localId}`;
  const anchor = page.locator(
    `nav[aria-label="Static artifacts"] a[href=${JSON.stringify(href)}]`,
  );
  await anchor.waitFor({ state: "visible", timeout: 15000 });
  const readyState = await page.evaluate(() => ({
    architectureLinks: document.querySelectorAll(
      'nav[aria-label="Static artifacts"] a',
    ).length,
    articles: document.querySelectorAll("article[id^='static-artifact-']")
      .length,
  }));
  await armBrowserMeasurement(page, {
    kind: "detail",
    id: target.localId,
    staticMode: true,
  });
  await anchor.click();
  const firstSelection = await takeBrowserMeasurement(page);
  if (!Number.isFinite(firstSelection?.milliseconds))
    throw new Error(
      `Browser did not return the initial static detail timing for ${target.id}.`,
    );
  const initialBack = page.locator(
    `#static-artifact-${target.localId} a[href="#"]`,
  );
  if (await initialBack.isVisible()) await initialBack.click();
  await page.waitForFunction(() => location.hash === "");
  const snapshotSampleIds = manifest.nodes.map((node) => node.localId);
  const detail = await measuredSamples(page, {
    kind: "detail",
    id: target.localId,
    sampleIds: snapshotSampleIds,
    initialPreviousId: target.localId,
    staticMode: true,
    warmups,
    samples,
    reset: async (previousId) => {
      const back = page.locator(`#static-artifact-${previousId} a[href="#"]`);
      if (await back.isVisible()) await back.click();
      await page
        .locator(`#static-artifact-${previousId}`)
        .waitFor({ state: "visible" });
    },
    action: (localId) =>
      page
        .locator(`nav[aria-label="Static artifacts"] a[href=${JSON.stringify(`#static-artifact-${localId}`)}]`)
        .click(),
  });
  return {
    target: {
      requestedId: requestedId ?? null,
      measuredId: target.id,
      requestedIdFound: requestedId ? target.id === requestedId : null,
    },
    graph: {
      state: "not-applicable",
      reason:
        "Snapshot output contains a static artifact list and detail articles, not an interactive graph.",
    },
    list: {
      state: "observed",
      visibleLinks: readyState.architectureLinks,
      visibleArticles: readyState.articles,
    },
    hover: {
      state: "not-applicable",
      reason: "Snapshot output has no interactive graph hover behavior.",
    },
    focus: {
      state: "not-applicable",
      reason: "Snapshot output has no interactive graph focus behavior.",
    },
    detail: {
      firstSelection: {
        milliseconds: firstSelection.milliseconds,
        clock:
          "browser performance.now(): first list activation through visible article and next animation frame; article content is already embedded in snapshot HTML",
      },
      warmRepeats: detail,
    },
  };
}

async function runCell({
  browser,
  browserName,
  outputMode,
  transport,
  options,
  folderIdentity,
  snapshotIdentity,
  interactiveManifest,
  snapshotManifest,
  staticServer,
}) {
  const isInteractive = outputMode === "interactive-folder";
  const width = transport === "file" ? 1440 : 1920;
  const height = transport === "file" ? 900 : 1080;
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = { pageErrors: [], consoleErrors: [] };
  page.on("pageerror", (error) => errors.pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.consoleErrors.push(message.text());
  });
  const outputIdentity = isInteractive ? folderIdentity : snapshotIdentity;
  const publication = isInteractive ? interactiveManifest : snapshotManifest;
  const entry = isInteractive
    ? resolve(options.interactivedir, "index.html")
    : resolve(options.snapshotfile);
  const route = isInteractive ? "#/explorer" : "";
  const url =
    transport === "file"
      ? `${pathToFileURL(entry).href}${route}`
      : `${staticServer.baseUrl}${isInteractive ? "index.html" : basename(entry)}${route}`;
  const cellId = `${browserName}-${isInteractive ? "interactive" : "snapshot"}-${transport}`;
  try {
    await page.goto(url, { waitUntil: "load", timeout: 30000 });
    const readiness = await waitForReady(
      page,
      isInteractive ? ".explorer-node" : 'nav[aria-label="Static artifacts"] a',
    );
    const interactions = isInteractive
      ? await measureInteractive(
          page,
          publication,
          options.artifactid,
          DEFAULTS.warmups,
          DEFAULTS.samples,
        )
      : await measureSnapshot(
          page,
          publication,
          options.artifactid,
          DEFAULTS.warmups,
          DEFAULTS.samples,
        );
    return {
      id: cellId,
      status: "executed",
      browser: { name: browserName, version: browser.version() },
      outputMode,
      transport,
      url,
      viewport: { width, height },
      output: outputIdentity,
      readiness: {
        ...readiness,
        clock:
          "browser performance.now() from navigation time origin through two animation frames after the ready condition",
      },
      interactions,
      observedErrors: errors,
      accessibilityObservation: isInteractive
        ? {
            visibleGraphNodes: interactions.graph.afterSetup.visibleNodes,
            unlabeledVisibleGraphNodes:
              interactions.graph.afterSetup.unlabeledNodes,
            scope:
              "visible graph node accessible-name presence only; not a full accessibility audit",
          }
        : {
            state: "not-audited",
            note: "This measurement runner does not perform an accessibility audit.",
          },
      qualificationEligible: false,
    };
  } finally {
    await page.close();
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(helpText());
    return;
  }
  options.interactivedir = resolve(options.interactivedir);
  options.snapshotfile = resolve(options.snapshotfile);
  options.workloadmanifest = resolve(options.workloadmanifest);
  options.sourceroot = resolve(options.sourceroot);
  options.output = resolve(options.output);
  const workload = await workloadIdentity(options.workloadmanifest);
  const folderIdentity = await treeIdentity(options.interactivedir);
  const snapshotIdentity = await fileIdentity(options.snapshotfile);
  const interactiveHtml = await readFile(
    resolve(options.interactivedir, "index.html"),
    "utf8",
  );
  const interactivePublication = interactiveHtml.match(
    /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
  );
  const interactiveData = interactivePublication
    ? JSON.parse(interactivePublication[1])
    : null;
  const interactiveManifest = interactiveData?.publication;
  if (!interactiveManifest?.nodes)
    throw new Error(
      "Interactive output is missing its embedded publication manifest.",
    );
  const snapshotManifest = parseSnapshot(
    await readFile(options.snapshotfile, "utf8"),
  );
  const staticServers = {
    "interactive-folder": await serveDirectory(
      options.interactivedir,
      options.staticbasepath,
    ),
    snapshot: await serveDirectory(
      dirname(options.snapshotfile),
      options.staticbasepath,
    ),
  };
  const browsers = [
    { name: "chromium", type: chromium },
    { name: "firefox", type: firefox },
  ];
  const rows = [];
  try {
    for (const { name, type } of browsers) {
      let browser;
      try {
        browser = await type.launch({
          headless: true,
          args: name === "chromium" ? ["--no-sandbox"] : [],
        });
      } catch (error) {
        for (const outputMode of ["interactive-folder", "snapshot"]) {
          for (const transport of ["file", "static"]) {
            rows.push({
              id: `${name}-${outputMode}-${transport}`,
              status: "blocked",
              reason: `Browser could not launch: ${error.message}`,
              qualificationEligible: false,
            });
          }
        }
        continue;
      }
      try {
        for (const outputMode of ["interactive-folder", "snapshot"]) {
          for (const transport of ["file", "static"]) {
            try {
              rows.push(
                await runCell({
                  browser,
                  browserName: name,
                  outputMode,
                  transport,
                  options,
                  folderIdentity,
                  snapshotIdentity,
                  interactiveManifest,
                  snapshotManifest,
                  staticServer: staticServers[outputMode],
                }),
              );
            } catch (error) {
              rows.push({
                id: `${name}-${outputMode}-${transport}`,
                status: "failed",
                reason: error.message,
                qualificationEligible: false,
              });
            }
          }
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await Promise.all(
      Object.values(staticServers).map((server) => server.close()),
    );
  }
  const packageMetadata = JSON.parse(
    await readFile(
      resolve(options.sourceroot, "packages/cli/package.json"),
      "utf8",
    ),
  );
  const sourceStatus = {
    value: options.sourcerevision,
    status:
      "declared; supplied output-to-source build binding is not independently verified",
    repositoryRoot: options.sourceroot,
    repositoryHead: execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: options.sourceroot,
      encoding: "utf8",
    }).trim(),
    package: { name: packageMetadata.name, version: packageMetadata.version },
  };
  sourceStatus.repositoryHeadMatchesDeclaration =
    sourceStatus.repositoryHead === sourceStatus.value;
  sourceStatus.workingTree = execFileSync(
    "git",
    ["status", "--porcelain", "--untracked-files=no"],
    { cwd: options.sourceroot, encoding: "utf8" },
  ).trim()
    ? "modified"
    : "clean";
  const result = {
    schema: "arcshape/browser-interaction-measurement-v1",
    createdAt: new Date().toISOString(),
    source: sourceStatus,
    workload,
    outputs: {
      interactiveFolder: folderIdentity,
      snapshotFile: snapshotIdentity,
    },
    protocol: {
      warmups: DEFAULTS.warmups,
      samples: DEFAULTS.samples,
      graphCaps: GRAPH_CAPS,
      staticBasePath: options.staticbasepath,
      inputToConditionNextPaint:
        "measured inside the browser with performance.now() from input event through state observation and a subsequent requestAnimationFrame",
      qualificationEligible: false,
    },
    rows,
    status: rows.some((row) => row.status === "failed")
      ? "completed-with-failures"
      : rows.some((row) => row.status === "blocked")
        ? "completed-with-blocked-rows"
        : "completed-diagnostic-only",
  };
  await mkdir(dirname(options.output), { recursive: true });
  await import("node:fs/promises").then(({ writeFile }) =>
    writeFile(options.output, `${JSON.stringify(result, null, 2)}\n`),
  );
  process.stdout.write(
    `${JSON.stringify({ output: options.output, status: result.status, rows: rows.map(({ id, status, reason }) => ({ id, status, reason })) }, null, 2)}\n`,
  );
  if (result.status === "completed-with-failures") process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
