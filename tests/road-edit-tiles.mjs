// A road edit rebuilds only the prop, fence and pole tiles near the road it changed (under its old
// and new outline, and its neighbours'), not every tile in reach of the camera. Dragging a road's
// end node: tiles rebuilt per step, and the time it takes; then the incrementally built tiles
// must still match a full rebuild exactly (V3.tileCheck).
import { boot } from './harness.mjs';
const t = await boot('road-edit-tiles');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
// a street grid of 150 m blocks (short segments meeting at shared corners), zoned on both sides
await W(() => {
  const w = MB.doc.newWorld('road tiles');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const at = new Map(), S = 150, NX = 14, NY = 8;
  const snap = (x, y) => (at.has(x + ',' + y) ? { kind: 'node', id: at.get(x + ',' + y) } : { kind: 'free', x, y });
  const road = (x0, y0, x1, y1) => {
    MB.roads.addRoad(snap(x0, y0), snap(x1, y1), null, 'residential-street');
    for (const n of MB.doc.list('roads.nodes')) for (const [x, y] of [[x0, y0], [x1, y1]]) if (Math.hypot(n.x - x, n.y - y) < 0.01) at.set(x + ',' + y, n.id);
  };
  MB.doc.transact('map', () => {
    for (let j = 0; j <= NY; j++) for (let i = 0; i < NX; i++) road(-1050 + i * S, -600 + j * S, -1050 + (i + 1) * S, -600 + j * S);
    for (let i = 0; i <= NX; i++) for (let j = 0; j < NY; j++) road(-1050 + i * S, -600 + j * S, -1050 + i * S, -600 + (j + 1) * S);
  });
  window.__corner = at.get('0,0'); // an inside corner
  MB.doc.transact('zones', () => {
    for (const seg of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'suburban-midwest' });
  });
  MB.view3d.setMode('full');
  MB.view3d.lookAt(0, 0, 900, 20, -45);
  MB.doc.on('op', () => { window.__ops = (window.__ops || 0) + 1; });
});
for (let i = 0; i < 150; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await sleep(500);
const base = await W(() => ({ tiles: MB.view3d.tileStats(), segs: MB.doc.list('roads.segments').length }));
console.log('built', JSON.stringify(base));

// drag an inside corner of the grid north 40 m, in 8 steps, letting the view catch up after each
const steps = await W(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const n = MB.doc.get('roads.nodes', window.__corner), out = [];
  for (let k = 1; k <= 8; k++) {
    const st0 = { paved: MB.view3d.stats.paved || 0, gd: MB.view3d.stats.gardensDrawn || 0, fm: (MB.view3d.stats.tileMsBy || {}).furniture || 0 }, k0 = MB.view3d.stats.bldDrawn || 0, m0 = MB.view3d.stats.rebuildMs.buildings || 0, g0 = Object.assign({}, MB.garden.stats), f0 = MB.view3d.stats.rebuildMs.fences || 0, r0 = MB.view3d.stats.rebuildMs.roads || 0, b0 = MB.view3d.stats.tileBuilds || 0, by0 = Object.assign({}, MB.view3d.stats.tileBuildsBy || {}), ops0 = window.__ops || 0;
    MB.doc.transact('drag', () => MB.doc.update('roads.nodes', n.id, { y: n.y + 5 }));
    let ms = 0;
    for (let i = 0; i < 400 && MB.view3d.pending(); i++) {
      const t0 = performance.now();
      MB.view3d.sync();
      ms += performance.now() - t0;
      await sleep(0);
    }
    const by = MB.view3d.stats.tileBuildsBy || {};
    out.push({ tiles: (MB.view3d.stats.tileBuilds || 0) - b0, ms: Math.round(ms), by: Object.fromEntries(Object.keys(by).map((k) => [k, by[k] - (by0[k] || 0)])), ops: (window.__ops || 0) - ops0, roadMs: (MB.view3d.stats.rebuildMs.roads || 0) - r0, bldMs: (MB.view3d.stats.rebuildMs.buildings || 0) - m0, bldDrawn: (MB.view3d.stats.bldDrawn || 0) - k0, paved: (MB.view3d.stats.paved || 0) - st0.paved, gardensDrawn: (MB.view3d.stats.gardensDrawn || 0) - st0.gd, furnMs: ((MB.view3d.stats.tileMsBy || {}).furniture || 0) - st0.fm, fenceMs: (MB.view3d.stats.rebuildMs.fences || 0) - f0, gardens: MB.garden.stats.made - g0.made, gardenFences: MB.garden.stats.fenced - g0.fenced, reused: MB.view3d.stats.roadsReused || 0 });
  }
  return out;
});
const avg = (k) => steps.reduce((a, s) => a + s[k], 0) / steps.length;
console.log('per step: tiles', avg('tiles').toFixed(1), 'ms', avg('ms').toFixed(0), 'roads ms', avg('roadMs').toFixed(0), 'reused', avg('reused').toFixed(0), 'fences ms', avg('fenceMs').toFixed(0), 'gardens', avg('gardens').toFixed(0), 'garden fences', avg('gardenFences').toFixed(0), 'buildings ms', avg('bldMs').toFixed(0), 'drawn', avg('bldDrawn').toFixed(0), 'furniture tiles ms', avg('furnMs').toFixed(0), 'paved', avg('paved').toFixed(0), 'gardens drawn', avg('gardensDrawn').toFixed(0));
const built = Object.values(base.tiles).reduce((a, l) => a + l.built, 0);
check('a road drag rebuilds only the tiles near that road', avg('tiles') < built * 0.4, { perStep: avg('tiles'), built });
const gardens = await W(() => MB.doc.list('buildings').filter((b) => MB.garden.applies(b)).length);
check('a road drag lays out only the gardens it reaches', avg('gardens') < gardens * 0.2 && avg('gardenFences') < gardens * 0.2, { gardens: avg('gardens'), fences: avg('gardenFences'), of: gardens });
const gf = await W(() => {
  const sig = () => JSON.stringify(MB.garden.fences());
  const a = sig();
  MB.garden.forget();
  return { same: a === sig(), n: MB.garden.fences().length };
});
check('garden fences worked out edit by edit match a cold recount', gf.same && gf.n > 100, gf);
const bc = await W(() => { const r = MB.view3d.bldCheck(); return { same: r.same, n: r.kept.split(' ').length }; });
check('building meshes built edit by edit match a full rebuild', bc.same, bc);
check('a road drag lays the paving and gardens again only where they changed', avg('paved') < gardens * 0.2 && avg('gardensDrawn') < gardens * 0.2, { paved: avg('paved'), gardens: avg('gardensDrawn'), of: gardens });
const fc = await W(() => MB.view3d.tileFreshCheck('furniture'));
check('furniture tiles built edit by edit match the same tiles built with nothing kept', fc.same && fc.tiles > 10, fc);
const rc = await W(() => MB.view3d.roadCheck());
check('the road meshes built edit by edit match a full rebuild', rc.kept === rc.fresh, rc);
// (a whole build puts every yard in the map in one mesh, more than a browser holds for two thousand homes: the blocks
// more than 320 m from the dragged corner are cleared first; the ones by it stand as the drag left them)
const left = await W(async () => {
  const D = MB.doc, c = D.get('roads.nodes', window.__corner), far = (n) => Math.hypot(n.x - c.x, n.y - c.y) > 320;
  D.transact('clear', () => {
    for (const z of D.list('zones').slice()) { const s = D.get('roads.segments', z.segment); if (far(D.get('roads.nodes', s.from)) || far(D.get('roads.nodes', s.to))) MB.zones.removeZone(z); }
  });
  for (let i = 0; i < 4000 && (i < 50 || MB.view3d.pending()); i++) { MB.view3d.sync(); await new Promise((r) => setTimeout(r, 5)); }
  return D.list('buildings').filter((b) => MB.garden.applies(b)).length;
});
check('the view has caught up', !(await W(() => MB.view3d.pending())));
check('homes by the dragged corner still stand', left > 100 && left < gardens / 2, { left, of: gardens });
const tc = await W(() => MB.view3d.tileCheck());
check('tiles built edit by edit still match a full rebuild', Object.values(tc).every((l) => l.ok !== false && (l.whole ? JSON.stringify(l.whole) === JSON.stringify(l.tiles) : true)), tc);
await t.done();
