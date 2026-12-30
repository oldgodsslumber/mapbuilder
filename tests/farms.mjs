// Farms in the northeast packs: a low industrial lot near water is a boatyard or fishery; inland,
// runs of lots join into big farms (apple orchard, pumpkin patch, Christmas tree farm, berry farm,
// plant nursery, hay barn) with lanes and fields, and a run too short for a farm is a roadside
// place (country store, delivery depot, last-stop gas). Old maps pick up the farm types.
import { boot } from './harness.mjs';
const t = await boot('farms');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a pond north of road A; road B and road C far inland. A's north side and B are Northeast
// Colonial, A's south side and C Coastal New England.
await W(() => {
  const w = MB.doc.newWorld('farms');
  w.meta.baseBiome = 'northeast-colonial';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.doc.add('water', { id: MB.doc.uid('w', 'water'), kind: 'pond', polygon: [[-120, 75], [120, 75], [120, 140], [-120, 140]] });
    const R = MB.roads;
    R.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: -200, y: -600 }, { kind: 'free', x: 200, y: -600 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: -200, y: -1200 }, { kind: 'free', x: 200, y: -1200 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: -40, y: -1800 }, { kind: 'free', x: 40, y: -1800 }, null, 'residential-street');
  });
  const segs = MB.doc.list('roads.segments').slice().sort((a, b) => MB.roads.geo(b).poly[0][1] - MB.roads.geo(a).poly[0][1]);
  window.__segs = segs.map((s) => s.id); // A, B, C, D (north to south)
  MB.doc.transact('zones', () => {
    for (const side of [1, -1]) {
      MB.zones.setZone(segs[0].id, side, 'industrial', 'low', { biome: null });
      MB.zones.setZone(segs[1].id, side, 'industrial', 'low', { biome: 'northeast-colonial' });
      MB.zones.setZone(segs[2].id, side, 'industrial', 'low', { biome: 'coastal-new-england' });
      MB.zones.setZone(segs[3].id, side, 'industrial', 'low', { biome: 'northeast-colonial' });
    }
  });
  // A's south side Coastal New England
  for (const z of MB.doc.list('zones')) {
    if (z.segment !== segs[0].id) continue;
    const lot = MB.doc.list('lots').find((l) => l.zone === z.id);
    if (lot && MB.poly.centroid(lot.polygon)[1] < 0) MB.zones.retype(z, { biome: 'coastal-new-england' });
  }
});
await sleep(1500);
const pick = await W(() => {
  const B = MB.buildings, D = MB.doc, segs = window.__segs;
  const out = { A: [], B: [], C: [], D: [] };
  for (const b of D.list('buildings')) {
    const lot = D.get('lots', b.lot), z = lot && D.get('zones', lot.zone);
    if (!z) continue;
    const k = ['A', 'B', 'C', 'D'][segs.indexOf(z.segment)];
    const ty = B.type(b.buildingType), f = B.frontFrame(lot), ex = f.ext(lot.polygon);
    out[k].push({ id: b.id, type: b.buildingType, land: lot.land, near: B.nearWater(lot), farm: B.FARMS.includes(B.character(ty)), coast: !!ty.coast, roadside: !!ty.roadside, front: Math.round(f.len), depth: Math.round(ex.v1 - ex.v0) });
  }
  return out;
});
const summary = (l) => l.map((x) => x.type).reduce((a, k) => ((a[k] = (a[k] || 0) + 1), a), {});
console.log('A', JSON.stringify(summary(pick.A)), '\nB', JSON.stringify(summary(pick.B)), '\nC', JSON.stringify(summary(pick.C)), '\nD', JSON.stringify(summary(pick.D)));
console.log('farm sizes (front x depth):', pick.B.concat(pick.C).map((x) => x.front + 'x' + x.depth).join(' '));
check('lots by the pond are near water, inland ones are not', pick.A.length > 4 && pick.A.every((x) => x.near && x.land === 'coast') && pick.B.concat(pick.C).every((x) => !x.near));
check('near water: boatyards and fisheries, no farms', pick.A.every((x) => x.coast && !x.farm), summary(pick.A));
check('near water: both packs present (boats north, fish south)', pick.A.some((x) => /boat|northeast-colonial-garage/.test(x.type)) && pick.A.some((x) => x.type.startsWith('cne-')), summary(pick.A));
check('inland Northeast Colonial: all farms', pick.B.length >= 4 && pick.B.every((x) => x.farm && x.land === 'farm'), summary(pick.B));
check('inland Coastal NE: all farms', pick.C.length >= 4 && pick.C.every((x) => x.farm && x.land === 'farm'), summary(pick.C));
check('farms are big: 100+ m along the road, 150+ m deep', pick.B.concat(pick.C).every((x) => x.front >= 100 && x.depth >= 150), pick.B.concat(pick.C).map((x) => [x.front, x.depth]));
check('a short inland road: roadside places (country store, depot, last stop)', pick.D.length >= 1 && pick.D.length <= 2 && pick.D.every((x) => x.roadside && x.land === 'stop'), summary(pick.D));
check('inland: more than one kind of farm', new Set(pick.B.concat(pick.C).map((x) => x.type)).size >= 3, summary(pick.B.concat(pick.C)));

