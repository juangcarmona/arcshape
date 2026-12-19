import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { expect, test } from "@playwright/test";

const site =
  process.env.ARCSHAPE_FORMAL_PREVIEW_SITE || process.env.ARCSHAPE_PREVIEW_SITE;
const evidence = process.env.ARCSHAPE_PREVIEW_EVIDENCE;
const selectedEntity = "arcshape:BLK-QUERIES";
let server, base;
test.skip(!site, "Requires the generated real ArcShape architecture");
test.beforeAll(async () => {
  const root = resolve(site);
  if (evidence) await mkdir(evidence, { recursive: true });
  const types = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
  };
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(
        new URL(req.url, "http://local").pathname,
      );
      if (!path.startsWith("/preview/docs/")) throw new Error("Outside prefix");
      const file = resolve(root, "." + path.slice("/preview/docs".length));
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

function inspection(page) {
  const panel = page.getByRole("region", { name: "Diagram entity inspector" });
  const figure = page
    .locator("figure[data-uml-diagram]")
    .filter({ has: panel });
  return { panel, figure, selector: panel.getByRole("combobox") };
}
async function capture(page, name) {
  if (evidence) await page.screenshot({ path: `${evidence}/${name}.png` });
}

async function checkNotationGeometry(figure) {
  const result = await figure.locator(".uml-canvas").evaluate((svg) => {
    const canvas = svg.getBoundingClientRect();
    const contained = (inner, outer) =>
      inner.left >= outer.left - 1 &&
      inner.top >= outer.top - 1 &&
      inner.right <= outer.right + 1 &&
      inner.bottom <= outer.bottom + 1;
    const intersects = (a, b) =>
      a.left < b.right &&
      b.left < a.right &&
      a.top < b.bottom &&
      b.top < a.bottom;
    const labels = [...svg.querySelectorAll(".uml-node")].map((node) => {
      const text = node.querySelector(".uml-label");
      const label = text.getBoundingClientRect();
      const icon = node.querySelector(".uml-icon");
      const shape = node.querySelector(".uml-shape").getBoundingClientRect();
      const scale = text.getScreenCTM();
      return {
        id: node.dataset.umlElement,
        role: node.dataset.umlRole,
        visible: contained(label, canvas) && contained(shape, canvas),
        insideComponent:
          node.dataset.umlRole !== "component" || contained(label, shape),
        iconOverlap: !!icon && intersects(label, icon.getBoundingClientRect()),
        fontPixels:
          parseFloat(getComputedStyle(text).fontSize) *
          Math.hypot(scale.a, scale.b),
      };
    });
    const circle = svg.querySelector('[data-uml-role="interface"] circle');
    const distance = (path) => {
      const end = path.getPointAtLength(path.getTotalLength());
      return Math.hypot(
        end.x - circle.cx.baseVal.value,
        end.y - circle.cy.baseVal.value,
      );
    };
    const provided = svg.querySelector(".uml-ownership");
    const usage = svg.querySelector(
      '[data-uml-element="arcshape:CONN-CLI-QUERY"] .uml-dependency',
    );
    const segments = (path) => {
      const points = path
        .getAttribute("d")
        .split(/[ML]/)
        .filter(Boolean)
        .map((text) => text.trim().split(/[ ,]+/).map(Number));
      return points.slice(1).map((point, i) => [points[i], point]);
    };
    let sharedSegments = 0;
    for (const [a, b] of segments(provided))
      for (const [c, d] of segments(usage)) {
        const vertical =
          Math.abs(a[0] - b[0]) < 0.01 && Math.abs(c[0] - d[0]) < 0.01;
        const horizontal =
          Math.abs(a[1] - b[1]) < 0.01 && Math.abs(c[1] - d[1]) < 0.01;
        if (
          vertical &&
          Math.abs(a[0] - c[0]) < 0.01 &&
          Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) -
            Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) >
            0.5
        )
          sharedSegments++;
        if (
          horizontal &&
          Math.abs(a[1] - c[1]) < 0.01 &&
          Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) -
            Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) >
            0.5
        )
          sharedSegments++;
      }
    return {
      labels,
      radius: circle.r.baseVal.value,
      providedDistance: distance(provided),
      usageDistance: distance(usage),
      sharedSegments,
    };
  });
  expect(result.labels).toHaveLength(7);
  for (const label of result.labels) {
    expect(label.visible, label.id).toBe(true);
    expect(label.insideComponent, label.id).toBe(true);
    expect(label.iconOverlap, label.id).toBe(false);
    expect(label.fontPixels, label.id).toBeGreaterThanOrEqual(12);
    expect(label.fontPixels, label.id).toBeLessThanOrEqual(16);
  }
  expect(result.providedDistance).toBeCloseTo(result.radius, 1);
  expect(result.usageDistance).toBeCloseTo(result.radius, 1);
  expect(result.sharedSegments).toBe(0);
  return result;
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`read Archify-free section 05 with its UML diagram at ${viewport.width}`, async ({
    browser,
    browserName,
  }) => {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors = [],
      external = [],
      bodies = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      const url = request.url();
      if (/\/units\/[a-f0-9]{24}\.js$/.test(url)) bodies.push(url);
      if (/^https?:/.test(url) && !url.startsWith(new URL(base).origin + "/"))
        external.push(url);
    });
    const name = `formal-${browserName}-${viewport.width}`;
    try {
      await page.goto(`${base}#/section/05`);
      const { panel, figure, selector } = inspection(page);
      await expect(panel).toBeVisible();
      await expect(page.locator(".doc-body")).toContainText(
        "ArcShape has no server or database",
      );
      await expect(figure.locator('[data-uml-role="component"]')).toHaveCount(
        6,
      );
      await expect(figure.locator('[data-uml-role="interface"]')).toHaveCount(
        1,
      );
      await expect(figure.locator(".uml-usage")).toHaveCount(2);
      await expect(page.locator("iframe")).toHaveCount(0);
      await figure.scrollIntoViewIfNeeded();
      const canvas = figure.locator(".uml-canvas");
      const initialBox = await canvas.getAttribute("viewBox");
      const notationGeometry = await checkNotationGeometry(figure);
      const initialBodies = bodies.length;
      await capture(page, `${name}-combined`);
      const node = figure.locator(`[data-uml-element="${selectedEntity}"]`);
      await node.click();
      await expect(selector).toHaveValue(selectedEntity);
      await expect(node).toHaveAttribute("aria-pressed", "true");
      expect(bodies.length).toBe(initialBodies);
      const missing = await page.evaluate(async () => {
        try {
          await window.arcshapeReader.readEntityDefinition(
            "arcshape:NOT-PUBLISHED",
          );
          return false;
        } catch {
          return true;
        }
      });
      expect(missing).toBe(true);
      expect(bodies.length).toBe(initialBodies);
      await panel
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(panel.locator(".native-entity-body")).toContainText(
        "Context reads selected source units",
      );
      expect(bodies.length).toBe(initialBodies + 1);
      const sourceRoute = await page.evaluate(
        (id) => window.arcshapeReader.entitySourceRoute(id),
        selectedEntity,
      );
      expect(sourceRoute).toMatch(/^#\/section\/05\//);
      await capture(page, `${name}-definition`);
      await figure
        .getByRole("button", { name: "Zoom in", exact: true })
        .click();
      await expect(canvas).not.toHaveAttribute("viewBox", initialBox);
      await expect(selector).toHaveValue(selectedEntity);
      const zoomBox = await canvas.getAttribute("viewBox");
      await canvas.focus();
      await canvas.press("ArrowRight");
      await expect(canvas).not.toHaveAttribute("viewBox", zoomBox);
      const camera = await canvas.getAttribute("viewBox");
      await canvas.evaluate((svg) => {
        svg.dataset.focusToken = "same-live-svg";
      });
      await figure
        .getByRole("button", { name: "Focus diagram", exact: true })
        .click();
      await expect(figure.locator("dialog:modal")).toBeVisible();
      expect(await canvas.getAttribute("data-focus-token")).toBe(
        "same-live-svg",
      );
      await expect(canvas).toHaveAttribute("viewBox", camera);
      await expect(panel.locator(".native-entity-body")).toContainText(
        "Context reads selected source units",
      );
      await capture(page, `${name}-focused`);
      await figure
        .getByRole("button", { name: "Back to documentation", exact: true })
        .click();
      await expect(figure.locator("dialog:modal")).toHaveCount(0);
      await expect(
        figure.getByRole("button", { name: "Focus diagram", exact: true }),
      ).toBeFocused();
      await expect(canvas).toHaveAttribute("viewBox", camera);
      await figure
        .getByRole("button", { name: "Focus diagram", exact: true })
        .click();
      await figure
        .getByRole("button", { name: "Fit diagram", exact: true })
        .click();
      await checkNotationGeometry(figure);
      await capture(page, `${name}-focused-fit`);
      await node.focus();
      await node.press("Escape");
      await expect(figure.locator("dialog:modal")).toHaveCount(0);
      await expect(selector).toHaveValue(selectedEntity);
      await figure
        .getByRole("button", { name: "Fit diagram", exact: true })
        .click();
      await expect(canvas).toHaveAttribute("viewBox", initialBox);
      const bounds = await canvas.boundingBox();
      await page.mouse.move(bounds.x + 8, bounds.y + 8);
      await page.mouse.down();
      await page.mouse.move(bounds.x + 48, bounds.y + 28, { steps: 5 });
      await page.mouse.up();
      await expect(canvas).not.toHaveAttribute("viewBox", initialBox);
      await expect(selector).toHaveValue(selectedEntity);
      await figure
        .getByRole("button", { name: "Fit diagram", exact: true })
        .click();
      await panel
        .getByRole("link", { name: "Read document", exact: true })
        .click();
      await expect(page.locator(".doc-title")).toHaveText(
        "Architecture query module",
      );
      await expect(page.locator(".doc > .doc-body")).toContainText(
        "Context reads selected source units",
      );
      await page.goBack();
      await expect(selector).toHaveValue(selectedEntity);
      await panel
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(panel.locator(".native-entity-body")).toContainText(
        "Context reads selected source units",
      );
      expect(bodies.length).toBe(initialBodies + 1);
      await panel
        .getByRole("link", { name: "Open in scoped Explorer" })
        .click();
      await expect(page.locator(".explorer-detail")).toContainText(
        selectedEntity,
      );
      await page.getByRole("link", { name: "Return to diagram" }).click();
      await expect(selector).toHaveValue(selectedEntity);
      const connection = figure.locator(
        '[data-uml-element="arcshape:CONN-CLI-QUERY"]',
      );
      await connection.focus();
      await connection.press("Enter");
      await expect(selector).toHaveValue("arcshape:CONN-CLI-QUERY");
      await expect(panel).toContainText("CLI query dispatch");
      await capture(page, `${name}-connection`);
      await page.goBack();
      await expect(selector).toHaveValue(selectedEntity);
      await capture(page, `${name}-returned`);
      await page.goto(`${base}#/section/05?a=dark`);
      await expect(
        page.getByRole("combobox", { name: "Appearance", exact: true }),
      ).toHaveValue("dark");
      await expect(page.locator(".doc-title")).toHaveText(
        "Building block view",
      );
      await expect(selector).toHaveValue("");
      await selector.selectOption(selectedEntity);
      await panel
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(panel.locator(".native-entity-body")).toContainText(
        "Context reads selected source units",
      );
      await figure.scrollIntoViewIfNeeded();
      await capture(page, `${name}-dark`);
      await page.goto(`file://${resolve(site, "index.html")}#/section/05`);
      await expect(panel).toBeVisible();
      await selector.selectOption(selectedEntity);
      await panel
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(panel.locator(".native-entity-body")).toContainText(
        "Context reads selected source units",
      );
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
      if (evidence)
        await writeFile(
          `${evidence}/${name}-observations.json`,
          JSON.stringify(
            {
              browserName,
              viewport,
              initialBodies,
              bodies,
              sourceRoute,
              camera,
              notationGeometry,
              errors,
              external,
            },
            null,
            2,
          ),
        );
    } finally {
      await context.close();
    }
  });
}

