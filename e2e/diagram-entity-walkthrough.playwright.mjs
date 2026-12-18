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
      await expect(inspector).toContainText("arcshape:BLK-CLI");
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
        /#\/artifact\/arcshape%3ABLK-CLI\?view=arcshape%3AVIEW-CLI-CONTAINERS/,
      );
      await expect(page.locator(".explorer-detail")).toContainText(
        "ArcShape command-line entry point",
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
        "ArcShape command-line entry point",
      );
      await page.getByRole("link", { name: "Return to diagram" }).click();
      await expect(selector).toHaveValue("cli");
    } finally {
      await context.close();
    }
  });
}