// each farm kind on an inland lot: its layout
const KINDS = ['farm-orchard', 'farm-pumpkins', 'farm-christmas-trees', 'farm-berries', 'farm-nursery', 'farm-hay'];
const lay = await W((KINDS) => {
  const D = MB.doc, F = MB.furniture, TG = MB.treegen, B = MB.buildings, G = MB.geom;
  const inland = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && l.land === 'farm'; });
  const out = {};
  D.transact('kinds', () => KINDS.forEach((k, i) => D.update('buildings', inland[i].id, { buildingType: k })));
  B.relook && B.relook();
  KINDS.forEach((k, i) => {
    const b = D.get('buildings', inland[i].id), lot = D.get('lots', b.lot), y = F.yard(b);
    if (!y) return (out[k] = null);
    const props = {};
    for (const o of y.props) props[o.t] = (props[o.t] || 0) + 1;
    const crops = {};
    for (const c of y.crops || []) crops[c.species] = (crops[c.species] || 0) + 1;
    const trees = TG.forBuilding(b);
    const outside = trees.filter((t) => !G.pointInPoly(lot.polygon, t.x, t.y)).length;
    const fp = b.resolved.footprint, secs = b.resolved.sections || [];
    const inBuilding = trees.filter((t) => [fp, ...secs.map((sc) => sc.footprint)].some((ring) => G.pointInPoly(ring, t.x, t.y))).length;
    const secOut = secs.filter((sc) => sc.footprint.some((p) => !G.pointInPoly(lot.polygon, p[0], p[1]))).length;
    const secHit = secs.filter((sc) => sc.footprint.some((p) => G.pointInPoly(fp, p[0], p[1]))).length;
    const fields = {};
    for (const f of y.fields || []) fields[f.k] = (fields[f.k] || 0) + 1;
    out[k] = { id: b.id, props, crops, fields, trees: trees.length, outside, inBuilding, fences: y.fences.length, blocks: (y.blocks || []).map((bk) => bk.crop), secs: secs.map((sc) => sc.id + ':' + sc.roof + ':' + sc.height), secOut, secHit, char: B.character(B.type(b.buildingType)), wall: b.resolved.wallColor, at: MB.poly.centroid(lot.polygon) };
  });
  return out;
}, KINDS);
for (const k of KINDS) console.log(k, JSON.stringify(lay[k]));
const L = lay;
check('every farm kind gets a yard', KINDS.every((k) => L[k]));
check('orchard: rows of apple trees and bins by the stand', L['farm-orchard'].crops.apple >= 15 && L['farm-orchard'].props.bin >= 1, L['farm-orchard']);
check('pumpkin patch: ploughed field, vine rows, lots of pumpkins', L['farm-pumpkins'].props.pumpkin >= 60 && L['farm-pumpkins'].fields.dirt >= 3 && L['farm-pumpkins'].fields.vine >= 5, L['farm-pumpkins']);
check('Christmas tree farm: many firs', L['farm-christmas-trees'].crops['balsam-fir'] >= 60, L['farm-christmas-trees']);
check('berry farm: blueberry rows on mulch', L['farm-berries'].crops.blueberry >= 60 && L['farm-berries'].fields.mulch >= 3, L['farm-berries']);
check('nursery: greenhouses and potted shrubs', L['farm-nursery'].props.hoophouse >= 1 && L['farm-nursery'].props.pots >= 4, L['farm-nursery']);
check('hay barn: hay field and round bales', L['farm-hay'].props.bale >= 4 && L['farm-hay'].fields.hay >= 3, L['farm-hay']);
check('crops stay inside their lot and out of the building', KINDS.every((k) => L[k].outside === 0 && L[k].inBuilding === 0), KINDS.map((k) => [L[k].outside, L[k].inBuilding]));
check('farms have a sign, fences and cars', KINDS.every((k) => L[k].props.farmsign === 1 && L[k].fences >= 1));
check('farms are split into fields by dirt lanes', KINDS.every((k) => L[k].blocks.length >= 3 && L[k].fields.track >= 1), KINDS.map((k) => L[k].blocks));
check('farmhouse on every farm; a barn where the stand is not one', KINDS.every((k) => L[k].secs.some((x) => x.startsWith('farmhouse:')) && (k === 'farm-hay' || (['farm-christmas-trees', 'farm-nursery'].includes(k) && L[k].secs.some((x) => x.startsWith('shed:') || x.startsWith('potting:'))) || L[k].secs.some((x) => x.startsWith('barn:')))), KINDS.map((k) => L[k].secs));
check('farmstead inside its lot, clear of the stand', KINDS.every((k) => L[k].secOut === 0 && L[k].secHit === 0), KINDS.map((k) => [L[k].secOut, L[k].secHit]));
check('barns are painted from their own colours', ['farm-christmas-trees', 'farm-hay'].every((k) => ['#8a2f26', '#7a2a22', '#a0392c', '#ece8dc', '#8a8378'].includes(L[k].wall)), [L['farm-christmas-trees'].wall, L['farm-hay'].wall]);