test("definition failure can retry without replacing another selected entity", async ({
  page,
}) => {
  await page.goto(`${base}#/section/05`);
  const { panel, selector } = inspection(page);
  await expect(panel).toBeVisible();
  await selector.selectOption(selectedEntity);
  await page.route("**/units/*.js", (route) => route.abort());
  await panel
    .getByRole("button", { name: "Read definition", exact: true })
    .click();
  await expect(
    panel.getByRole("button", { name: "Retry definition", exact: true }),
  ).toBeVisible();
  await expect(panel).toContainText("Architecture query module");
  await page.unroute("**/units/*.js");
  await panel
    .getByRole("button", { name: "Retry definition", exact: true })
    .click();
  await expect(panel.locator(".native-entity-body")).toContainText(
    "Context reads selected source units",
  );
  await page.reload();
  await expect(panel).toBeVisible();
  await selector.selectOption(selectedEntity);
  let release;
  const held = new Promise((done) => {
    release = done;
  });
  let requested = false;
  await page.route("**/units/*.js", async (route) => {
    requested = true;
    await held;
    await route.continue();
  });
  await panel
    .getByRole("button", { name: "Read definition", exact: true })
    .click();
  await expect.poll(() => requested).toBe(true);
  await selector.selectOption("arcshape:BLK-READER");
  release();
  await page.evaluate(
    (id) => window.arcshapeReader.readEntityDefinition(id),
    selectedEntity,
  );
  await expect(panel).toContainText("Architecture reader publisher");
  await expect(panel).not.toContainText("Context reads selected source units");
  await page.unroute("**/units/*.js");
});

