import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { expect, test } from "@playwright/test";

// Run against the generated real site with ARCSHAPE_PREVIEW_SITE set.
const site = process.env.ARCSHAPE_PREVIEW_SITE;
const evidence = process.env.ARCSHAPE_PREVIEW_EVIDENCE;
let server, base;
test.skip(!site, "Requires a generated ArcShape site");
test.beforeAll(async () => {
  const root = resolve(site);
  const types = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
  };
  server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
      if (!pathname.startsWith("/preview/docs/"))
        throw new Error("Outside prefix");
      const file = resolve(root, "." + pathname.slice("/preview/docs".length));
      if (!file.startsWith(root + sep)) throw new Error("Outside site");
      res.setHeader(
        "content-type",
        types[extname(file)] || "application/octet-stream",
      );
      res.end(await readFile(file));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}/preview/docs/index.html`;
});
test.afterAll(async () => {
  if (server) await new Promise((done) => server.close(done));
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`walk through real container bindings at ${viewport.width}`, async ({
    browser,
    browserName,
  }) => {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const capture = async (name) => {
      if (evidence)
        await page.screenshot({
          path: `${evidence}/${browserName}-${viewport.width}-${name}.png`,
        });
    };
    try {
      const errors = [];
      const external = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("request", (request) => {
        if (
          /^https?:/.test(request.url()) &&
          !request.url().startsWith(new URL(base).origin + "/")
        )
          external.push(request.url());
      });
      await page.goto(`${base}#/section/05`);
      const inspector = page.getByRole("region", {
        name: "Diagram entity inspector",
      });
      await expect(inspector).toBeVisible();
      const selector = inspector.getByRole("combobox");
      const figure = page
        .locator("figure[data-native-diagram]")
        .filter({ has: inspector });
      await figure.scrollIntoViewIfNeeded();
      await expect(figure.locator("iframe[data-ready]")).toHaveCount(1);
      await capture("diagram");
      const native = figure
        .frameLocator("iframe[data-native-frame]")
        .frameLocator("iframe");
      await native.locator('g[data-node-id="cli"]').click();
      await expect(selector).toHaveValue("cli");
      await native.locator('g[data-node-id="cli"]').click();
      await expect(selector).toHaveValue("");
      await expect(inspector.locator(".native-inspector-detail a")).toHaveCount(
        0,
      );
      await native.locator('g[data-node-id="cli"]').click();
      await expect(selector).toHaveValue("cli");
      await expect(inspector).toContainText("arcshape:BLK-CLI-APPLICATION");
      if (evidence)
        await inspector.screenshot({
          path: `${evidence}/${browserName}-${viewport.width}-cli-details.png`,
        });
      await selector.scrollIntoViewIfNeeded();
      await capture("cli");
      await inspector
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      await expect(page).toHaveURL(
        /#\/artifact\/arcshape%3ABLK-CLI-APPLICATION\?view=arcshape%3AVIEW-CLI-CONTAINERS/,
      );
      await expect(page.locator(".explorer-detail")).toContainText(
        "arcshape:BLK-CLI-APPLICATION",
      );
      await capture("explorer");
      await page.goBack();
      await expect(selector).toHaveValue("cli");
      await page.goForward();
      await expect(
        page.getByRole("link", { name: "Return to diagram" }),
      ).toBeVisible();
      await page.getByRole("link", { name: "Return to diagram" }).click();
      await expect(selector).toHaveValue("cli");
      await expect(
        native.locator('g[data-node-id="cli"][data-focus-selected]'),
      ).toHaveCount(1);
      await figure.scrollIntoViewIfNeeded();
      await capture("returned");
      await selector.selectOption("maintainer");
      await expect(inspector).toContainText("arcshape:STK-MAINTAINER");
      if (evidence)
        await inspector.screenshot({
          path: `${evidence}/${browserName}-${viewport.width}-maintainer-details.png`,
        });
      await capture("maintainer");
      await selector.selectOption("provider");
      await expect(inspector).toContainText("No canonical architecture entity");
      await page.goBack();
      await expect(selector).toHaveValue("maintainer");
      await page.goForward();
      await expect(selector).toHaveValue("provider");
      await capture("unbound");
      await selector.selectOption("");
      await page.goBack();
      await expect(selector).toHaveValue("provider");
      await page.goForward();
      await expect(selector).toHaveValue("");
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
      await page.goto(`${base}#/section/05?a=dark`);
      await expect(inspector).toBeVisible();
      await selector.selectOption("cli");
      await inspector
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      await page.getByRole("link", { name: "Return to diagram" }).click();
      await expect(selector).toHaveValue("cli");
      await expect(page).toHaveURL(/a=dark/);
      await page.goto(`file://${resolve(site, "index.html")}#/section/05`);
      await expect(inspector).toBeVisible();
      await selector.selectOption("cli");
      await inspector
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      await expect(page.locator(".explorer-detail")).toContainText(
        "arcshape:BLK-CLI-APPLICATION",
      );
      await page.getByRole("link", { name: "Return to diagram" }).click();
      await expect(selector).toHaveValue("cli");
    } finally {
      await context.close();
    }
  });
  test(`navigate declared C4 levels and perspectives at ${viewport.width}`, async ({
    browser,
    browserName,
  }) => {
    const context = await browser.newContext({
      viewport,
      ...(browserName === "chromium" ? { hasTouch: true } : {}),
    });
    const page = await context.newPage();
    const errors = [];
    const external = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      if (
        /^https?:/.test(request.url()) &&
        !request.url().startsWith(new URL(base).origin + "/")
      )
        external.push(request.url());
    });
    const capture = async (name) => {
      if (evidence)
        await page.screenshot({
          path: `${evidence}/${browserName}-${viewport.width}-${name}.png`,
        });
    };
    try {
      await page.goto(`${base}#/section/03`);
      const inspector = page.getByRole("region", {
        name: "Diagram entity inspector",
      });
      await inspector.getByRole("combobox").selectOption("arcshape");
      await expect(inspector).toContainText("arcshape:BLK-ARCSHAPE");
      await inspector
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      const detail = page.locator(".explorer-detail");
      await expect(
        page.getByRole("navigation", { name: "View hierarchy" }),
      ).toContainText("C4 context");
      await capture("context-level");
      await detail
        .getByRole("link", { name: /Explore container view/ })
        .click();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-CONTAINERS/);
      await expect(detail).toContainText("arcshape:BLK-ARCSHAPE");
      await expect(
        page.getByRole("navigation", { name: "View hierarchy" }),
      ).toContainText("ArcShape system context");
      await capture("container-level");
      const application = page.locator(
        '.explorer-node[data-id="arcshape:BLK-CLI-APPLICATION"]',
      );
      if (browserName === "chromium") await application.tap();
      else {
        await application.focus();
        await application.press("Enter");
      }
      await expect(detail).toContainText("arcshape:BLK-CLI-APPLICATION");
      await detail
        .getByRole("link", { name: /Explore component view/ })
        .click();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-COMPONENTS/);
      await expect(detail).toContainText("arcshape:BLK-CLI-APPLICATION");
      await expect(detail).toContainText("outside the active authored view");
      const trail = page.getByRole("navigation", { name: "View hierarchy" });
      const expectMapFitted = async () => {
        await expect
          .poll(() =>
            page.locator(".explorer-canvas").evaluate((canvas) => {
              const bounds = canvas.getBoundingClientRect();
              return [...canvas.querySelectorAll(".explorer-node rect")].every(
                (node) => {
                  const rect = node.getBoundingClientRect();
                  return (
                    rect.left >= bounds.left - 1 &&
                    rect.right <= bounds.right + 1 &&
                    rect.top >= bounds.top - 1 &&
                    rect.bottom <= bounds.bottom + 1
                  );
                },
              );
            }),
          )
          .toBe(true);
      };
      await expect(trail).toContainText("ArcShape system context");
      await expect(trail).toContainText("CLI in an adopter repository");
      await expect(trail).toContainText(
        "Components inside the CLI application",
      );
      await expect(
        page.locator('.explorer-node[data-id="arcshape:BLK-CLI-APPLICATION"]'),
      ).toHaveCount(0);
      await expect(page.locator(".explorer-node")).toHaveCount(6);
      await expectMapFitted();
      await expect(detail).not.toContainText("No code view is available");
      await expect(page.locator(".explorer-map-head")).toContainText(
        "Inspect the six implementation components",
      );
      await capture("component-level");
      await trail
        .getByRole("link", { name: "ArcShape system context" })
        .click();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-ARCSHAPE-CONTEXT/);
      await page.goBack();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-COMPONENTS/);
      await detail.getByRole("link", { name: /Explore runtime view/ }).click();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-QUERY-RUNTIME/);
      await expect(trail).toContainText("runtime");
      await expect(trail).not.toContainText("C4");
      await expectMapFitted();
      await capture("runtime-perspective");
      await page.goBack();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-COMPONENTS/);
      await detail
        .getByRole("link", { name: /Explore deployment view/ })
        .click();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-DEPLOYMENT/);
      await expect(trail).toContainText("deployment");
      await expect(trail).not.toContainText("C4");
      await expectMapFitted();
      await capture("deployment-perspective");
      await page.goBack();
      await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-COMPONENTS/);
      const module = page.locator(
        '.explorer-node[data-id="arcshape:BLK-GRAPH"]',
      );
      await module.focus();
      await module.press("Enter");
      await expect(detail).toContainText("No code view is available");
      await capture("missing-code");
      await detail.getByRole("link", { name: "Return to diagram" }).click();
      await expect(inspector.getByRole("combobox")).toHaveValue("arcshape");
      await page.goto(`${base}#/section/05/VIEW-CLI-COMPONENTS`);
      await page.getByRole("link", { name: "Explore this view" }).click();
      await expect(
        page.getByRole("navigation", { name: "View hierarchy" }),
      ).toContainText("C4 component");
      await page.goto(
        `file://${resolve(site, "index.html")}#/section/03?a=dark`,
      );
      await inspector.getByRole("combobox").selectOption("arcshape");
      await inspector
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      await detail
        .getByRole("link", { name: /Explore container view/ })
        .click();
      await page
        .locator('.explorer-node[data-id="arcshape:BLK-CLI-APPLICATION"]')
        .click();
      await detail
        .getByRole("link", { name: /Explore component view/ })
        .click();
      await expect(trail).toContainText("C4 component");
      await detail.getByRole("link", { name: "Return to diagram" }).click();
      await expect(inspector.getByRole("combobox")).toHaveValue("arcshape");
      await expect(page).toHaveURL(/a=dark/);
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
    } finally {
      await context.close();
    }
  });
  test(`shows an unpublished C4 parent without broadening the view at ${viewport.width}`, async ({
    page,
  }) => {
    await page.route("**/preview/docs/index.html", async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const body = html.replace(
        /(<script id="arc42-data" type="application\/json">)([\s\S]*?)(<\/script>)/,
        (_, open, json, close) => {
          const data = JSON.parse(json);
          data.publication.nodes = data.publication.nodes.filter(
            (node) =>
              ![
                "arcshape:VIEW-ARCSHAPE-CONTEXT",
                "arcshape:VIEW-QUERY-RUNTIME",
              ].includes(node.id),
          );
          return open + JSON.stringify(data).replace(/</g, "\\u003c") + close;
        },
      );
      await route.fulfill({ response, body });
    });
    await page.goto(
      `${base}#/artifact/arcshape%3AVIEW-CLI-COMPONENTS?view=arcshape%3AVIEW-CLI-COMPONENTS`,
    );
    const trail = page.getByRole("navigation", { name: "View hierarchy" });
    await expect(trail).toContainText("VIEW-ARCSHAPE-CONTEXT · not published");
    await expect(
      trail.getByRole("link", { name: /VIEW-ARCSHAPE-CONTEXT/ }),
    ).toHaveCount(0);
    await expect(page.locator(".explorer-node")).toHaveCount(6);
    const detail = page.locator(".explorer-detail");
    await expect(detail).toContainText(
      "arcshape:VIEW-QUERY-RUNTIME · not published",
    );
    await expect(
      detail
        .locator(".explorer-view-membership")
        .getByRole("link", { name: /query runtime/i }),
    ).toHaveCount(0);
  });
}
