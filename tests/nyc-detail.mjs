// New York's sidewalk character (US_PACK_DETAIL_AUDIT.md, NYC): black trash bags heaped at the kerb,
// iron guards round the street trees' pits, steel cellar doors flush in the sidewalk before the
// shops, a brass fire-department standpipe on the tall buildings' fronts. None of them outside New
// York (the standpipe: downtowns too). Close shots (gfx-nycd-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('nyc-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['nyc-brownstone', 'nyc-manhattan-towers', 'nyc-outer-boroughs', 'suburban-midwest'];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('nyc-detail');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    PACKS.forEach((p, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, p === 'nyc-manhattan-towers' ? 'avenue' : 'collector-road'); // (Manhattan: an avenue, for its newsstands)
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, p === 'nyc-manhattan-towers' ? 'collector-road' : 'residential-street'); // (Manhattan: a second tree-free street, where the sheds go)
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      const dens = PACKS[best] === 'nyc-manhattan-towers' ? 'high' : 'medium';
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, s.roadType === 'residential-street' ? 'residential' : 'commercial', dens, { biome: PACKS[best] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
// a diner on the outer boroughs' collector: the biggest shop lot there made one (its lot minimum
// rarely fits the test's strip of shops)
await W(([OR]) => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved && b.resolved.footprint && /^nyo-(taxpayer|avenue-block)/.test(b.buildingType) && Math.hypot(MB.poly.centroid(b.resolved.footprint)[0] - (OR[0] + 75), MB.poly.centroid(b.resolved.footprint)[1] - (OR[1] - 75)) < 200);
  const b = bs.sort((a, c) => Math.abs(MB.poly.area(c.resolved.footprint)) - Math.abs(MB.poly.area(a.resolved.footprint)))[0];
  if (b) MB.doc.transact('buildings', () => MB.doc.update('buildings', b.id, { buildingType: 'nyo-diner' }));
}, [ORIGIN(2)]);
await sleep(1500);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }

