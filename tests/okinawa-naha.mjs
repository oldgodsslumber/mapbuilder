// Naha City & Arcades (OKINAWA_PACKS_PLAN.md phase 2): every zone builds, only from the pack's own
// (or recycled) types, two or more of them; heights under the plan's caps (106 m / 30 storeys, the
// Shuri types under Shuri's 10 m); the main street's shop blocks carry their canopies (and no fabric
// awnings under them), the office blocks their sun screens; Shuri houses stand behind coral walls
// with a hinpun inside the gate and a shisa on the ridge; shop streets get tall lamps and paver
// sidewalks; the coral stone is a wall material and a fence; the 3D view draws it all without a
// clash; an older map picks the pack up (76 -> 77).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('okinawa-naha');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'oki-naha';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
const CAPS = {
  'residential/estate': [3, 10], 'residential/low': [3, 10], 'residential/medium': [5, 15], 'residential/high': [30, 95],
  'commercial/low': [3, 11], 'commercial/medium': [8, 28], 'commercial/high': [14, 44],
  'office/low': [6, 22], 'office/medium': [9, 34], 'office/high': [20, 80],
  'industrial/low': [3, 12], 'industrial/medium': [4, 20], 'industrial/high': [4, 24],
};

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, coral: MB.defaults.vocab.wallMaterials.includes('coral-stone') && MB.fences.TYPES.some((x) => x.id === 'coral-wall') };
}, PACK);
check('Naha City & Arcades is in the library with its three presets, filed under Japan > Okinawa > Naha', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Okinawa' && lib.place.city === 'Naha', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('coral stone is a wall material and a fence', lib.coral);

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('naha');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -260 + (zi % 2) * 280, y = 700 - Math.floor(zi / 2) * 120;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 240, y }, null, 'jp-street');
      streets.push({ x: x0 + 120, y, use: z[0], density: z[1] });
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
    const of = (id) => bs.filter((b) => b.buildingType === id);
    out.push({
      zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
      shuri: bs.filter((b) => /^okn-shuri/.test(b.buildingType)).map((b) => ({ t: b.buildingType, h: b.resolved.height, f: b.resolved.floors, roof: b.resolved.roofMaterial, shisa: b.resolved.features.includes('shisa') })),
      main: of('okn-main-street').length, canopies: of('okn-main-street').filter((b) => b.resolved.features.includes('sidewalk-canopy')).length,
      offices: of('okn-office-block').length, screens: of('okn-office-block').filter((b) => ['fins', 'hana-block'].includes(b.resolved.sunScreen)).map((b) => b.resolved.sunScreen),
      civic: of('okn-civic-tower').filter((b) => b.resolved.sunScreen === 'fins').length,
      townhouses: of('okn-townhouse').length, bays: of('okn-townhouse').filter((b) => b.resolved.footprint && MB.yard.carportUnder(b, b.resolved.footprint)).length,
      tanks: bs.filter((b) => b.resolved && b.resolved.features.includes('roof-tank')).length,
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1] || o.h > 106 || o.f > 30);
check('every zone keeps under the plan\'s height cap (106 m, 30 storeys)', !over.length, over);
const sum = (k) => got.reduce((s, g) => s + (typeof g[k] === 'number' ? g[k] : g[k].length), 0);
const shuri = got.flatMap((g) => g.shuri);
check('the Shuri houses keep under Shuri\'s 10 m and two storeys, red tile, most with a shisa', shuri.length >= 3 && shuri.every((x) => x.h <= 10 && x.f <= 2) && shuri.filter((x) => x.roof === 'ryukyu-tile').length >= shuri.length * 0.6 && shuri.filter((x) => x.shisa).length >= shuri.length * 0.6, shuri);
check('the main street\'s shop blocks all carry their canopy', sum('main') > 3 && sum('canopies') === sum('main'), { main: sum('main'), canopies: sum('canopies') });
check('the office blocks carry sun screens, fins and breeze block both', sum('offices') > 2 && sum('screens') === sum('offices') && got.flatMap((g) => g.screens).includes('fins') && got.flatMap((g) => g.screens).includes('hana-block'), got.flatMap((g) => g.screens));
check('the narrow townhouses stand over a car bay', sum('townhouses') > 0 && sum('bays') >= sum('townhouses') * 0.7, { th: sum('townhouses'), bays: sum('bays') });
check('water tanks on many roofs', sum('tanks') > 40, sum('tanks'));

