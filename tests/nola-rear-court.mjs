// New Orleans courtyard houses (NEW_ORLEANS_PACKS_PLAN.md, type.rearCourt, buildings.js footprint ->
// r.massing + r.carriageway): the house at the sidewalk the width of the lot, a lower service wing
// down one side to the back, the courtyard beside it, plank gates to it in the front; an older map's
// types take the setting.
import { boot } from './harness.mjs';
const t = await boot('nola-rear-court');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a grid of streets, the blocks between zoned for the Quarter's grand houses and townhouses
await W(() => {
  const w = MB.doc.newWorld('nola-rear-court');
  w.meta.baseBiome = 'nola-quarter';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x: -180, y }, { kind: 'free', x: 180, y }, null, 'street');
    for (const x of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x, y: -180 }, { kind: 'free', x, y: 180 }, null, 'street');
  });
  MB.doc.transact('zones', () => {
    let k = 0;
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', k++ % 2 ? 'estate' : 'medium', { biome: 'nola-quarter' });
  });
});
await sleep(4000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const ct = bs.filter((b) => b.resolved.carriageway);
  const bad = [];
  for (const b of ct) {
    const r = b.resolved, m = r.massing, wing = m && m.wings.find((x) => !x.garage);
    if (!m || !wing) { bad.push([b.id, 'no wing']); continue; }
    // the wing is lower than the house or as tall, never taller; 1-3 floors
    if (!(wing.floors <= r.floors && wing.floors >= 1 && wing.floors <= 3)) bad.push([b.id, 'floors', wing.floors, r.floors]);
    // the courtyard is open ground: no part of the building stands in it
    const c = MB.poly.centroid(r.carriageway.court);
    if (MB.geom.pointInPoly(r.footprint, c[0], c[1])) bad.push([b.id, 'court built over']);
    // the gates are on the front wall, toward the wing's side
    const g = r.carriageway.at, wc = MB.poly.centroid(wing.footprint), mc = MB.poly.centroid(m.main.footprint);
    const side = [-r.frontDir[1], r.frontDir[0]], s = (p) => (p[0] - mc[0]) * side[0] + (p[1] - mc[1]) * side[1];
    if (Math.sign(s(g)) !== Math.sign(s(wc))) bad.push([b.id, 'gate side']);
    // the front door stands clear of the gates (yard.js Y.door, which the steps and the 3D view go by)
    const v = MB.yard.built(b), fp = MB.yard.ccw(v.resolved.footprint), sp = MB.yard.door(v, fp);
    if (sp) {
      const p = fp[sp.i], q = fp[(sp.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), dp = [p[0] + ((q[0] - p[0]) * sp.d) / len, p[1] + ((q[1] - p[1]) * sp.d) / len];
      if (Math.hypot(dp[0] - g[0], dp[1] - g[1]) < r.carriageway.w / 2 + 0.5) bad.push([b.id, 'door in the gates']);
    }
  }
  const c = ct.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100 && b.buildingType === 'nfq-courtyard-mansion'; }) || ct[0];
  return { n: bs.length, ct: ct.length, types: [...new Set(ct.map((b) => b.buildingType))], bad: bad.slice(0, 5), nbad: bad.length, id: c && c.id, at: c ? MB.poly.centroid(c.resolved.footprint) : null, gate: c ? c.resolved.carriageway.at : null, court: c ? MB.poly.centroid(c.resolved.carriageway.court) : null, fd: c ? c.resolved.frontDir : null };
});
console.log(JSON.stringify(got));
check('courtyard houses are built round a court', got.ct >= 4 && got.types.includes('nfq-courtyard-mansion'), got);
check('each has its wing, an open court and gates on the wing side', got.nbad === 0, got.bad);
await W(() => MB.view3d.setMode('full'));
if (got.at) {
  // from the street, along the front to the gates (the fronts across the street are close)
  const yaw = (Math.atan2(-got.fd[0], -got.fd[1]) * 180) / Math.PI;
  await W(([x, y, yaw]) => MB.view3d.setCamera({ x, y, z: 2.2, yaw: yaw + 60, pitch: -4, dist: 6 }), [got.gate[0], got.gate[1], yaw]);
  await settle();
  // the gates are drawn: a tall plank opening on the front at the gate
  const gates = await W((g) => MB.view3d.closeHost().openingsNear(g[0], g[1], 2).filter((w) => Math.hypot(w.x - g[0], w.y - g[1]) < 0.6 && w.role === 2.4 && w.h > 3).length, got.gate);
  check('the gates are drawn in the front', gates >= 1, gates);
  await shot('nola-rear-court.png');
  // and from above and behind, the court and its wing
  await W(([x, y, yaw]) => MB.view3d.setCamera({ x, y, z: 0, yaw: yaw + 150, pitch: -48, dist: 48 }), [got.court[0], got.court[1], yaw]);
  await settle();
  await shot('nola-rear-court-above.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  for (const t of w.styleLibrary.buildingTypes) delete t.rearCourt;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.rearCourt).length;
});
check('an older map\'s Creole types take the setting', mig >= 2, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
