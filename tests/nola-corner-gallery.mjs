// New Orleans galleries round a corner (NEW_ORLEANS_PACKS_PLAN.md, type.cornerGallery, buildings.js
// cornerSide -> r.corner): on a corner lot with a second street along its side, a gallery type's
// iron gallery runs along the side street too; never on a lot in the middle of the block; an older
// map's types take the flag.
import { boot } from './harness.mjs';
const t = await boot('nola-corner-gallery');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a grid of streets, the blocks between zoned as the Quarter's shops
await W(() => {
  const w = MB.doc.newWorld('nola-corner-gallery');
  w.meta.baseBiome = 'nola-quarter';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x: -180, y }, { kind: 'free', x: 180, y }, null, 'street');
    for (const x of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x, y: -180 }, { kind: 'free', x, y: 180 }, null, 'street');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'nola-quarter' });
  });
});
await sleep(4000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const gal = bs.filter((b) => (b.resolved.features || []).includes('iron-gallery'));
  const cor = gal.filter((b) => b.resolved.corner);
  // a corner one's side wall: its outward direction is across the front
  const across = cor.every((b) => Math.abs(b.resolved.corner[0] * b.resolved.frontDir[0] + b.resolved.corner[1] * b.resolved.frontDir[1]) < 0.5);
  // the middle of the block has none: no corner one more than 25 m from a crossing (the grid's at multiples of 120)
  const near = (v) => Math.abs(v - Math.round(v / 120) * 120);
  const mids = cor.filter((b) => { const c = MB.poly.centroid(b.resolved.footprint); return Math.min(near(c[0]), near(c[1])) > 4 && Math.max(near(c[0]), near(c[1])) > 30; }).length;
  const c = cor.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || cor[0];
  return { n: bs.length, gal: gal.length, cor: cor.length, across, mids, types: [...new Set(cor.map((b) => b.buildingType))], at: c ? MB.poly.centroid(c.resolved.footprint) : null, fd: c ? c.resolved.frontDir : null, cd: c ? c.resolved.corner : null };
});
console.log(JSON.stringify(got));
check('galleries on corner lots run round the corner', got.cor >= 2 && got.across, got);
check('none in the middle of a block', got.mids === 0, got.mids);
await W(() => MB.view3d.setMode('full'));
if (got.at) {
  // from out over the crossing, diagonally off the corner
  const dx = got.fd[0] + got.cd[0], dy = got.fd[1] + got.cd[1], yaw = (Math.atan2(-dx, -dy) * 180) / Math.PI;
  await W(([x, y, yaw]) => MB.view3d.setCamera({ x, y, z: 4, yaw, pitch: -32, dist: 30 }), [got.at[0], got.at[1], yaw]);
  await settle();
  await shot('nola-corner-gallery.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  for (const t of w.styleLibrary.buildingTypes) delete t.cornerGallery;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.cornerGallery).length;
});
check('an older map\'s gallery types take the flag', mig >= 4, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
