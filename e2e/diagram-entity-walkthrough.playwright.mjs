import { openDisplayOptions } from "../tests/helpers/explorer-controls.mjs";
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
      await page.goto(`${base}#/section/05/VIEW-CLI-CONTAINERS`);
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
      await page.goto(`${base}#/section/05/VIEW-CLI-CONTAINERS?a=dark`);
      await expect(
        page.getByRole("combobox", { name: "Appearance", exact: true }),
      ).toHaveValue("dark");
      await expect(inspector).toBeVisible();
      await expect(selector).toHaveValue("");
      await selector.selectOption("cli");
      await expect(selector).toHaveValue("cli");
      await expect(inspector).toContainText("arcshape:BLK-CLI-APPLICATION");
      await expect(
        inspector.getByRole("link", { name: "Open in scoped Explorer" }),
      ).toBeVisible();
      await inspector
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      await page.getByRole("link", { name: "Return to diagram" }).click();
      await expect(selector).toHaveValue("cli");
      await expect(page).toHaveURL(/a=dark/);
      await page.goto(
        `file://${resolve(site, "index.html")}#/section/05/VIEW-CLI-CONTAINERS`,
      );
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
      await expect(page.locator(".explorer-node")).toHaveCount(9);
      expect(
        await page
          .locator(".explorer-node")
          .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort()),
      ).toEqual(
        [
          "arcshape:BLK-CLI",
          "arcshape:BLK-GRAPH",
          "arcshape:BLK-QUERIES",
          "arcshape:BLK-CITATIONS",
          "arcshape:BLK-READER",
          "arcshape:BLK-UPGRADE",
          "arcshape:IF-ARCH-QUERIES",
          "arcshape:CONN-CLI-QUERY",
          "arcshape:CONN-QUERY-GRAPH",
        ].sort(),
      );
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
    await expect(page.locator(".explorer-node")).toHaveCount(9);
    expect(
      await page
        .locator(".explorer-node")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.id).sort()),
    ).toEqual(
      [
        "arcshape:BLK-CLI",
        "arcshape:BLK-GRAPH",
        "arcshape:BLK-QUERIES",
        "arcshape:BLK-CITATIONS",
        "arcshape:BLK-READER",
        "arcshape:BLK-UPGRADE",
        "arcshape:IF-ARCH-QUERIES",
        "arcshape:CONN-CLI-QUERY",
        "arcshape:CONN-QUERY-GRAPH",
      ].sort(),
    );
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

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`inspecting map nodes preserves the neighborhood until explicitly reanchored at ${viewport.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(`${base}#/explorer?a=dark`);
    const nodes = page.locator(".explorer-node");
    const details = page.getByRole("complementary", {
      name: "Artifact details",
    });
    const readGeometry = () =>
      nodes.evaluateAll((items) =>
        items.map((node) => {
          const rect = node.querySelector("rect");
          const screen = rect.getBoundingClientRect();
          return {
            id: node.getAttribute("data-id"),
            world: ["x", "y", "width", "height"].map((key) =>
              rect.getAttribute(key),
            ),
            screen: [screen.x, screen.y, screen.width, screen.height],
          };
        }),
      );
    const settle = () =>
      page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
      );
    await expect(nodes).toHaveCount(8);
    await expect(details).toHaveCount(0);
    await expect(
      page.getByText(
        "Select a node to inspect its summary and relationships.",
        {
          exact: false,
        },
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Collapse Explorer sidebar" }),
    ).toBeVisible();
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
    const initial = await readGeometry();
    await nodes.nth(0).click();
    await expect(details).toBeVisible();
    await settle();
    const first = await readGeometry();
    expect(first.map(({ id, world }) => ({ id, world }))).toEqual(
      initial.map(({ id, world }) => ({ id, world })),
    );
    await expect(
      details.getByText("Publication and verification details"),
    ).toBeVisible();
    await expect(
      details.locator(".explorer-technical-details"),
    ).not.toHaveAttribute("open", "");
    const scrollPositions = () =>
      page.evaluate(() =>
        [".explorer-rail", ".explorer-center", "main#main"].map(
          (selector) => document.querySelector(selector).scrollTop,
        ),
      );
    const scrollBefore = await scrollPositions();
    await nodes.nth(1).focus();
    await nodes.nth(1).press("Enter");
    await expect(details.locator(".detail-id")).toHaveText(first[1].id);
    await settle();
    expect(await scrollPositions()).toEqual(scrollBefore);
    const second = await readGeometry();
    expect(second.map(({ id, world }) => ({ id, world }))).toEqual(
      first.map(({ id, world }) => ({ id, world })),
    );
    for (let index = 0; index < first.length; index += 1)
      for (let axis = 0; axis < 4; axis += 1)
        expect(
          Math.abs(second[index].screen[axis] - first[index].screen[axis]),
        ).toBeLessThan(2);
    await expect(nodes.nth(1)).toBeFocused();
    const originalUrl = page.url();
    await details
      .getByRole("button", { name: "Explore this neighborhood" })
      .click();
    await expect
      .poll(() =>
        new URLSearchParams(new URL(page.url()).hash.split("?")[1]).get(
          "anchor",
        ),
      )
      .toBe(first[1].id);
    await page.goBack();
    await expect(page).toHaveURL(originalUrl);
    await expect
      .poll(async () =>
        (await readGeometry()).map(({ id, world }) => ({ id, world })),
      )
      .toEqual(first.map(({ id, world }) => ({ id, world })));
    for (let step = 0; step < 5; step += 1)
      await page.getByRole("button", { name: "Zoom in" }).click();
    await nodes.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(nodes.nth(1)).toBeFocused();
    await expect
      .poll(() =>
        nodes.nth(1).evaluate((node) => {
          const rect = node.querySelector("rect").getBoundingClientRect();
          const canvas = node
            .closest(".explorer-canvas")
            .getBoundingClientRect();
          return (
            rect.left >= canvas.left &&
            rect.right <= canvas.right &&
            rect.top >= canvas.top &&
            rect.bottom <= canvas.bottom
          );
        }),
      )
      .toBe(true);
    await page.reload();
    await expect
      .poll(async () =>
        (await readGeometry()).map(({ id, world }) => ({ id, world })),
      )
      .toEqual(first.map(({ id, world }) => ({ id, world })));
    await page
      .getByRole("button", { name: "Collapse Explorer sidebar" })
      .click();
    await expect(
      page.getByRole("button", { name: "Expand Explorer sidebar" }),
    ).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByRole("searchbox", { name: "Search artifact metadata" }),
    ).toBeHidden();
    await page.getByRole("button", { name: "Expand Explorer sidebar" }).click();
    await page.getByText("Filter by arc42 section", { exact: false }).click();
    await page
      .getByRole("button", {
        name: /Building block view.*Section 05.*artifacts/i,
      })
      .click();
    await expect(page.locator(".explorer-map-head h2")).toHaveText(
      /Building block view/i,
    );
    await page.getByRole("button", { name: "Reset view" }).click();
    await expect(
      page.getByRole("searchbox", { name: "Search artifact metadata" }),
    ).toHaveValue("");
    await expect(
      page.getByRole("link", { name: "Back to arc42" }),
    ).toBeVisible();
  });
}

