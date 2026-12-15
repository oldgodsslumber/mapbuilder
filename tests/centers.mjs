// Shopping centres in the suburban packs: medium density commerce takes runs of lots as
// grocery-anchored strip plazas, high density as enclosed malls with department stores at the
// ends, a run too short for either a small strip of shops; parking fields with islands, trees,
// cart corrals and lights. The northeast packs keep their own shops. Old maps pick up the types.
import { boot } from './harness.mjs';
const t = await boot('centers');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// roads far apart, so nothing behind cuts the lots short:
//   A Suburban Midwest, medium (plazas)   B Desert Southwest, high (malls)
//   C Southern / Gulf, medium, short road (a small strip)   D Northeast Colonial, medium (its own shops)
//   E Pacific Northwest, medium (plazas)
const ROADS = [['A', 0, 300, 'suburban-midwest', 'medium'], ['B', -1000, 450, 'desert-southwest', 'high'], ['C', -2000, 50, 'southern-gulf', 'medium'], ['D', -3000, 300, 'northeast-colonial', 'medium'], ['E', -4000, 300, 'pacific-northwest', 'medium']];
await W((ROADS) => {
  const w = MB.doc.newWorld('centers');
  w.meta.baseBiome = 'suburban-midwest';
  // every commercial street side a centre here (the packs keep some as ordinary lots, biome.centerShare:
  // the rebuilt packs' own tests check those)
  for (const b of w.styleLibrary.biomes) if (b.centerShare != null) b.centerShare = 1;
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const [, y, half] of ROADS) MB.roads.addRoad({ kind: 'free', x: -half, y }, { kind: 'free', x: half, y }, null, 'avenue');
  });
  const segs = MB.doc.list('roads.segments').slice().sort((a, b) => MB.roads.geo(b).poly[0][1] - MB.roads.geo(a).poly[0][1]);
  window.__segs = segs.map((s) => s.id);
  MB.doc.transact('zones', () => {
    ROADS.forEach(([, , , biome, density], i) => {
      for (const side of [1, -1]) MB.zones.setZone(segs[i].id, side, 'commercial', density, { biome });
    });
  });
}, ROADS);
await sleep(2000);
const info = await W((names) => {
  const B = MB.buildings, D = MB.doc, F = MB.furniture, G = MB.geom, segs = window.__segs;
  const out = {};
  for (const n of names) out[n] = [];
  for (const b of D.list('buildings')) {
    const lot = D.get('lots', b.lot), z = lot && D.get('zones', lot.zone);
    if (!z) continue;
    const k = names[segs.indexOf(z.segment)];
    const f = B.frontFrame(lot), ex = f.ext(lot.polygon), r = b.resolved, c = r.center;
    const y = F.pad(b);
    const secs = r.sections || [];
    const rings = [r.footprint, ...secs.filter((s) => !(s.z > 0)).map((s) => s.footprint)];
    const props = {};
    for (const o of (y && y.props) || []) props[o.t] = (props[o.t] || 0) + 1;
    const stallIn = y ? y.stalls.filter((s) => { const p = y.world((s.u0 + s.u1) / 2, (s.v0 + s.v1) / 2); return rings.some((ring) => G.pointInPoly(ring, p[0], p[1])); }).length : 0;
    const secOut = secs.filter((s) => s.footprint.some((p) => !G.pointInPoly(lot.polygon, p[0], p[1]))).length;
    // pads clear of every other building
    const padHit = secs.filter((s) => /^pad-\d+$/.test(s.id)).filter((s) => rings.some((ring) => ring !== s.footprint && s.footprint.some((p) => G.pointInPoly(ring, p[0], p[1])))).length;
    const trees = MB.treegen.forBuilding(b).length;
    out[k].push({ id: b.id, type: b.buildingType, land: lot.land || null, front: Math.round(f.len), depth: Math.round(ex.v1 - ex.v0), anchors: c ? c.anchors.length : 0, pads: c ? c.pads.length : 0, shops: (r.shops || []).length, stalls: y ? y.stalls.length : 0, islands: y && y.islands ? y.islands.length : 0, entries: y ? y.entries.length : 0, props, trees, stallIn, secOut, padHit, secs: secs.map((s) => s.id), at: MB.poly.centroid(lot.polygon) });
  }
  return out;
}, ROADS.map((r) => r[0]));
for (const [n] of ROADS) console.log(n, JSON.stringify(info[n].map(({ at, secs, ...x }) => x)));
const A = info.A, Bm = info.B, C = info.C, Dn = info.D, E = info.E;
// a plaza's front is at least Z.CENTERS.plaza.min (110 m, less a metre of measuring); a run's last lot may fall short of 150
check('suburban medium commerce: all plazas on big lots', A.length >= 2 && A.every((x) => x.type === 'sub-plaza' && x.land === 'plaza' && x.front >= 108 && x.depth >= 120), A.map((x) => [x.type, x.land, x.front, x.depth]));
check('Pacific Northwest medium commerce: plazas too', E.length >= 2 && E.every((x) => x.type === 'sub-plaza'), E.map((x) => x.type));
check('plaza: a grocery anchor, a pad by the road, a row of shops', A.concat(E).every((x) => x.anchors === 1 && x.pads >= 1 && x.shops >= 6), A.concat(E).map((x) => [x.anchors, x.pads, x.shops]));
check('plaza: a parking field with islands, trees, lights and cars', A.concat(E).every((x) => x.stalls >= 150 && x.islands >= 6 && x.trees >= 4 && x.props.car >= 40 && x.entries === 2), A.concat(E).map((x) => [x.stalls, x.islands, x.trees, x.props.car]));
check('plaza: cart corrals near the grocery', A.concat(E).every((x) => x.props.corral >= 1), A.concat(E).map((x) => x.props.corral));
// a mall's front is at least Z.CENTERS.mall.min (240 m); a run's last lot may fall short of the 300 m width
check('suburban high commerce: enclosed malls on very big lots', Bm.length >= 2 && Bm.every((x) => x.type === 'sub-mall' && x.land === 'mall' && x.front >= 240 && x.depth >= 200), Bm.map((x) => [x.type, x.land, x.front, x.depth]));
check('mall: department stores at its ends, pads by the road', Bm.every((x) => x.anchors >= 2 && x.pads >= 2), Bm.map((x) => [x.anchors, x.pads, x.secs]));
check('mall: a sea of parking with three entries', Bm.every((x) => x.stalls >= 600 && x.entries === 3 && x.islands >= 20), Bm.map((x) => [x.stalls, x.entries, x.islands]));
check('a short road: a small strip of shops', C.length >= 1 && C.length <= 2 && C.every((x) => x.type === 'sub-small-strip' && x.land === 'stop'), C.map((x) => [x.type, x.land, x.front]));
check('Northeast Colonial keeps its own shops', Dn.length >= 4 && Dn.every((x) => !x.land && !/^sub-/.test(x.type)), Dn.map((x) => x.type));
const all = A.concat(Bm, E);
check('no stall inside a building', all.every((x) => x.stallIn === 0), all.map((x) => x.stallIn));
check('the stores and pads stand inside their lot, pads clear of the rest', all.every((x) => x.secOut === 0 && x.padHit === 0), all.map((x) => [x.secOut, x.padHit]));

