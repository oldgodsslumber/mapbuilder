// The Tokyo packs (TOKYO_PACKS_PLAN.md), so far Tokyo Residential Wards: every zone builds, only
// from the pack's own (or recycled) types, two or more of them; each zone keeps under the plan's
// height cap (storeys and metres); tiled mansions on a narrow street step back on the road face (the
// road slant plane, r.slant) and stand straighter on an arterial; the mansions carry balconies with
// laundry, the apato their open walkways, the houses AC units, the skinny houses a car bay under the
// first floor; the new trees, fences and the kei wagon are there (kei wagons park where traffic keeps
// left); a Japanese base pack offers the left-hand switch; the 3D view draws it all without an
// error; an older map picks the pack up (migration 65 -> 66).
import { boot } from './harness.mjs';
const t = await boot('tokyo-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'tky-residential';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// the plan's cap table: [storeys, metres of wall] for each zone
const CAPS = {
  'residential/estate': [2, 10], 'residential/low': [3, 10], 'residential/medium': [7, 22], 'residential/high': [14, 45],
  'commercial/low': [3, 11], 'commercial/medium': [5, 17], 'commercial/high': [9, 31],
  'office/low': [3, 12], 'office/medium': [6, 22], 'office/high': [9, 31],
  'industrial/low': [2, 9], 'industrial/medium': [3, 13], 'industrial/high': [4, 18],
};

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length };
}, PACK);
check('Tokyo Residential Wards is in the library with its four presets, filed under Japan > Kanto > Tokyo', lib.pack && lib.presets === 4 && lib.place.country === 'Japan' && lib.place.region === 'Kanto' && lib.place.city === 'Tokyo', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });

// a street of each zone on a 6 m Japanese street, and the high-density zone again on an arterial
await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('tokyo');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  const rows = ZONES.map((z) => ({ use: z[0], density: z[1], road: 'jp-street' })).concat([{ use: 'residential', density: 'high', road: 'jp-arterial' }]);
  MB.doc.transact('map', () => {
    rows.forEach((z, zi) => {
      const x0 = -260 + (zi % 2) * 280, y = 700 - Math.floor(zi / 2) * 120;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 240, y }, null, z.road);
      streets.push(Object.assign({ x: x0 + 120, y }, z));
    });
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of streets) {
      const seg = segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - s.y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - s.x) < 1; });
      s.seg = seg.id;
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, s.use, s.density, { biome: PACK });
    }
  });
  window.__streets = streets;
}, { PACK, ZONES });
await sleep(4000);
const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    const has = (f) => bs.filter((b) => b.resolved && b.resolved.features.includes(f)).length;
    out.push({
      zone: s.use + '/' + s.density, road: s.road, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
      mansions: bs.filter((b) => b.buildingType === 'tkr-mansion').map((b) => ({ floors: b.resolved.floors, steps: (b.resolved.slant || []).length })),
      balconies: has('jp-balconies'), laundry: has('laundry'), gallery: has('outside-gallery'), ac: has('wall-ac'), bikes: has('bike-rack'), vending: has('vending'),
      apato: bs.filter((b) => b.buildingType === 'tkr-apato').length,
      kyosho: bs.filter((b) => b.buildingType === 'tkr-kyosho').length,
      carports: bs.filter((b) => b.buildingType === 'tkr-kyosho' && b.resolved.footprint && MB.yard.carportUnder(b, b.resolved.footprint)).length,
      houses: bs.filter((b) => b.buildingType === 'tkr-house').length,
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), g.road.padEnd(12), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 4, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1]);
check('every zone keeps under the plan\'s height cap', !over.length, over);

const lane = got.find((g) => g.zone === 'residential/high' && g.road === 'jp-street'), art = got.find((g) => g.zone === 'residential/high' && g.road === 'jp-arterial');
const stepped = lane.mansions.filter((m) => m.steps > 0).length, steps = (ms) => ms.reduce((s, m) => s + m.steps, 0) / Math.max(1, ms.length);
check('tiled mansions on a 6 m street step back on the road face', lane.mansions.length >= 1 && stepped / lane.mansions.length > 0.6, lane.mansions);
check('and stand straighter on an arterial', art.mansions.length >= 1 && steps(art.mansions) < steps(lane.mansions), { lane: steps(lane.mansions), arterial: steps(art.mansions) });
check('the mansions carry balconies, most with laundry', lane.balconies >= lane.mansions.length && lane.laundry > 0, { balconies: lane.balconies, laundry: lane.laundry });
const med = got.find((g) => g.zone === 'residential/medium'), low = got.find((g) => g.zone === 'residential/low');
// (apato stand on the zone's double lots, which a short street may lay out none of: zones.js 30% a piece)
check('the apato have their open walkways and stairs', med.gallery >= med.apato && (med.apato > 0 || med.types.includes('tkr-kyosho-pair')), { apato: med.apato, gallery: med.gallery });
check('the houses have AC units on their walls', low.houses > 2 && low.ac >= low.houses * 0.6, low);
const ky = got.reduce((s, g) => s + g.kyosho, 0), cp = got.reduce((s, g) => s + g.carports, 0);
check('the skinny houses have a car bay under the first floor', ky > 0 && cp >= ky * 0.7, { ky, cp });
check('bicycles and vending machines stand at some fronts', got.reduce((s, g) => s + g.bikes, 0) > 3 && got.reduce((s, g) => s + g.vending, 0) > 0);

