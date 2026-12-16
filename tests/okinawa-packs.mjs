// The Okinawa packs (OKINAWA_PACKS_PLAN.md), so far Okinawa Concrete Towns: every zone builds, only
// from the pack's own (or recycled) types, two or more of them; each zone keeps under the plan's
// height cap (45 m / 14 storeys); most flat roofs carry water tanks; red-tile houses carry a shisa;
// owner-over-rental blocks have their open stair up the front; breeze-block screens, rolling
// shutters, jalousie windows, rebar stubs, roof terraces; breeze-block garden walls with shisa on
// the gateposts; the new trees and fences; an ishiganto where a street ends at a T; the 3D view draws
// it all without anything passing through anything else; an older map picks the pack up (75 -> 76).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('okinawa-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'oki-town';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// the plan's cap (45 m / 14 storeys) and what each zone is meant to stay under: [storeys, metres of wall]
const CAPS = {
  'residential/estate': [2, 10], 'residential/low': [2, 9], 'residential/medium': [5, 15], 'residential/high': [14, 45],
  'commercial/low': [3, 11], 'commercial/medium': [4, 15], 'commercial/high': [11, 35],
  'office/low': [2, 9], 'office/medium': [6, 23], 'office/high': [12, 45],
  'industrial/low': [1, 7], 'industrial/medium': [2, 13], 'industrial/high': [3, 18],
};

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, jalousie: MB.defaults.vocab.windowStyles.includes('jalousie') };
}, PACK);
check('Okinawa Concrete Towns is in the library with its two presets, filed under Japan > Okinawa > Central Okinawa', lib.pack && lib.presets === 2 && lib.place.country === 'Japan' && lib.place.region === 'Okinawa' && lib.place.city === 'Central Okinawa', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('the jalousie is a window style', lib.jalousie);

// a street of each zone on a 6 m Japanese street, and a T-junction off to one side
await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('okinawa');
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
    // a street ending at a T on another (the ishiganto's place)
    R.addRoad({ kind: 'free', x: 400, y: 300 }, { kind: 'free', x: 560, y: 300 }, null, 'jp-street');
    R.addRoad({ kind: 'seg', x: 480, y: 300 }, { kind: 'free', x: 480, y: 220 }, null, 'jp-street');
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
    const has = (f, list = bs) => list.filter((b) => b.resolved && b.resolved.features.includes(f)).length;
    const of = (id) => bs.filter((b) => b.buildingType === id);
    out.push({
      zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
      flatHomes: bs.filter((b) => b.resolved && B.flatRoof(b.resolved.roof) && /^okt-/.test(b.buildingType) && (B.type(b.buildingType).odds || {}).roofTank >= 0.9).length,
      flatTanks: bs.filter((b) => b.resolved && B.flatRoof(b.resolved.roof) && /^okt-/.test(b.buildingType) && (B.type(b.buildingType).odds || {}).roofTank >= 0.9 && b.resolved.features.includes('roof-tank')).length,
      tile: of('okt-tile-house').concat(of('okt-tile-villa')).map((b) => ({ roof: b.resolved.roofMaterial, shisa: b.resolved.features.includes('shisa') })),
      rentals: of('okt-owner-rental').length, rentalStairs: has('outside-stair', of('okt-owner-rental')),
      walkups: of('okt-walkup').length, walkupHana: has('hana-block', of('okt-walkup')),
      tanks: has('roof-tank'), terrace: has('roof-terrace'), rebar: has('rebar-stubs'), hana: has('hana-block'), stair: has('outside-stair'), shisa: has('shisa'),
      rolling: bs.filter((b) => b.resolved && b.resolved.shutters === 'rolling').length,
      jalousie: bs.filter((b) => b.resolved && b.resolved.windowStyle === 'jalousie').length,
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1]);
check('every zone keeps under the plan\'s height cap (45 m, 14 storeys)', !over.length, over);
const sum = (k) => got.reduce((s, g) => s + g[k], 0);
check('water tanks on most of the concrete houses\' flat roofs', sum('flatHomes') > 8 && sum('flatTanks') >= sum('flatHomes') * 0.75, { homes: sum('flatHomes'), tanks: sum('flatTanks') });
const tile = got.flatMap((g) => g.tile);
check('red-tile houses are roofed in Ryukyu tile, most with a shisa on the ridge', tile.length >= 3 && tile.every((x) => x.roof === 'ryukyu-tile') && tile.filter((x) => x.shisa).length >= tile.length * 0.7, tile);
check('owner-over-rental blocks have their open stair up the front', sum('rentals') > 0 && sum('rentalStairs') >= sum('rentals') * 0.7, { rentals: sum('rentals'), stairs: sum('rentalStairs') });
check('walk-ups carry breeze-block screens', sum('walkups') > 0 && sum('walkupHana') === sum('walkups'), { walkups: sum('walkups'), hana: sum('walkupHana') });
check('roof terraces, rebar stubs, rolling shutters and jalousie windows all turn up', sum('terrace') > 0 && sum('rebar') > 0 && sum('rolling') > 3 && sum('jalousie') > 2, { terrace: sum('terrace'), rebar: sum('rebar'), rolling: sum('rolling'), jalousie: sum('jalousie') });

// the yards: breeze-block garden walls, shisa on the gateposts, nothing on a stair's or a tank's spot
const yards = await W(() => {
  const D = MB.doc, homes = D.list('buildings').filter((b) => /^okt-/.test(b.buildingType) && MB.garden.applies(b));
  let hana = 0, shisa = 0, pairs = 0, hib = 0, onStair = 0;
  for (const b of homes) {
    const g = MB.garden.of(b);
    if (!g) continue;
    hana += g.fenceStyles.filter((s) => s === 'hana-block-wall').length;
    hib += g.fenceStyles.filter((s) => s === 'hedge-hibiscus').length;
    const sh = g.props.filter((p) => p.t === 'shisa');
    shisa += sh.length;
    if (sh.length === 2) pairs++;
    const st = MB.view3d.outsideStair(b);
    if (st) {
      const q = st.quad.map((p) => g.local(p)), us = q.map((p) => p[0]), vs = q.map((p) => p[1]);
      onStair += g.props.filter((p) => p.u != null && p.t !== 'patio' && p.u > Math.min(...us) && p.u < Math.max(...us) && p.v > Math.min(...vs) && p.v < Math.max(...vs)).length;
    }
  }
  return { n: homes.length, hana, hib, shisa, pairs, onStair, ishiganto: MB.furniture.ishiganto(), kind: MB.fences.type({ style: 'hana-block-wall' }).hana };
});
console.log('yards', JSON.stringify(yards));
check('breeze-block garden walls and hibiscus hedges on the fronts', yards.hana > 5 && yards.hib > 0 && yards.kind > 0, yards);
check('pairs of shisa on the gateposts', yards.pairs > 2 && yards.shisa >= yards.pairs * 2, yards);
check('nothing in the yard stands on an outside stair', !yards.onStair, yards.onStair);
check('an ishiganto where the street ends at the T, facing down it', yards.ishiganto.length === 1 && Math.abs(yards.ishiganto[0].ny + 1) < 0.05 && yards.ishiganto[0].y > 300, yards.ishiganto);

// the trees and fences
const extra = await W(() => {
  const want = ['deigo', 'tropical-almond', 'gajumaru', 'ryukyu-pine', 'cycad', 'hibiscus', 'bougainvillea'];
  return { missing: want.filter((s) => !MB.trees.SPECIES.some((x) => x.id === s)), fences: ['hana-block-wall', 'hedge-hibiscus'].filter((f) => MB.fences.TYPES.some((x) => x.id === f)).length };
});
check('the Okinawa trees and shrubs are all there', !extra.missing.length, extra.missing);
check('the breeze-block wall and the hibiscus hedge are there', extra.fences === 2, extra);

// the 3D view draws it all
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.trees > 10 && clash.props > 50 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25, pick) => {
  const c = await W(({ type, pick }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint && (!pick || x.resolved.features.includes(pick)));
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1];
    return [fp.reduce((s, p) => s + p[0], 0) / fp.length, fp.reduce((s, p) => s + p[1], 0) / fp.length, Math.atan2(fd[0], fd[1]) * 180 / Math.PI];
  }, { type, pick });
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('okt-rc-house', 26, -36, 20, 'roof-tank')) await shot('okinawa-rc-house.png');
if (await focus('okt-owner-rental', 30, -30, 25, 'outside-stair')) await shot('okinawa-owner-rental.png');
if (await focus('okt-tile-house', 24, -30, 20)) await shot('okinawa-tile-house.png');
if (await focus('okt-walkup', 40, -30, 20)) await shot('okinawa-walkup.png');
if (await focus('okt-slab-house', 20, -40, 30)) await shot('okinawa-slab-house.png');
if (await focus('okt-shop-house', 30, -24, 25)) await shot('okinawa-shop-house.png');
// a gatepost pair, close
const gate = await W(() => {
  for (const b of MB.doc.list('buildings').filter((x) => /^okt-/.test(x.buildingType) && MB.garden.applies(x))) {
    const g = MB.garden.of(b), s = g && g.props.find((p) => p.t === 'shisa');
    if (s) { const w = g.world(s.u, s.v), fd = b.resolved.frontDir || [0, -1]; return [w[0], w[1], Math.atan2(fd[0], fd[1]) * 180 / Math.PI]; }
  }
  return null;
});
if (gate) {
  await W((c) => MB.view3d.lookAt(c[0], c[1], 5, c[2] + 200, -14), gate);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('okinawa-gate.png');
}
await W(() => MB.view3d.lookAt(480, 300, 14, 0, -18));
await sleep(1500);
await shot('okinawa-ishiganto.png');
await W(() => MB.view3d.lookAt(-20, 640, 160, 200, -30));
await sleep(1500);
await shot('okinawa-street.png');

// an older map opened now picks the pack up
const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = MB.defaults.okinawaPacks, d = MB.defaults.styleLibrary();
  w.version = 75;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !(t.fills || []).some((f) => packs.includes(f.biome)) || !/^okt-/.test(t.id))
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !packs.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !packs.includes(p.biome));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: packs.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    presets: lib.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
    wantPresets: d.autoZonePresets.filter((p) => packs.includes(p.biome)).length, wantPacks: packs.length,
  };
});
check('an older map gets the Okinawa pack, its types (the recycled ones too) and presets', mig.version >= 76 && mig.packs === mig.wantPacks && mig.types === mig.want && mig.presets === mig.wantPresets, mig);

await t.done();