test("narrow mixed reading retains diagram, definition and focus controls", async ({
  browser,
  browserName,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  try {
    await page.goto(`${base}#/section/05`);
    const { panel, figure, selector } = inspection(page);
    await expect(panel).toBeVisible();
    await selector.selectOption(selectedEntity);
    await panel
      .getByRole("button", { name: "Read definition", exact: true })
      .click();
    await expect(panel.locator(".native-entity-body")).toContainText(
      "Context reads selected source units",
    );
    const box = await figure.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(391);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await panel.scrollIntoViewIfNeeded();
    // Visible DOM text may still be covered by a sticky canvas. Verify actual
    // hit-testing after scrolling both the selected title and its source text.
    await expect(
      panel.getByRole("heading", {
        name: "Architecture query module",
        exact: true,
      }),
    ).toHaveClass("native-entity-title");
    await expect(selector).toHaveValue(selectedEntity);
    for (const target of [
      selector,
      panel.locator(".native-entity-body p").first(),
    ]) {
      await target.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          target.evaluate((element) => {
            const box = element.getBoundingClientRect();
            return element.contains(
              document.elementFromPoint(
                box.x + box.width / 2,
                box.y + box.height / 2,
              ),
            );
          }),
        )
        .toBe(true);
    }
    await panel
      .locator("label")
      .evaluate((element) => element.scrollIntoView({ block: "start" }));
    await capture(page, `formal-${browserName}-390-entity`);
    await figure
      .getByRole("button", { name: "Focus diagram", exact: true })
      .click();
    await expect(figure.locator("dialog:modal")).toBeVisible();
    await expect(
      figure.getByRole("button", {
        name: "Back to documentation",
        exact: true,
      }),
    ).toBeVisible();
    await capture(page, `formal-${browserName}-390-focused`);
    await page.keyboard.press("Escape");
    await expect(figure.locator("dialog:modal")).toHaveCount(0);
    await page.goto(`${base}#/section/04`);
    await expect(page.locator(".doc-body")).toContainText("strategy");
    await expect(
      page.getByRole("button", { name: "Focus diagram", exact: true }),
    ).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("script-free publication retains readable Component notation", async ({
  browser,
  browserName,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  try {
    await page.goto(base);
    await expect(
      page.getByRole("navigation", { name: "Static documents" }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Read Building block view", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Building block view", exact: true }),
    ).toBeVisible();
    const diagram = page.locator("figure.uml-diagram");
    await expect(diagram.locator('[data-uml-role="component"]')).toHaveCount(6);
    await expect(diagram.locator('[data-uml-role="interface"]')).toHaveCount(1);
    await expect(diagram.locator('[tabindex], [role="button"]')).toHaveCount(0);
    await expect(diagram.locator(".uml-canvas")).toHaveCSS("cursor", "auto");
    await expect(page.getByRole("button")).toHaveCount(0);
    await diagram.scrollIntoViewIfNeeded();
    await capture(page, `formal-${browserName}-1440-no-script`);
  } finally {
    await context.close();
  }
});

test("touch scrolls the document until deliberate diagram zoom", async ({
  browser,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Trusted touch input uses the Chromium CDP protocol; no physical-device claim.",
  );
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  try {
    await page.goto(`${base}#/section/05`);
    const { figure, panel, selector } = inspection(page);
    await expect(panel).toBeVisible();
    await selector.selectOption(selectedEntity);
    const svg = figure.locator(".uml-canvas");
    await svg.scrollIntoViewIfNeeded();
    const cdp = await context.newCDPSession(page);
    const swipe = async () => {
      const bounds = await svg.boundingBox();
      const x = bounds.x + bounds.width / 2;
      const y = Math.min(bounds.y + bounds.height - 30, 730);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let step = 1; step <= 8; step++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y - step * 12 }],
        });
        await page.waitForTimeout(20);
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    };
    const scrollPosition = () =>
      page.locator("#main").evaluate((main) => main.scrollTop);
    const before = await scrollPosition();
    const original = await svg.getAttribute("viewBox");
    await swipe();
    await expect.poll(scrollPosition).toBeGreaterThan(before + 20);
    await expect(svg).toHaveAttribute("viewBox", original);
    await figure.getByRole("button", { name: "Zoom in", exact: true }).click();
    await svg.scrollIntoViewIfNeeded();
    const zoomed = await svg.getAttribute("viewBox");
    await swipe();
    await expect(svg).not.toHaveAttribute("viewBox", zoomed);
    await expect(selector).toHaveValue(selectedEntity);
    await cdp.detach();
  } finally {
    await context.close();
  }
});

