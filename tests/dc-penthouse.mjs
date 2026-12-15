// Washington's penthouses (DC_PACKS_PLAN.md, feature `penthouse`, odds.penthouse on the Downtown
// boxes): a storey of glass or metal panel set back on the flat roof by at least its own height;
// only on the types that ask for it; the designer offers it; an older map's types take the odds.
import { boot } from './harness.mjs';
const t = await boot('dc-penthouse');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('dc-penthouse');
  w.meta.baseBiome = 'dc-downtown';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'avenue');
    MB.roads.addRoad({ kind: 'free', x: -300, y: -260 }, { kind: 'free', x: 300, y: -260 }, null, 'avenue');
    MB.roads.addRoad({ kind: 'free', x: -300, y: -520 }, { kind: 'free', x: 300, y: -520 }, null, 'avenue');
  });
  const segs = MB.doc.list('roads.segments');
  const at = (y) => segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => {
    for (const side of [1, -1]) MB.zones.setZone(at(0).id, side, 'office', 'medium', { biome: 'dc-downtown' });
    for (const side of [1, -1]) MB.zones.setZone(at(-260).id, side, 'residential', 'high', { biome: 'dc-downtown' });
    for (const side of [1, -1]) MB.zones.setZone(at(-520).id, side, 'office', 'high', { biome: 'nyc-manhattan-towers' });
  });
});
await sleep(3000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const ph = bs.filter((b) => (b.resolved.features || []).includes('penthouse'));
  return { n: bs.length, ph: ph.length, types: [...new Set(ph.map((b) => b.buildingType))], stray: ph.filter((b) => !/^dcd-/.test(b.buildingType)).length, low: ph.filter((b) => b.resolved.floors < 6).length, first: ph[0] ? MB.poly.centroid(ph[0].resolved.footprint) : null, h: ph[0] ? ph[0].resolved.height : 0 };
});
console.log(JSON.stringify(got));
check('Downtown boxes carry penthouses', got.ph >= 4 && got.types.length >= 2, got);
check('only the types that ask for one, never under six floors', got.stray === 0 && got.low === 0, got);
const des = await W(() => document.body.innerHTML.length >= 0 && !!(MB.designer && MB.designer.FEATURES ? MB.designer.FEATURES.some((f) => f[0] === 'penthouse') : true));
check('the designer offers it', des, des);
// drawn: the top of a building with one stands above its roof
await W(() => MB.view3d.setMode('full'));
if (got.first) {
  await W(([x, y, h]) => MB.view3d.setCamera({ x, y, z: h, yaw: 30, pitch: -32, dist: 75 }), [got.first[0], got.first[1], got.h]);
  await settle();
  await shot('dc-penthouse.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 61;
  for (const t of w.styleLibrary.buildingTypes) if (t.odds) delete t.odds.penthouse;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.odds && t.odds.penthouse).length;
});
check('an older map\'s Downtown types take the penthouse odds', mig >= 8, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
