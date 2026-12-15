// New Orleans parapet gable ends (NEW_ORLEANS_PACKS_PLAN.md, odds.parapetGables -> feature
// 'parapet-gables', view3d parapetGables): side-gabled Creole cottages and townhouses with their end
// walls carried up past the roof, the chimneys in them; an older map's types take the odds.
import { boot } from './harness.mjs';
const t = await boot('nola-parapet-gables');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a grid of streets, the blocks between zoned for the Quarter's cottages and townhouses
await W(() => {
  const w = MB.doc.newWorld('nola-parapet-gables');
  w.meta.baseBiome = 'nola-quarter';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x: -180, y }, { kind: 'free', x: 180, y }, null, 'street');
    for (const x of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x, y: -180 }, { kind: 'free', x, y: 180 }, null, 'street');
  });
  MB.doc.transact('zones', () => {
    let k = 0;
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', k++ % 3 ? 'low' : 'medium', { biome: 'nola-quarter' });
  });
});
await sleep(4000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const pg = bs.filter((b) => (b.resolved.features || []).includes('parapet-gables'));
  // only on gable roofs
  const wrong = pg.filter((b) => b.resolved.roof !== 'gable').length;
  // a side-gabled one (its ridge across the front) near the middle, for the shot
  const side = pg.filter((b) => { const r = b.resolved, g = r.ridge; if (!g) return false; const l = Math.hypot(g[1][0] - g[0][0], g[1][1] - g[0][1]) || 1; return Math.abs(((g[1][0] - g[0][0]) * r.frontDir[0] + (g[1][1] - g[0][1]) * r.frontDir[1]) / l) < 0.3; });
  const c = side.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || side[0];
  return { n: bs.length, pg: pg.length, side: side.length, wrong, types: [...new Set(pg.map((b) => b.buildingType))], at: c ? MB.poly.centroid(c.resolved.footprint) : null, fd: c ? c.resolved.frontDir : null, h: c ? c.resolved.height : 0 };
});
console.log(JSON.stringify(got));
check('Creole houses get parapet gable ends', got.pg >= 6 && got.side >= 2, got);
check('only on gable roofs', got.wrong === 0, got.wrong);
await W(() => MB.view3d.setMode('full'));
if (got.at) {
  // from the street, three-quarters on, from above the roofs across the street
  const yaw = (Math.atan2(-got.fd[0], -got.fd[1]) * 180) / Math.PI;
  await W(([x, y, z, yaw]) => MB.view3d.setCamera({ x, y, z, yaw: yaw + 30, pitch: -50, dist: 24 }), [got.at[0], got.at[1], got.h, yaw]);
  await settle();
  await shot('nola-parapet-gables.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  for (const t of w.styleLibrary.buildingTypes) if (t.odds) delete t.odds.parapetGables;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.odds && t.odds.parapetGables).length;
});
check('an older map\'s Creole types take the odds', mig >= 6, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