async function renderedColour(element) {
  return element.evaluate((node) => {
    const style = getComputedStyle(node);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    const rgb = (colour) => {
      const paint = colour === "currentcolor" ? style.color : colour;
      if (!CSS.supports("color", paint))
        throw new Error(`Invalid paint: ${paint}`);
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = paint;
      context.fillRect(0, 0, 1, 1);
      const pixel = Array.from(context.getImageData(0, 0, 1, 1).data);
      if (pixel[3] !== 255) throw new Error(`Non-opaque paint: ${paint}`);
      return pixel.slice(0, 3);
    };
    const luminance = (channels) =>
      channels
        .map((channel) => channel / 255)
        .map((channel) =>
          channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4,
        )
        .reduce(
          (sum, channel, index) =>
            sum + channel * [0.2126, 0.7152, 0.0722][index],
          0,
        );
    const stroke = rgb(style.stroke),
      fill = style.fill === "none" ? null : rgb(style.fill);
    const values = fill
      ? [luminance(stroke), luminance(fill)].sort((a, b) => b - a)
      : null;
    return {
      stroke,
      fill,
      contrast: values ? (values[0] + 0.05) / (values[1] + 0.05) : null,
    };
  });
}
const hexRgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((part) => parseInt(part, 16));

test("semantic colours survive selection, hover, camera and knowledge navigation", async ({
  page,
  browserName,
}) => {
  for (const [appearance, block, contract, quality, risk] of [
    ["light", "#0B7285", "#18794E", "#56607A", "#B42318"],
    ["dark", "#43C4DA", "#4FCB8C", "#A9B2C5", "#F7776C"],
  ]) {
    await page.goto(`${base}#/section/05?a=${appearance}`);
    const { figure, panel, selector } = inspection(page);
    await expect(panel).toBeVisible();
    const node = figure.locator(`[data-uml-element="${selectedEntity}"]`);
    const shape = node.locator(".uml-shape");
    const initial = await renderedColour(shape);
    expect(initial.stroke).toEqual(hexRgb(block));
    expect(initial.contrast).toBeGreaterThanOrEqual(3);
    await node.hover();
    expect(await renderedColour(shape)).toEqual(initial);
    await node.focus();
    await node.press("Enter");
    await expect(selector).toHaveValue(selectedEntity);
    await expect(node.locator(".semantic-ring")).toHaveCSS("opacity", "1");
    expect(await renderedColour(shape)).toEqual(initial);
    await figure.getByRole("button", { name: "Zoom in", exact: true }).click();
    expect(await renderedColour(shape)).toEqual(initial);
    await figure
      .getByRole("button", { name: "Fit diagram", exact: true })
      .click();
    const intf = figure.locator('[data-uml-role="interface"]');
    expect((await renderedColour(intf.locator(".uml-shape"))).stroke).toEqual(
      hexRgb(contract),
    );
    const usage = figure.locator(
      '[data-uml-element="arcshape:CONN-CLI-QUERY"]',
    );
    const core = usage.locator(".uml-dependency");
    const before = await renderedColour(core);
    expect(before.fill).toBeNull();
    expect(before.contrast).toBeNull();
    const pattern = await core.evaluate(
      (path) => getComputedStyle(path).strokeDasharray,
    );
    await usage.focus();
    await usage.press("Enter");
    await expect(usage.locator(".uml-usage-ring")).toHaveCSS("opacity", "1");
    expect(await renderedColour(core)).toEqual(before);
    expect(
      await core.evaluate((path) => getComputedStyle(path).strokeDasharray),
    ).toBe(pattern);
    await selector.selectOption(selectedEntity);
    await panel
      .getByRole("link", { name: "Read document", exact: true })
      .click();
    await expect(page.locator(".doc-title")).toHaveText(
      "Architecture query module",
    );
    const activeSource = page.locator(
      'aside.nav a[data-semantic-kind="building-block"][aria-current="page"]',
    );
    await expect(activeSource).toBeVisible();
    await expect(activeSource).not.toHaveCSS("outline-style", "none");
    expect(
      await activeSource.evaluate((link) =>
        parseFloat(getComputedStyle(link).outlineOffset),
      ),
    ).toBeGreaterThanOrEqual(1);
    const sourceBorder = await activeSource.evaluate(
      (link) => getComputedStyle(link).borderLeftColor,
    );
    expect(sourceBorder).toBe(`rgb(${hexRgb(block).join(", ")})`);
    await page.goBack();
    await expect(selector).toHaveValue(selectedEntity);
    await capture(page, `semantic-${browserName}-${appearance}-component`);
    for (const [id, kind, expected] of [
      ["QSC-SELECTED-ARCHITECTURE", "quality-scenario", quality],
      ["RISK-SOURCE-DRIFT", "risk", risk],
    ]) {
      await page.goto(
        `${base}#/artifact/${encodeURIComponent(`arcshape:${id}`)}?source=authored&a=${appearance}`,
      );
      const graphNode = page.locator(
        `.explorer-node[data-id="arcshape:${id}"]`,
      );
      await expect(graphNode).toBeVisible();
      const rectangle = graphNode.locator(".explorer-shape");
      const colour = await renderedColour(rectangle);
      expect(colour.stroke).toEqual(hexRgb(expected));
      expect(colour.contrast).toBeGreaterThanOrEqual(3);
      await graphNode.hover();
      await graphNode.focus();
      expect(await renderedColour(rectangle)).toEqual(colour);
      const allShapes = () =>
        page.locator(".explorer-node").evaluateAll((nodes) =>
          nodes.map((node) => {
            const style = getComputedStyle(
              node.querySelector(".explorer-shape"),
            );
            return {
              id: node.dataset.id,
              stroke: style.stroke,
              fill: style.fill,
            };
          }),
        );
      const beforeHover = await allShapes();
      await page
        .locator(`.explorer-node:not([data-id="arcshape:${id}"])`)
        .first()
        .hover();
      expect(await allShapes()).toEqual(beforeHover);
      await expect(graphNode.locator(".semantic-ring")).toHaveCSS(
        "opacity",
        "1",
      );
      await expect(
        page.locator(`.explorer-detail [data-semantic-kind="${kind}"]`),
      ).toBeVisible();
      await capture(page, `semantic-${browserName}-${appearance}-${kind}`);
    }
  }
});

