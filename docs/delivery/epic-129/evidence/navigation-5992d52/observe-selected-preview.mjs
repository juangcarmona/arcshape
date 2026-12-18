import { chromium, firefox } from '/home/juan/.codex/worktrees/arcshape-129-dogfooding/arcshape/node_modules/playwright/index.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root = '/home/juan/.cache/arcshape-140-authored-views-root/5992d52';
const build = JSON.parse(await readFile(root + '/build-receipt.json', 'utf8'));
assert.equal(build.shellSha256, 'b2c46ab8a4a7cc6c09a453a43f4a598caf24c7b09479e6925fea66607c93bf65');
const receipt = { kind: 'local real-case persistent selection and pointer preview; not performance or human acceptance', observedAt: new Date().toISOString(), build, cases: [] };
for (const [name, engine, viewport] of [['chromium', chromium, { width: 1920, height: 1080 }], ['firefox', firefox, { width: 1440, height: 900 }]]) {
  const browser = await engine.launch({ headless: true, args: name === 'chromium' ? ['--no-sandbox'] : [] });
  try {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + root + '/site/index.html#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark');
    await page.locator('.explorer-node.is-selected').waitFor();
    const state = () => page.evaluate(() => {
      const selected = document.querySelector('.explorer-node.is-selected');
      const rect = getComputedStyle(selected.querySelector('rect'));
      return {
        selected: selected.dataset.id,
        selectedCurrent: selected.getAttribute('aria-current'),
        currentNodes: [...document.querySelectorAll('.explorer-node[aria-current="true"]')].map(n => n.dataset.id),
        stroke: rect.stroke, strokeWidth: rect.strokeWidth, filter: rect.filter,
        preview: [...document.querySelectorAll('.explorer-node.is-preview')].map(n => n.dataset.id),
        ids: [...document.querySelectorAll('.explorer-node')].map(n => n.dataset.id).sort(),
        edges: [...document.querySelectorAll('.explorer-edge')].map(n => ({ from:n.dataset.from, to:n.dataset.to, relation:n.dataset.relation })),
        detail: document.querySelector('.detail-id').textContent,
        detailLabel: document.querySelector('.explorer-detail .explorer-eyebrow').textContent,
        route: location.hash
      };
    });
    const before = await state();
    await page.locator('.explorer-node[data-id="arcshape:VIEW-QUERY-RUNTIME"]').hover();
    const after = await state();
    assert.equal(after.selected, 'arcshape:BLK-QUERIES');
    assert.deepEqual(after.currentNodes, [after.selected]);
    assert.equal(after.selectedCurrent, 'true');
    assert.equal(after.stroke, before.stroke);
    assert.equal(parseFloat(after.strokeWidth), 3);
    assert.equal(after.filter, 'none');
    assert.deepEqual(after.preview, ['arcshape:VIEW-QUERY-RUNTIME']);
    assert.equal(after.detail, before.detail);
    assert.equal(after.detailLabel, 'Selected artifact');
    assert.equal(after.route, before.route);
    assert.deepEqual(after.ids, before.ids);
    assert.deepEqual(after.edges, before.edges);
    assert.deepEqual(errors, []);
    const path = root + '/' + name + '-' + viewport.width + '-selected-and-preview.png';
    await page.screenshot({ path, fullPage: true });
    receipt.cases.push({ engine:name, version:browser.version(), viewport, before, after, errors, image:{path, sha256:createHash('sha256').update(await readFile(path)).digest('hex')}, pass:true });
  } finally { await browser.close(); }
}
await writeFile(root + '/selected-preview-receipt.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt.cases.map(c => ({engine:c.engine, selected:c.after.selected, preview:c.after.preview, stroke:c.after.stroke, width:c.after.strokeWidth, errors:c.errors, pass:c.pass}))));