// the Shuri yards and the streets' furniture
const yards = await W(() => {
  const D = MB.doc, homes = D.list('buildings').filter((b) => b.buildingType === 'okn-shuri-house' && MB.garden.applies(b));
  let coral = 0, hinpun = 0;
  for (const b of homes) {
    const g = MB.garden.of(b);
    if (!g) continue;
    coral += g.fenceStyles.filter((s) => s === 'coral-wall').length;
    hinpun += g.fenceStyles.filter((s) => s === 'hinpun').length;
  }
  const shopSeg = window.__streets.find((s) => s.use === 'commercial' && s.density === 'medium').seg, resSeg = window.__streets.find((s) => s.use === 'residential' && s.density === 'low').seg;
  const poles = (id) => MB.furniture.polesOn(MB.doc.get('roads.segments', id));
  return { n: homes.length, coral, hinpun, shop: poles(shopSeg).map((p) => p.post || (p.jp ? 'jp' : 'pole')), res: poles(resSeg).map((p) => p.post || (p.jp ? 'jp' : 'pole')) };
});
console.log('yards', JSON.stringify(yards));
check('Shuri houses stand behind coral walls, a hinpun inside most gates', yards.n > 2 && yards.coral >= yards.n && yards.hinpun >= yards.n * 0.4, yards);
check('the shop streets get tall steel lamps, the lanes their concrete poles', yards.shop.length && yards.shop.every((k) => k === 'jp-tall') && yards.res.length && yards.res.every((k) => k === 'jp'), yards);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.trees > 10 && clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25, pick) => {
  const c = await W(({ type, pick }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint && (!pick || pick(x)));
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    // (the front: toward the lot's own street)
    const fp = b.resolved.footprint, zn = MB.doc.get('zones', MB.doc.get('lots', b.lot).zone), sg = MB.roads.geo(MB.doc.get('roads.segments', zn.segment)).poly;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length, np = MB.geom.nearestOnPoly(sg, mx, my), nl = Math.hypot(np.x - mx, np.y - my) || 1, fd = [(np.x - mx) / nl, (np.y - my) / nl];
    // (aimed at the pavement in front, not the middle of the block: the camera would pull in to the wall)
    const cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cy = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    // (the camera stands no further out than the middle of the street: past it is the next block)
    const reach = Math.max(...fp.map((p) => (p[0] - cx) * fd[0] + (p[1] - cy) * fd[1]));
    return [cx + fd[0] * reach, cy + fd[1] * reach, Math.atan2(fd[0], fd[1]) * 180 / Math.PI, nl - reach];
  }, { type, pick });
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], Math.min(dist, c[3] / Math.cos(pitch * Math.PI / 180) / Math.cos(turn * Math.PI / 180)), c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('okn-main-street', 45, -16, 72)) await shot('naha-main-street.png');
if (await focus('okn-arcade-shop', 30, -16, 70)) await shot('naha-arcade-shops.png');
if (await focus('okn-office-block', 60, -22, 70)) await shot('naha-office-block.png');
if (await focus('okn-shuri-house', 26, -36, 20)) await shot('naha-shuri-house.png');
if (await focus('okn-townhouse', 22, -30, 20)) await shot('naha-townhouses.png');
if (await focus('okn-condo-tower', 120, -22, 20)) await shot('naha-condo-tower.png');
await W(() => MB.view3d.lookAt(-20, 600, 240, 200, -30));
await sleep(1500);
await shot('naha-street.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['oki-naha'], d = MB.defaults.styleLibrary();
  w.version = 76;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^okn-/.test(t.id))
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !packs.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !packs.includes(p.biome));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: packs.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    presets: lib.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
    wantPresets: d.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
  };
});
check('an older map gets Naha, its types (the recycled ones too) and presets', mig.version >= 77 && mig.packs === 1 && mig.types === mig.want && mig.presets === mig.wantPresets, mig);

await t.done();
