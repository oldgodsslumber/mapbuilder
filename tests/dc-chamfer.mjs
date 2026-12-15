// Washington's chamfered corners (DC_PACKS_PLAN.md, type.cornerChamfer, buildings.js cornerSide):
// on a corner lot, a flat-roofed Downtown box's footprint corner nearest the crossing is cut on the
// diagonal; none mid-block; an older map's types take the setting.
import { boot } from './harness.mjs';
const t = await boot('dc-chamfer');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a grid of streets, the blocks between zoned as the Quarter's shops
await W(() => {
  const w = MB.doc.newWorld('dc-chamfer');
  w.meta.baseBiome = 'dc-downtown';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x: -180, y }, { kind: 'free', x: 180, y }, null, 'street');
    for (const x of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x, y: -180 }, { kind: 'free', x, y: 180 }, null, 'street');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'office', 'high', { biome: 'dc-downtown' });
  });
});
await sleep(4000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const ch = bs.filter((b) => b.resolved.chamfer);
  const near = (v) => Math.abs(v - Math.round(v / 120) * 120);
  const mids = ch.filter((b) => { const c = MB.poly.centroid(b.resolved.footprint); return Math.min(near(c[0]), near(c[1])) > 4 && Math.max(near(c[0]), near(c[1])) > 40; }).length;
  // the cut: one edge of the footprint about chamfer x sqrt 2 long, on the diagonal
  const cutOk = ch.every((b) => { const fp = b.resolved.footprint, k = b.resolved.chamfer; return fp.some((p, i) => { const q = fp[(i + 1) % fp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return Math.abs(l - k * Math.SQRT2) < 0.3; }); });
  const c = ch.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || ch[0];
  const cs = c ? MB.buildings.cornerSide(MB.doc.get('lots', c.lot), c.resolved.frontDir) : null;
  return { n: bs.length, ch: ch.length, mids, cutOk, types: [...new Set(ch.map((b) => b.buildingType))], at: c ? MB.poly.centroid(c.resolved.footprint) : null, fd: c ? c.resolved.frontDir : null, cd: cs, h: c ? c.resolved.height : 0 };
});
console.log(JSON.stringify(got));
check('corner boxes have their corner cut', got.ch >= 2 && got.cutOk, got);
check('none in the middle of a block', got.mids === 0, got.mids);
await W(() => MB.view3d.setMode('full'));
if (got.at) {
  // from the crossing, looking at the cut corner
  const ex = Math.round(got.at[0] / 120) * 120, ey = Math.round(got.at[1] / 120) * 120, dx = got.at[0] - ex, dy = got.at[1] - ey;
  await W(([x, y, yaw, dist, h]) => MB.view3d.setCamera({ x, y, z: h * 0.45, yaw, pitch: 22, dist }), [got.at[0], got.at[1], (Math.atan2(dx, dy) * 180) / Math.PI, Math.hypot(dx, dy) + 6, got.h]);
  await settle();
  await shot('dc-chamfer.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  for (const t of w.styleLibrary.buildingTypes) delete t.cornerChamfer;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.cornerChamfer).length;
});
check('an older map\'s Downtown types take the setting', mig >= 6, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