test("forced colours retain notation, type labels and a visible selection outline", async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(`${base}#/section/05`);
  expect(
    await page.evaluate(() => matchMedia("(forced-colors: active)").matches),
  ).toBe(true);
  const { figure, panel, selector } = inspection(page);
  await expect(panel).toBeVisible();
  await selector.selectOption(selectedEntity);
  const selected = figure.locator(`[data-uml-element="${selectedEntity}"]`);
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect(selected.locator(".semantic-ring")).toHaveCSS("opacity", "1");
  await expect(panel.locator(".native-entity-kind")).toContainText(
    "building block",
  );
  await expect(figure.locator('[data-uml-role="component"]')).toHaveCount(6);
  await expect(figure.locator('[data-uml-role="interface"]')).toHaveCount(1);
  await figure.scrollIntoViewIfNeeded();
  await capture(page, `semantic-${browserName}-forced-colours`);
});

for (const width of [1440, 390]) {
  test(`compact reader navigation retains source and keyboard context at ${width}`, async ({
    browser,
    browserName,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
    });
    const page = await context.newPage();
    const bodies = [];
    page.on("request", (request) => {
      if (/\/units\/[a-f0-9]{24}\.js$/.test(request.url()))
        bodies.push(request.url());
    });
    try {
      await page.goto(`${base}#/`);
      const architecture = page
        .getByRole("navigation", { name: "Primary navigation" })
        .getByRole("link", { name: "Documentation", exact: true });
      await expect(architecture).toHaveAttribute("aria-current", "page");
      await expect(
        page.getByRole("combobox", { name: "Appearance", exact: true }),
      ).toHaveCount(1);
      await expect(page.locator("header.site .revshort")).toHaveCount(0);
      await expect(page.locator("aside.nav .nav-section")).toHaveCount(12);
      await expect(
        page.locator("[data-section-toggle][aria-expanded=true]"),
      ).toHaveCount(0);
      if (width < 900) {
        const opener = page.getByRole("button", {
          name: "Open sections navigation",
        });
        await expect(page.locator("aside.nav")).toHaveCSS(
          "visibility",
          "hidden",
        );
        await opener.focus();
        for (let tab = 0; tab < 5; tab++) {
          await page.keyboard.press("Tab");
          expect(
            await page.evaluate(
              () => !!document.activeElement?.closest("aside.nav"),
            ),
          ).toBe(false);
        }
        await opener.focus();
        await opener.press("Enter");
        await expect(page.locator("#nav-close")).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(opener).toBeFocused();
        await expect(page.locator("aside.nav")).toHaveCSS(
          "visibility",
          "hidden",
        );
        await opener.click();
      }
      const section = page.locator("#nav-section-05");
      const toggle = section.getByRole("button", {
        name: "Expand Building block view",
        exact: true,
      });
      const before = bodies.length;
      await toggle.focus();
      await toggle.press("Enter");
      await expect(section.locator("[data-section-toggle]")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      expect(new URL(page.url()).hash).toBe("#/");
      expect(bodies.length).toBe(before);
      await section
        .getByRole("button", { name: /^Expand Architecture elements/ })
        .click();
      await section
        .getByRole("link", { name: "Architecture query module", exact: true })
        .click();
      await expect(page.locator(".doc-title")).toHaveText(
        "Architecture query module",
      );
      await expect(architecture).toHaveAttribute("aria-current", "page");
      await expect(section.locator("[data-section-toggle]")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      await expect(section.locator('a[aria-current="page"]')).toHaveAttribute(
        "data-semantic-kind",
        "building-block",
      );
      if (width < 900)
        await page
          .getByRole("button", { name: "Open sections navigation" })
          .click();
      await section.locator("[data-section-toggle]").click();
      await expect(section.locator("[data-section-toggle]")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      if (width < 900) await page.keyboard.press("Escape");
      if (width < 900) {
        await page
          .getByRole("button", { name: "Open sections navigation" })
          .focus();
        for (let tab = 0; tab < 8; tab++) {
          await page.keyboard.press("Tab");
          expect(
            await page.evaluate(
              () => !!document.activeElement?.closest("aside.nav"),
            ),
          ).toBe(false);
        }
      }
      const route = () => new URL(page.url()).hash.split("?")[0];
      const sourceRoute = route();
      const appearance = page.getByRole("combobox", {
        name: "Appearance",
        exact: true,
      });
      await appearance.focus();
      await appearance.press("ArrowRight");
      expect(route()).toBe(sourceRoute);
      await appearance.selectOption("dark");
      await expect(page.locator("html")).toHaveAttribute(
        "data-appearance",
        "dark",
      );
      expect(route()).toBe(sourceRoute);
      await expect(section.locator("[data-section-toggle]")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      // A direct route load must reveal the active source even after manual collapse.
      await page.reload();
      await expect(section.locator("[data-section-toggle]")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      const help = page.getByRole("button", {
        name: "Keyboard shortcuts (?)",
        exact: true,
      });
      await help.click();
      const dialog = page.getByRole("dialog", {
        name: "Keyboard shortcuts",
        exact: true,
      });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".revshort")).toBeVisible();
      await dialog
        .getByRole("button", { name: "Close", exact: true })
        .press("ArrowRight");
      expect(route()).toBe(sourceRoute);
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(help).toBeFocused();
      await page.goto(`${base}#/section/05?a=light`);
      const { figure, panel, selector } = inspection(page);
      await selector.selectOption(selectedEntity);
      const responsibility = panel.locator(".native-entity-responsibility");
      await expect(responsibility.locator("p")).toBeVisible();
      const selectedBodies = bodies.length;
      await responsibility.getByText("Responsibility", { exact: true }).click();
      await expect(responsibility.locator("p")).not.toBeVisible();
      await responsibility.getByText("Responsibility", { exact: true }).click();
      await expect(responsibility.locator("p")).toContainText(
        "Selects graph metadata",
      );
      expect(bodies.length).toBe(selectedBodies);
      await responsibility.getByText("Responsibility", { exact: true }).click();
      await panel
        .getByRole("button", { name: "Read definition", exact: true })
        .click();
      await expect(panel.locator(".native-entity-body")).toContainText(
        "Context reads selected source units",
      );
      await capture(page, `navigation-${browserName}-${width}-reading`);
      if (width === 1440) {
        await page
          .getByRole("button", { name: "Collapse navigation", exact: true })
          .click();
        await expect(page.locator("aside.nav")).toHaveCSS("width", "68px");
        const sectionLink = section.getByRole("link", {
          name: "Building block view",
          exact: true,
        });
        await expect(sectionLink).toBeVisible();
        await expect(sectionLink.locator(".nav-number")).toBeVisible();
        await capture(page, `navigation-${browserName}-${width}-collapsed`);
        await page
          .getByRole("button", { name: "Expand navigation", exact: true })
          .click();
      }
      await figure
        .getByRole("button", { name: "Focus diagram", exact: true })
        .click();
      await figure
        .getByRole("button", { name: "Fit diagram", exact: true })
        .click();
      await capture(page, `navigation-${browserName}-${width}-focused`);
      await page.keyboard.press("Escape");
      await expect(selector).toHaveValue(selectedEntity);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      );
      expect(overflow).toBe(false);
    } finally {
      await context.close();
    }
  });
}

test("Documentation, Views and Explorer navigate the same canonical architecture on desktop", async ({
  browser,
  browserName,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const bodies = [];
  page.on("request", (request) => {
    if (/\/units\/[a-f0-9]{24}\.js$/.test(request.url()))
      bodies.push(request.url());
  });
  try {
    const publication = JSON.parse(
      await readFile(resolve(site, "publication.json"), "utf8"),
    );
    const views = publication.nodes.filter(
      (node) => node.type === "architecture-view",
    );
    await page.goto(`${base}#/views?a=dark`);
    const navigation = page.getByRole("navigation", {
      name: "Primary navigation",
    });
    await expect(navigation.getByRole("link")).toHaveText([
      "Documentation",
      "Views",
      "Explorer",
    ]);
    await expect(
      navigation.getByRole("link", { name: "Views", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("heading", { name: "Architecture views", exact: true }),
    ).toBeVisible();
    await expect(page.locator("aside.nav")).not.toBeVisible();
    await expect(page.locator(".views-card")).toHaveCount(views.length);
    for (const view of views) {
      const card = page.locator(`.views-card[data-view-id="${view.id}"]`);
      await expect(card).toContainText(view.title);
      if (view.viewProfile) {
        await expect(card).toContainText(view.viewProfile.purpose);
        await expect(card).toContainText(view.viewProfile.perspective);
        if (view.viewProfile.c4Level)
          await expect(card).toContainText(`C4 ${view.viewProfile.c4Level}`);
        const scope = publication.nodes.find(
          (node) => node.id === view.viewProfile.scope,
        );
        await expect(card).toContainText(
          `Scope: ${scope ? scope.title : view.viewProfile.scope + " · not published"}`,
        );
      }
    }
    expect(bodies).toEqual([]);
    await capture(page, `navigation-${browserName}-1440-views-dark`);
    const card = page.locator(
      '.views-card[data-view-id="arcshape:VIEW-CLI-COMPONENTS"]',
    );
    await expect(card).toContainText("UML Component");
    await card.getByRole("link", { name: "Open diagram", exact: true }).click();
    const { figure, panel, selector } = inspection(page);
    await expect(figure).toBeVisible();
    await expect(
      navigation.getByRole("link", { name: "Documentation", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
    await selector.selectOption(selectedEntity);
    await panel
      .getByRole("button", { name: "Read definition", exact: true })
      .click();
    await expect(panel.locator(".native-entity-body")).toContainText(
      "Context reads selected source units",
    );
    await panel
      .getByRole("link", { name: "Open in scoped Explorer", exact: true })
      .click();
    await expect(
      navigation.getByRole("link", { name: "Explorer", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.locator(".explorer-detail .detail-id")).toHaveText(
      selectedEntity,
    );
    await expect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
    await page.goBack();
    await expect(selector).toHaveValue(selectedEntity);
    const cachedBodies = bodies.length;
    await navigation.getByRole("link", { name: "Views", exact: true }).click();
    await expect(page.locator(".views-card")).toHaveCount(views.length);
    await expect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
    expect(bodies.length).toBe(cachedBodies);
    await card
      .getByRole("link", { name: "Read definition", exact: true })
      .click();
    await expect(page.locator(".doc-title")).toHaveText(
      "Components inside the CLI application",
    );
    await expect(
      navigation.getByRole("link", { name: "Documentation", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await page.goBack();
    await expect(card).toBeVisible();
    const container = page.locator(
      '.views-card[data-view-id="arcshape:VIEW-CLI-CONTAINERS"]',
    );
    await container
      .getByRole("link", { name: "Read view", exact: true })
      .click();
    await expect(page.locator(".doc-title")).toHaveText(
      "CLI in an adopter repository",
    );
    await expect(page.locator(".doc-body")).toContainText(
      "Retained legacy representation",
    );
    await page.goBack();
    await container.getByRole("link", { name: "Explore", exact: true }).click();
    await expect(page.locator(".explorer-detail .detail-id")).toHaveText(
      "arcshape:VIEW-CLI-CONTAINERS",
    );
    await expect(
      navigation.getByRole("link", { name: "Explorer", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
    await page.goBack();
    await navigation
      .getByRole("link", { name: "Documentation", exact: true })
      .click();
    await expect(page.locator(".section-cards .section-card")).toHaveCount(12);
    await expect(page.locator("html")).toHaveAttribute(
      "data-appearance",
      "dark",
    );
  } finally {
    await context.close();
  }
});

test("intermediate-width Component reading keeps the stacked inspector unobscured", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  try {
    await page.goto(`${base}#/section/05`);
    const { figure, panel, selector } = inspection(page);
    await figure.evaluate((element) => {
      element.style.width = "780px";
    });
    await selector.selectOption(selectedEntity);
    await panel
      .getByRole("button", { name: "Read definition", exact: true })
      .click();
    await expect(panel.locator(".native-entity-body")).toContainText(
      "Context reads selected source units",
    );
    await panel.locator(".native-entity-body").scrollIntoViewIfNeeded();
    await expect(figure.locator(".uml-viewport")).toHaveCSS(
      "position",
      "static",
    );
    const drawing = await figure.locator(".uml-viewport").boundingBox();
    const inspector = await panel.boundingBox();
    expect(drawing.y + drawing.height).toBeLessThanOrEqual(inspector.y + 1);
    await expect(panel).toHaveCSS("border-left-width", "0px");
    for (const width of [810, 860, 930]) {
      await figure.evaluate((element, width) => {
        element.style.width = `${width}px`;
      }, width);
      if (width < 900)
        await expect(figure).toHaveAttribute("data-uml-stacked", "");
      else await expect(figure).not.toHaveAttribute("data-uml-stacked", "");
      const sizes = await figure
        .locator(".uml-label")
        .evaluateAll((labels) =>
          labels.map(
            (label) =>
              parseFloat(getComputedStyle(label).fontSize) *
              Math.hypot(label.getScreenCTM().a, label.getScreenCTM().b),
          ),
        );
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
      const canvas = await figure.locator(".uml-canvas").boundingBox();
      const details = await panel.boundingBox();
      if (width < 900) {
        expect(canvas.y + canvas.height).toBeLessThanOrEqual(details.y + 1);
        await expect(figure.locator(".uml-viewport")).toHaveCSS(
          "position",
          "static",
        );
      } else expect(canvas.x + canvas.width).toBeLessThanOrEqual(details.x + 1);
    }
  } finally {
    await context.close();
  }
});

test("secondary display controls retain state without filling the desktop toolbar", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  try {
    await page.goto(`${base}#/explorer?a=light`);
    const options = page.locator(".explorer-display-options");
    await expect(options).not.toHaveAttribute("open", "");
    expect(
      (await page.locator(".explorer-map-tools").boundingBox()).height,
    ).toBeLessThan(90);
    const member = page.locator(".explorer-node").first();
    await member.focus();
    await member.press("Enter");
    await expect(page.locator(".explorer-detail")).toBeVisible();
    expect(
      (await page.locator(".explorer-map-tools").boundingBox()).height,
    ).toBeLessThan(90);
    await options.locator("summary").click();
    await page
      .getByRole("combobox", { name: "Labels", exact: true })
      .selectOption("all");
    await expect(options).toHaveAttribute("open", "");
    await expect(options.locator("summary")).toHaveText(
      "Display options · 1 active",
    );
    await options.locator("summary").click();
    await page.reload();
    await expect(options).not.toHaveAttribute("open", "");
    await expect(options.locator("summary")).toHaveText(
      "Display options · 1 active",
    );
    await options.locator("summary").click();
    await expect(
      page.getByRole("combobox", { name: "Labels", exact: true }),
    ).toHaveValue("all");
  } finally {
    await context.close();
  }
});

for (const width of [1440, 1920]) {
  test(`desktop density keeps fitted sparse text compact and manual zoom available at ${width}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
    });
    const page = await context.newPage();
    try {
      await page.goto(`${base}#/views?a=light`);
      await expect(page.locator(".views-card")).toHaveCount(5);
      const catalog = await page.locator(".views-list").evaluate((list) => ({
        width: list.getBoundingClientRect().width,
        available: document.querySelector("#main").clientWidth,
        columns: getComputedStyle(list).gridTemplateColumns.split(" ").length,
      }));
      expect(catalog.width).toBeGreaterThan(catalog.available * 0.9);
      expect(catalog.columns).toBeGreaterThanOrEqual(2);
      await page.goto(
        `${base}#/artifact/arcshape%3AVIEW-CLI-CONTAINERS?view=arcshape%3AVIEW-CLI-CONTAINERS&a=light`,
      );
      await expect(page.locator(".explorer-node")).toHaveCount(2);
      // SVG screen matrices have small floating-point round-trip differences.
      const maximumFittedFontPixels = 16.001;
      const fonts = () =>
        page
          .locator(".explorer-node text")
          .evaluateAll((labels) =>
            labels.map(
              (label) =>
                parseFloat(getComputedStyle(label).fontSize) *
                Math.hypot(label.getScreenCTM().a, label.getScreenCTM().b),
            ),
          );
      const expectVisibleNodes = async () => {
        expect(
          await page.locator(".explorer-canvas").evaluate((canvas) => {
            const box = canvas.getBoundingClientRect();
            return [...canvas.querySelectorAll(".explorer-node")].every(
              (node) => {
                const r = node.getBoundingClientRect();
                return (
                  r.left >= box.left - 1 &&
                  r.right <= box.right + 1 &&
                  r.top >= box.top - 1 &&
                  r.bottom <= box.bottom + 1
                );
              },
            );
          }),
        ).toBe(true);
      };
      let sizes = await fonts();
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(maximumFittedFontPixels);
      await page
        .getByRole("button", { name: "Fit visible graph", exact: true })
        .click();
      sizes = await fonts();
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(maximumFittedFontPixels);
      await expectVisibleNodes();
      const member = page.locator(
        '.explorer-node[data-id="arcshape:BLK-CLI-APPLICATION"]',
      );
      await member.focus();
      await member.press("Enter");
      await expect(page.locator(".explorer-detail .detail-id")).toHaveText(
        "arcshape:BLK-CLI-APPLICATION",
      );
      await page
        .getByRole("button", { name: "Fit selection", exact: true })
        .click();
      sizes = await fonts();
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(maximumFittedFontPixels);
      const normal = Math.max(...sizes);
      await page.getByRole("button", { name: "Zoom in", exact: true }).click();
      expect(Math.max(...(await fonts()))).toBeGreaterThan(normal * 1.2);
      await page
        .getByRole("button", { name: "Fit visible graph", exact: true })
        .click();
      sizes = await fonts();
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(maximumFittedFontPixels);
      await expectVisibleNodes();
      await expect(page.locator(".explorer-node")).toHaveCount(2);
    } finally {
      await context.close();
    }
  });
}
