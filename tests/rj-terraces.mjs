// Terraced paddies (RURAL_JAPAN_PACKS_PLAN.md phase 1b; furniture.js farmyard `terraced`,
// terrain.js gradeTerraces, view3d.js terracePaddy): a paddy farm on a hillside cuts its rice into
// narrow strips along the contour, each level; the graded ground is flat under each terrace and
// never above it near its edges; risers stand round the terraces where the ground falls away, a
// metre or two at most; a farm on flat ground keeps its 16 x 22 m paddies; nothing clashes. Shots
// rj-terraces-*.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-terraces');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(800); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('terraces');
  w.meta.baseBiome = 'rj-satoyama';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  MB.terrain.ensure();
  // a hillside rising north of the farm road (x -300..300 at y 0), the flat farms far to the south
  for (let k = 0; k < 14; k++) MB.terrain.brush('raise', 0, 260, 320, 1.6);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: -300, y: -700 }, { kind: 'free', x: 300, y: -700 }, null, 'jp-street');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'low', { biome: 'rj-satoyama' });
  });
});
await sleep(4500);
for (let i = 0; i < 40; i++) {
  if (await W(() => MB.doc.list('buildings').filter((b) => MB.buildings.character(MB.buildings.type(b.buildingType)) === 'paddy').length >= 3)) break;
  await sleep(500);
}
const res = await W(() => {
  const D = MB.doc, B = MB.buildings, F = MB.furniture, Tn = MB.terrain;
  const farms = D.list('buildings').filter((b) => B.character(B.type(b.buildingType)) === 'paddy');
  const out = { farms: farms.length, terraced: 0, flatTerraced: 0, flatPaddies: 0, fields: 0, inside: 0, edge: 0, risers: [], narrow: 0, hill: 0 };
  for (const b of farms) {
    const y = F.yard(b), fp = b.resolved.footprint, south = fp[0][1] < -300;
    if (!y) continue;
    if (!south) out.hill++;
    if (y.terraced && y.terraced.length) (south ? out.flatTerraced++ : out.terraced++);
    if (south) out.flatPaddies += (y.fields || []).filter((f) => /paddy|rice/.test(f.k)).length;
    for (const f of y.terraced || []) {
      out.fields++;
      if (Math.min(f.u1 - f.u0, f.v1 - f.v0) < 15) out.narrow++;
      // the ground under it: at its z (less 0.12) or lower (the band by a lower neighbour) inside,
      // and at or below that 3 m outside
      const cu = (f.u0 + f.u1) / 2, cv = (f.v0 + f.v1) / 2;
      for (const [a, d] of [[0.2, 0.2], [0.8, 0.8], [0.5, 0.5], [0.2, 0.8]]) {
        const q = y.world(f.u0 + (f.u1 - f.u0) * a, f.v0 + (f.v1 - f.v0) * d);
        if (Tn.groundAt(q[0], q[1]) > f.z - 0.08) out.inside++;
      }
      for (const [pu, pv] of [[f.u0 - 3, cv], [f.u1 + 3, cv], [cu, f.v0 - 3], [cu, f.v1 + 3]]) {
        const q = y.world(pu, pv);
        if (Tn.groundAt(q[0], q[1]) > f.z - 0.05) out.edge++;
      }
    }
    // riser heights between neighbouring terraces: no more than 2.2 m
    const ts = y.terraced || [];
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const a = ts[i], c = ts[j], gapU = Math.max(a.u0 - c.u1, c.u0 - a.u1), gapV = Math.max(a.v0 - c.v1, c.v0 - a.v1);
      if (Math.max(gapU, gapV) < 1.5 && Math.min(gapU, gapV) < 0) out.risers.push(Math.round(Math.abs(a.z - c.z) * 100) / 100);
    }
  }
  out.maxRiser = out.risers.length ? Math.max(...out.risers) : null;
  out.risers = out.risers.length;
  return out;
});
console.log(JSON.stringify(res));
check('paddy farms on the hillside terrace their rice, the farms on flat ground do not', res.terraced >= 1 && res.flatTerraced === 0 && res.flatPaddies > 0, res);
check('terraces are narrow strips along the contour, a riser of at most 2.2 m between neighbours', res.fields >= 6 && res.narrow >= res.fields * 0.8 && res.risers > 0 && res.maxRiser <= 2.2, res);
check('the ground is never above a terrace, under it or just outside it', res.inside === 0 && res.edge === 0, res);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(10));
// aim at the hillside farm with the most terraces
const aim = await W(() => {
  const F = MB.furniture, B = MB.buildings;
  let best = null;
  for (const b of MB.doc.list('buildings')) {
    if (B.character(B.type(b.buildingType)) !== 'paddy') continue;
    const y = F.yard(b);
    if (y && y.terraced && (!best || y.terraced.length > best.n)) {
      const c = y.terraced.reduce((a, f) => [a[0] + (f.poly[0][0] + f.poly[2][0]) / 2 / y.terraced.length, a[1] + (f.poly[0][1] + f.poly[2][1]) / 2 / y.terraced.length], [0, 0]);
      best = { n: y.terraced.length, c, f: y.terraced[Math.floor(y.terraced.length / 2)] };
    }
  }
  return best && { c: best.c, f: [(best.f.poly[0][0] + best.f.poly[2][0]) / 2, (best.f.poly[0][1] + best.f.poly[2][1]) / 2] };
});
await W(([x, y]) => MB.view3d.lookAt(x, y, 160, 200, -32), [aim.c[0], aim.c[1]]);
await settle();
const risers = await W(() => MB.view3d.terraceRisers());
check('the 3D view draws risers round the terraces', risers >= 6, risers);
await shot('rj-terraces-oblique.png');
for (const [name, d, yaw, pitch] of [['rj-terraces-raking', 70, 100, -8], ['rj-terraces-straight', 60, 180, -12], ['rj-terraces-close', 16, 160, -14]]) {
  await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [aim.f[0], aim.f[1], d, yaw, pitch]);
  await settle();
  await shot(name + '.png');
}
// the rice terraces viewpoint (landmark d-rj-terrace-view, design.overlook) placed up the hill
// behind the terraced farm turns to face downhill, out over them
const vp = await W(([x0]) => {
  const D = MB.doc, B = MB.buildings, d = D.list('designs').find((x) => x.id === 'd-rj-terrace-view');
  let top = -Infinity;
  for (const l of D.list('lots')) for (const p of l.polygon) if (Math.abs(p[0] - x0) < 60) top = Math.max(top, p[1]);
  const x = x0, y = top + 14, down = B.downhill(x, y);
  let bid = null;
  D.transact('viewpoint', () => {
    const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, x, y));
    D.add('lots', lot);
    B.create(lot, d.buildingType || 'landmark', true, d.id);
    const b = B.onLot(lot.id);
    bid = b && b.id;
  });
  const b = D.get('buildings', bid), fd = b && b.resolved.frontDir;
  return { at: [x, y], down, fd, dot: fd && down ? fd[0] * down[0] + fd[1] * down[1] : null };
}, [aim.c[0]]);
check('the terraces viewpoint placed on the slope faces downhill', vp.dot != null && vp.dot > 0.95, vp);
await W(([x, y, fx, fy]) => MB.view3d.lookAt(x - fx * 4, y - fy * 4, 14, Math.atan2(fx, fy) * 180 / Math.PI + 150, -14), [vp.at[0], vp.at[1], vp.down[0], vp.down[1]]);
await settle();
await shot('rj-terraces-viewpoint.png');
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
check('no console errors', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
