// Housing complexes in the suburban packs: high density housing takes runs of lots as garden-
// apartment complexes (walk-ups round parking courts, a clubhouse and pool) or townhome
// communities (rows of townhomes with garages and driveways on private streets); a run too short
// for either is a walk-up with its own parking. Medium density and the northeast packs are left
// as they were. Old maps pick up the types.
import { boot } from './harness.mjs';
const t = await boot('homes');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// roads far apart:  A Suburban Midwest high   B Desert Southwest high   C Southern / Gulf high, a
// short road   D Suburban Midwest medium   E Northeast Colonial high   F Pacific Northwest high
const ROADS = [['A', 0, 350, 'suburban-midwest', 'high'], ['B', -1000, 350, 'desert-southwest', 'high'], ['C', -2000, 50, 'southern-gulf', 'high'], ['D', -3000, 200, 'suburban-midwest', 'medium'], ['E', -4000, 200, 'northeast-colonial', 'high'], ['F', -5000, 350, 'pacific-northwest', 'high']];
await W((ROADS) => {
  const w = MB.doc.newWorld('homes');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const [, y, half] of ROADS) MB.roads.addRoad({ kind: 'free', x: -half, y }, { kind: 'free', x: half, y }, null, 'residential-street');
  });
  const segs = MB.doc.list('roads.segments').slice().sort((a, b) => MB.roads.geo(b).poly[0][1] - MB.roads.geo(a).poly[0][1]);
  window.__segs = segs.map((s) => s.id);
  MB.doc.transact('zones', () => {
    ROADS.forEach(([, , , biome, density], i) => {
      for (const side of [1, -1]) MB.zones.setZone(segs[i].id, side, 'residential', density, { biome });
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
    const y = F.pad(b), secs = r.sections || [];
    const rings = [r.footprint, ...secs.map((s) => s.footprint)];
    const props = {};
    for (const o of (y && y.props) || []) props[o.t] = (props[o.t] || 0) + 1;
    const inAny = (x, yy) => rings.some((ring) => G.pointInPoly(ring, x, yy));
    const stallIn = y ? y.stalls.filter((s) => { const p = y.world((s.u0 + s.u1) / 2, (s.v0 + s.v1) / 2); return inAny(p[0], p[1]); }).length : 0;
    const driveIn = c && c.driveways ? c.driveways.filter((d) => { const p = y.world((d.u0 + d.u1) / 2, (d.v0 + d.v1) / 2); return inAny(p[0], p[1]); }).length : 0;
    const secOut = secs.filter((s) => s.footprint.some((p) => !G.pointInPoly(lot.polygon, p[0], p[1]))).length;
    // no building's middle inside another
    const overlap = rings.filter((ring, i) => { const m = MB.poly.centroid(ring); return rings.some((o2, j) => j !== i && G.pointInPoly(o2, m[0], m[1])); }).length;
    out[k].push({ id: b.id, type: b.buildingType, land: lot.land || null, front: Math.round(f.len), depth: Math.round(ex.v1 - ex.v0), apts: secs.filter((s) => s.id.startsWith('apt-')).length, homes: secs.filter((s) => s.id.startsWith('home-')).length, driveways: c && c.driveways ? c.driveways.length : 0, pool: !!(c && c.pool), stalls: y ? y.stalls.length : 0, props, trees: MB.treegen.forBuilding(b).length, stallIn, driveIn, secOut, overlap, at: MB.poly.centroid(lot.polygon) });
  }
  return out;
}, ROADS.map((r) => r[0]));
for (const [n] of ROADS) console.log(n, JSON.stringify(info[n].slice(0, 8).map(({ at, ...x }) => x)));
const big = info.A.concat(info.B, info.F), apts = big.filter((x) => x.type === 'sub-garden-apartments'), towns = big.filter((x) => x.type === 'sub-townhomes');
check('suburban high density housing: all complexes on big lots', big.length >= 6 && big.every((x) => x.land === 'complex' && x.front >= 120 && x.depth >= 120 && (x.type === 'sub-garden-apartments' || x.type === 'sub-townhomes')), big.map((x) => [x.type, x.land, x.front, x.depth]));
check('both kinds appear: apartments and townhomes', apts.length >= 1 && towns.length >= 1, [apts.length, towns.length]);
// (a complex on a short run of lots has room for three walk-ups round its court)
check('apartments: walk-ups round parking courts, a pool, carports, cars', apts.every((x) => x.apts >= 3 && x.stalls >= 60 && x.pool && x.props.car >= 20), apts.map((x) => [x.apts, x.stalls, x.pool, x.props.car, x.props.carport]));
check('townhomes: rows of homes, each with its driveway', towns.every((x) => x.homes >= 16 && x.driveways === x.homes), towns.map((x) => [x.homes, x.driveways]));
check('mailboxes, a sign and trees at every complex', big.every((x) => x.props.mailboxes === 1 && x.trees >= 8), big.map((x) => [x.props.mailboxes, x.trees]));
// (a rebuilt pack may build its own walk-up there: Southern / Gulf's breezeway apartments)
check('a short road: a walk-up with its own parking', info.C.length >= 1 && info.C.length <= 2 && info.C.every((x) => (x.type === 'sub-walkup' || /-breezeway-|-walkup/.test(x.type)) && x.land === 'stop' && x.stalls >= 4), info.C.map((x) => [x.type, x.land, x.stalls]));
check('medium density stays houses on their own lots', info.D.length >= 8 && info.D.every((x) => !x.land && !/^sub-/.test(x.type)), [...new Set(info.D.map((x) => x.type))]);
check('Northeast Colonial keeps its own high density housing', info.E.length >= 4 && info.E.every((x) => !x.land && !/^sub-/.test(x.type)), [...new Set(info.E.map((x) => x.type))]);
check('no stall or driveway inside a building, no building in another, all inside the lot', big.every((x) => x.stallIn === 0 && x.driveIn === 0 && x.overlap === 0 && x.secOut === 0), big.map((x) => [x.stallIn, x.driveIn, x.overlap, x.secOut]));

const mig = await W(() => {
  const D = MB.doc, w = JSON.parse(JSON.stringify(D.world));
  w.version = 33;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((x) => !['sub-garden-apartments', 'sub-townhomes', 'sub-walkup'].includes(x.id));
  const m = D.migrate(w);
  return { version: m.version, want: D.VERSION, added: m.styleLibrary.buildingTypes.filter((x) => ['sub-garden-apartments', 'sub-townhomes', 'sub-walkup'].includes(x.id)).length, retype: m.pendingRetype, relot: m.pendingRelot };
});
console.log(JSON.stringify(mig));
check('old map: housing complex types added, housing retyped, lots laid out again', mig.version === mig.want && mig.added === 3 && (mig.retype || []).includes('residential') && mig.relot, mig);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(15));
// the engine export: a complex's blocks and rows are sections; their windows and storeys are
// exported against their own piece (WORLD_FORMAT_V1.md openings / floorsDetail)
const exp = await W((ids) => ids.filter(Boolean).map((id) => {
  const b = MB.doc.get('buildings', id), r = b.resolved, gh = MB.terrain.padHeight(b);
  const o = MB.exporter.openingsOf(b, gh), nSec = (r.sections || []).length, first = r.massing && r.massing.main ? 1 + (r.massing.wings || []).length : 1;
  const secOpen = o.openings.filter((x) => x.piece != null && x.piece >= first);
  const homeSec = (r.sections || []).find((s) => /^(apt|home)-/.test(s.id));
  const homeFloors = homeSec ? o.floorsDetail.filter((f) => f.section === homeSec.id) : [];
  return {
    type: b.buildingType, n: o.openings.length, unplaced: o.openings.filter((x) => x.piece == null).length, secOpen: secOpen.length,
    named: secOpen.every((x) => (r.sections || []).some((s) => s.id === x.section)),
    maxFloor: Math.max(-1, ...secOpen.map((x) => x.floor)), secFloors: homeSec ? homeSec.floors : 0, homeFloors: homeFloors.length,
    homeBases: homeFloors.map((f) => f.base), fh: homeSec ? homeSec.floorHeight : 0,
    fronts: secOpen.filter((x) => x.side === 'front' && x.kind === 'door').length,
  };
}), [apts[0] && apts[0].id, towns[0] && towns[0].id]);
console.log(JSON.stringify(exp));
check('export: every window and door of a complex is placed on a wall of its own piece', exp.length === 2 && exp.every((e) => e.n > 50 && e.unplaced === 0 && e.secOpen > e.n * 0.8 && e.named), exp);
check('export: section storeys counted by the section\'s own floor height', exp.every((e) => e.homeFloors === e.secFloors && e.maxFloor === e.secFloors - 1 && Math.abs(e.homeBases[1] - e.homeBases[0] - e.fh) < 0.01), exp.map((e) => [e.secFloors, e.homeFloors, e.maxFloor, e.homeBases]));
check('export: townhome front doors face their own street', exp[1] && exp[1].fronts >= 8, exp[1] && exp[1].fronts);
await sleep(1500);
const view = async (at, d, yaw, pitch, name) => {
  await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [at[0], at[1], d, yaw, pitch]);
  await sleep(2200);
  await shot(name);
};
// from above, then from the spine looking in
const looks = await W((ids) => ids.map((id) => {
  if (!id) return null;
  const b = MB.doc.get('buildings', id), y = MB.furniture.pad(b), c = b.resolved.center;
  const p = y.world(c.spine.u, 30), q = y.world(c.spine.u, 60);
  return [p[0], p[1], (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI];
}), [apts[0] && apts[0].id, towns[0] && towns[0].id]);
if (apts[0]) await view(apts[0].at, 230, 200, -45, 'homes-apartments.png');
if (towns[0]) await view(towns[0].at, 230, 200, -45, 'homes-townhomes.png');
if (looks[0]) await view(looks[0], 40, looks[0][2] + 60, -12, 'homes-apartments-close.png');
if (looks[1]) await view(looks[1], 28, looks[1][2] + 12, -16, 'homes-townhomes-close.png');
console.log('triangles', await W(() => MB.view3d.stats.tris));
await t.done();
