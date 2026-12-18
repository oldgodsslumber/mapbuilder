// Ryukyu Villages (OKINAWA_PACKS_PLAN.md phase 4): every zone builds, only from the pack's own (or
// recycled) types, two or more of them, nothing over four storeys (13.5 m); the old compounds carry
// the amahaji eave, a kitchen house on the west side, a hinpun and a shisa, behind coral walls with
// a ring of fukugi inside; the pottery's climbing kiln; the cane farms' sugarcane; white coral-sand
// lanes; the 3D view draws it all without a clash; an older map picks the pack up (77 -> 78).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('okinawa-village');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'oki-village';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high'], ['industrial', 'low']];
const CAP = [4, 13.5];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, lane: !!d.roadTypes.find((r) => r.id === 'sand-lane' && r.surface === 'coral-sand'), trees: ['fukugi', 'pandanus'].every((s) => MB.trees.SPECIES.some((x) => x.id === s)) };
}, PACK);
check('Ryukyu Villages is in the library with its three presets, filed under Japan > Okinawa', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Okinawa', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('the coral-sand lane is a road type', lib.lane, lib);

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('village');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -300 + (zi % 2) * 320, y = zi === 13 ? -500 : 900 - Math.floor(zi / 2) * 150;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + (zi === 13 ? 90 : 260), y }, null, z[0] === 'residential' || z[1] === 'low' ? 'sand-lane' : 'jp-street');
      streets.push({ x: x0 + (zi === 13 ? 45 : 130), y, use: z[0], density: z[1] }); // (the last: a run too short for a farm, a roadside stop)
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
await sleep(4500);
// (the farms take a while longer to lay out: wait until every street has its buildings)
for (let i = 0; i < 180; i++) {
  if (await W(() => window.__streets.every((s) => { const zs = new Set(MB.doc.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id)); return MB.doc.list('buildings').some((b) => { const l = MB.doc.get('lots', b.lot); return l && zs.has(l.zone); }); }))) break;
  await sleep(500);
}
const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    out.push({
      zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
      tile: bs.filter((b) => b.resolved && b.resolved.roofMaterial === 'ryukyu-tile').length,
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAP[0] || o.h > CAP[1]);
check('nothing over four storeys or 13.5 m', !over.length, over);
const all = got.reduce((s, g) => s + g.n, 0), tile = got.reduce((s, g) => s + g.tile, 0);
check('red tile on a good share of the roofs', tile > all * 0.3, { tile, all });

// the compounds: amahaji, kitchen house, hinpun, shisa, coral walls, fukugi ring
const yards = await W(() => {
  const D = MB.doc, homes = D.list('buildings').filter((b) => ['okv-old-compound', 'okv-headman-house', 'okv-tile-house'].includes(b.buildingType) && b.resolved);
  let amahaji = 0, toora = 0, west = 0, hinpun = 0, coral = 0, fukugi = 0, ringed = 0, shisa = 0;
  for (const b of homes) {
    const r = b.resolved;
    if (r.features.includes('amahaji')) amahaji++;
    if (r.features.includes('shisa')) shisa++;
    const g = MB.garden.of(b);
    if (g) {
      const k = g.props.find((p) => p.t === 'toora');
      if (k) {
        toora++;
        const kw = g.world(k.u, k.v), cx = r.footprint.reduce((s, p) => s + p[0], 0) / r.footprint.length;
        if (kw[0] < cx) west++;
      }
      hinpun += g.fenceStyles.includes('hinpun') ? 1 : 0;
      coral += g.fenceStyles.includes('coral-wall') ? 1 : 0;
    }
    const f = MB.treegen.forBuilding(b).filter((t) => t.species === 'fukugi').length;
    fukugi += f;
    if (f >= 4) ringed++;
  }
  return { n: homes.length, amahaji, toora, west, hinpun, coral, fukugi, ringed, shisa };
});
console.log('yards', JSON.stringify(yards));
check('the old houses carry the amahaji eave and a shisa', yards.n > 6 && yards.amahaji >= yards.n * 0.8 && yards.shisa >= yards.n * 0.8, yards);
check('most have a kitchen house, on the west side', yards.toora >= yards.n * 0.5 && yards.west === yards.toora, yards);
check('coral walls round them, a hinpun inside most gates', yards.coral >= yards.n * 0.8 && yards.hinpun >= yards.n * 0.5, yards);
check('a ring of fukugi inside most compound walls', yards.ringed >= yards.n * 0.5, yards);
const ind = await W(() => {
  const D = MB.doc, pot = D.list('buildings').filter((b) => b.buildingType === 'okv-pottery' && b.resolved), farms = D.list('buildings').filter((b) => b.buildingType === 'okv-cane-farm' && b.resolved);
  const kilns = pot.filter((b) => MB.view3d.climbingKiln(b)).length;
  // the kiln clear of the lot line and of the workshop
  const kilnOut = pot.filter((b) => { const K = MB.view3d.climbingKiln(b), l = D.get('lots', b.lot); return K && K.quad.some((q) => !MB.geom.pointInPoly(l.polygon, q[0], q[1])); }).length;
  const cane = farms.map((b) => { const y = MB.furniture.yard(b); return y ? (y.props || []).filter((p) => p.t === 'cornrow').length : 0; });
  return { pots: pot.length, kilns, kilnOut, farms: farms.length, cane };
});
console.log('ind', JSON.stringify(ind));
check('every pottery has its climbing kiln, inside its lot', ind.pots > 0 && ind.kilns === ind.pots && ind.kilnOut === 0, ind);
check('the cane farms grow rows of sugarcane', ind.farms > 0 && ind.cane.every((n) => n > 20), ind);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.trees > 30 && clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W(({ type }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, zn = MB.doc.get('zones', MB.doc.get('lots', b.lot).zone), sg = MB.roads.geo(MB.doc.get('roads.segments', zn.segment)).poly;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length, np = MB.geom.nearestOnPoly(sg, mx, my), nl = Math.hypot(np.x - mx, np.y - my) || 1;
    return [mx, my, Math.atan2((np.x - mx) / nl, (np.y - my) / nl) * 180 / Math.PI];
  }, { type });
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('okv-old-compound', 30, -40, 30)) await shot('village-compound.png');
if (await focus('okv-tile-house', 26, -32, -30)) await shot('village-tile-house.png');
if (await focus('okv-pottery', 34, -35, 150)) await shot('village-pottery.png');
if (await focus('okv-cane-farm', 70, -30, 20)) await shot('village-cane.png');
await W(() => MB.view3d.lookAt(-40, 820, 200, 200, -32));
await sleep(1500);
await shot('village-lanes.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['oki-village'], d = MB.defaults.styleLibrary();
  w.version = 77;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^okv-/.test(t.id))
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !packs.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !packs.includes(p.biome));
  w.styleLibrary.roadTypes = w.styleLibrary.roadTypes.filter((r) => r.id !== 'sand-lane');
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: packs.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    presets: lib.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
    lane: lib.roadTypes.some((r) => r.id === 'sand-lane'),
  };
});
check('an older map gets the villages, their types (the recycled ones too), presets and the sand lane', mig.version >= 78 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3 && mig.lane, mig);

await t.done();