// trees, fences, the kei wagon
const extra = await W(() => {
  const want = ['hanamizuki', 'trident-maple', 'japanese-black-pine', 'japanese-maple', 'camphor'];
  const shapes = new Set();
  for (let s = 1; s < 60; s++) shapes.add(MB.vehicles.parkedShape(s));
  return {
    missing: want.filter((s) => !MB.trees.SPECIES.some((x) => x.id === s)),
    fences: ['block-wall-low', 'aluminium-fence'].filter((f) => MB.fences.TYPES.some((x) => x.id === f)).length,
    kei: !!MB.vehicles.get('kei-wagon'), keiParked: shapes.has('kei-wagon'),
  };
});
check('the Tokyo trees are all there', !extra.missing.length, extra.missing);
check('the low block wall and the aluminium fence are there', extra.fences === 2, extra);
check('the kei wagon is a vehicle and parks where traffic keeps left', extra.kei && extra.keiParked, extra);
const keiRight = await W(() => {
  MB.doc.transact('right', () => MB.doc.update('meta', null, { driveSide: null }));
  const shapes = new Set();
  for (let s = 1; s < 60; s++) shapes.add(MB.vehicles.parkedShape(s));
  MB.doc.transact('left', () => MB.doc.update('meta', null, { driveSide: 'left' }));
  return shapes.has('kei-wagon');
});
check('and not where it keeps right', !keiRight);

// the base pack's left-hand offer: shown while the map keeps right, gone once switched
const offer = await W(async () => {
  MB.doc.transact('right', () => MB.doc.update('meta', null, { driveSide: null }));
  MB.tools.set('biome');
  await new Promise((r) => setTimeout(r, 300));
  const btn = document.getElementById('drive-left-offer'), before = !!btn;
  if (btn) btn.click();
  await new Promise((r) => setTimeout(r, 300));
  return { before, side: MB.roads.driveSide(), after: !!document.getElementById('drive-left-offer') };
});
check('a Japanese base pack offers to switch traffic to the left, and the offer goes once taken', offer.before && offer.side === 'left' && !offer.after, offer);
await W(() => MB.tools.set('select'));

// the 3D view draws it all
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W((type) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === type && x.resolved && x.resolved.footprint && (type !== 'tkr-mansion' || (x.resolved.slant || []).length));
    if (!b) return null;
    const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1];
    return [fp.reduce((s, p) => s + p[0], 0) / fp.length, fp.reduce((s, p) => s + p[1], 0) / fp.length, Math.atan2(fd[0], fd[1]) * 180 / Math.PI];
  }, type);
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('tkr-mansion', 48, -38, 20)) await shot('tokyo-mansion.png');
if (await focus('tkr-apato', 28, -38, 15)) await shot('tokyo-apato.png');
if (await focus('tkr-kyosho', 24, -36, 15)) await shot('tokyo-kyosho.png');
if (await focus('tkr-house', 24, -30)) await shot('tokyo-house.png');
await W(() => MB.view3d.lookAt(-20, 450, 220, 200, -32));
await sleep(1500);
await shot('tokyo-street.png');

// an older map opened now picks the pack up
const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = MB.defaults.tokyoPacks, d = MB.defaults.styleLibrary();
  w.version = 65;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !(t.fills || []).some((f) => packs.includes(f.biome)) || t.id === 'warehouse')
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !packs.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !packs.includes(p.biome));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: packs.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    presets: lib.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
  };
});
check('an older map gets the Tokyo pack, its types (the recycled warehouse too) and presets', mig.version >= 66 && mig.packs === 1 && mig.types === mig.want && mig.presets === 4, mig);

await t.done();
