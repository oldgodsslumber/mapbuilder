// Terraced paddies (RURAL_JAPAN_PACKS_PLAN.md phase 1b; furniture.js farmyard `terraced`,
// terrain.js gradeTerraces, view3d.js terracePaddy): a paddy farm on a hillside cuts its rice into
// narrow strips following the contour exactly (curving with it), each level; the graded ground is flat under each terrace and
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
  const out = { farms: farms.length, terraced: 0, flatTerraced: 0, flatPaddies: 0, fields: 0, inside: 0, edge: 0, risers: [], narrow: 0, curved: 0, hill: 0 };
  for (const b of farms) {
    const y = F.yard(b), fp = b.resolved.footprint, south = fp[0][1] < -300;
    if (!y) continue;
    if (!south) out.hill++;
    if (y.terraced && y.terraced.length) (south ? out.flatTerraced++ : out.terraced++);
    if (south) out.flatPaddies += (y.fields || []).filter((f) => /paddy|rice/.test(f.k)).length;
    for (const f of y.terraced || []) {
      out.fields++;
      const n = f.lo.length, mid = Math.floor(n / 2);
      const L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      // deep across the slope at most 17 m anywhere along it (a strip, not a block)
      if (Math.max(...f.lo.map((p, i) => Math.hypot(f.hi[i][0] - p[0], f.hi[i][1] - p[1]))) < 17) out.narrow++;
      // it follows the contour: its edges bend (not all on one straight line) on some terraces
      const e0 = f.lo[0], e1 = f.lo[n - 1], el = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1;
      const dev = Math.max(...f.lo.map((p) => Math.abs(((p[0] - e0[0]) * (e1[1] - e0[1]) - (p[1] - e0[1]) * (e1[0] - e0[0])) / el)));
      if (dev > 0.25) out.curved++;
      // the ground under it: at its z (less 0.12) or lower (the band by a lower neighbour) inside,
      // and at or below that 3 m outside its long edges
      for (const [i, d] of [[1, 0.2], [n - 2, 0.8], [mid, 0.5], [mid, 0.2]]) {
        const ii = Math.max(0, Math.min(n - 1, i)), uv = L(f.lo[ii], f.hi[ii], d), q = y.world(uv[0], uv[1]);
        if (Tn.groundAt(q[0], q[1]) > f.z - 0.08) out.inside++;
      }
      for (const [p, o] of [[f.lo[mid], f.hi[mid]], [f.hi[mid], f.lo[mid]]]) {
        const dl = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1, q = y.world(p[0] + ((p[0] - o[0]) / dl) * 3, p[1] + ((p[1] - o[1]) / dl) * 3);
        if (Tn.groundAt(q[0], q[1]) > f.z - 0.05) out.edge++;
      }
    }
    // riser heights between neighbouring terraces (consecutive bands, overlapping along the
    // slope's run): no more than 2.2 m
    const ts = y.terraced || [];
    for (let i = 0; i < ts.length; i++) for (let j = 0; j < ts.length; j++) {
      const a = ts[i], c = ts[j];
      if (c.band !== a.band + 1) continue;
      const gapU = Math.max(a.u0 - c.u1, c.u0 - a.u1), gapV = Math.max(a.v0 - c.v1, c.v0 - a.v1);
      if (Math.max(gapU, gapV) < 1.5 && Math.min(gapU, gapV) < 0) out.risers.push(Math.round(Math.abs(a.z - c.z) * 100) / 100);
    }
  }
  out.maxRiser = out.risers.length ? Math.max(...out.risers) : null;
  out.risers = out.risers.length;
  return out;
});
console.log(JSON.stringify(res));
check('paddy farms on the hillside terrace their rice, the farms on flat ground do not', res.terraced >= 1 && res.flatTerraced === 0 && res.flatPaddies > 0, res);
check('terraces are narrow strips following the contour (some bend), a riser of at most 2.2 m between neighbours', res.fields >= 6 && res.narrow >= res.fields * 0.8 && res.curved >= 1 && res.risers > 0 && res.maxRiser <= 2.2, res);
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
      const mid = (f) => f.poly.reduce((a, p) => [a[0] + p[0] / f.poly.length, a[1] + p[1] / f.poly.length], [0, 0]);
      const c = y.terraced.reduce((a, f) => [a[0] + mid(f)[0] / y.terraced.length, a[1] + mid(f)[1] / y.terraced.length], [0, 0]);
      best = { n: y.terraced.length, c, f: mid(y.terraced[Math.floor(y.terraced.length / 2)]) };
    }
  }
  return best && { c: best.c, f: best.f };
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
  for (const l of D.list('lots')) { const xs = l.polygon.map((p) => p[0]); if (Math.min(...xs) < x0 + 60 && Math.max(...xs) > x0 - 60) for (const p of l.polygon) top = Math.max(top, p[1]); }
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
// the hillside tea farm (rjs-tea-farm, save 108): one of the hill's farms rebuilt as it: clipped
// tea hedges in rows along the contour (on the block's axes: each row flatter along than the
// slope across it, by less where the hill falls diagonally),
// inside the lot, a frost fan in the gaps
const tea = await W(([ax, ay]) => {
  const D = MB.doc, B = MB.buildings, F = MB.furniture, Tn = MB.terrain;
  // (a farm up the hill north of the road, not the one the shots above aimed at)
  const far = (b) => Math.hypot(b.resolved.footprint[0][0] - ax, b.resolved.footprint[0][1] - ay);
  const hill = D.list('buildings').filter((b) => B.character(B.type(b.buildingType)) === 'paddy' && b.resolved.footprint[0][1] > 0 && far(b) > 40);
  hill.sort((p, q) => far(p) - far(q));
  const old = hill[0];
  if (!old) return null;
  const lot = D.get('lots', old.lot);
  D.transact('tea', () => { D.remove('buildings', old.id); B.create(lot, 'rjs-tea-farm', true); });
  const b = B.onLot(lot.id), y = b && F.yard(b);
  if (!y) return { built: !!b };
  const rowsT = y.props.filter((o) => o.t === 'tearow'), fans = y.props.filter((o) => o.t === 'frostfan');
  let along = 0, across = 0, out = 0;
  for (const o of rowsT) {
    const h = (du, dv) => { const q = y.world(o.u + du, o.v + dv); return Tn.groundAt(q[0], q[1]); };
    const L = o.len / 2 - 0.5, A = o.along ? [0, L] : [L, 0], C = o.along ? [3, 0] : [0, 3];
    along += Math.abs(h(A[0], A[1]) - h(-A[0], -A[1])) / (2 * L);
    across += Math.abs(h(C[0], C[1]) - h(-C[0], -C[1])) / 6;
    for (const e of [-1, 1]) { const q = y.world(o.u + (o.along ? 0 : e * o.len / 2), o.v + (o.along ? e * o.len / 2 : 0)); if (!MB.geom.pointInPoly(lot.polygon, q[0], q[1])) out++; }
  }
  const mid = rowsT[Math.floor(rowsT.length / 2)], c = mid && y.world(mid.u, mid.v), f = fans[0] && y.world(fans[0].u, fans[0].v);
  return { built: true, type: b.buildingType, rows: rowsT.length, fans: fans.length, along: +(along / Math.max(1, rowsT.length)).toFixed(3), across: +(across / Math.max(1, rowsT.length)).toFixed(3), out, c, f, dir: mid && (mid.along ? y.world(0, 1) : y.world(1, 0)), o: y.world(0, 0) };
}, [aim.c[0], aim.c[1]]);
console.log('tea', JSON.stringify(tea));
check('the tea farm plants hedge rows along the contour, inside its lot, with frost fans', !!tea && tea.type === 'rjs-tea-farm' && tea.rows >= 20 && tea.fans >= 1 && tea.out === 0 && tea.along < tea.across * 0.85, tea);
await settle();
if (tea && tea.c) {
  const rd = Math.atan2(tea.dir[0] - tea.o[0], tea.dir[1] - tea.o[1]) * 180 / Math.PI;
  for (const [name, d, turn, pitch, at] of [['rj-tea-oblique', 70, 40, -30, tea.c], ['rj-tea-rows', 14, 0, -16, tea.c], ['rj-tea-fan', 12, 60, -8, tea.f || tea.c]]) {
    await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [at[0], at[1], d, rd + turn, pitch]);
    await settle();
    await shot(name + '.png');
  }
}
const mig108 = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 107;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !['rjs-tea-farm', 'rjs-tea-factory', 'jp-town-gas'].includes(t.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), T = (id) => m.styleLibrary.buildingTypes.find((x) => x.id === id), fl = (t) => (t ? t.fills.map((f) => f.biome + ' ' + f.use + '/' + f.density) : []);
  const t = T('rjs-tea-farm');
  return { version: m.version, has: !!t, crop: t && t.crop, fills: fl(t), factory: fl(T('rjs-tea-factory')), gas: fl(T('jp-town-gas')) };
});
check('an older map gets the tea farm and factory in Satoyama, the town petrol station in Satoyama and the ports (107 -> 108)', mig108.version >= 108 && mig108.has && mig108.crop === 'tea' && mig108.fills.includes('rj-satoyama industrial/low') && mig108.factory.includes('rj-satoyama industrial/medium') && mig108.gas.includes('rj-satoyama commercial/low') && mig108.gas.includes('rj-port commercial/low'), mig108);
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
check('no console errors', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
