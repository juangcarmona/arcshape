import { createServer } from "node:http";
import {
  copyFile,
  mkdir,
  mkdtemp,
  realpath,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  chromium,
  expect as playwrightExpect,
  firefox,
} from "@playwright/test";

const repository = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tempRoots = [];
const artifactId = "arcshape:IF-RESERVE";
const originalSource = "docs/architecture/05-section-05/f-core/IF-RESERVE.md";
const movedSource =
  "docs/architecture/05-section-05/f-core/contracts/IF-RESERVE.md";

afterEach(async () => {
  await Promise.all(
    tempRoots
      .splice(0)
      .map((root) => rm(root, { recursive: true, force: true })),
  );
});

describe("architecture publication stable artifact routing", () => {
  it("keeps a moved F-CORE identity routable in file and non-root modes with retryable detail loading", async () => {
    const root = await makeFcoreRepository();
    const beforeFolder = join(root, "before", "folder");
    const beforeSnapshot = join(root, "before", "snapshot.html");
    buildSite(root, beforeFolder, "interactive");
    buildSite(root, beforeSnapshot, "snapshot");
    const beforeManifest = await readFileManifest(beforeFolder);
    expect(beforeManifest.nodes).toHaveLength(25);
    expect(beforeManifest.nodes.map((node) => node.id)).toContain(artifactId);
    const originalNode = beforeManifest.nodes.find(
      (node) => node.id === artifactId,
    );
    expect(originalNode.source).toBe(originalSource);

    const sourcePath = join(root, originalSource);
    const movedPath = join(root, movedSource);
    await mkdir(dirname(movedPath), { recursive: true });
    await rename(sourcePath, movedPath);

    const folder = join(root, "after", "folder");
    const snapshot = join(root, "after", "snapshot.html");
    buildSite(root, folder, "interactive");
    buildSite(root, snapshot, "snapshot");
    const manifest = await readFileManifest(folder);
    const snapshotManifest = await readSnapshotManifest(snapshot);
    const movedNode = manifest.nodes.find((node) => node.id === artifactId);
    const movedSnapshotNode = snapshotManifest.nodes.find(
      (node) => node.id === artifactId,
    );
    expect(movedNode).toBeDefined();
    expect(movedSnapshotNode).toMatchObject({
      id: artifactId,
      source: movedSource,
      sourceDigest: originalNode.sourceDigest,
    });
    expect(movedNode.source).toBe(movedSource);
    expect(movedNode.id).toBe(originalNode.id);
    expect(movedNode.sourceDigest).toBe(originalNode.sourceDigest);

    const unit = manifest.units.find((entry) => entry.source === movedSource);
    expect(unit).toBeDefined();
    const unitResourcePath = join(folder, "units", `${unit.key}.js`);
    const unitResource = await readFile(unitResourcePath);
    const route = `#/artifact/${encodeURIComponent(artifactId)}`;
    expect(route).toBe("#/artifact/arcshape%3AIF-RESERVE");

    for (const browserType of [chromium, firefox]) {
      const browser = await browserType.launch({
        headless: true,
        args: browserType === chromium ? ["--no-sandbox"] : [],
      });
      try {
        const filePage = await browser.newPage();
        await filePage.goto(
          `${pathToFileURL(join(folder, "index.html")).href}${route}`,
        );
        await playwrightExpect(filePage.locator(".doc-body")).toContainText(
          "Evidence: this is an authored synthetic contract example",
        );
        const routeRoundTrip = await filePage.evaluate(
          (id) => ({
            route: window.arcshapePublication.artifactRoute(id),
            parsed: window.arcshapePublication.parseArtifactRoute(
              window.arcshapePublication.artifactRoute(id),
            ),
          }),
          artifactId,
        );
        expect(routeRoundTrip).toEqual({ route, parsed: artifactId });

        await filePage.goto(
          `${pathToFileURL(join(folder, "index.html")).href}#/explorer`,
        );
        await playwrightExpect(
          filePage.locator('.explorer-node[data-id="arcshape:IF-RESERVE"]'),
        ).toBeVisible();
        await filePage
          .getByRole("button", { name: "Fit visible graph" })
          .click();
        await filePage
          .locator('.explorer-node[data-id="arcshape:IF-RESERVE"]')
          .click();
        await playwrightExpect(
          filePage.locator(".explorer-detail .detail-id"),
        ).toContainText(artifactId);
        await playwrightExpect(
          filePage.locator(".explorer-detail .detail-body .doc-body"),
        ).toContainText(
          "Evidence: this is an authored synthetic contract example",
        );
        await playwrightExpect(
          filePage.locator(".explorer-detail"),
        ).toContainText(movedSource);
        await filePage.close();

        const snapshotPage = await browser.newPage();
        await snapshotPage.goto(`${pathToFileURL(snapshot).href}${route}`);
        await playwrightExpect(snapshotPage.locator(".doc-body")).toContainText(
          "Evidence: this is an authored synthetic contract example",
        );
        await snapshotPage.close();

        await rm(unitResourcePath);
        const { server, baseUrl, requestedPaths } = await serveFolder(folder);
        try {
          const page = await browser.newPage();
          let unitRequests = 0;
          let generatedUnitRequests = 0;
          const unitStatuses = [];
          const unitSuffix = `/units/${unit.key}.js`;
          await page.addInitScript(() => {
            window.__unitScriptInsertions = 0;
            new MutationObserver((records) => {
              for (const record of records) {
                for (const node of record.addedNodes) {
                  if (
                    node instanceof HTMLScriptElement &&
                    node.src.includes("/units/")
                  )
                    window.__unitScriptInsertions += 1;
                }
              }
            }).observe(document, { childList: true, subtree: true });
          });
          page.on("request", (request) => {
            const pathname = new URL(request.url()).pathname;
            if (pathname.includes("/units/") && pathname.endsWith(".js"))
              generatedUnitRequests += 1;
            if (pathname.endsWith(unitSuffix)) unitRequests += 1;
          });
          page.on("response", (response) => {
            if (new URL(response.url()).pathname.endsWith(unitSuffix))
              unitStatuses.push(response.status());
          });
          await page.goto(`${baseUrl}index.html#/explorer?a=light`);
          const pathsBeforeInvalidRoutes = requestedPaths.length;
          const invalidIds = [
            "arcshape:MISSING",
            "../outside.md",
            "docs/architecture/05-section-05/f-core/IF-RESERVE.md",
            "arcshape:%2F..%2Foutside.md",
          ];
          for (const id of invalidIds) {
            const parsedRoute = await page.evaluate(async (artifactId) => {
              const routeChanged = new Promise((resolve) => {
                window.addEventListener("hashchange", resolve, { once: true });
              });
              location.hash =
                window.arcshapePublication.artifactRoute(artifactId);
              await routeChanged;
              await new Promise(requestAnimationFrame);
              await new Promise(requestAnimationFrame);
              return window.arcshapePublication.parseArtifactRoute(
                location.hash,
              );
            }, id);
            expect(parsedRoute).toBeNull();
            await playwrightExpect(
              page.getByRole("heading", { name: "Source unavailable" }),
            ).toBeVisible();
            await playwrightExpect(page.locator(".doc")).toContainText(
              "This route is not included in the publication.",
            );
            expect(generatedUnitRequests).toBe(0);
            expect(
              await page.evaluate(() => window.__unitScriptInsertions),
            ).toBe(0);
            expect(requestedPaths).toHaveLength(pathsBeforeInvalidRoutes);
          }
          expect(generatedUnitRequests).toBe(0);
          expect(await page.evaluate(() => window.__unitScriptInsertions)).toBe(
            0,
          );

          await page.goto(`${baseUrl}index.html#/explorer?a=light`);
          const target = page.locator(
            '.explorer-node[data-id="arcshape:IF-RESERVE"]',
          );
          await playwrightExpect(target).toBeVisible();
          await target.click();
          await playwrightExpect(
            page.locator(".explorer-detail .detail-id"),
          ).toContainText(artifactId);
          await playwrightExpect(
            page.locator(".explorer-detail .detail-body"),
          ).toContainText("This source unit could not be loaded");
          expect(unitStatuses).toEqual([404]);
          await writeFile(unitResourcePath, unitResource);
          await page.getByRole("button", { name: "Retry source" }).click();
          await playwrightExpect(
            page.locator(".explorer-detail .detail-body .doc-body"),
          ).toContainText(
            "Evidence: this is an authored synthetic contract example",
          );
          expect(unitRequests).toBe(2);
          expect(unitStatuses).toEqual([404, 200]);
          expect(
            requestedPaths.filter(
              (pathname) =>
                pathname !== "/preview/docs/index.html" &&
                pathname !== `/preview/docs${unitSuffix}`,
            ),
          ).toEqual([]);

          await page.goto(`${baseUrl}index.html#/`);
          await page.evaluate((id) => {
            location.hash = window.arcshapePublication.artifactRoute(id);
          }, artifactId);
          await playwrightExpect(page.locator(".doc-body")).toContainText(
            "Evidence: this is an authored synthetic contract example",
          );
          await page.goBack();
          await playwrightExpect(page).toHaveURL(/#\/$/);
          await page.goForward();
          await playwrightExpect(page.locator(".doc-body")).toBeVisible();
          await playwrightExpect(
            page.locator(".explorer-detail .detail-id"),
          ).toContainText(artifactId);
          await page.close();
        } finally {
          server.close();
          await once(server, "close");
        }
      } finally {
        await browser.close();
      }
    }
  }, 120_000);
});

async function makeFcoreRepository() {
  const createdRoot = await mkdtemp(
    join(tmpdir(), "arcshape-139-routing-fcore-"),
  );
  const root = await realpath(createdRoot);
  tempRoots.push(root);
  const architecture = join(root, "docs/architecture");
  await mkdir(architecture, { recursive: true });
  await writeFile(
    join(architecture, "README.md"),
    "# F-CORE\n\nRouting fixture.\n",
  );
  const sections = new Map();
  for (let index = 1; index <= 12; index += 1) {
    const number = String(index).padStart(2, "0");
    const directory = join(architecture, `${number}-section-${number}`);
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, "README.md"),
      `---\ntitle: Section ${number}\narc42-section: "${number}"\ndescription: F-CORE section ${number}.\n---\n\n# Section ${number}\n`,
    );
    sections.set(number, directory);
  }
  const artifacts = join(
    repository,
    "packages/cli/src/templates/architecture/examples/f-core/artifacts",
  );
  for (const name of await readdir(artifacts)) {
    if (!name.endsWith(".md")) continue;
    const content = await readFile(join(artifacts, name), "utf8");
    const section = /^arc42-section:\s*["']?(\d{2})/m.exec(content)?.[1];
    if (!section || !sections.has(section))
      throw new Error(`Missing F-CORE section for ${name}`);
    const destination = join(sections.get(section), "f-core", name);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(join(artifacts, name), destination);
  }
  return root;
}