// an old map (version 32, no shopping centres) picks them up and retypes its commerce
const mig = await W(() => {
  const D = MB.doc, w = JSON.parse(JSON.stringify(D.world));
  w.version = 32;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((x) => !x.id.startsWith('sub-'));
  const m = D.migrate(w);
  return { version: m.version, want: D.VERSION, subs: m.styleLibrary.buildingTypes.filter((x) => x.id.startsWith('sub-')).length, retype: m.pendingRetype, relot: m.pendingRelot };
});
console.log(JSON.stringify(mig));
check('old map: shopping centre types added, commerce retyped, lots laid out again', mig.version === mig.want && mig.subs >= 3 && (mig.retype || []).includes('commercial') && mig.relot, mig);

// 3D: a plaza and a mall from above, then up close
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await sleep(1500);
const view = async (at, d, yaw, pitch, name) => {
  await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [at[0], at[1], d, yaw, pitch]);
  await sleep(2200);
  await shot(name);
};
await view(A[0].at, 260, 200, -42, 'center-plaza.png');
await view(Bm[0].at, 480, 200, -45, 'center-mall.png');
// the plaza's shop fronts and the mall's entrance, from the parking, looking into the lot
const fronts = await W((ids) => ids.map((id) => {
  const b = MB.doc.get('buildings', id), y = MB.furniture.pad(b), m = b.resolved.center.main;
  const p = y.world((m.u0 + m.u1) / 2, m.v0 - 3), q = y.world((m.u0 + m.u1) / 2, m.v0 + 10);
  return [p[0], p[1], (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI];
}), [A[0].id, Bm[0].id]);
await view(fronts[0], 42, fronts[0][2], -10, 'center-plaza-front.png');
await view(fronts[1], 75, fronts[1][2], -12, 'center-mall-front.png');
const tris = await W(() => MB.view3d.stats.tris);
console.log('triangles', tris);
await t.done();
