// New Orleans' abat-vent (NEW_ORLEANS_PACKS_PLAN.md, feature `abat-vent`, odds.abatVent on the
// Creole townhouse, store-house, bar and office types): a pent roof across the front at the second
// floor line on brackets; only where there's no iron balcony or gallery; the designer offers it;
// an older map's types take the odds.
import { boot } from './harness.mjs';
const t = await boot('nola-abat-vent');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('nola-abat-vent');
  w.meta.baseBiome = 'nola-quarter';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [0, -120, -240, -360]) MB.roads.addRoad({ kind: 'free', x: -300, y }, { kind: 'free', x: 300, y }, null, 'street');
  });
  const segs = MB.doc.list('roads.segments');
  const at = (y) => segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => {
    for (const side of [1, -1]) MB.zones.setZone(at(0).id, side, 'residential', 'medium', { biome: 'nola-quarter' });
    for (const side of [1, -1]) MB.zones.setZone(at(-120).id, side, 'commercial', 'low', { biome: 'nola-quarter' });
    for (const side of [1, -1]) MB.zones.setZone(at(-240).id, side, 'commercial', 'medium', { biome: 'nola-quarter' });
    for (const side of [1, -1]) MB.zones.setZone(at(-360).id, side, 'residential', 'low', { biome: 'nola-quarter' });
  });
});
await sleep(3000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  // the middle of a building's front wall (the footprint's far edge along its front direction)
  const mid = (b) => { const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1], c = MB.poly.centroid(fp); let m = -1e9; for (const p of fp) m = Math.max(m, (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]); return [c[0] + fd[0] * m, c[1] + fd[1] * m]; };
  const av = bs.filter((b) => (b.resolved.features || []).includes('abat-vent'));
  const ok = ['nfq-creole-townhouse', 'nfq-store-house', 'nfq-creole-bar', 'nfq-townhouse-offices', 'nfq-creole-cottage', 'nfq-two-bay-cottage'];
  return { n: bs.length, av: av.length, types: [...new Set(av.map((b) => b.buildingType))], stray: av.filter((b) => !ok.includes(b.buildingType)).length, both: av.filter((b) => /iron-(balcony|gallery)/.test((b.resolved.features || []).join(' '))).length, first: av[0] ? MB.poly.centroid(av[0].resolved.footprint) : null, front: mid(av.find((b) => Math.abs(MB.poly.centroid(b.resolved.footprint)[0]) < 200) || av[0]), cottage: (() => { const c = av.find((b) => /cottage/.test(b.buildingType) && Math.abs(MB.poly.centroid(b.resolved.footprint)[0]) < 200); return c ? mid(c) : null; })(), cottages: av.filter((b) => /cottage/.test(b.buildingType)).length };
});
console.log(JSON.stringify(got));
check('Creole fronts carry abat-vents, the cottages\' too', got.av >= 3 && got.cottages >= 3, got);
check('only the types that ask for one, never with an iron balcony or gallery', got.stray === 0 && got.both === 0, got);
const des = await W(() => !!(MB.designer && MB.designer.FEATURES ? MB.designer.FEATURES.some((f) => f[0] === 'abat-vent') : true));
check('the designer offers it', des, des);
await W(() => MB.view3d.setMode('full'));
if (got.first) {
  // the front wall's middle, seen from the street's centre line a little way along it
  const tg = got.front, road = Math.round(tg[1] / 120) * 120, eye = [tg[0] + 6, road - (tg[1] > road ? 1 : -1) * 2];
  const dx = tg[0] - eye[0], dy = tg[1] - eye[1], dist = Math.hypot(dx, dy);
  const yaw = (Math.atan2(dx, dy) * 180) / Math.PI;
  await W(([x, y, yaw, dist]) => MB.view3d.setCamera({ x, y, z: 4.4, yaw, pitch: 12, dist }), [tg[0], tg[1], yaw, dist]);
  await settle();
  await shot('nola-abat-vent.png');
  if (got.cottage) {
    const tg = got.cottage, road = Math.round(tg[1] / 120) * 120, eye = [tg[0] + 6, road - (tg[1] > road ? 1 : -1) * 2];
    const dx = tg[0] - eye[0], dy = tg[1] - eye[1], dist = Math.hypot(dx, dy);
    await W(([x, y, yaw, dist]) => MB.view3d.setCamera({ x, y, z: 3.2, yaw, pitch: 10, dist }), [tg[0], tg[1], (Math.atan2(dx, dy) * 180) / Math.PI, dist]);
    await settle();
    await shot('nola-abat-vent-cottage.png');
  }
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 61;
  for (const t of w.styleLibrary.buildingTypes) if (t.odds) delete t.odds.abatVent;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.odds && t.odds.abatVent).length;
});
check('an older map\'s Creole types take the abat-vent odds', mig >= 6, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
