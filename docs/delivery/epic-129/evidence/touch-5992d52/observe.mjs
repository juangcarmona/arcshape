import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, relative, sep } from 'node:path';

const checkout = '/home/juan/.codex/worktrees/arcshape-142-camera-focus-entry/arcshape';
const require = createRequire(`${checkout}/package.json`);
const { chromium } = require('@playwright/test');
const built = '/home/juan/.cache/arcshape-140-authored-views-root/5992d52/site/index.html';
const out = '/home/juan/.cache/arcshape-140-touch-input';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const siteRoot = resolve(built, '..');
const mime = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const requestPath = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const target = resolve(siteRoot, `.${requestPath}`);
    const rel = relative(siteRoot, target);
    if (rel.startsWith(`..${sep}`) || rel === '..') { response.writeHead(404).end(); return; }
    const body = await readFile(target);
    response.writeHead(200, { 'content-type': mime[extname(target)] || 'application/octet-stream' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen); });
const origin = `http://127.0.0.1:${server.address().port}/`;
let result;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  await page.addInitScript(() => {
    window.__touchPointerObservations = [];
    window.__touchContactObservations = [];
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      document.addEventListener(type, (event) => {
        if (event.target.closest?.('.explorer-canvas')) {
          window.__touchContactObservations.push({ type, trusted: event.isTrusted, active: event.touches.length, changed: event.changedTouches.length });
        }
      }, true);
    }
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
      document.addEventListener(type, (event) => {
        if (event.target.closest?.('.explorer-canvas')) {
          window.__touchPointerObservations.push({ type, trusted: event.isTrusted, pointerType: event.pointerType, id: event.pointerId, x: event.clientX, y: event.clientY, target: event.target.getAttribute?.('class') || event.target.tagName });
        }
      }, true);
    }
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.arcshapePublication?.manifest?.nodes?.length > 0, undefined, { timeout: 15000 });
  const selectedId = await page.evaluate(() => window.arcshapePublication.manifest.nodes[0].id);
  await page.evaluate((id) => { location.hash = window.arcshapePublication.artifactRoute(id) + '?relationships=all&a=light'; }, selectedId);
  await page.waitForFunction((id) => document.querySelector('.explorer-node.is-selected')?.dataset.id === id, selectedId, { timeout: 10000 });
  await page.getByRole('button', { name: 'Reset camera' }).click();
  const settle = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const snapshot = () => page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.explorer-node')];
    const edges = [...document.querySelectorAll('.explorer-edge')];
    return {
      nodeIds: nodes.map((node) => node.dataset.id).sort(),
      edgeTuples: edges.map((edge) => [edge.dataset.from, edge.dataset.relation, edge.dataset.to]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      selected: document.querySelector('.explorer-node.is-selected')?.dataset.id ?? null,
      cameraTransform: document.querySelector('.explorer-camera-layer')?.getAttribute('transform') ?? null,
      zoom: document.querySelector('.explorer-camera-zoom')?.textContent.trim() ?? null,
      zoomed: document.querySelector('.explorer-canvas')?.classList.contains('is-zoomed') ?? false,
      hash: location.hash,
      sourceRoute: window.arcshapePublication.manifest.nodes.find((node) => node.id === document.querySelector('.explorer-node.is-selected')?.dataset.id)?.source ?? null,
    };
  });
  const graphAtStart = await snapshot();
  const canvasPoint = async (margin = 10) => page.locator('.explorer-canvas').evaluate((canvas, inset) => {
    const rect = canvas.getBoundingClientRect();
    for (let y = rect.top + inset; y < rect.bottom - inset; y += 24) {
      for (let x = rect.left + inset; x < rect.right - inset; x += 24) {
        const hit = document.elementFromPoint(x, y);
        if (!hit?.closest('.explorer-node') && !hit?.closest('.explorer-camera-controls')) return { x, y, hit: hit?.getAttribute?.('class') ?? hit?.tagName ?? null };
      }
    }
    throw new Error('No safe background point found in canvas');
  }, margin);
  const dispatch = async (type, points) => {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((point) => ({ ...point, radiusX: 2, radiusY: 2, force: 1 })) });
    await page.waitForTimeout(80);
  };
  const point0 = await canvasPoint();
  await dispatch('touchStart', [{ x: point0.x, y: point0.y, id: 1 }]);
  await dispatch('touchMove', [{ x: point0.x + 70, y: point0.y + 8, id: 1 }]);
  await dispatch('touchEnd', []);
  await settle();
  const unzoomedAfterGesture = await snapshot();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await settle();
  const zoomedBeforeGestures = await snapshot();
  const panPoint = await canvasPoint();
  await dispatch('touchStart', [{ x: panPoint.x, y: panPoint.y, id: 2 }]);
  await dispatch('touchMove', [{ x: panPoint.x + 75, y: panPoint.y + 48, id: 2 }]);
  await dispatch('touchEnd', []);
  await settle();
  const afterPan = await snapshot();
  const pinchCenter = await canvasPoint(90);
  await dispatch('touchStart', [{ x: pinchCenter.x - 42, y: pinchCenter.y, id: 3 }]);
  await dispatch('touchStart', [
    { x: pinchCenter.x - 42, y: pinchCenter.y, id: 3 },
    { x: pinchCenter.x + 42, y: pinchCenter.y, id: 4 },
  ]);
  await dispatch('touchMove', [
    { x: pinchCenter.x - 68, y: pinchCenter.y, id: 3 },
    { x: pinchCenter.x + 68, y: pinchCenter.y, id: 4 },
  ]);
  await dispatch('touchEnd', []);
  await settle();
  const afterPinch = await snapshot();
  const pointerEvents = await page.evaluate(() => window.__touchPointerObservations);
  const touchContacts = await page.evaluate(() => window.__touchContactObservations);
  const sameGraph = (a, b) => JSON.stringify(a.nodeIds) === JSON.stringify(b.nodeIds) && JSON.stringify(a.edgeTuples) === JSON.stringify(b.edgeTuples) && a.selected === b.selected && a.hash === b.hash && a.sourceRoute === b.sourceRoute;
  const resultData = {
    browser: 'Chromium',
    sourceCommit: '054ffb5748dc7017e5af66ba517d8b61527e1a0c',
    retainedSite: built,
    selectedId,
    graphAtStart,
    unzoomedAfterGesture,
    zoomedBeforeGestures,
    afterPan,
    afterPinch,
    pointerEvents,
    touchContacts,
    checks: {
      unzoomedCameraUnchanged: graphAtStart.cameraTransform === unzoomedAfterGesture.cameraTransform,
      toolbarZoomEnteredZoomedMode: zoomedBeforeGestures.zoomed && zoomedBeforeGestures.cameraTransform !== graphAtStart.cameraTransform,
      panChangedCamera: afterPan.cameraTransform !== zoomedBeforeGestures.cameraTransform,
      pinchChangedZoom: afterPinch.zoom !== afterPan.zoom,
      graphAndRoutePreserved: [unzoomedAfterGesture, zoomedBeforeGestures, afterPan, afterPinch].every((state) => sameGraph(graphAtStart, state)),
      trustedTouchPointersObserved: pointerEvents.some((event) => event.trusted && event.pointerType === 'touch' && event.type === 'pointerdown') && pointerEvents.some((event) => event.trusted && event.pointerType === 'touch' && event.type === 'pointermove'),
      twoTrustedTouchContactsObserved: touchContacts.some((event) => event.trusted && event.active >= 2),
    },
  };
  result = resultData;
  await page.screenshot({ path: `${out}/after-pinch.png`, fullPage: true });
  await writeFile(`${out}/result.json`, `${JSON.stringify(resultData, null, 2)}\n`);
  if (Object.values(resultData.checks).some((value) => !value)) throw new Error(`Functional check failed: ${JSON.stringify(resultData.checks)}`);
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
console.log(JSON.stringify({ ok: true, checks: result.checks, observations: result.pointerEvents.length }));