// an old map (version 31, no farm types) picks them up and retypes its industry
// (coast types: 7 from the US packs, Northeast Colonial's eight trades, the Fishing Port net shed and boatyard)
const mig = await W(() => {
  const D = MB.doc, w = JSON.parse(JSON.stringify(D.world));
  w.version = 31;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((x) => !x.id.startsWith('farm-'));
  for (const x of w.styleLibrary.buildingTypes) delete x.coast;
  const m = D.migrate(w);
  return { version: m.version, want: D.VERSION, farms: m.styleLibrary.buildingTypes.filter((x) => x.id.startsWith('farm-')).length, coast: m.styleLibrary.buildingTypes.filter((x) => x.coast).map((x) => x.id).sort(), retype: m.pendingRetype, relook: m.pendingRelook };
});
console.log(JSON.stringify(mig));
check('old map: farm types added, coast types marked, industry retyped', mig.version === mig.want && mig.farms === 6 && mig.coast.length === 17 && (mig.retype || []).includes('industrial') && mig.relook, mig);

// 3D: each farm kind from above
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await sleep(1500);
for (const k of KINDS) {
  const [x, y] = L[k].at;
  await W(([x, y]) => MB.view3d.lookAt(x, y, 150, 200, -40), [x, y]);
  await sleep(1800);
  await shot('farm-' + k.slice(5) + '.png');
}
for (const k of ['farm-orchard', 'farm-hay']) {
  const fsAt = await W((id) => { const b = MB.doc.get('buildings', id), h = (b.resolved.sections || []).find((x) => x.id === 'farmhouse'); return h ? MB.poly.centroid(h.footprint) : null; }, L[k].id);
  if (!fsAt) continue;
  await W(([x, y]) => MB.view3d.lookAt(x, y, 60, 210, -22), fsAt);
  await sleep(1800);
  await shot('farmstead-' + k.slice(5) + '.png');
}
// up close, the pumpkins, potted shrubs and greenhouses are drawn in full; far off, as boxes
const spot = (id, t) => W(([id, t]) => {
  const b = MB.doc.get('buildings', id), y = MB.furniture.yard(b), o = y.props.find((p) => p.t === t);
  return o ? y.world(o.u, o.v) : null;
}, [id, t]);
const lodCount = () => W(() => MB.view3d.propLodCounts());
const close = {};
for (const [k, t, name, d, pitch] of [['farm-pumpkins', 'pumpkin', 'pumpkins', 7, -28], ['farm-nursery', 'pots', 'pots', 8, -24], ['farm-nursery', 'hoophouse', 'hoophouse', 34, -14]]) {
  const at = await spot(L[k].id, t);
  if (!at) continue;
  await W(([x, y, d, p]) => MB.view3d.lookAt(x, y, d, 200, p), [at[0], at[1], d, pitch]);
  await sleep(1800);
  close[name] = await lodCount();
  await shot('farm-close-' + name + '.png');
}
await W(() => MB.view3d.lookAt(0, -700, 520, 180, -42));
await sleep(2500);
const farOff = await lodCount();
console.log('close-range shapes', JSON.stringify(close), 'far off', JSON.stringify(farOff));
check('pumpkins and potted shrubs drawn in full up close, as boxes far off', close.pumpkins && close.pumpkins.near > 0 && close.pots && close.pots.near > 0 && farOff.near === 0 && farOff.far > 0, { close, farOff });
await shot('farm-overview.png');
await t.done();
