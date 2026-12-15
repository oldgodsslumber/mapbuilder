// New Orleans shotgun trim (NEW_ORLEANS_PACKS_PLAN.md): quoins (odds.quoins -> feature 'quoins',
// view3d quoins), raised blocks up the front corners, long and short in turn; the bracketed front
// overhang (odds.frontOverhang -> 'front-overhang', view3d frontOverhang) over steps, never a roofed
// porch under it; an older map's types take the odds.
import { boot } from './harness.mjs';
const t = await boot('nola-shotgun-trim');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a grid of streets, the blocks between zoned for the shotgun neighbourhoods
await W(() => {
  const w = MB.doc.newWorld('nola-shotgun-trim');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x: -180, y }, { kind: 'free', x: 180, y }, null, 'street');
    for (const x of [-120, 0, 120]) MB.roads.addRoad({ kind: 'free', x, y: -180 }, { kind: 'free', x, y: 180 }, null, 'street');
  });
  MB.doc.transact('zones', () => {
    let k = 0;
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', ['low', 'medium', 'low', 'estate'][k++ % 4], { biome: 'nola-shotgun' });
  });
});
await sleep(4000);
const got = await W(() => {
  const B2 = (id) => MB.buildings.type(id);
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const q = bs.filter((b) => (b.resolved.features || []).includes('quoins'));
  const c = q.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || q[0];
  // the front corner nearest the middle, for the shot
  let corner = null;
  if (c) { const r = c.resolved, cc = MB.poly.centroid(r.footprint); corner = r.footprint.filter((p) => (p[0] - cc[0]) * r.frontDir[0] + (p[1] - cc[1]) * r.frontDir[1] > 0)[0]; }
  const ov = bs.filter((b) => (b.resolved.features || []).includes('front-overhang'));
  const porched = ov.filter((b) => { const p = MB.yard.porches(b).front; return p && p !== 'stoop'; }).length;
  const o = ov.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || ov[0];
  // side galleries: on the wall facing the strip left for them, clear of the neighbouring lot
  const sg = bs.filter((b) => b.resolved.sideGallery);
  const sgOk = sg.filter((b) => {
    const r = b.resolved, cc = MB.poly.centroid(r.footprint), d = r.sideGallery.dir;
    // the footprint's extent out along dir, and the lot's: the gallery has room between them
    const ext = (pts) => Math.max(...pts.map((p) => (p[0] - cc[0]) * d[0] + (p[1] - cc[1]) * d[1]));
    const lot = (MB.doc.get('lots', b.lot) || {}).polygon;
    return lot && ext(lot) - ext(r.footprint) >= r.sideGallery.w - 0.05;
  }).length;
  const sgb = sg.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || sg[0];
  const sgShot = sgb ? { at: MB.poly.centroid(sgb.resolved.footprint), dir: sgb.resolved.sideGallery.dir, fd: sgb.resolved.frontDir } : null;
  // Eastlake porches: a spindle frieze under the porch roof (type.porchFrieze)
  const ez = bs.filter((b) => B2(b.buildingType).porchFrieze && MB.yard.extras(b) && MB.yard.extras(b).roofs.length);
  const ezb = ez.find((b) => { const p = MB.poly.centroid(b.resolved.footprint); return Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100; }) || ez[0];
  return { ez: ez.length, ezShot: ezb ? { at: MB.poly.centroid(ezb.resolved.footprint), fd: ezb.resolved.frontDir } : null, sg: sg.length, sgOk, sgShot, sgTypes: MB.doc.list('buildings').filter((b) => b.buildingType === 'nsg-side-gallery-shotgun').length, ov: ov.length, porched, oat: o ? MB.poly.centroid(o.resolved.footprint) : null, ofd: o ? o.resolved.frontDir : null, n: bs.length, q: q.length, share: Math.round((q.length / bs.length) * 100), types: [...new Set(q.map((b) => b.buildingType))], corner, fd: c ? c.resolved.frontDir : null };
});
console.log(JSON.stringify(got));
check('shotguns get quoins, some of them', got.q >= 8 && got.share < 60, got);
check('side-hall shotguns get a side gallery with room for it on the lot', got.sg >= 3 && got.sgOk === got.sg, [got.sg, got.sgOk, got.sgTypes]);
check('and bracketed front overhangs over steps, no porch under them', got.ov >= 8 && got.porched === 0, [got.ov, got.porched]);
await W(() => MB.view3d.setMode('full'));
await settle();
const friezes = await W(() => MB.view3d.friezes || 0);
check('Eastlake porches have spindle friezes', got.ez >= 2 && friezes >= 2, [got.ez, friezes]);
if (got.ezShot) {
  const s = got.ezShot, yaw = (Math.atan2(-s.fd[0], -s.fd[1]) * 180) / Math.PI;
  await W(([p, yaw]) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 3.5, yaw: yaw + 20, pitch: -10, dist: 15 }), [[s.at[0] + s.fd[0] * 6, s.at[1] + s.fd[1] * 6], yaw]);
  await settle();
  await shot('nola-eastlake-frieze.png');
}
if (got.corner) {
  const yaw = (Math.atan2(-got.fd[0], -got.fd[1]) * 180) / Math.PI;
  await W(([p, yaw]) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 2.5, yaw: yaw + 40, pitch: -8, dist: 6 }), [got.corner, yaw]);
  await settle();
  await shot('nola-quoins.png');
}
if (got.oat) {
  const yaw = (Math.atan2(-got.ofd[0], -got.ofd[1]) * 180) / Math.PI;
  await W(([p, yaw]) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 5.5, yaw: yaw + 25, pitch: -16, dist: 17 }), [got.oat, yaw]);
  await settle();
  await shot('nola-front-overhang.png');
}
if (got.sgShot) {
  // from the street, past the front corner on the gallery's side, looking back along it
  const s = got.sgShot, yaw = (Math.atan2(-(s.dir[0] * 0.6 + s.fd[0]), -(s.dir[1] * 0.6 + s.fd[1])) * 180) / Math.PI;
  await W(([p, yaw]) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 3, yaw, pitch: -38, dist: 20 }), [s.at, yaw]);
  await settle();
  await shot('nola-side-gallery.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  for (const t of w.styleLibrary.buildingTypes) { if (t.odds) delete t.odds.quoins, delete t.odds.frontOverhang; delete t.sideGallery; delete t.porchFrieze; }
  const m = MB.doc.migrate(w);
  return [m.styleLibrary.buildingTypes.filter((t) => t.sideGallery).length + m.styleLibrary.buildingTypes.filter((t) => t.porchFrieze).length - 1, m.styleLibrary.buildingTypes.filter((t) => t.odds && t.odds.quoins).length, m.styleLibrary.buildingTypes.filter((t) => t.odds && t.odds.frontOverhang).length];
});
check('an older map\'s shotgun types take the odds, the side gallery and the friezes', mig[0] === 2 && mig[1] >= 6 && mig[2] >= 4, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