const got = await W(([PACKS, OR]) => {
  const D = MB.doc, R = MB.roads, F = MB.furniture, G = MB.geom;
  const packOf = (x, y) => { let best = 0, bd = 1e9; PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(x - (x0 + 75), y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return PACKS[best]; };
  const per = {}, P = (p) => (per[p] = per[p] || { bags: 0, hatch: 0, siamese: 0, canopy: 0, flagpole: 0, shed: 0, newsstand: 0, gate: 0 }), bad = [];
  for (const s of D.list(R.SEGS)) for (const o of F.streetPropsOn(s)) if (o.k === 'bags') {
    P(packOf(o.x, o.y)).bags++;
    for (const q of D.list(R.SEGS)) if (G.nearestOnPoly(R.geo(q).poly, o.x, o.y).d < R.dims(q).roadway / 2 + 0.1) bad.push('bags on a carriageway');
  }
  const recs = MB.view3d.closeHost().cityNear(300, -200, 4000);
  for (const o of recs) if (['hatch', 'siamese', 'doorcanopy', 'flagpole', 'shed'].includes(o.k)) P(packOf(o.x, o.y))[o.k === 'doorcanopy' ? 'canopy' : o.k]++;
  for (const o of recs) if (o.k === 'shutter-roll') P(packOf(o.x, o.y)).gate++;
  for (const o of F.cornerProps().all) if (o.k === 'newsstand') P(packOf(o.x, o.y)).newsstand++;
  const news = F.cornerProps().all.find((o) => o.k === 'newsstand') || null;
  for (const b of D.list('buildings')) {
    const fp = b.resolved && b.resolved.footprint;
    if (fp) for (const o of recs) if (o.k === 'hatch' && G.pointInPoly(fp, o.x, o.y)) bad.push('hatch in ' + b.buildingType);
  }
  for (const b of D.list('buildings')) {
    const fp = b.resolved && b.resolved.footprint;
    if (fp) for (const o of F.cornerProps().all) if (o.k === 'newsstand' && G.pointInPoly(fp, o.x, o.y)) bad.push('newsstand in ' + b.buildingType);
  }
  const cans = {}; for (const o of recs) if (o.k === 'areacans') { const p = packOf(o.x, o.y); cans[p] = (cans[p] || 0) + 1; }
  const pick = (k) => recs.filter((o) => o.k === k).sort((a, b) => (b.depth || 0) - (a.depth || 0))[0] || null;
  const diner = recs.find((o) => o.k === 'dinersign') || null;
  const winsign = recs.filter((o) => o.k === 'winsign' && packOf(o.x, o.y) !== 'suburban-midwest' && !recs.some((q) => q.k === 'shutter-roll' && q.down > 0.2 && Math.hypot(q.x - o.x, q.y - o.y) < 2))[0] || null; // (its gate up)
  return { per, bad, cans, areacans: recs.find((o) => o.k === 'areacans') || null, news, diner, winsign, gate: recs.filter((o) => o.k === 'shutter-roll' && o.down > 0.3 && o.down < 1)[0] || null, hatch: pick('hatch'), siamese: pick('siamese'), canopy: pick('doorcanopy'), shed: pick('shed') };
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
for (const [p, v] of Object.entries(got.per)) console.log(p.padEnd(22), JSON.stringify(v));
const P = (k) => got.per[k] || { bags: 0, hatch: 0, siamese: 0, canopy: 0, flagpole: 0, shed: 0, newsstand: 0, gate: 0 };
check('trash bags heaped at the kerb in every New York pack', ['nyc-brownstone', 'nyc-manhattan-towers', 'nyc-outer-boroughs'].every((p) => P(p).bags >= 3), got.per);
check('cellar doors before the New York shops', ['nyc-brownstone', 'nyc-manhattan-towers', 'nyc-outer-boroughs'].reduce((a, p) => a + P(p).hatch, 0) >= 3, got.per);
check('standpipes on the tall buildings', P('nyc-manhattan-towers').siamese >= 2, got.per);
check('doorman canopies on Manhattan apartment houses, sheds on some walls, newsstands on avenue corners', P('nyc-manhattan-towers').canopy >= 2 && P('nyc-manhattan-towers').shed >= 1 && P('nyc-manhattan-towers').newsstand >= 1, P('nyc-manhattan-towers'));
check('roll-down gates over New York shop fronts', ['nyc-brownstone', 'nyc-manhattan-towers', 'nyc-outer-boroughs'].every((p) => P(p).gate >= 3), got.per);
check('canopies, sheds and newsstands only in Manhattan', ['nyc-brownstone', 'nyc-outer-boroughs', 'suburban-midwest'].every((p) => P(p).canopy + P(p).shed + P(p).newsstand === 0), got.per);
check('chained cans in the brownstone areaways', (got.cans['nyc-brownstone'] || 0) >= 2 && !got.cans['suburban-midwest'], got.cans);
check('none of them in the Midwest', Object.values(P('suburban-midwest')).every((v) => v === 0), P('suburban-midwest'));
check('none on a carriageway or inside a building', got.bad.length === 0, got.bad);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse));

// close up
await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, keys) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + 20; // (yaw 0 looks north; pitch up is positive)
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  await shot('gfx-nycd-' + name + '.png');
  return keys.map((k) => st[k] || 0);
};
const drawn = {};
if (got.hatch) [drawn.hatch] = await view(got.hatch, got.hatch.n, 3.2, 1.7, -32, 'hatch', ['hatch']);
if (got.siamese) [drawn.siamese] = await view(got.siamese, got.siamese.n, 2.2, 0.9, -8, 'siamese', ['siamese']);
// a street tree's guard, from the road, with the bags along the kerb
const tree = await W(() => {
  const out = { dims: {} };
  for (const s of MB.doc.list(MB.roads.SEGS)) {
    const pk = (MB.buildings.biome(MB.zones.streetPack(s.id)) || {}).id || '', dm = MB.roads.dims(s);
    out.dims[pk + ' ' + s.roadType] = [dm.sidewalk, dm.verge, MB.treegen.forSeg(s).length];
    if (out.t || !/^nyc-(brownstone|manhattan)/.test(pk)) continue;
    const tr = MB.treegen.forSeg(s)[2];
    if (!tr) continue;
    const q = MB.geom.nearestOnPoly(MB.roads.geo(s).poly, tr.x, tr.y), l = Math.hypot(tr.x - q.x, tr.y - q.y) || 1;
    out.t = { x: tr.x, y: tr.y, n: [(q.x - tr.x) / l, (q.y - tr.y) / l], pk }; // (seen from the road)
  }
  return out;
});
console.log('street trees', JSON.stringify(tree.dims), tree.t && tree.t.pk);
if (tree.t) [drawn.guard] = await view(tree.t, tree.t.n, 6, 1.7, -14, 'guard', ['tree-guard']);
const bag = await W(() => {
  for (const s of MB.doc.list(MB.roads.SEGS)) for (const o of MB.furniture.streetPropsOn(s)) if (o.k === 'bags' && o.x < 260 && o.y > -260) {
    const q = MB.geom.nearestOnPoly(MB.roads.geo(s).poly, o.x, o.y), l = Math.hypot(o.x - q.x, o.y - q.y) || 1;
    return { x: o.x, y: o.y, n: [(q.x - o.x) / l, (q.y - o.y) / l] };
  }
  return null;
});
if (bag) [drawn.bags] = await view(bag, bag.n, 3.5, 1.2, -18, 'bags', ['bags']);
if (got.canopy) { const c = got.canopy, o = { x: c.x + c.n[0] * c.depth * 0.5, y: c.y + c.n[1] * c.depth * 0.5 }; [drawn.doorcanopy] = await view(o, [c.n[0] * 0.6 + c.t[0] * 0.8, c.n[1] * 0.6 + c.t[1] * 0.8], 7, 1.7, -4, 'canopy', ['doorcanopy']); }
if (got.shed) { const c = got.shed, o = { x: c.x + c.t[0] * c.len / 2 + c.n[0] * c.depth, y: c.y + c.t[1] * c.len / 2 + c.n[1] * c.depth }; [drawn.shed] = await view(o, c.n, 9, 2.4, -6, 'shed', ['shed']); }
if (got.news) { const o = got.news; [drawn.newsstand] = await view(o, [-o.nx * 0.7 - o.tx * 0.7, -o.ny * 0.7 - o.ty * 0.7], 4.5, 2.6, -28, 'newsstand', ['newsstand']); } // (from over the street: its roof, flap and end board)
if (got.gate) [drawn['shutter-roll']] = await view(got.gate, got.gate.n, 5, 1.7, 0, 'gate', ['shutter-roll']);
if (got.diner) { const o = got.diner; [drawn.dinersign] = await view({ x: o.x, y: o.y }, [o.n[0] * 0.8 + o.t[0] * 0.6, o.n[1] * 0.8 + o.t[1] * 0.6], 9, 2.2, 4, 'diner', ['dinersign']); }
console.log('diner', !!got.diner);
if (got.winsign) [drawn.winsign] = await view(got.winsign, got.winsign.n, 3.5, 1.7, -2, 'winsign', ['winsign']);
console.log('winsign', !!got.winsign);
if (got.areacans) { const o = got.areacans; [drawn.areacans] = await view({ x: o.x + o.t[0] * 0.6, y: o.y + o.t[1] * 0.6 }, [o.n[0] * 0.9 + o.t[0] * 0.3, o.n[1] * 0.9 + o.t[1] * 0.3], 4.2, 1.7, -16, 'areaway', ['areacans']); }
const ital = await W(() => {
  for (const b of MB.doc.list('buildings')) if (b.buildingType === 'nyc-italianate-row') {
    const ex = MB.yard.extras(b), pa = ex && ex.porchAreas.find((p) => p.style === 'stoop' && p.front);
    const trees = MB.doc.list(MB.roads.SEGS).flatMap((s) => MB.treegen.forSeg(s));
    if (pa && trees.some((t) => Math.hypot(t.x - (pa.a[0] + pa.tx * pa.d + pa.nx * 4), t.y - (pa.a[1] + pa.ty * pa.d + pa.ny * 4)) < 5)) continue; // (a street tree in the way)
    if (pa) return { x: pa.a[0] + pa.tx * pa.d + pa.nx * 0.5, y: pa.a[1] + pa.ty * pa.d + pa.ny * 0.5, n: [pa.nx, pa.ny], t: [pa.tx, pa.ty] };
  }
  return null;
});
if (ital) await view(ital, [ital.n[0] * 0.9 + ital.t[0] * 0.35, ital.n[1] * 0.9 + ital.t[1] * 0.35], 4.5, 3.2, 6, 'arch', []);
check('an Italianate row to show its arched doorway', !!ital, ital);
console.log('drawn', JSON.stringify(drawn));
check('the close level draws them', ['hatch', 'siamese', 'bags', 'guard', 'doorcanopy', 'shed', 'newsstand', 'shutter-roll', 'areacans'].every((k) => (drawn[k] || 0) >= 1), drawn);
await t.done();
