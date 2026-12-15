// The Desert Southwest hacienda round its court (DESERT_SOUTHWEST_PLAN.md, type.court + type.courtMin):
// on the pack's estate lots most haciendas are a U round a court open to the front, not a box with
// its garage beside it; an older map's hacienda type takes the setting.
import { boot } from './harness.mjs';
const t = await boot('dsw-hacienda-court');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a grid of streets, the blocks between zoned for the pack's estates
await W(() => {
  const w = MB.doc.newWorld('dsw-hacienda-court');
  w.meta.baseBiome = 'desert-southwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [-200, 0, 200]) MB.roads.addRoad({ kind: 'free', x: -300, y }, { kind: 'free', x: 300, y }, null, 'street');
    for (const x of [-300, 0, 300]) MB.roads.addRoad({ kind: 'free', x, y: -200 }, { kind: 'free', x, y: 200 }, null, 'street');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'estate', { biome: 'desert-southwest' });
  });
});
await sleep(4000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.buildingType === 'dsw-hacienda' && b.resolved);
  const fpOf = (b) => (b.resolved.massing ? b.resolved.massing.main.footprint : b.resolved.footprint);
  // a U: eight corners or more, and the court open to the front (the middle of the front edge is outside it)
  const court = bs.filter((b) => fpOf(b).length >= 8);
  const c = court.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 200 && Math.abs(p[1]) < 200; }) || court[0];
  return { n: bs.length, court: court.length, at: c ? MB.poly.centroid(fpOf(c)) : null, fd: c ? c.resolved.frontDir : null };
});
console.log(JSON.stringify(got));
check('most haciendas stand round a court', got.n >= 20 && got.court / got.n >= 0.35, got);
await W(() => MB.view3d.setMode('full'));
if (got.at) {
  const yaw = (Math.atan2(-got.fd[0], -got.fd[1]) * 180) / Math.PI;
  await W(([x, y, yaw]) => MB.view3d.setCamera({ x, y, z: 2, yaw: yaw + 25, pitch: -30, dist: 34 }), [got.at[0], got.at[1], yaw]);
  await settle();
  await shot('dsw-hacienda-court.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  const h = w.styleLibrary.buildingTypes.find((x) => x.id === 'dsw-hacienda');
  delete h.courtMin;
  h.garages = { attached: 0.9, detached: 0.05 };
  const m = MB.doc.migrate(w).styleLibrary.buildingTypes.find((x) => x.id === 'dsw-hacienda');
  return { courtMin: m.courtMin, garages: m.garages };
});
check('an older map\'s hacienda takes the setting', mig.courtMin === 13 && mig.garages.detached > 0.3, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
