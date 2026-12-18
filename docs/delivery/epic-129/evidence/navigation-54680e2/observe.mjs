import { chromium, firefox } from '/home/juan/.codex/worktrees/arcshape-129-dogfooding/arcshape/node_modules/playwright/index.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root = process.argv[2];
assert.ok(root?.startsWith('/home/juan/.cache/arcshape-140-authored-views-root/'));
const build = JSON.parse(await readFile(root + '/build-receipt.json', 'utf8'));
assert.equal(build.exitCode, 0);
assert.equal(build.canonicalDocsEqualMain9dd, true);
assert.equal(build.shellSha256, build.shellAfter);
const expected = ['CTX-ARCSHAPE', 'BLK-CLI', 'BLK-GRAPH', 'BLK-QUERIES', 'IF-ARCH-QUERIES', 'CONN-CLI-QUERY', 'CONN-QUERY-GRAPH', 'RUN-SELECT-ARCHITECTURE', 'QSC-SELECTED-ARCHITECTURE', 'RISK-SOURCE-DRIFT'].map(id => 'arcshape:' + id).sort();
const receipt = { kind: 'local native real-case functional observation; not human or performance qualification', observedAt: new Date().toISOString(), build, cases: [] };
for (const [name, engine, viewport] of [['chromium', chromium, { width: 1920, height: 1080 }], ['firefox', firefox, { width: 1440, height: 900 }]]) {
  const browser = await engine.launch({ headless: true, args: name === 'chromium' ? ['--no-sandbox'] : [] });
  try {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    const state = () => page.evaluate(() => ({
      route: location.hash,
      scope: document.querySelector('[aria-label="Map scope"]').value,
      selected: document.querySelector('.detail-id')?.textContent,
      ids: [...document.querySelectorAll('.explorer-node')].map(n => n.dataset.id).sort(),
      positions: [...document.querySelectorAll('.explorer-node')].map(n => { const r=n.querySelector('rect').getBBox(); if (![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0) throw Error('Invalid card geometry '+n.dataset.id); return {id:n.dataset.id,x:r.x,y:r.y,width:r.width,height:r.height}; }).sort((a,b)=>a.id.localeCompare(b.id)),
      fitSelectionDisabled: document.querySelector('[aria-label="Fit selection"]').disabled,
      selectedNodes: [...document.querySelectorAll('.explorer-node.is-selected')].map(n => n.dataset.id),
      previews: [...document.querySelectorAll('.explorer-node.is-preview')].map(n => n.dataset.id),
      edgeCount: document.querySelectorAll('.explorer-edge').length,
      counts: { ...document.querySelector('[aria-live="polite"][data-shown-artifacts]').dataset },
      countText: document.querySelector('[aria-live="polite"][data-shown-artifacts]').textContent,
      sourceLinks: [...document.querySelectorAll('a[href*="/blob/"]')].map(a => a.href)
    }));
    await page.goto('file://' + root + '/site/index.html#/artifact/arcshape%3ABLK-QUERIES?source=authored&a=dark');
    await page.locator('.explorer-node.is-selected').waitFor();
    await page.getByLabel('Map scope', { exact: true }).selectOption('arcshape:VIEW-QUERY-RUNTIME');
    await page.getByRole('heading', { name: 'Bounded architecture query path', exact: true }).waitFor();
    const scopeBox = await page.getByLabel('Map scope', {exact:true}).boundingBox();
    const railBox = await page.locator('.explorer-rail').boundingBox();
    assert.ok(scopeBox.x >= railBox.x && scopeBox.x + scopeBox.width <= railBox.x + railBox.width + 0.1);
    await page.getByRole('button', { name: 'Fit visible graph', exact: true }).click();
    const overview = await state();
    assert.deepEqual(overview.ids, expected);
    assert.equal(overview.edgeCount, 0);
    assert.equal(overview.selected, 'arcshape:BLK-QUERIES');
    for (const [key, value] of Object.entries({ declaredArtifacts: '10', notPublishedArtifacts: '0', filteredArtifacts: '0', cappedArtifacts: '0', shownArtifacts: '10' })) assert.equal(overview.counts[key], value);
    const graph = page.locator('.explorer-node[data-id="arcshape:BLK-GRAPH"]');
    await graph.hover();
    const hovered = await state();
    assert.deepEqual(hovered.ids, expected);
    assert.equal(hovered.edgeCount, 0);
    assert.equal(hovered.selected, overview.selected);
    assert.deepEqual(hovered.previews, ['arcshape:BLK-GRAPH']);
    await page.mouse.move(8, 8);
    const overviewImage = root + '/' + name + '-' + viewport.width + '-authored-overview.png';
    await page.screenshot({ path: overviewImage, fullPage: true });
    await graph.click();
    await page.locator('.detail-id').filter({ hasText: 'arcshape:BLK-GRAPH' }).waitFor();
    const selected = await state();
    assert.equal(selected.scope, 'arcshape:VIEW-QUERY-RUNTIME');
    assert.deepEqual(selected.ids, expected);
    assert.equal(selected.selected, 'arcshape:BLK-GRAPH');
    assert.deepEqual(selected.positions,overview.positions);
    await page.goBack();
    await page.locator('.detail-id').filter({ hasText: 'arcshape:BLK-QUERIES' }).waitFor();
    const back = await state();
    assert.equal(back.scope, overview.scope);
    assert.deepEqual(back.ids, expected);
    assert.deepEqual(back.positions,overview.positions);
    await page.getByRole('link', { name: 'View purpose, scope and source', exact: true }).click();
    await page.locator('.explorer-view-membership li').first().waitFor();
    const purpose = await state();
    assert.equal(purpose.selected, 'arcshape:VIEW-QUERY-RUNTIME');
    assert.deepEqual(purpose.ids, expected);
    assert.deepEqual(purpose.selectedNodes, []);
    assert.deepEqual(purpose.positions,overview.positions);
    assert.equal(purpose.fitSelectionDisabled,true);
    assert.equal(await page.locator('.explorer-view-membership li').count(), 10);
    assert.ok(purpose.sourceLinks.every(s => s.includes('/blob/' + build.sourceLinkRef + '/')));
    const purposeImage = root + '/' + name + '-' + viewport.width + '-authored-purpose.png';
    await page.screenshot({ path: purposeImage, fullPage: true });
    assert.deepEqual(errors, []);
    const images = [];
    for (const path of [overviewImage, purposeImage]) images.push({ path, sha256: createHash('sha256').update(await readFile(path)).digest('hex') });
    receipt.cases.push({ engine: name, version: browser.version(), viewport, overview, hovered, selected, back, purpose, errors, images, pass: true });
  } finally { await browser.close(); }
}
await writeFile(root + '/receipt.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt.cases.map(c => ({ engine: c.engine, nodes: c.overview.ids.length, edges: c.overview.edgeCount, errors: c.errors, pass: c.pass }))));
