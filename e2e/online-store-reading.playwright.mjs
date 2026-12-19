import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { expect, test } from "@playwright/test";
const site = process.env.ARCSHAPE_STORE_PREVIEW_SITE;
const evidence = process.env.ARCSHAPE_PREVIEW_EVIDENCE;
let server, base;
test.skip(!site, "Requires the generated canonical online-store example");
test.beforeAll(async () => {
  const root = resolve(site);
  if (evidence) await mkdir(evidence, { recursive: true });
  server = createServer(async (req, res) => {
    try {
      const file = resolve(
        root,
        "." + decodeURIComponent(new URL(req.url, "http://local").pathname),
      );
      if (!file.startsWith(root + sep)) throw Error("Outside site");
      res.setHeader(
        "content-type",
        {
          ".html": "text/html",
          ".js": "text/javascript",
          ".json": "application/json",
          ".svg": "image/svg+xml",
          ".png": "image/png",
        }[extname(file)] || "application/octet-stream",
      );
      res.end(await readFile(file));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}/index.html`;
});
test.afterAll(async () => {
  if (server) await new Promise((done) => server.close(done));
});
for (const width of [1440, 1920])
  test(`shop documentation, live Component and source return at ${width}`, async ({
    browser,
    browserName,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(`${base}#/section/05?a=light`);
      const figures = page.locator("figure[data-uml-diagram]");
      await expect(figures).toHaveCount(2);
      await expect(page.locator(".doc > .doc-body")).not.toContainText(
        "Canonical records",
      );
      await expect(
        page
          .locator("#nav-section-05")
          .getByRole("button", { name: /^Expand Architecture elements/ }),
      ).toHaveAttribute("aria-expanded", "false");
      const figure = figures.first(),
        svg = figure.locator(".uml-canvas");
      await expect(
        figure.getByRole("combobox", {
          name: "Inspect diagram element",
          exact: true,
        }),
      ).toBeVisible();
      await expect(svg).toHaveCSS("cursor", "grab");
      const sourceBodies = [];
      page.on("request", (request) => {
        if (/\/units\/[a-f0-9]{24}\.js$/.test(request.url()))
          sourceBodies.push(request.url());
      });
      expect(
        await svg.evaluate((s) =>
          parseFloat(getComputedStyle(s).borderTopWidth),
        ),
      ).toBeGreaterThan(0);
      const tools = await figure.locator(".uml-controls").boundingBox();
      const canvas = await svg.boundingBox();
      expect(Math.abs(tools.width - canvas.width)).toBeLessThan(2);
      const fonts = await svg
        .locator(".uml-label")
        .evaluateAll((labels) =>
          labels.map(
            (t) =>
              parseFloat(getComputedStyle(t).fontSize) *
              Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b),
          ),
        );
      expect(Math.min(...fonts)).toBeGreaterThanOrEqual(12);
      const selector = figure.getByRole("combobox");
      await selector.selectOption("arcshape:CONN-WEB-ORDERS");
      await expect(
        figure.locator(".native-entity-responsibility summary"),
      ).toHaveText("Interaction");
      await expect(
        figure.locator(".native-entity-responsibility"),
      ).toContainText("HTTPS POST");
      await expect(
        figure.getByRole("link", { name: "Web storefront", exact: true }),
      ).toBeVisible();
      await expect(
        figure.getByRole("link", { name: "Order service", exact: true }),
      ).toBeVisible();
      expect(sourceBodies).toEqual([]);
      await selector.selectOption("arcshape:BLK-ORDERS");
      await expect(
        figure.locator(".native-entity-responsibility"),
      ).toHaveAttribute("open", "");
      await expect(
        figure.locator(".native-entity-responsibility"),
      ).toContainText("Record orders pending payment");
      expect(sourceBodies).toEqual([]);
      await figure
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(figure.locator(".native-entity-body")).toContainText(
        "outbox",
      );
      if (evidence)
        await page.screenshot({
          path: `${evidence}/store-${browserName}-${width}-services.png`,
        });
      await figure
        .getByRole("button", { name: "Zoom in", exact: true })
        .click();
      await expect(figure.locator("[data-uml-zoom-readout]")).toHaveText(
        "125%",
      );
      await figure
        .getByRole("button", { name: "Fit diagram", exact: true })
        .click();
      await expect(figure.locator("[data-uml-zoom-readout]")).toHaveText(
        "100%",
      );
      const rect = await svg.boundingBox();
      await page.mouse.move(rect.x + 8, rect.y + 8);
      await page.mouse.down();
      await page.mouse.move(rect.x + 38, rect.y + 28, { steps: 5 });
      await expect(svg).toHaveAttribute("data-dragging", "");
      await expect(svg).toHaveCSS("cursor", "grabbing");
      await page.mouse.up();
      await expect(svg).not.toHaveAttribute("data-dragging", "");
      await figure
        .getByRole("button", { name: "Fit diagram", exact: true })
        .click();
      await figure
        .getByRole("button", { name: "Focus diagram", exact: true })
        .click();
      await expect(figure.locator("dialog:modal")).toBeVisible();
      if (evidence)
        await page.screenshot({
          path: `${evidence}/store-${browserName}-${width}-focused.png`,
        });
      await figure
        .getByRole("button", { name: "Back to documentation", exact: true })
        .click();
      await expect(selector).toHaveValue("arcshape:BLK-ORDERS");
      const requestedBeforeContract = sourceBodies.length;
      await selector.selectOption("arcshape:IF-ORDERS");
      await expect(
        figure.locator(".native-entity-responsibility summary"),
      ).toHaveText("Contract");
      await expect(
        figure.locator(".native-entity-responsibility"),
      ).toContainText("Idempotency-Key");
      await expect(
        figure.getByRole("link", { name: "Order service", exact: true }),
      ).toBeVisible();
      expect(sourceBodies.length).toBe(requestedBeforeContract);
      await figure
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(figure.locator(".native-entity-body")).toContainText(
        "Response lost",
      );
      await figure
        .getByRole("link", { name: "Read document", exact: true })
        .click();
      await expect(page.locator(".doc-title")).toHaveText("Order API v1");
      await expect(page.locator(".doc > .doc-body")).toContainText("409");
      await expect(
        page
          .locator("#nav-section-05")
          .getByRole("button", { name: /^Collapse Architecture elements/ }),
      ).toHaveAttribute("aria-expanded", "true");
      await page.goBack();
      await expect(figure.getByRole("combobox")).toHaveValue(
        "arcshape:IF-ORDERS",
      );
      await page.goto(`${base}#/section/05/VIEW-SHOP-PERSISTENCE?a=light`);
      const persistence = page.locator("figure[data-uml-diagram]");
      await persistence
        .getByRole("combobox")
        .selectOption("arcshape:BLK-ORDERS");
      await persistence
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(persistence.locator(".native-entity-body")).toContainText(
        "outbox",
      );
      if (evidence)
        await page.screenshot({
          path: `${evidence}/store-${browserName}-${width}-persistence.png`,
        });
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
test("shop map preserves semantic families and a visibly proposed decision", async ({
  page,
  browserName,
}) => {
  await page.goto(
    `${base}#/artifact/arcshape%3AVIEW-SHOP-MAP?view=arcshape%3AVIEW-SHOP-MAP&a=light`,
  );
  for (const kind of [
    "participant",
    "interface",
    "runtime-scenario",
    "architecture-decision",
    "quality-scenario",
    "risk",
  ])
    await expect(
      page.locator(`.explorer-node[data-kind="${kind}"]`).first(),
    ).toBeVisible();
  const decision = page.locator(
    '.explorer-node[data-id="arcshape:ADR-SHOP-0001"]',
  );
  await expect(decision.locator(".explorer-node-status")).toHaveText(
    "proposed",
  );
  const colors = await page
    .locator(".explorer-node")
    .evaluateAll((nodes) => [
      ...new Set(
        nodes.map((n) =>
          getComputedStyle(n).getPropertyValue("--semantic-color").trim(),
        ),
      ),
    ]);
  expect(colors.length).toBeGreaterThanOrEqual(6);
  if (evidence)
    await page.screenshot({
      path: `${evidence}/store-${browserName}-knowledge.png`,
    });
});

for (const width of [1440, 1920]) {
  test(`B2/B3-inspired arc42 journey preserves canonical contracts and return at ${width}`, async ({
    browser,
    browserName,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(`${base}#/section/05?a=light`);
      await expect(
        page.locator('.primary-nav [aria-current="page"]'),
      ).toHaveText("Documentation");
      const figure = page.locator("figure[data-uml-diagram]").first();
      await expect(figure.locator(".uml-node")).toHaveCount(9);
      await expect(figure.locator(".uml-edge-label")).toHaveCount(5);
      await expect(figure.locator(".uml-edge-label")).toContainText([
        "Notifications subscribes to",
        "Orders validates prices",
        "Order dispatcher publishes",
        "Storefront reads catalog",
        "Storefront creates order",
      ]);
      const requests = [];
      page.on("request", (request) => {
        if (/\/units\/[a-f0-9]{24}\.js$/.test(request.url()))
          requests.push(request.url());
      });
      const select = figure.getByRole("combobox");
      await select.selectOption("arcshape:BLK-ORDERS");
      const provides = figure.locator('[data-reading-group="provides"]');
      await expect(provides).toContainText("Order API v1");
      await expect(figure.locator('[data-reading-group="uses"]')).toContainText(
        "Catalog API v1",
      );
      await expect(
        figure.locator('[data-reading-group="depends-on"]'),
      ).toContainText("Message broker");
      await expect(
        figure.locator('[data-reading-group="used-by"]'),
      ).toContainText("Web storefront");
      await expect(figure.locator(".native-inspector-detail")).toContainText(
        "proposed",
      );
      expect(requests).toEqual([]);
      await figure
        .locator(
          '[data-uml-element="arcshape:CONN-WEB-ORDERS"] .uml-edge-label-bg',
        )
        .click();
      await expect(select).toHaveValue("arcshape:CONN-WEB-ORDERS");
      await expect(
        figure.locator(".native-entity-responsibility"),
      ).toContainText("HTTPS POST");
      expect(requests).toEqual([]);
      await select.selectOption("arcshape:BLK-ORDERS");
      await provides
        .getByRole("link", { name: "Order API v1", exact: true })
        .click();
      await expect(select).toHaveValue("arcshape:IF-ORDERS");
      await expect(
        figure.locator(".native-entity-responsibility"),
      ).toContainText("Idempotency-Key");
      expect(requests).toEqual([]);
      await select.selectOption("arcshape:BLK-ORDERS");
      await figure
        .getByRole("button", { name: "Focus diagram", exact: true })
        .click();
      await expect(figure.locator(".native-workspace")).toHaveJSProperty(
        "open",
        true,
      );
      if (evidence)
        await page.screenshot({
          path: `${evidence}/bounded-${browserName}-${width}-contracts.png`,
        });
      await figure
        .getByRole("button", { name: "Back to documentation", exact: true })
        .click();
      await figure
        .getByRole("link", { name: "Read decision", exact: true })
        .click();
      await expect(page.locator(".doc-title")).toHaveText(
        "Use a transactional outbox for order events",
      );
      await expect(page).toHaveURL(/section\/09/);
      await page.goBack();
      await expect(page.locator(".doc-title")).toHaveText(
        "Building block view",
      );
      await expect(select).toHaveValue("arcshape:BLK-ORDERS");
      await expect(
        figure.locator('[data-uml-element="arcshape:BLK-ORDERS"]'),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(
        page.locator('.primary-nav [aria-current="page"]'),
      ).toHaveText("Documentation");
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