test("clearing filters reveals the inspected artifact as the new anchor", async ({
  page,
}) => {
  await page.goto(
    `${base}#/artifact/arcshape%3ABLK-GRAPH?q=unfindable-architecture-record&anchor=arcshape%3ASTK-MAINTAINER&anchor-mode=overview`,
  );
  const detail = page.getByRole("complementary", { name: "Artifact details" });
  await expect(detail).toContainText("outside the active filters");
  await detail
    .getByRole("button", { name: "Clear filters and reveal" })
    .click();
  await expect(
    page.locator('.explorer-node[data-id="arcshape:BLK-GRAPH"]'),
  ).toHaveCount(1);
  await expect
    .poll(() =>
      new URLSearchParams(new URL(page.url()).hash.split("?")[1]).get("anchor"),
    )
    .toBe("arcshape:BLK-GRAPH");
  await expect(detail).not.toContainText("outside the active filters");
});

test("shows authored relationships by default and opens a declared view explicitly", async ({
  page,
}) => {
  await page.goto(`${base}#/explorer`);
  const source = (await openDisplayOptions(page)).getByRole("combobox", {
    name: "Relationship source",
  });
  await expect(source).toHaveValue("authored");
  await expect(
    page.locator('.explorer-edge[data-authored="false"]'),
  ).toHaveCount(0);
  await source.selectOption("all");
  await expect
    .poll(() => page.locator('.explorer-edge[data-authored="false"]').count())
    .toBeGreaterThan(0);
  await expect(page).toHaveURL(/source=all/);
  await page.reload();
  await openDisplayOptions(page);
  await expect(source).toHaveValue("all");
  await expect
    .poll(() => page.locator('.explorer-edge[data-authored="false"]').count())
    .toBeGreaterThan(0);
  await page.goto(`${base}#/artifact/arcshape%3AVIEW-CLI-COMPONENTS`);
  await page.getByRole("link", { name: "Open this view" }).click();
  await expect(page).toHaveURL(/view=arcshape%3AVIEW-CLI-COMPONENTS/);
  await expect(
    page.getByRole("navigation", { name: "View hierarchy" }),
  ).toContainText("C4 component");
});