function buildSite(root, output, format) {
  execFileSync(
    process.execPath,
    [
      join(repository, "packages/cli/src/bin/arcshape.mjs"),
      "site",
      "build",
      "--docs",
      "docs/architecture",
      "--format",
      format,
      "--out",
      output,
      "--site-base",
      "/preview/docs/",
      "--status",
      "current",
      "--status",
      "proposed",
      "--status",
      "superseded",
      "--diagram-engine",
      "mermaid",
    ],
    {
      cwd: root,
      env: {
        ...process.env,
        GITHUB_ACTIONS: "true",
        PUPPETEER_SKIP_DOWNLOAD: "true",
      },
      encoding: "utf8",
      timeout: 120_000,
    },
  );
}

async function readFileManifest(folder) {
  return JSON.parse(await readFile(join(folder, "publication.json"), "utf8"));
}

async function readSnapshotManifest(snapshot) {
  const html = await readFile(snapshot, "utf8");
  const match = html.match(
    /<script id="arc42-data" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!match) throw new Error("Snapshot publication metadata is missing.");
  return JSON.parse(match[1]).publication;
}

async function serveFolder(folder) {
  const requestedPaths = [];
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    requestedPaths.push(url.pathname);
    const prefix = "/preview/docs/";
    if (!url.pathname.startsWith(prefix)) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    const path = resolve(
      folder,
      url.pathname.slice(prefix.length) || "index.html",
    );
    const root = resolve(folder);
    if (path !== root && !path.startsWith(`${root}${sep}`)) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    try {
      const body = await readFile(path);
      const contentType = path.endsWith(".js")
        ? "text/javascript"
        : path.endsWith(".json")
          ? "application/json"
          : "text/html";
      response.writeHead(200, {
        "Content-Type": `${contentType}; charset=utf-8`,
      });
      response.end(body);
    } catch (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end("Unavailable");
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    server,
    baseUrl: `http://127.0.0.1:${server.address().port}/preview/docs/`,
    requestedPaths,
  };
}