for (const width of [1440, 1920]) {
  test(`Explorer controls stay compact and its sidebar really folds at ${width}`, async ({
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
      await page.goto(`${base}#/explorer?a=light`);
      const rail = page.getByRole("complementary", {
        name: "Explorer filters",
      });
      const toggle = page.getByRole("button", {
        name: "Collapse Explorer sidebar",
        exact: true,
      });
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-controls", "explorer-sidebar");
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(rail).toBeVisible();
      const controls = page.locator(
        ".explorer-field select, .explorer-field input[type='search'], .explorer-map-tools button, .explorer-map-tools select, .explorer-display-options > summary, .explorer-rail-toggle",
      );
      const sizes = await controls.evaluateAll((elements) =>
        elements
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return { width: rect.width, height: rect.height };
          })
          .filter((rect) => rect.width && rect.height),
      );
      expect(sizes.length).toBeGreaterThan(9);
      for (const rect of sizes) {
        expect(rect.height).toBeGreaterThanOrEqual(24);
        expect(rect.height).toBeLessThanOrEqual(30);
      }
      const camera = await page
        .locator(".explorer-camera-controls")
        .boundingBox();
      expect(camera.width).toBeLessThan(240);
      const sections = await page
        .locator(".explorer-section-browser")
        .boundingBox();
      expect(sections.width).toBeLessThan(320);
      const search = page.getByRole("searchbox", {
        name: "Search artifact metadata",
      });
      await search.fill("CLI");
      await expect(page).toHaveURL(/q=CLI/);
      await page.locator(".explorer-node").first().click();
      const route = page.url();
      const selected = await page
        .locator(".explorer-node.is-selected")
        .getAttribute("data-id");
      await page.getByRole("button", { name: "Zoom in", exact: true }).click();
      const zoom = await page.locator(".explorer-camera-zoom").textContent();
      const before = await page.locator(".explorer-canvas").boundingBox();
      await toggle.focus();
      await page.keyboard.press("Enter");
      const expand = page.getByRole("button", {
        name: "Expand Explorer sidebar",
        exact: true,
      });
      await expect(expand).toBeFocused();
      await expect(expand).toHaveAttribute("aria-expanded", "false");
      await expect(rail).toBeHidden();
      const after = await page.locator(".explorer-canvas").boundingBox();
      expect(after.width - before.width).toBeGreaterThan(200);
      await expect(page.locator(".explorer-camera-zoom")).toHaveText(zoom);
      expect(page.url()).toBe(route);
      await expect(page.locator(".explorer-node.is-selected")).toHaveAttribute(
        "data-id",
        selected,
      );
      if (evidence)
        await page.screenshot({
          path: `${evidence}/compact-explorer-${browserName}-${width}-collapsed.png`,
        });
      await page.reload();
      await expect(
        page.getByRole("button", {
          name: "Expand Explorer sidebar",
          exact: true,
        }),
      ).toBeVisible();
      await expect(rail).toBeHidden();
      await expect(page.locator(".explorer-node.is-selected")).toHaveAttribute(
        "data-id",
        selected,
      );
      await page
        .getByRole("button", { name: "Expand Explorer sidebar", exact: true })
        .click();
      await expect(rail).toBeVisible();
      await expect(search).toHaveValue("CLI");
      await expect(
        page.getByRole("button", {
          name: "Collapse Explorer sidebar",
          exact: true,
        }),
      ).toBeFocused();
      if (evidence)
        await page.screenshot({
          path: `${evidence}/compact-explorer-${browserName}-${width}-expanded.png`,
        });
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
